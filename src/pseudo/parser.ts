/**
 * 擬似言語の構文解析（行単位）。
 * 対応：○手続・関数の定義、大域変数、変数宣言（整数型・実数型・文字型・文字列型・論理型、配列、二次元配列）、
 * 代入（←）、if／elseif／else／endif、while／endwhile、do〜while、for（増やす／減らす）／endfor、return、
 * 手続の呼出し、「X の末尾に Y を追加する」、出力（print(x)・出力(x)・「x を出力する」）、注釈（/* *\/ と //）
 */
import { PseudoError, type BaseType, type Expr, type FuncDef, type Program, type Stmt, type TypeSpec, type VarDecl } from './ast'
import { ExprParser, closesQuote, isQuote, normalizeSource } from './expr'

interface Line {
  no: number
  text: string
  indent: number
}

const BASE = '(整数型|実数型|文字型|文字列型|論理型)'
const TYPE_RE = new RegExp(`^${BASE}\\s*(の配列|の二次元配列|配列の配列|の配列の配列)?`)

export function parseType(s: string, line: number): TypeSpec {
  const m = s.trim().match(new RegExp(`${TYPE_RE.source}$`))
  if (!m) throw new PseudoError(line, `型を解釈できません：${s}`)
  const dims = !m[2] ? 0 : m[2] === 'の配列' ? 1 : 2
  return { base: m[1] as BaseType, dims }
}

/** カッコ・波カッコの外にあるカンマで分ける */
export function splitTop(s: string, sep = ','): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  let quote: string | null = null
  for (const ch of s) {
    if (quote) {
      cur += ch
      if (closesQuote(quote, ch)) quote = null
      continue
    }
    if (isQuote(ch)) quote = ch
    if ('([{'.includes(ch)) depth++
    if (')]}'.includes(ch)) depth--
    if (ch === sep && depth === 0) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  if (cur.trim() !== '') out.push(cur)
  return out.map((x) => x.trim())
}

/** 注釈を取り除き、空行を除いた行の一覧にする（行番号は元のまま） */
function preprocess(src: string): Line[] {
  const raw = src.replace(/\r\n?/g, '\n').split('\n')
  const lines: Line[] = []
  let inComment = false
  raw.forEach((orig, idx) => {
    let text = ''
    let i = 0
    let quote: string | null = null
    while (i < orig.length) {
      if (inComment) {
        const end = orig.indexOf('*/', i)
        if (end < 0) {
          i = orig.length
          break
        }
        inComment = false
        i = end + 2
        continue
      }
      const ch = orig[i]
      if (quote) {
        text += ch
        if (closesQuote(quote, ch)) quote = null
        i++
        continue
      }
      if (isQuote(ch)) quote = ch
      if (orig.startsWith('/*', i)) {
        inComment = true
        i += 2
        continue
      }
      if (orig.startsWith('//', i)) break
      text += ch
      i++
    }
    const indentMatch = text.match(/^[ \t　]*/)![0]
    const indent = [...indentMatch].reduce((n, c) => n + (c === '\t' ? 4 : c === '　' ? 2 : 1), 0)
    const t = normalizeSource(text).trim()
    if (t) lines.push({ no: idx + 1, text: t, indent })
  })
  return lines
}

function stripParens(s: string, line: number, what: string): string {
  const t = s.trim()
  if (!t.startsWith('(') || !t.endsWith(')')) throw new PseudoError(line, `${what}の後ろは（ ）で囲んでください`)
  return t.slice(1, -1)
}

const expr = (s: string, line: number) => ExprParser.parse(s, line)

class Parser {
  private lines: Line[]
  private pos = 0
  /** 関数の本体を読んでいる最中か（字下げの無い本体を 大域: で閉じるため） */
  private inFunc = false

  constructor(lines: Line[]) {
    this.lines = lines
  }

  private peek(): Line | undefined {
    return this.lines[this.pos]
  }

  program(src: string): Program {
    const main: Stmt[] = []
    const funcs = new Map<string, FuncDef>()
    while (this.peek()) {
      const l = this.peek()!
      if (l.text.startsWith('○')) {
        const f = this.func()
        if (funcs.has(f.name)) throw new PseudoError(f.line, `「${f.name}」が2回定義されています`)
        funcs.set(f.name, f)
      } else {
        main.push(...this.block([], true))
      }
    }
    return { main, funcs, lines: src.replace(/\r\n?/g, '\n').split('\n') }
  }

