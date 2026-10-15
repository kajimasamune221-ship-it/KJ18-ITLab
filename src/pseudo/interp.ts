/**
 * 擬似言語のインタプリタ。ジェネレータで1文ずつ実行し、そのたびに「いまの行」と変数の表を返す（トレーサ用）。
 * - 配列の添字は1始まり（IPA の擬似言語の仕様）。二次元配列は a[i, j]（a[i][j] も可）
 * - 整数どうしの ÷ は商の小数点以下を切り捨てる（0 に近い方へ）。mod は剰余（被除数と同じ符号）
 * - 配列は参照（代入・引数で同じ配列を指す）
 */
import { PseudoError, type Expr, type FuncDef, type Program, type Stmt, type TypeSpec } from './ast'
import { ExprParser } from './expr'

export type Value =
  | { t: 'int'; v: number }
  | { t: 'real'; v: number }
  | { t: 'str'; v: string }
  | { t: 'bool'; v: boolean }
  | { t: 'array'; v: Value[] }
  | { t: 'undef' }

const UNDEF: Value = { t: 'undef' }

interface Slot {
  type: TypeSpec | null
  value: Value
}

interface Frame {
  name: string
  vars: Map<string, Slot>
  /** 宣言順（表示用） */
  order: string[]
}

export interface VarView {
  name: string
  type: string
  value: string
  /** 直前の手から値が変わったか（表示側で計算する） */
  changed?: boolean
}

export interface TraceStep {
  line: number
  /** 呼出しの深さ順（0 が大域） */
  frames: { name: string; vars: VarView[] }[]
  output: string[]
  /** そのコマで起きたこと（return の値など） */
  note?: string
}

export interface RunResult {
  value: Value
  output: string[]
  steps: number
}

export interface RunOptions {
  maxSteps?: number
}

class ReturnSignal {
  value: Value
  constructor(value: Value) {
    this.value = value
  }
}

export function formatValue(v: Value, seen: Set<Value> = new Set()): string {
  switch (v.t) {
    case 'int':
      return String(v.v)
    case 'real': {
      const s = String(Number(v.v.toPrecision(12)))
      return /[.e]/.test(s) ? s : `${s}.0`
    }
    case 'str':
      return `"${v.v}"`
    case 'bool':
      return v.v ? 'true' : 'false'
    case 'array': {
      // 自分自身を要素に持つ配列でも止まるように
      if (seen.has(v)) return '{…}'
      seen.add(v)
      const text = `{${v.v.map((x) => formatValue(x, seen)).join(', ')}}`
      seen.delete(v)
      return text
    }
    case 'undef':
      return '未定義'
  }
}

/** 出力用（文字列は引用符を付けない） */
export function displayValue(v: Value): string {
  return v.t === 'str' ? v.v : formatValue(v)
}

function typeName(t: TypeSpec | null): string {
  if (!t) return ''
  return t.base + (t.dims === 1 ? 'の配列' : t.dims === 2 ? 'の二次元配列' : '')
}

export class Interpreter {
  private program: Program
  private globals: Frame = { name: '大域', vars: new Map(), order: [] }
  private stack: Frame[] = []
  private output: string[] = []
  private steps = 0
  private maxSteps: number

  constructor(program: Program, opts: RunOptions = {}) {
    this.program = program
    this.maxSteps = opts.maxSteps ?? 20000
  }

  // ---------- スナップショット ----------

  private snapshot(line: number, note?: string): TraceStep {
    this.steps++
    if (this.steps > this.maxSteps) throw new PseudoError(line, `実行が${this.maxSteps}手を超えました（無限ループの可能性）`)
    const frames = [this.globals, ...this.stack].map((f) => ({
      name: f.name,
      vars: f.order.map((n) => {
        const s = f.vars.get(n)!
        return { name: n, type: typeName(s.type), value: formatValue(s.value) }
      }),
    }))
    return { line, frames, output: [...this.output], note }
  }

