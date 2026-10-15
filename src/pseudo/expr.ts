/**
 * 式の字句解析と構文解析（優先順位法）。
 * 優先順位（高→低）：単項（+ − not）＞ 乗除（× ÷ mod）＞ 加減（+ −）＞ 関係（= ≠ < ≦ > ≧）＞ and ＞ or
 */
import { PseudoError, type BinaryOp, type Expr } from './ast'

type Tok =
  | { t: 'num'; v: number; real: boolean }
  | { t: 'str'; v: string; char: boolean }
  | { t: 'id'; v: string }
  | { t: 'op'; v: string }
  | { t: 'prop'; v: '要素数' | '行数' | '列数' | '文字数' }

/** 文字列・文字の引用符。開き → 閉じ（全角の引用符も使える） */
const QUOTES: Record<string, string[]> = { '"': ['"'], "'": ["'"], '“': ['”', '“'], '”': ['”', '“'], '‘': ['’', '‘'], '’': ['’', '‘'] }

export function isQuote(ch: string): boolean {
  return ch in QUOTES
}

export function closesQuote(open: string, ch: string): boolean {
  return QUOTES[open]?.includes(ch) ?? false
}

const CHAR_MAP: Record<string, string> = {
  '（': '(',
  '）': ')',
  '［': '[',
  '］': ']',
  '｛': '{',
  '｝': '}',
  '，': ',',
  '：': ':',
  '−': '-',
  '－': '-',
  '‐': '-',
  '＋': '+',
  '＝': '=',
  '＜': '<',
  '＞': '>',
  '．': '.',
  '\u3000': ' ',
}

/** 全角英数字・記号のゆれを半角／擬似言語の記号にそろえる（文字列・文字の引用符の中は変えない） */
export function normalizeSource(s: string): string {
  let out = ''
  let quote: string | null = null
  for (const ch of s) {
    if (quote) {
      out += ch
      if (closesQuote(quote, ch)) quote = null
      continue
    }
    if (isQuote(ch)) {
      quote = ch
      out += ch
      continue
    }
    if (/[０-９Ａ-Ｚａ-ｚ]/.test(ch)) out += String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
    else out += CHAR_MAP[ch] ?? ch
  }
  return out
}

const PROPS = ['要素数', '行数', '列数', '文字数'] as const

export function tokenize(src: string, line: number): Tok[] {
  const s = normalizeSource(src)
  const out: Tok[] = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (c === ' ' || c === '\t') {
      i++
      continue
    }
    // 「の要素数」などの後置
    if (c === 'の') {
      const rest = s.slice(i + 1).trimStart()
      const skip = s.length - i - 1 - rest.length
      const p = PROPS.find((x) => rest.startsWith(x))
      if (p) {
        out.push({ t: 'prop', v: p })
        i += 1 + skip + p.length
        continue
      }
      throw new PseudoError(line, `「の」の使い方を解釈できません：${s.slice(i, i + 8)}`)
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] ?? ''))) {
      const m = s.slice(i).match(/^[0-9]*\.?[0-9]+(?:[eE][+-]?[0-9]+)?|^[0-9]+/)!
      const text = m[0]
      out.push({ t: 'num', v: Number(text), real: /[.eE]/.test(text) })
      i += text.length
      continue
    }
    if (isQuote(c)) {
      let j = i + 1
      while (j < s.length && !closesQuote(c, s[j])) j++
      if (j >= s.length) throw new PseudoError(line, '文字列の閉じ引用符がありません')
      const char = c === "'" || c === '‘' || c === '’'
      out.push({ t: 'str', v: s.slice(i + 1, j), char })
      i = j + 1
      continue
    }
    const two = s.slice(i, i + 2)
    if (['<=', '>=', '!=', '<>'].includes(two)) {
      const map: Record<string, string> = { '<=': '≦', '>=': '≧', '!=': '≠', '<>': '≠' }
      out.push({ t: 'op', v: map[two] })
      i += 2
      continue
    }
    if ('←+-×*÷/=≠<≦≤>≧≥()[]{},:'.includes(c)) {
      const map: Record<string, string> = { '*': '×', '/': '÷', '≤': '≦', '≥': '≧' }
      out.push({ t: 'op', v: map[c] ?? c })
      i++
      continue
    }
    const id = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/)
    if (id) {
      out.push({ t: 'id', v: id[0] })
      i += id[0].length
      continue
    }
    // 日本語の名前（未定義・未定義の値 など）
    const jp = s.slice(i).match(/^[぀-ヿ一-鿿ー]+/)
    if (jp) {
      let word = jp[0]
      // 「未定義の値」は1語として扱う
      if (word.startsWith('未定義')) word = word.startsWith('未定義の値') ? '未定義の値' : '未定義'
      else {
        // 名前の後ろに「の要素数」などが続くときは、そこで切る
        const k = word.search(/の(要素数|行数|列数|文字数)/)
        if (k > 0) word = word.slice(0, k)
      }
      out.push({ t: 'id', v: word })
      i += word.length
      continue
    }
    throw new PseudoError(line, `解釈できない文字があります：「${c}」`)
  }
  return out
}