  private func(): FuncDef {
    const l = this.lines[this.pos++]
    const m = l.text.match(/^○\s*(?:(.+?)\s*:\s*)?([A-Za-z_][A-Za-z0-9_]*|[぀-ヿ一-鿿]+)\s*\((.*)\)\s*$/)
    if (!m) throw new PseudoError(l.no, `手続・関数の宣言を解釈できません：${l.text}`)
    const returnType = m[1] ? parseType(m[1], l.no) : null
    const params = splitTop(m[3]).map((p) => {
      const pm = p.match(/^(.+?)\s*:\s*([A-Za-z_][A-Za-z0-9_]*)$/)
      if (!pm) throw new PseudoError(l.no, `引数を解釈できません：${p}`)
      return { type: parseType(pm[1], l.no), name: pm[2] }
    })
    // 本体は ○ の行より深く字下げした行。字下げせずに書いた本体は、次の ○（または 大域:）までとする
    const first = this.peek()
    const indented = !!first && first.indent > l.indent
    this.inFunc = true
    const body = this.block([], true, undefined, indented ? l.indent : undefined)
    this.inFunc = false
    return { name: m[2], line: l.no, returnType, params, body }
  }

  /**
   * 文の並びを読む。terminators のどれかで始まる行、または次の ○ で止まる（その行は消費しない）。
   * topLevel のときは ○ の手前で止まる
   */
  private block(terminators: string[], topLevel = false, doIndent?: number, bodyIndent?: number): Stmt[] {
    const out: Stmt[] = []
    for (;;) {
      const l = this.peek()
      if (!l) {
        if (terminators.length) throw new PseudoError(this.lines[this.lines.length - 1]?.no ?? 0, `「${terminators[terminators.length - 1]}」がありません`)
        return out
      }
      if (topLevel && l.text.startsWith('○')) return out
      // 関数の本体の終わり：○ の行と同じか浅い字下げの行、または 大域: の行
      if (bodyIndent !== undefined && l.indent <= bodyIndent) return out
      if (topLevel && bodyIndent === undefined && this.inFunc && /^大域\s*:/.test(l.text)) return out
      const head = keyword(l.text)
      // do の本体の終わり：do と同じ字下げの while
      if (doIndent !== undefined && head === 'while' && l.indent <= doIndent) return out
      if (terminators.includes(head)) return out
      out.push(this.stmt())
    }
  }

  private stmt(): Stmt {
    const l = this.lines[this.pos++]
    const t = l.text
    const head = keyword(t)

    if (head === 'if') {
      const branches: { line: number; cond: Expr | null; body: Stmt[] }[] = []
      branches.push({ line: l.no, cond: expr(stripParens(t.slice(2), l.no, 'if'), l.no), body: this.block(['elseif', 'else', 'endif']) })
      for (;;) {
        const n = this.lines[this.pos++]
        const h = keyword(n.text)
        if (h === 'else' && /^else\s+if\b/.test(n.text)) throw new PseudoError(n.no, '「else if」ではなく「elseif」と書きます')
        if (h === 'endif' || h === 'else') onlyKeyword(n, h)
        if (h === 'endif') return { k: 'if', line: l.no, branches, endLine: n.no }
        if (h === 'elseif') branches.push({ line: n.no, cond: expr(stripParens(n.text.slice(6), n.no, 'elseif'), n.no), body: this.block(['elseif', 'else', 'endif']) })
        else if (h === 'else') branches.push({ line: n.no, cond: null, body: this.block(['endif']) })
      }
    }
    if (head === 'while') {
      const cond = expr(stripParens(t.slice(5), l.no, 'while'), l.no)
      const body = this.block(['endwhile'])
      const end = this.lines[this.pos++]
      onlyKeyword(end, 'endwhile')
      return { k: 'while', line: l.no, cond, body, endLine: end.no }
    }
    if (head === 'do') {
      onlyKeyword(l, 'do')
      const body = this.block([], false, l.indent)
      const w = this.lines[this.pos++]
      if (!w || keyword(w.text) !== 'while') throw new PseudoError(l.no, 'do に対応する while がありません')
      return { k: 'doWhile', line: l.no, body, cond: expr(stripParens(w.text.slice(5), w.no, 'while'), w.no), condLine: w.no }
    }
    if (head === 'for') {
      const ctl = stripParens(t.slice(3), l.no, 'for')
      const m = ctl.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*を\s*(.+?)\s*から\s*(.+?)\s*まで\s*(.+?)\s*ずつ\s*(増やす|減らす)$/)
      if (!m) throw new PseudoError(l.no, `for の制御記述を解釈できません（例：i を 1 から n まで 1 ずつ増やす）：${ctl}`)
      const body = this.block(['endfor'])
      const end = this.lines[this.pos++]
      onlyKeyword(end, 'endfor')
      return {
        k: 'for',
        line: l.no,
        varName: m[1],
        from: expr(m[2], l.no),
        to: expr(m[3], l.no),
        step: expr(m[4], l.no),
        down: m[5] === '減らす',
        body,
        endLine: end.no,
      }
    }
    if (head === 'return') {
      const rest = t.slice(6).trim()
      return { k: 'return', line: l.no, value: rest ? expr(rest, l.no) : undefined }
    }
    if (['elseif', 'else', 'endif', 'endwhile', 'endfor'].includes(head)) throw new PseudoError(l.no, `対応する文が無い「${head}」です`)