  // ---------- 変数 ----------

  private lookup(name: string, line: number): Slot {
    const top = this.stack[this.stack.length - 1]
    const s = top?.vars.get(name) ?? this.globals.vars.get(name)
    if (!s) throw new PseudoError(line, `変数「${name}」は宣言されていません`)
    return s
  }

  private declare(frame: Frame, name: string, type: TypeSpec | null, value: Value, line: number) {
    if (frame.vars.has(name)) throw new PseudoError(line, `変数「${name}」はすでに宣言されています`)
    frame.vars.set(name, { type, value })
    frame.order.push(name)
  }

  /**
   * 宣言した型に合わせて値を変換・検査する。
   * 配列は要素まで（二次元なら行の要素まで）変換する。配列は参照なので、要素はその場で書き換える
   */
  private coerce(type: TypeSpec | null, v: Value, line: number, name: string): Value {
    if (!type || v.t === 'undef') return v
    if (type.dims > 0) {
      if (v.t !== 'array') throw new PseudoError(line, `「${name}」は配列型ですが、配列でない値を代入しようとしました`)
      const inner: TypeSpec = { base: type.base, dims: (type.dims - 1) as 0 | 1 }
      for (let i = 0; i < v.v.length; i++) {
        const el = v.v[i]
        // 二次元配列の行・一次元配列の要素
        v.v[i] = type.dims === 2 && el.t !== 'array' && el.t !== 'undef' ? this.coerce({ base: type.base, dims: 0 }, el, line, name) : this.coerce(type.dims === 2 && el.t === 'array' ? inner : { base: type.base, dims: 0 }, el, line, name)
      }
      return v
    }
    return this.coerceScalar(type.base, v, line, name)
  }

  private coerceScalar(base: TypeSpec['base'], v: Value, line: number, name: string): Value {
    if (v.t === 'undef') return v
    switch (base) {
      case '実数型':
        if (v.t === 'int') return { t: 'real', v: v.v }
        if (v.t === 'real') return v
        break
      case '整数型':
        if (v.t === 'int') return v
        if (v.t === 'real') {
          if (Number.isInteger(v.v)) return { t: 'int', v: v.v }
          throw new PseudoError(line, `整数型の「${name}」に実数 ${formatValue(v)} は代入できません`)
        }
        break
      case '文字列型':
      case '文字型':
        if (v.t === 'str') return v
        break
      case '論理型':
        if (v.t === 'bool') return v
        break
    }
    throw new PseudoError(line, `${base}の「${name}」に ${formatValue(v)} は代入できません`)
  }

  /** 添字付きの代入先・末尾への追加先の、もとの変数の宣言の型（a[i] なら a の型） */
  private rootType(e: Expr, line: number): { type: TypeSpec | null; name: string } | null {
    let cur = e
    while (cur.k === 'index') cur = cur.target
    if (cur.k !== 'var') return null
    return { type: this.lookup(cur.name, line).type, name: cur.name }
  }

  // ---------- 実行 ----------

  /** 主処理（関数の外の文）を実行し、call があればその呼出しの値を返す */
  *run(call?: string): Generator<TraceStep, RunResult> {
    let value: Value = UNDEF
    try {
      yield* this.execBlock(this.program.main, this.globals)
    } catch (err) {
      if (err instanceof ReturnSignal) return { value: err.value, output: [...this.output], steps: this.steps }
      throw err
    }
    if (call) {
      const e = ExprParser.parse(call, 0)
      value = yield* this.eval(e, 0)
    }
    return { value, output: [...this.output], steps: this.steps }
  }

  private *execBlock(stmts: Stmt[], frame: Frame): Generator<TraceStep, void> {
    for (const s of stmts) yield* this.exec(s, frame)
  }

