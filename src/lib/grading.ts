import type { Question } from './types'

/** 入力の正規化：全角英数字→半角、空白・桁区切りのカンマを除く、小文字化 */
export function normalizeAnswer(s: string): string {
  return s
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[\s,]/g, '')
    .toLowerCase()
}

export type Response = number | string | number[]

/** 解答の正誤。数値として読めるものは数値で比べる（"1.50" と "1.5" を同じとみなす） */
export function isCorrect(q: Question, response: Response): boolean {
  const a = q.answer
  if (Array.isArray(a)) return Array.isArray(response) && response.length === a.length && response.every((v, i) => v === a[i])
  if (typeof a === 'number' && q.format === 'choice4') return response === a
  if (Array.isArray(response)) return false
  const x = normalizeAnswer(String(response))
  const y = normalizeAnswer(String(a))
  if (x === '') return false
  const nx = Number(x)
  const ny = Number(y)
  if (!Number.isNaN(nx) && !Number.isNaN(ny)) return nx === ny
  return x === y
}
