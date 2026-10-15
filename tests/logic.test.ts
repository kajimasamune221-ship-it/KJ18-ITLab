import { describe, expect, it } from 'vitest'
import { GATE_KINDS, deMorganRows, gate, truthTable } from '../src/lib/logic'

describe('論理ゲート', () => {
  it('真理値表（行の順は A,B = 00, 01, 10, 11）', () => {
    const t = truthTable()
    expect(t.map((r) => `${r.a}${r.b}`)).toEqual(['00', '01', '10', '11'])
    const col = (k: (typeof GATE_KINDS)[number]) => t.map((r) => r.out[k]).join('')
    expect(col('AND')).toBe('0001')
    expect(col('OR')).toBe('0111')
    expect(col('NOT')).toBe('1100')
    expect(col('XOR')).toBe('0110')
    expect(col('NAND')).toBe('1110')
    expect(col('NOR')).toBe('1000')
  })
  it('NAND・NOR は AND・OR の反転', () => {
    for (const r of truthTable()) {
      expect(r.out.NAND).toBe(1 - r.out.AND)
      expect(r.out.NOR).toBe(1 - r.out.OR)
    }
  })
  it('NOT は A だけを見る', () => {
    expect(gate('NOT', 0, 1)).toBe(1)
    expect(gate('NOT', 1, 0)).toBe(0)
  })
})

describe('ド・モルガンの法則', () => {
  it('第1法則 not(A and B) = (not A) or (not B) は全組合せで成り立つ', () => {
    const rows = deMorganRows(1)
    expect(rows.every((r) => r.equal)).toBe(true)
    expect(rows.map((r) => r.left).join('')).toBe('1110')
  })
  it('第2法則 not(A or B) = (not A) and (not B) は全組合せで成り立つ', () => {
    const rows = deMorganRows(2)
    expect(rows.every((r) => r.equal)).toBe(true)
    expect(rows.map((r) => r.left).join('')).toBe('1000')
  })
  it('and／or を入れ替え忘れると 2 通りで不一致になる', () => {
    const w1 = deMorganRows(1, true)
    expect(w1.filter((r) => !r.equal).map((r) => `${r.a}${r.b}`)).toEqual(['01', '10'])
    expect(w1.map((r) => r.right).join('')).toBe('1000')
    const w2 = deMorganRows(2, true)
    expect(w2.filter((r) => !r.equal).map((r) => `${r.a}${r.b}`)).toEqual(['01', '10'])
    expect(w2.map((r) => r.right).join('')).toBe('1110')
  })
})