  private *exec(s: Stmt, frame: Frame): Generator<TraceStep, void> {
    switch (s.k) {
      case 'decl': {
        yield this.snapshot(s.line)
        for (const d of s.decls) {
          let value: Value = UNDEF
          if (d.init) value = this.coerce(d.type, yield* this.eval(d.init, s.line), s.line, d.name)
          this.declare(s.global ? this.globals : frame, d.name, d.type, value, s.line)
        }
        return
      }
      case 'assign': {
        yield this.snapshot(s.line)
        const v = yield* this.eval(s.value, s.line)
        yield* this.assign(s.target, v, s.line)
        return
      }
      case 'append': {
        yield this.snapshot(s.line)
        const arr = yield* this.eval(s.target, s.line)
        if (arr.t !== 'array') throw new PseudoError(s.line, '末尾に追加できるのは配列だけです')
        let item = yield* this.eval(s.value, s.line)
        const root = this.rootType(s.target, s.line)
        if (root?.type && root.type.dims === 1) item = this.coerceScalar(root.type.base, item, s.line, root.name)
        arr.v.push(item)
        return
      }
      case 'output': {
        yield this.snapshot(s.line)
        const vals: string[] = []
        for (const e of s.values) vals.push(displayValue(yield* this.eval(e, s.line)))
        this.output.push(vals.join(' '))
        return
      }
      case 'callStmt': {
        yield this.snapshot(s.line)
        yield* this.eval(s.call, s.line)
        return
      }
      case 'return': {
        yield this.snapshot(s.line)
        const v = s.value ? yield* this.eval(s.value, s.line) : UNDEF
        throw new ReturnSignal(v)
      }
      case 'if': {
        for (const b of s.branches) {
          yield this.snapshot(b.line)
          if (b.cond === null || this.truthy(yield* this.eval(b.cond, b.line), b.line)) {
            yield* this.execBlock(b.body, frame)
            return
          }
        }
        return
      }
      case 'while': {
        for (;;) {
          yield this.snapshot(s.line)
          if (!this.truthy(yield* this.eval(s.cond, s.line), s.line)) return
          yield* this.execBlock(s.body, frame)
        }
      }
      case 'doWhile': {
        yield this.snapshot(s.line)
        for (;;) {
          yield* this.execBlock(s.body, frame)
          yield this.snapshot(s.condLine)
          if (!this.truthy(yield* this.eval(s.cond, s.condLine), s.condLine)) return
        }
      }
      case 'for': {
        const slot = this.lookup(s.varName, s.line)
        const from = yield* this.eval(s.from, s.line)
        slot.value = this.coerce(slot.type, from, s.line, s.varName)
        for (;;) {
          yield this.snapshot(s.line)
          const to = this.num(yield* this.eval(s.to, s.line), s.line)
          const cur = this.num(slot.value, s.line)
          if (s.down ? cur < to : cur > to) return
          yield* this.execBlock(s.body, frame)
          const step = this.num(yield* this.eval(s.step, s.line), s.line)
          const next = this.num(slot.value, s.line) + (s.down ? -step : step)
          slot.value = slot.value.t === 'real' ? { t: 'real', v: next } : { t: 'int', v: next }
        }
      }
    }
  }

  private *assign(target: Expr, v: Value, line: number): Generator<TraceStep, void> {
    if (target.k === 'var') {
      const slot = this.lookup(target.name, line)
      slot.value = this.coerce(slot.type, v, line, target.name)
      return
    }
    if (target.k === 'index') {
      const container = yield* this.eval(target.target, line)
      const idx: number[] = []
      for (const e of target.indices) idx.push(this.int(yield* this.eval(e, line), line))
      let arr = container
      for (let k = 0; k < idx.length - 1; k++) arr = this.elementRef(arr, idx[k], line)
      if (arr.t !== 'array') throw new PseudoError(line, '配列でない値に添字を付けています')
      const i = idx[idx.length - 1]
      if (i < 1 || i > arr.v.length) throw new PseudoError(line, `添字 ${i} は配列の範囲（1〜${arr.v.length}）の外です`)
      // もとの配列の宣言の型に合わせる（一次元の要素、二次元の a[i, j]）
      const root = this.rootType(target, line)
      let value = v
      if (root?.type && root.type.dims > 0 && idx.length >= root.type.dims) value = this.coerceScalar(root.type.base, v, line, root.name)
      arr.v[i - 1] = value
      return
    }
    throw new PseudoError(line, '代入先が不正です')
  }

