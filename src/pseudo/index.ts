/**
 * IPA 擬似言語のインタプリタ（科目B 対策のトレーサ・問題の検算で使う）
 */
import { parseProgram } from './parser'
import { Interpreter, displayValue, formatValue, type RunResult, type TraceStep, type Value } from './interp'
import { PseudoError } from './ast'

export { parseProgram, Interpreter, PseudoError, displayValue, formatValue }
export type { RunResult, TraceStep, Value }

/** 最後まで実行して結果だけを返す */
export function runProgram(src: string, call?: string, maxSteps = 200000): RunResult {
  const it = new Interpreter(parseProgram(src), { maxSteps }).run(call)
  for (;;) {
    const r = it.next()
    if (r.done) return r.value
  }
}

export interface Trace {
  steps: TraceStep[]
  result?: RunResult
  error?: PseudoError
  /** 手数の上限で打ち切ったか */
  truncated: boolean
}

/** トレーサ用：全手を記録する（上限 maxSteps 手） */
export function traceProgram(src: string, call?: string, maxSteps = 3000): Trace {
  const steps: TraceStep[] = []
  try {
    const it = new Interpreter(parseProgram(src), { maxSteps: maxSteps + 2 }).run(call)
    for (;;) {
      const r = it.next()
      if (r.done) return { steps, result: r.value, truncated: false }
      if (steps.length >= maxSteps) return { steps, truncated: true }
      steps.push(r.value)
    }
  } catch (e) {
    if (e instanceof PseudoError) return { steps, error: e, truncated: false }
    // 想定外の例外（深い入れ子など）もトレーサの画面を壊さずに知らせる
    return { steps, error: new PseudoError(0, `実行できませんでした：${(e as Error).message}`), truncated: false }
  }
}
