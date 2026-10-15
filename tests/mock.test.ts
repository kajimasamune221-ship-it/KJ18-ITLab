import { describe, expect, it } from 'vitest'
import { buildMock, drawStratified, poolOf } from '../src/lib/mock'
import type { Question } from '../src/lib/types'

function q(id: string, chu: number, levels: Question['levels'], extra: Partial<Question> = {}): Question {
  return {
    id,
    levels,
    ref: { daibunrui: 4, chubunrui: chu, shobunrui: 1, syllabusVersion: 'FE-0.1' },
    format: 'choice4',
    stem: '',
    choices: ['a', 'b', 'c', 'd'],
    answer: 0,
    explanation: '',
    difficulty: 1,
    source: 'original',
    ...extra,
  }
}

// 決まった乱数（再現できるように）
function seeded(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
}

describe('模擬試験の抽選', () => {
  const pool = [
    ...Array.from({ length: 60 }, (_, i) => q(`a${i}`, 16, ['FE'])),
    ...Array.from({ length: 30 }, (_, i) => q(`b${i}`, 17, ['FE'])),
    ...Array.from({ length: 10 }, (_, i) => q(`c${i}`, 23, ['FE'])),
  ]
  it('中分類の比率どおりに抜き出す（60:30:10 → 30問なら 18:9:3）', () => {
    const r = drawStratified(pool, 30, seeded(1))
    expect(r).toHaveLength(30)
    expect(new Set(r.map((x) => x.id)).size).toBe(30)
    const count = (c: number) => r.filter((x) => x.ref.chubunrui === c).length
    expect([count(16), count(17), count(23)]).toEqual([18, 9, 3])
  })
  it('端数があっても指定数ちょうど', () => {
    expect(drawStratified(pool, 7, seeded(2))).toHaveLength(7)
  })
  it('足りなければあるだけ', () => {
    expect(drawStratified(pool.slice(0, 5), 60, seeded(3))).toHaveLength(5)
  })
  it('対象：IP は levels に IP、科目B は除く。組問は模試に入れない', () => {
    const all = [q('x1', 16, ['IP']), q('x2', 16, ['FE']), q('x3', 22, ['FE'], { kamoku: 'B' }), q('x4', 16, ['IP'], { group: 'g', passage: 'p' })]
    expect(poolOf('IP', all).map((x) => x.id)).toEqual(['x1'])
    expect(poolOf('FE_A', all).map((x) => x.id)).toEqual(['x2'])
    expect(poolOf('FE_B', all).map((x) => x.id)).toEqual(['x3'])
  })
  it('科目B は アルゴリズム16問・セキュリティ4問', () => {
    const all = [
      ...Array.from({ length: 30 }, (_, i) => q(`p${i}`, 22, ['FE'], { kamoku: 'B' })),
      ...Array.from({ length: 10 }, (_, i) => q(`s${i}`, 25, ['FE'], { kamoku: 'B' })),
    ]
    const r = buildMock('FE_B', all, seeded(4))
    expect(r).toHaveLength(20)
    expect(r.filter((x) => x.ref.chubunrui === 22)).toHaveLength(16)
    expect(r.slice(16).every((x) => x.ref.chubunrui === 25)).toBe(true)
  })
})