  private elementRef(arr: Value, i: number, line: number): Value {
    if (arr.t !== 'array') throw new PseudoError(line, '配列でない値に添字を付けています')
    if (i < 1 || i > arr.v.length) throw new PseudoError(line, `添字 ${i} は配列の範囲（1〜${arr.v.length}）の外です`)
    return arr.v[i - 1]
  }

  num(v: Value, line: number): number {
    if (v.t === 'int' || v.t === 'real') return v.v
    throw new PseudoError(line, `数値が必要なところに ${formatValue(v)} があります`)
  }

  private int(v: Value, line: number): number {
    if (v.t === 'int') return v.v
    if (v.t === 'real' && Number.isInteger(v.v)) return v.v
    throw new PseudoError(line, `添字には整数が必要です（${formatValue(v)}）`)
  }

  private truthy(v: Value, line: number): boolean {
    if (v.t === 'bool') return v.v
    throw new PseudoError(line, `条件式の値が論理型ではありません（${formatValue(v)}）`)
  }

  // ---------- 式 ----------

  private *eval(e: Expr, line: number): Generator<TraceStep, Value> {
    switch (e.k) {
      case 'num':
        return e.real ? { t: 'real', v: e.value } : { t: 'int', v: e.value }
      case 'str':
        return { t: 'str', v: e.value }
      case 'bool':
        return { t: 'bool', v: e.value }
      case 'undef':
        return UNDEF
      case 'var':
        return this.lookup(e.name, line).value
      case 'array': {
        const items: Value[] = []
        for (const x of e.items) items.push(yield* this.eval(x, line))
        return { t: 'array', v: items }
      }
      case 'index': {
        let v = yield* this.eval(e.target, line)
        for (const ie of e.indices) v = this.elementRef(v, this.int(yield* this.eval(ie, line), line), line)
        return v
      }
      case 'prop': {
        const v = yield* this.eval(e.target, line)
        if (e.prop === '文字数') {
          if (v.t !== 'str') throw new PseudoError(line, '文字数は文字列にだけ使えます')
          return { t: 'int', v: [...v.v].length }
        }
        if (v.t !== 'array') throw new PseudoError(line, `${e.prop}は配列にだけ使えます`)
        if (e.prop === '要素数' || e.prop === '行数') return { t: 'int', v: v.v.length }
        const first = v.v[0]
        return { t: 'int', v: first && first.t === 'array' ? first.v.length : 0 }
      }
      case 'unary': {
        const v = yield* this.eval(e.operand, line)
        if (e.op === 'not') return { t: 'bool', v: !this.truthy(v, line) }
        const n = this.num(v, line)
        const r = e.op === '-' ? -n : n
        return v.t === 'real' ? { t: 'real', v: r } : { t: 'int', v: r }
      }
      case 'binary':
        return yield* this.binary(e, line)
      case 'call':
        return yield* this.call(e.name, e.args, line)
    }
  }

