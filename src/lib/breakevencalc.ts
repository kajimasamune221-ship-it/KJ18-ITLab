/**
 * 損益分岐点の計算（BreakEvenCalc 用）。
 * - 損益分岐点売上高 ＝ 固定費 ÷ (1 − 変動費率)
 * - 利益 ＝ 売上高 − 変動費 − 固定費
 * 変動費率は「売上高に対する変動費の割合」で、売上高が変わっても一定とみなす。
 * 割り算の誤差（120 ÷ (1 − 0.7) = 399.99999999999994 など）が出ないよう、
 * 変動費率を経由せず、金額どうし・百分率どうしで計算する。
 */

export const MONEY_UNITS = ['円', '千円', '万円', '百万円'] as const
export type MoneyUnit = (typeof MONEY_UNITS)[number]

/** 変動費の入れ方：金額で入れる／変動費率（%）で入れる */
export type CostMode = 'amount' | 'rate'

/** 金額の入力の上限（グラフの目盛りの文字が収まる大きさ） */
export const MAX_AMOUNT = 100_000_000
/** 変動費率（%）の入力の上限 */
export const MAX_RATE_PERCENT = 1000

export interface BreakEvenInput {
  /** 売上高（0 より大きい） */
  sales: number
  /** 固定費 */
  fixed: number
  mode: CostMode
  /** 変動費（mode が amount のとき使う） */
  variableCost: number
  /** 変動費率（%。mode が rate のとき使う） */
  ratePercent: number
}

export interface BreakEvenResult {
  sales: number
  fixed: number
  /** 変動費（金額） */
  variableCost: number
  /** 変動費率（0.6 なら 60%） */
  rate: number
  /** 1 − 変動費率（限界利益率） */
  marginRate: number
  /** 限界利益 ＝ 売上高 − 変動費 */
  contribution: number
  /** 総費用 ＝ 固定費 ＋ 変動費 */
  totalCost: number
  /** 利益（負なら損失） */
  profit: number
  /** 損益分岐点売上高。1 − 変動費率 が 0 以下なら損益分岐点は無い（null） */
  breakEven: number | null
  /** 損益分岐点比率 ＝ 損益分岐点売上高 ÷ 売上高 */
  bepRatio: number | null
  /** 安全余裕率 ＝ (売上高 − 損益分岐点売上高) ÷ 売上高 */
  safetyMargin: number | null
}

/** 浮動小数点の誤差（0.30000000000000004 など）を消す */
export function clean(n: number): number {
  if (n === 0 || !Number.isFinite(n)) return n === 0 ? 0 : n
  return Number(n.toPrecision(12))
}

/** 0 以上の数を読む。全角数字・桁区切りのカンマも受け付ける。読めなければ null */
export function parseAmount(text: string): number | null {
  const t = text.normalize('NFKC').replace(/[,\s]/g, '')
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/**
 * 利益を target にするのに必要な売上高 ＝ (固定費 ＋ 目標利益) ÷ (1 − 変動費率)。
 * target = 0 なら損益分岐点売上高。1 − 変動費率 が 0 以下なら null
 */
export function salesForProfit(i: BreakEvenInput, target: number): number | null {
  const need = i.fixed + target
  if (i.mode === 'amount') {
    const margin = i.sales - i.variableCost
    return margin > 0 ? clean((need * i.sales) / margin) : null
  }
  const marginPercent = 100 - i.ratePercent
  return marginPercent > 0 ? clean((need * 100) / marginPercent) : null
}

export function computeBreakEven(i: BreakEvenInput): BreakEvenResult {
  const S = i.sales
  const F = i.fixed
  const V = i.mode === 'amount' ? i.variableCost : (S * i.ratePercent) / 100
  const rate = i.mode === 'amount' ? V / S : i.ratePercent / 100
  const marginRate = i.mode === 'amount' ? (S - V) / S : (100 - i.ratePercent) / 100
  const bep = salesForProfit(i, 0)
  return {
    sales: S,
    fixed: F,
    variableCost: clean(V),
    rate: clean(rate),
    marginRate: clean(marginRate),
    contribution: clean(S - V),
    totalCost: clean(F + V),
    profit: clean(S - V - F),
    breakEven: bep,
    bepRatio: bep === null ? null : clean(bep / S),
    safetyMargin: bep === null ? null : clean((S - bep) / S),
  }
}

/**
 * n を小数 frac 桁までで表すと丸めが起きるか。
 * 許す誤差は相対 1e-12（clean の 12 桁より小さい）。大きな数（1億など）でも小数の丸めを見落とさない
 */
export function isRounded(n: number, frac: number): boolean {
  return Math.abs(Number(n.toFixed(frac)) - n) > 1e-12 * Math.max(1, Math.abs(n))
}

/**
 * 表示用：3桁区切り・小数は frac 桁まで・負の数は「−」。
 * 丸めたときは先頭に「約」を付ける（mark = false なら付けない）
 */
export function fmtNum(n: number, frac = 2, mark = true): string {
  if (!Number.isFinite(n)) return '—'
  const c = clean(n)
  const body = Math.abs(c).toLocaleString('ja-JP', { maximumFractionDigits: frac })
  const neg = c < 0 && body !== '0' ? '−' : ''
  return `${mark && isRounded(c, frac) ? '約' : ''}${neg}${body}`
}

/** 割合（0.6）を百分率（60%）で表す */
export function fmtPercent(r: number, frac = 2, mark = true): string {
  return `${fmtNum(r * 100, frac, mark)}%`
}

/** グラフの軸：value が入る切りのよい最大値と目盛りの間隔（目盛りは maxTicks 個以下） */
export function niceAxis(value: number, maxTicks = 5): { max: number; step: number; ticks: number[] } {
  const v = value > 0 && Number.isFinite(value) ? value : 1
  const base = 10 ** Math.floor(Math.log10(v / maxTicks))
  for (const m of [1, 2, 2.5, 5, 10, 20, 25, 50]) {
    const step = clean(m * base)
    const n = Math.max(1, Math.ceil(clean(v / step)))
    if (n <= maxTicks) {
      const ticks = Array.from({ length: n + 1 }, (_, k) => clean(k * step))
      return { max: clean(n * step), step, ticks }
    }
  }
  return { max: v, step: v, ticks: [0, v] }
}