const PREC: Record<string, number> = {
  or: 1,
  and: 2,
  '=': 3,
  '≠': 3,
  '<': 3,
  '≦': 3,
  '>': 3,
  '≧': 3,
  '+': 4,
  '-': 4,
  '×': 5,
  '÷': 5,
  mod: 5,
}

export class ExprParser {
  private toks: Tok[]
  private pos = 0
  private line: number

  constructor(src: string, line: number) {
    this.toks = tokenize(src, line)
    this.line = line
  }

  static parse(src: string, line: number): Expr {
    const p = new ExprParser(src, line)
    const e = p.expr(0)
    if (!p.done()) throw new PseudoError(line, `式の途中で解釈できなくなりました：${src}`)
    return e
  }

  done() {
    return this.pos >= this.toks.length
  }

  private peek(): Tok | undefined {
    return this.toks[this.pos]
  }

  private isOp(v: string): boolean {
    const t = this.peek()
    return !!t && ((t.t === 'op' && t.v === v) || (t.t === 'id' && t.v === v))
  }

  private expect(v: string) {
    if (!this.isOp(v)) throw new PseudoError(this.line, `「${v}」が必要です`)
    this.pos++
  }

  private binOp(): BinaryOp | null {
    const t = this.peek()
    if (!t) return null
    if (t.t === 'op' && t.v in PREC) return t.v as BinaryOp
    if (t.t === 'id' && (t.v === 'and' || t.v === 'or' || t.v === 'mod')) return t.v
    return null
  }

  expr(minPrec: number): Expr {
    let left = this.unary()
    for (;;) {
      const op = this.binOp()
      if (!op || PREC[op] < minPrec) break
      this.pos++
      const right = this.expr(PREC[op] + 1)
      left = { k: 'binary', op, left, right }
    }
    return left
  }

  private unary(): Expr {
    if (this.isOp('-') || this.isOp('+')) {
      const op = (this.peek() as { v: string }).v as '-' | '+'
      this.pos++
      return { k: 'unary', op, operand: this.unary() }
    }
    if (this.isOp('not')) {
      this.pos++
      return { k: 'unary', op: 'not', operand: this.unary() }
    }
    return this.postfix(this.primary())
  }

  private postfix(e: Expr): Expr {
    for (;;) {
      const t = this.peek()
      if (t?.t === 'op' && t.v === '[') {
        this.pos++
        const indices = [this.expr(0)]
        while (this.isOp(',')) {
          this.pos++
          indices.push(this.expr(0))
        }
        this.expect(']')
        e = { k: 'index', target: e, indices }
      } else if (t?.t === 'prop') {
        this.pos++
        e = { k: 'prop', target: e, prop: t.v }
      } else return e
    }
  }

  private primary(): Expr {
    const t = this.peek()
    if (!t) throw new PseudoError(this.line, '式が途中で終わっています')
    this.pos++
    if (t.t === 'num') return { k: 'num', value: t.v, real: t.real }
    if (t.t === 'str') return { k: 'str', value: t.v, char: t.char }
    if (t.t === 'op' && t.v === '(') {
      const e = this.expr(0)
      this.expect(')')
      return e
    }
    if (t.t === 'op' && t.v === '{') {
      const items: Expr[] = []
      if (!this.isOp('}')) {
        items.push(this.expr(0))
        while (this.isOp(',')) {
          this.pos++
          items.push(this.expr(0))
        }
      }
      this.expect('}')
      return { k: 'array', items }
    }
    if (t.t === 'id') {
      if (t.v === 'true') return { k: 'bool', value: true }
      if (t.v === 'false') return { k: 'bool', value: false }
      if (t.v === '未定義' || t.v === '未定義の値') return { k: 'undef' }
      if (this.isOp('(')) {
        this.pos++
        const args: Expr[] = []
        if (!this.isOp(')')) {
          args.push(this.expr(0))
          while (this.isOp(',')) {
            this.pos++
            args.push(this.expr(0))
          }
        }
        this.expect(')')
        return { k: 'call', name: t.v, args }
      }
      return { k: 'var', name: t.v }
    }
    throw new PseudoError(this.line, `式を解釈できません（「${'v' in t ? t.v : ''}」）`)
  }
}