    // 宣言
    let declText = t
    let global = false
    const g = declText.match(/^大域\s*:\s*(.*)$/)
    if (g) {
      global = true
      declText = g[1]
    }
    const dm = declText.match(new RegExp(`^(${TYPE_RE.source.slice(1)})\\s*:\\s*(.+)$`))
    if (dm) {
      const type = parseType(dm[1], l.no)
      const decls: VarDecl[] = splitTop(dm[dm.length - 1]).map((d) => {
        const [name, init] = splitArrow(d)
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new PseudoError(l.no, `変数名を解釈できません：${name}`)
        return { name, type, init: init !== undefined ? expr(init, l.no) : undefined }
      })
      return { k: 'decl', line: l.no, decls, global }
    }
    if (global) throw new PseudoError(l.no, '大域: の後ろには変数の宣言を書きます')

    const ap = t.match(/^(.+?)\s*の末尾に\s*(.+?)\s*を追加する$/)
    if (ap) return { k: 'append', line: l.no, target: expr(ap[1], l.no), value: expr(ap[2], l.no) }
    const out = t.match(/^(.+?)\s*を出力する$/)
    if (out) return { k: 'output', line: l.no, values: splitTop(out[1]).map((x) => expr(x, l.no)) }

    const [lhs, rhs] = splitArrow(t)
    if (rhs !== undefined) {
      const target = expr(lhs, l.no)
      if (target.k !== 'var' && target.k !== 'index') throw new PseudoError(l.no, `代入先を解釈できません：${lhs}`)
      return { k: 'assign', line: l.no, target, value: expr(rhs, l.no) }
    }
    const e = expr(t, l.no)
    if (e.k === 'call') {
      if (e.name === 'print' || e.name === '出力' || e.name === '表示') return { k: 'output', line: l.no, values: e.args }
      return { k: 'callStmt', line: l.no, call: e }
    }
    throw new PseudoError(l.no, `文を解釈できません：${t}`)
  }
}

/** else・endif・endwhile・endfor・do の行は、キーワードだけでなければならない */
function onlyKeyword(l: Line, kw: string) {
  if (l.text.trim() !== kw) throw new PseudoError(l.no, `「${kw}」の行にはほかの文を書けません（${l.text}）`)
}

/** 先頭のキーワード（if・while など。英字の語の直後が「(」・空白・行末のときだけ） */
function keyword(t: string): string {
  const m = t.match(/^(if|elseif|else|endif|while|endwhile|do|for|endfor|return)(?=[\s(]|$)/)
  return m ? m[1] : ''
}

/** 「左辺 ← 右辺」を分ける（カッコの外の最初の ←） */
function splitArrow(s: string): [string, string | undefined] {
  const parts = splitTop(s, '←')
  if (parts.length === 1) return [parts[0].trim(), undefined]
  return [parts[0].trim(), parts.slice(1).join('←').trim()]
}

export function parseProgram(src: string): Program {
  return new Parser(preprocess(src)).program(src)
}