  private *binary(e: Extract<Expr, { k: 'binary' }>, line: number): Generator<TraceStep, Value> {
    // and / or は短絡評価
    if (e.op === 'and' || e.op === 'or') {
      const l = this.truthy(yield* this.eval(e.left, line), line)
      if (e.op === 'and' && !l) return { t: 'bool', v: false }
      if (e.op === 'or' && l) return { t: 'bool', v: true }
      return { t: 'bool', v: this.truthy(yield* this.eval(e.right, line), line) }
    }
    const a = yield* this.eval(e.left, line)
    const b = yield* this.eval(e.right, line)
    switch (e.op) {
      case '=':
        return { t: 'bool', v: equals(a, b) }
      case '≠':
        return { t: 'bool', v: !equals(a, b) }
      case '<':
      case '≦':
      case '>':
      case '≧': {
        let x: number | string
        let y: number | string
        if (a.t === 'str' && b.t === 'str') {
          x = a.v
          y = b.v
        } else {
          x = this.num(a, line)
          y = this.num(b, line)
        }
        const r = e.op === '<' ? x < y : e.op === '≦' ? x <= y : e.op === '>' ? x > y : x >= y
        return { t: 'bool', v: r }
      }
      case '+':
        if (a.t === 'str' || b.t === 'str') return { t: 'str', v: displayValue(a) + displayValue(b) }
        return arith(a, b, (x, y) => x + y, this, line)
      case '-':
        return arith(a, b, (x, y) => x - y, this, line)
      case '×':
        return arith(a, b, (x, y) => x * y, this, line)
      case '÷': {
        const y = this.num(b, line)
        if (y === 0) throw new PseudoError(line, '0 で割ろうとしました')
        if (a.t === 'int' && b.t === 'int') return { t: 'int', v: Math.trunc(a.v / b.v) }
        return { t: 'real', v: this.num(a, line) / y }
      }
      case 'mod': {
        if (a.t !== 'int' || b.t !== 'int') throw new PseudoError(line, 'mod は整数どうしで使います')
        if (b.v === 0) throw new PseudoError(line, '0 で割ろうとしました')
        return { t: 'int', v: a.v % b.v }
      }
    }
  }

  private *call(name: string, argExprs: Expr[], line: number): Generator<TraceStep, Value> {
    const f: FuncDef | undefined = this.program.funcs.get(name)
    const args: Value[] = []
    for (const a of argExprs) args.push(yield* this.eval(a, line))
    if (!f) {
      if (name === 'print' || name === '出力' || name === '表示') {
        this.output.push(args.map(displayValue).join(' '))
        return UNDEF
      }
      throw new PseudoError(line, `手続・関数「${name}」は定義されていません`)
    }
    if (args.length !== f.params.length) throw new PseudoError(line, `「${name}」の引数の数が違います（${f.params.length}個必要）`)
    const frame: Frame = { name: `${name}(${args.map((a) => formatValue(a)).join(', ')})`, vars: new Map(), order: [] }
    f.params.forEach((p, i) => this.declare(frame, p.name, p.type, this.coerce(p.type, args[i], line, p.name), line))
    if (this.stack.length > 200) throw new PseudoError(line, '呼出しが深すぎます（再帰が止まらない可能性）')
    this.stack.push(frame)
    let result: Value = UNDEF
    try {
      yield this.snapshot(f.line, `${name} を呼び出し`)
      yield* this.execBlock(f.body, frame)
    } catch (err) {
      if (err instanceof ReturnSignal) result = f.returnType ? this.coerce(f.returnType, err.value, line, name) : err.value
      else throw err
    } finally {
      this.stack.pop()
    }
    return result
  }
}

function equals(a: Value, b: Value): boolean {
  if (a.t === 'undef' || b.t === 'undef') return a.t === b.t
  if ((a.t === 'int' || a.t === 'real') && (b.t === 'int' || b.t === 'real')) return a.v === b.v
  if (a.t === 'array' && b.t === 'array') return a.v.length === b.v.length && a.v.every((x, i) => equals(x, b.v[i]))
  if (a.t !== b.t) return false
  return (a as { v: unknown }).v === (b as { v: unknown }).v
}

function arith(a: Value, b: Value, f: (x: number, y: number) => number, it: Interpreter, line: number): Value {
  const x = it.num(a, line)
  const y = it.num(b, line)
  const r = f(x, y)
  return a.t === 'int' && b.t === 'int' ? { t: 'int', v: r } : { t: 'real', v: r }
}
