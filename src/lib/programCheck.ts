/**
 * 擬似言語の問題の検算（npm run validate から使う）。
 * 空欄つきの問題は、選択肢ごとに空欄を埋めて実行し、正答の選択肢だけが全ケースで期待どおりになることを確かめる。
 */
import { formatValue, runProgram } from '../pseudo'
import type { Question, QuestionProgram } from './types'

export function fillBlanks(p: QuestionProgram, choice: number): string {
  let code = p.code
  ;(p.blanks ?? []).forEach((b, k) => {
    code = code.split(`【${b}】`).join(p.fills?.[choice]?.[k] ?? '')
  })
  return code
}

/** そのコードが全ケースで期待どおりに動くか。動かないときは理由を返す */
export function runCases(code: string, p: QuestionProgram): string | null {
  for (const c of p.cases) {
    let r
    try {
      r = runProgram(code, c.call, 100000)
    } catch (e) {
      return `${c.call ?? '主処理'}：${(e as Error).message}`
    }
    if (c.returns !== undefined && formatValue(r.value) !== c.returns) return `${c.call}：戻り値 ${formatValue(r.value)}（期待 ${c.returns}）`
    if (c.output !== undefined && JSON.stringify(r.output) !== JSON.stringify(c.output))
      return `${c.call ?? '主処理'}：出力 ${JSON.stringify(r.output)}（期待 ${JSON.stringify(c.output)}）`
  }
  return null
}

const norm = (s: string) =>
  s
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[\s"“”,，]/g, '')
    .replace(/[−－]/g, '-')

/** 問題の検算。問題があればエラーの一覧を返す */
export function checkQuestionProgram(q: Question): string[] {
  const p = q.program
  if (!p) return []
  const errs: string[] = []
  if (!p.cases?.length) return ['program.cases がない']
  const blanks = p.blanks ?? []
  for (const b of blanks) if (!p.code.includes(`【${b}】`)) errs.push(`code に【${b}】がない`)
  if (blanks.length) {
    if (q.format !== 'choice4') return [...errs, '空欄つきの program は choice4 だけ']
    if (p.fills?.length !== q.choices?.length) return [...errs, 'fills の数が選択肢の数と違う']
    p.fills!.forEach((f, i) => {
      if (f.length !== blanks.length) errs.push(`fills[${i}] の数が blanks と違う`)
    })
    if (errs.length) return errs
    q.choices!.forEach((_, i) => {
      const why = runCases(fillBlanks(p, i), p)
      if (i === q.answer && why) errs.push(`正答（${'アイウエ'[i]}）で期待どおりにならない：${why}`)
      if (i !== q.answer && !why) errs.push(`誤答の${'アイウエ'[i]}でも全ケースが期待どおりになる（正答が一つに決まらない）`)
    })
    return errs
  }
  const why = runCases(p.code, p)
  if (why) return [`プログラムが期待どおりに動かない：${why}`]
  // 空欄なし：正答（選択肢の文・解答）が実行結果と一致すること
  const c0 = p.cases[0]
  const expected = c0.returns !== undefined ? c0.returns : c0.output?.join(' ')
  if (expected !== undefined) {
    const correctText = q.format === 'choice4' ? q.choices?.[q.answer as number] ?? '' : String(q.answer)
    if (q.format === 'choice4' ? !norm(correctText).includes(norm(expected)) : norm(correctText) !== norm(expected))
      errs.push(`正答「${correctText}」が実行結果「${expected}」と一致しない`)
  }
  return errs
}
