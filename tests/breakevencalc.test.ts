import { describe, expect, it } from 'vitest'
import {
  computeBreakEven,
  fmtNum,
  fmtPercent,
  isRounded,
  niceAxis,
  parseAmount,
  salesForProfit,
  type BreakEvenInput,
} from '../src/lib/breakevencalc'

const amount = (sales: number, variableCost: number, fixed: number): BreakEvenInput => ({ sales, fixed, mode: 'amount', variableCost, ratePercent: 0 })
const rate = (sales: number, ratePercent: number, fixed: number): BreakEvenInput => ({ sales, fixed, mode: 'rate', variableCost: 0, ratePercent })

describe('損益分岐点', () => {
  it('売上高1,000・変動費600・固定費200 → 変動費率0.6、損益分岐点500、利益200', () => {
    const r = computeBreakEven(amount(1000, 600, 200))
    expect(r.rate).toBe(0.6)
    expect(r.marginRate).toBe(0.4)
    expect(r.contribution).toBe(400)
    expect(r.totalCost).toBe(800)
    expect(r.breakEven).toBe(500)
    expect(r.profit).toBe(200)
    expect(r.bepRatio).toBe(0.5)
    expect(r.safetyMargin).toBe(0.5)
  })

  it('変動費率で入れても同じ結果になる', () => {
    const r = computeBreakEven(rate(1000, 60, 200))
    expect(r.variableCost).toBe(600)
    expect(r.breakEven).toBe(500)
    expect(r.profit).toBe(200)
  })

  it('割り算の誤差が出ない（120 ÷ (1 − 0.7) は 400 ちょうど）', () => {
    expect(computeBreakEven(rate(800, 70, 120)).breakEven).toBe(400)
    expect(computeBreakEven(amount(1000, 700, 120)).breakEven).toBe(400)
    expect(computeBreakEven(rate(800, 70, 150)).profit).toBe(90)
  })

  it('赤字：売上高300・変動費180・固定費160 → 損益分岐点400、利益−40', () => {
    const r = computeBreakEven(amount(300, 180, 160))
    expect(r.breakEven).toBe(400)
    expect(r.profit).toBe(-40)
    expect(r.safetyMargin).toBeCloseTo(-1 / 3)
  })

  it('割り切れない：固定費250・変動費率40% → 約416.67', () => {
    const r = computeBreakEven(rate(600, 40, 250))
    expect(r.breakEven).toBeCloseTo(416.6667, 3)
    expect(r.profit).toBe(110)
    expect(fmtNum(r.breakEven!)).toBe('約416.67')
  })

  it('変動費率が100%以上なら損益分岐点は無い', () => {
    expect(computeBreakEven(rate(500, 100, 100)).breakEven).toBeNull()
    expect(computeBreakEven(amount(500, 600, 100)).breakEven).toBeNull()
    expect(computeBreakEven(amount(500, 600, 100)).profit).toBe(-200)
  })

  it('固定費が0なら損益分岐点は0', () => {
    expect(computeBreakEven(amount(1000, 600, 0)).breakEven).toBe(0)
  })

  it('目標利益を出すのに必要な売上高 ＝ (固定費 ＋ 目標利益) ÷ (1 − 変動費率)', () => {
    expect(salesForProfit(amount(1000, 600, 200), 300)).toBe(1250)
    expect(salesForProfit(rate(1000, 70, 120), 30)).toBe(500)
    expect(salesForProfit(rate(1000, 120, 120), 30)).toBeNull()
  })
})

describe('入力の読み取りと表示', () => {
  it('全角数字・カンマを読める。負の数や文字は読めない', () => {
    expect(parseAmount('1,000')).toBe(1000)
    expect(parseAmount('１２００')).toBe(1200)
    expect(parseAmount(' 12.5 ')).toBe(12.5)
    expect(parseAmount('')).toBeNull()
    expect(parseAmount('-5')).toBeNull()
    expect(parseAmount('abc')).toBeNull()
  })

  it('3桁区切り・負の数・丸めの「約」', () => {
    expect(fmtNum(1234567)).toBe('1,234,567')
    expect(fmtNum(-40)).toBe('−40')
    expect(fmtNum(2 / 3, 4)).toBe('約0.6667')
    expect(fmtNum(2 / 3, 4, false)).toBe('0.6667')
    expect(fmtNum(0.1 + 0.2)).toBe('0.3')
    expect(fmtPercent(0.6)).toBe('60%')
    expect(fmtPercent(0.07)).toBe('7%')
    expect(isRounded(0.6, 4)).toBe(false)
    expect(isRounded(576.55, 2)).toBe(false)
  })

  it('大きな数でも小数の丸めに「約」が付く', () => {
    // 99,999,999 ÷ 0.995 = 100,502,511.5577…
    const r = computeBreakEven(rate(100_000_000, 0.5, 99_999_999))
    expect(fmtNum(r.breakEven!)).toBe('約100,502,511.56')
    expect(fmtNum(100_000_000)).toBe('100,000,000')
    expect(fmtNum(12.345, 6)).toBe('12.345')
    expect(fmtNum(0.12345, 4)).toBe('約0.1235')
  })

  it('グラフの軸は切りのよい数で、目盛りは5個以下', () => {
    expect(niceAxis(1200)).toEqual({ max: 1250, step: 250, ticks: [0, 250, 500, 750, 1000, 1250] })
    expect(niceAxis(600).max).toBe(600)
    expect(niceAxis(0.5).max).toBeGreaterThanOrEqual(0.5)
    for (const v of [1, 7, 33, 480, 999, 12345, 98765432]) {
      const a = niceAxis(v)
      expect(a.max).toBeGreaterThanOrEqual(v)
      expect(a.ticks.length - 1).toBeLessThanOrEqual(5)
    }
  })
})
