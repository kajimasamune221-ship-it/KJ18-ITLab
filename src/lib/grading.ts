import type { Question } from './types'

/**
 * 入力の正規化：全角英数字→半角、マイナス記号のゆれをそろえる、空白をまとめる、
 * 桁区切りのカンマ（1,024）を取り除く、値の区切り（カンマ・読点・空白）を1つの空白にそろえる、小文字化
 */
export function normalizeAnswer(s: string): string {
  return s
    .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[−‐–—]/g, '-')
    .replace(/　/g, ' ')
    .trim()
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/\s*[,、]\s*|\s+/g, ' ')
    .toLowerCase()
}

const NUM = /^-?\d+(\.\d+)?$/

/** 値1つの比較。数として読めるもの（"1.50" と "1.5"）は数で比べる */
function sameToken(a: string, b: string): boolean {
  if (NUM.test(a) && NUM.test(b)) return Number(a) === Number(b)
  return a === b
}

export type Response = number | string | number[]

/** 解答の正誤 */
export function isCorrect(q: Question, response: Response): boolean {
  const a = q.answer
  if (Array.isArray(a)) return Array.isArray(response) && response.length === a.length && response.every((v, i) => v === a[i])
  if (typeof a === 'number' && q.format === 'choice4') return response === a
  if (Array.isArray(response)) return false
  const x = normalizeAnswer(String(response))
  const y = normalizeAnswer(String(a))
  if (x === '') return false
  // 複数の値（"2 4 6" など）は、値ごとに比べる
  const xs = x.split(' ')
  const ys = y.split(' ')
  return xs.length === ys.length && xs.every((t, i) => sameToken(t, ys[i]))
}
