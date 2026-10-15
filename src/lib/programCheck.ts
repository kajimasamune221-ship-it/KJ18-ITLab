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

const NUM = /^-?\d+(\.\d+)?$/

/** 戻り値の比較。数は数として比べる（"3" と "3.0"） */
function sameReturn(actual: string, expected: string): boolean {
  if (actual === expected) return true
  return NUM.test(actual) && NUM.test(expected) && Number(actual) === Number(expected)
}

/** そのコードが全ケースで期待どおりに動くか。動かないときは理由を返す */
export function runCases(code: string, p: QuestionProgram): string | null {
  for (const c of p.cases) {
    if (c.returns === undefined && c.output === undefined) return `${c.call ?? '主処理'}：returns か output のどちらかが必要`
    let r
    try {
      r = runProgram(code, c.call, 100000)
    } catch (e) {
      return `${c.call ?? '主処理'}：${(e as Error).message}`
    }
    if (c.returns !== undefined && !sameReturn(formatValue(r.value), c.returns)) return `${c.call}：戻り値 ${formatValue(r.value)}（期待 ${c.returns}）`
    if (c.output !== undefined && JSON.stringify(r.output) !== JSON.stringify(c.output))
      return `${c.call ?? '主処理'}：出力 ${JSON.stringify(r.output)}（期待 ${JSON.stringify(c.output)}）`
  }
  return null
}

const norm = (s: string) =>
  s
    .replace(/[０-９Ａ-Ｚａ-ｚ（）［］｛｝＋＝＜＞]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[\s"“”,，、\u3000]/g, '')
    .replace(/[−－‐]/g, '-')
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')

/**
 * text の中に value が「値として」含まれるか。前後が数字・小数点・マイナスでつながっていないこと
 * （"16" の中の "6" や "-6" の中の "6" は一致としない）
 */
function containsValue(text: string, value: string): boolean {
  if (!value) return false
  let from = 0
  for (;;) {
    const i = text.indexOf(value, from)
    if (i < 0) return false
    const before = text[i - 1] ?? ''
    const after = text[i + value.length] ?? ''
    const numeric = /^-?[0-9.]/.test(value)
    if (!numeric || (!/[0-9.\-]/.test(before) && !/[0-9.]/.test(after))) return true
    from = i + 1
  }
}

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
    // 選択肢の文と、空欄に入れる中身が対応しているか（choices[i] に fills[i] の各式が書かれている）
    p.fills!.forEach((f, i) => {
      for (const fill of f) if (!norm(q.choices![i]).includes(norm(fill))) errs.push(`選択肢${'アイウエ'[i]}の文「${q.choices![i]}」に、空欄の中身「${fill}」が書かれていない`)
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
    if (q.format === 'choice4') {
      const correctText = q.choices?.[q.answer as number] ?? ''
      if (!containsValue(norm(correctText), norm(expected))) errs.push(`正答「${correctText}」に実行結果「${expected}」が値として含まれない`)
      q.choices?.forEach((c, i) => {
        if (i !== q.answer && norm(c) === norm(expected)) errs.push(`誤答の${'アイウエ'[i]}「${c}」も実行結果「${expected}」と同じ`)
      })
    } else {
      const ok = norm(String(q.answer)) === norm(expected) || (NUM.test(norm(String(q.answer))) && Number(norm(String(q.answer))) === Number(norm(expected)))
      if (!ok) errs.push(`正答「${String(q.answer)}」が実行結果「${expected}」と一致しない`)
    }
  }
  return errs
}
