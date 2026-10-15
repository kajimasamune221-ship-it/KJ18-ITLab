import { describe, expect, it } from 'vitest'
import { ALGORITHMS, DEFAULT_VALUES, inversions, makeValues, PRESETS, sortFrames, type SortAlgorithm } from '../src/lib/sortvisualizer'

const ALL: SortAlgorithm[] = ['bubble', 'selection', 'insertion', 'quick']
const asc = (a: number[]) => [...a].sort((x, y) => x - y)

/** 決まった乱数列（テストを毎回同じにする） */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return s / 2147483648
  }
}

/** 比較回数の参考実装（ロムート分割・右端を基準） */
function quickComparisons(input: number[]): number {
  const a = [...input]
  let c = 0
  const rec = (lo: number, hi: number) => {
    if (lo >= hi) return
    const p = a[hi]
    let i = lo
    for (let j = lo; j < hi; j++) {
      c++
      if (a[j] < p) {
        ;[a[i], a[j]] = [a[j], a[i]]
        i++
      }
    }
    ;[a[i], a[hi]] = [a[hi], a[i]]
    rec(lo, i - 1)
    rec(i + 1, hi)
  }
  rec(0, a.length - 1)
  return c
}

const inputs = [DEFAULT_VALUES, [1, 2, 3, 4, 5, 6, 7, 8], [9, 8, 7, 6, 5, 4, 3, 2], [2, 1, 3, 4, 5, 6, 7, 9], [3, 7, 1, 9, 5, 2, 8, 4]]

