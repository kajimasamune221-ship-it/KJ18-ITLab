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
    const it = new Interpreter(parseProgram(src), { maxSteps: maxSteps + 1 }).run(call)
    for (;;) {
      const r = it.next()
      if (r.done) return { steps, result: r.value, truncated: false }
      steps.push(r.value)
      if (steps.length >= maxSteps) return { steps, truncated: true }
    }
  } catch (e) {
    if (e instanceof PseudoError) return { steps, error: e, truncated: false }
    throw e
  }
}