describe('整列の手順', () => {
  it('アルゴリズムは4種類で名前がある', () => {
    expect(ALGORITHMS.map((a) => a.id)).toEqual(ALL)
    expect(ALGORITHMS.map((a) => a.name)).toEqual(['バブルソート', '選択ソート', '挿入ソート', 'クイックソート'])
  })

  for (const alg of ALL) {
    for (const input of inputs) {
      it(`${alg} ${input.join(',')}：最初の並びから始まり、昇順で終わる`, () => {
        const f = sortFrames(alg, input)
        expect(f[0].arr).toEqual(input)
        expect(f[0].comparisons).toBe(0)
        expect(f[0].swaps).toBe(0)
        const last = f[f.length - 1]
        expect(last.arr).toEqual(asc(input))
        expect(last.sorted.every(Boolean)).toBe(true)
        expect(last.message).toContain('並べ替え完了')
      })

      it(`${alg} ${input.join(',')}：1手で変わるのは比較1回か交換1回まで`, () => {
        const f = sortFrames(alg, input)
        for (let k = 1; k < f.length; k++) {
          const a = f[k - 1]
          const b = f[k]
          const dc = b.comparisons - a.comparisons
          const ds = b.swaps - a.swaps
          expect(dc + ds).toBeLessThanOrEqual(1)
          if (dc === 1) expect(b.compare).not.toBeNull()
          if (ds === 1) {
            // 2か所だけ入れ替わっている
            expect(b.swap).not.toBeNull()
            const [i, j] = b.swap!
            const expected = [...a.arr]
            ;[expected[i], expected[j]] = [expected[j], expected[i]]
            expect(b.arr).toEqual(expected)
          } else {
            expect(b.arr).toEqual(a.arr)
          }
          // 一度確定したら確定のまま。確定した位置の値は最終の位置と同じ
          a.sorted.forEach((s, i) => s && expect(b.sorted[i]).toBe(true))
          b.sorted.forEach((s, i) => s && expect(b.arr[i]).toBe(asc(input)[i]))
          expect(b.message.length).toBeGreaterThan(0)
        }
      })
    }
  }

  it('バブルソート・選択ソートの比較回数は並びによらず n(n−1)/2 ＝ 28回', () => {
    for (const input of inputs) {
      expect(sortFrames('bubble', input).at(-1)!.comparisons).toBe(28)
      expect(sortFrames('selection', input).at(-1)!.comparisons).toBe(28)
    }
  })

  it('バブルソート・挿入ソートの交換回数は転倒数に等しい', () => {
    for (const input of inputs) {
      expect(sortFrames('bubble', input).at(-1)!.swaps).toBe(inversions(input))
      expect(sortFrames('insertion', input).at(-1)!.swaps).toBe(inversions(input))
    }
  })

  it('挿入ソートの比較回数：整列済みなら 7回、逆順なら 28回', () => {
    expect(sortFrames('insertion', [1, 2, 3, 4, 5, 6, 7, 8]).at(-1)!.comparisons).toBe(7)
    expect(sortFrames('insertion', [9, 8, 7, 6, 5, 4, 3, 2]).at(-1)!.comparisons).toBe(28)
  })

  it('選択ソートの交換回数は 7回以下（整列済みなら 0回）', () => {
    expect(sortFrames('selection', [1, 2, 3, 4, 5, 6, 7, 8]).at(-1)!.swaps).toBe(0)
    for (const input of inputs) expect(sortFrames('selection', input).at(-1)!.swaps).toBeLessThanOrEqual(7)
  })

  it('クイックソートの比較回数は参考実装と一致し、整列済みでは最悪の 28回', () => {
    for (const input of inputs) expect(sortFrames('quick', input).at(-1)!.comparisons).toBe(quickComparisons(input))
    expect(sortFrames('quick', [1, 2, 3, 4, 5, 6, 7, 8]).at(-1)!.comparisons).toBe(28)
  })

  it('既定の並び 5,2,8,1,9,3,7,4 の回数', () => {
    const r = (alg: SortAlgorithm) => {
      const l = sortFrames(alg, DEFAULT_VALUES).at(-1)!
      return [l.comparisons, l.swaps]
    }
    expect(inversions(DEFAULT_VALUES)).toBe(13)
    expect(r('bubble')).toEqual([28, 13])
    expect(r('insertion')).toEqual([13 + 7 - 2, 13]) // 交換13回＋各回の「止まる比較」7回。左端まで行った 2 と 1 は止まる比較が無い
    expect(r('quick')[0]).toBe(quickComparisons(DEFAULT_VALUES))
  })

  it('比較中の2本・基準・最小候補は並びの中の位置を指す', () => {
    for (const alg of ALL) {
      for (const f of sortFrames(alg, DEFAULT_VALUES)) {
        for (const p of [...(f.compare ?? []), ...(f.swap ?? []), f.pivot, f.min]) {
          if (p === null) continue
          expect(p).toBeGreaterThanOrEqual(0)
          expect(p).toBeLessThan(8)
        }
        if (f.range) expect(f.range.lo).toBeLessThanOrEqual(f.range.hi)
      }
    }
  })

  it('クイックソートの比較は必ず基準との比較', () => {
    for (const f of sortFrames('quick', DEFAULT_VALUES)) if (f.compare) expect(f.compare[1]).toBe(f.pivot)
  })

  it('クイックソートの「小」「大」のグループは基準との大小に合っている', () => {
    for (const input of inputs) {
      for (const f of sortFrames('quick', input)) {
        if (!f.group) continue
        expect(f.pivot).not.toBeNull()
        const p = f.arr[f.pivot!]
        f.group.forEach((g, k) => {
          if (g === 'small') expect(f.arr[k]).toBeLessThan(p)
          if (g === 'large') expect(f.arr[k]).toBeGreaterThan(p)
          if (g) expect(k >= f.range!.lo && k <= f.range!.hi).toBe(true)
        })
      }
    }
  })

  it('挿入ソートの括弧：入れている途中は「整列済み＋入れる数」、決まったら「整列済み」', () => {
    const f = sortFrames('insertion', DEFAULT_VALUES)
    expect(f[1].range).toEqual({ lo: 0, hi: 1, label: '整列済み＋2' })
    for (const x of f) {
      if (x.range?.label === '整列済み') {
        const part = x.arr.slice(x.range.lo, x.range.hi + 1)
        expect(part).toEqual(asc(part))
      }
    }
  })

  it('同じ値があるとエラー', () => {
    expect(() => sortFrames('bubble', [1, 1, 2])).toThrow()
  })
})

describe('最初の並びを作る', () => {
  it('どの並びも 1〜9 の異なる8個', () => {
    const rand = seeded(7)
    for (const p of PRESETS) {
      for (let k = 0; k < 30; k++) {
        const v = makeValues(p.id, rand)
        expect(v).toHaveLength(8)
        expect(new Set(v).size).toBe(8)
        v.forEach((x) => expect(x >= 1 && x <= 9).toBe(true))
      }
    }
  })
  it('逆順は降順、ほぼ整列済みは転倒数1、ばらばらは整列済み・逆順に近くない', () => {
    const rand = seeded(42)
    for (let k = 0; k < 30; k++) {
      const r = makeValues('reversed', rand)
      expect(r).toEqual([...asc(r)].reverse())
      expect(inversions(makeValues('nearly', rand))).toBe(1)
      const b = makeValues('random', rand)
      expect(inversions(b)).toBeGreaterThanOrEqual(6)
      expect(inversions(b)).toBeLessThanOrEqual(22)
    }
  })
})
