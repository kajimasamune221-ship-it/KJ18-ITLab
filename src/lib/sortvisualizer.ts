/**
 * 整列アルゴリズムの手順を1手ずつ記録する（SortVisualizer 用）。
 * 1手 ＝ 「2つの数を比べる」か「2つの数を入れ替える」か「位置が確定する」のどれか1つ。
 * 値はすべて異なる前提（棒を値で見分けるため）。
 */

export type SortAlgorithm = 'bubble' | 'selection' | 'insertion' | 'quick'

export const ALGORITHMS: {
  id: SortAlgorithm
  name: string
  summary: string
}[] = [
  {
    id: 'bubble',
    name: 'バブルソート',
    summary: '隣どうしを比べ、大きいほうを右へ送る。1周ごとに右端の1個が確定する',
  },
  {
    id: 'selection',
    name: '選択ソート',
    summary: '残りの中から最小値を探し、残りの左端と交換する。1周ごとに左端の1個が確定する',
  },
  {
    id: 'insertion',
    name: '挿入ソート',
    summary: '左側の整列済みの列に、次の数を1つずつ正しい位置まで入れていく',
  },
  {
    id: 'quick',
    name: 'クイックソート',
    summary: '基準（ピボット）より小さい数を左、大きい数を右に分け、分けた範囲ごとに同じことを繰り返す',
  },
]

export interface SortFrame {
  /** そのときの並び（左から） */
  arr: number[]
  /** 比べている2つの位置 */
  compare: [number, number] | null
  /** いま入れ替えた2つの位置 */
  swap: [number, number] | null
  /** 位置ごとの「確定」 */
  sorted: boolean[]
  /** クイックソートの基準（ピボット）の位置 */
  pivot: number | null
  /** 選択ソートの最小候補の位置 */
  min: number | null
  /** 下に括弧で示す範囲（挿入ソートの整列済み・クイックソートの分ける範囲） */
  range: { lo: number; hi: number; label: string } | null
  /** クイックソートで、基準と比べ終わった数のグループ（位置ごと。small＝基準より小さい、large＝大きい） */
  group: ('small' | 'large' | null)[] | null
  /** ここまでの比較回数・交換回数 */
  comparisons: number
  swaps: number
  /** この手の説明 */
  message: string
}

type Draft = Partial<Omit<SortFrame, 'arr' | 'sorted' | 'comparisons' | 'swaps' | 'message'>>

/** 手順を記録する小さな器 */
function recorder(initial: number[]) {
  const arr = [...initial]
  const sorted = arr.map(() => false)
  const frames: SortFrame[] = []
  let comparisons = 0
  let swaps = 0
  const push = (message: string, d: Draft = {}) =>
    frames.push({
      arr: [...arr],
      sorted: [...sorted],
      comparisons,
      swaps,
      message,
      compare: d.compare ?? null,
      swap: d.swap ?? null,
      pivot: d.pivot ?? null,
      min: d.min ?? null,
      range: d.range ?? null,
      group: d.group ?? null,
    })
  return {
    arr,
    sorted,
    frames,
    push,
    /** 比べる（回数を1増やして記録） */
    compare(message: string, d: Draft) {
      comparisons++
      push(message, d)
    },
    /** 入れ替える（回数を1増やして記録） */
    swap(i: number, j: number, message: string, d: Draft = {}) {
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
      swaps++
      push(message, { ...d, swap: [i, j] })
    },
    done(range: SortFrame['range'] = null) {
      sorted.fill(true)
      push(`並べ替え完了。比較 ${comparisons}回・交換 ${swaps}回`, { range })
    },
  }
}

function bubble(initial: number[]): SortFrame[] {
  const r = recorder(initial)
  const { arr, sorted } = r
  const n = arr.length
  r.push('最初の並び。左から順に隣どうしを比べ、大きいほうを右へ送っていく')
  for (let pass = 0; pass < n - 1; pass++) {
    const tag = `【${pass + 1}周目】`
    for (let j = 0; j < n - 1 - pass; j++) {
      const a = arr[j]
      const b = arr[j + 1]
      if (a > b) {
        r.compare(`${tag}${a} と ${b} を比べる：${a} > ${b} なので入れ替える`, {
          compare: [j, j + 1],
        })
        r.swap(j, j + 1, `${tag}${a} と ${b} を入れ替えた（大きい ${a} が右へ）`)
      } else {
        r.compare(`${tag}${a} と ${b} を比べる：${a} < ${b} なのでそのまま`, {
          compare: [j, j + 1],
        })
      }
    }
    const last = n - 1 - pass
    sorted[last] = true
    if (last === 1) {
      sorted[0] = true
      r.push(`${pass + 1}周目が終わった。${arr[1]} が確定し、残った左端の ${arr[0]} も確定`)
    } else {
      r.push(`${pass + 1}周目が終わった。残りの中で最大の ${arr[last]} が右端（左から${last + 1}番目）に来て確定`)
    }
  }
  r.done()
  return r.frames
}

function selection(initial: number[]): SortFrame[] {
  const r = recorder(initial)
  const { arr, sorted } = r
  const n = arr.length
  r.push('最初の並び。残りの中から最小値を探し、残りの左端と交換していく')
  for (let i = 0; i < n - 1; i++) {
    const tag = `【${i + 1}周目】`
    let min = i
    for (let j = i + 1; j < n; j++) {
      const m = arr[min]
      const b = arr[j]
      const msg =
        b < m
          ? `${tag}最小候補 ${m} と ${b} を比べる：${b} のほうが小さいので、最小候補を ${b} に変える`
          : `${tag}最小候補 ${m} と ${b} を比べる：${m} のほうが小さいので、最小候補は ${m} のまま`
      r.compare(msg, { compare: [min, j], min })
      if (b < m) min = j
    }
    sorted[i] = true
    if (min !== i) {
      const a = arr[i]
      const m = arr[min]
      r.swap(i, min, `${tag}最小の ${m} を、左から${i + 1}番目の ${a} と入れ替えて確定`)
    } else {
      r.push(`${tag}最小の ${arr[i]} はすでに左から${i + 1}番目にあるので、交換せずに確定`, { min: i })
    }
  }
  sorted[n - 1] = true
  r.done()
  return r.frames
}

function insertion(initial: number[]): SortFrame[] {
  const r = recorder(initial)
  const { arr } = r
  const n = arr.length
  const label = '整列済み'
  r.push('最初の並び。左端の1個だけなら整列済みとみなし、2番目から順に左の列へ入れていく', { range: { lo: 0, hi: 0, label } })
  for (let i = 1; i < n; i++) {
    const tag = `【${arr[i]} を入れる】`
    // 入れている途中は「整列済み＋入れる数」、位置が決まったら全体が整列済み
    const range = { lo: 0, hi: i, label: `${label}＋${arr[i]}` }
    const decided = { lo: 0, hi: i, label }
    let j = i
    while (j > 0) {
      const a = arr[j - 1]
      const b = arr[j]
      if (a > b) {
        r.compare(`${tag}${a} と ${b} を比べる：${a} > ${b} なので入れ替える`, {
          compare: [j - 1, j],
          range,
        })
        r.swap(j - 1, j, `${tag}${a} と ${b} を入れ替えた${j - 1 === 0 ? '。左端まで来たので位置が決まった' : ''}`, {
          range: j - 1 === 0 ? decided : range,
        })
        j--
      } else {
        r.compare(`${tag}${a} と ${b} を比べる：${a} < ${b} なので、${b} の位置が決まった`, { compare: [j - 1, j], range: decided })
        break
      }
    }
  }
  r.done()
  return r.frames
}

/** クイックソート：範囲の右端を基準（ピボット）にして分ける（ロムートの分割） */
function quick(initial: number[]): SortFrame[] {
  const r = recorder(initial)
  const { arr, sorted } = r
  const label = '分ける範囲'
  r.push('最初の並び。範囲の右端の数を基準（ピボット）にして、小さい数を左、大きい数を右に分けていく', { range: { lo: 0, hi: arr.length - 1, label } })
  const stack: [number, number][] = [[0, arr.length - 1]]
  /** 位置 lo〜small-1 は基準より小さい数、small〜large-1 は大きい数（skip の位置は除く） */
  const groups = (lo: number, small: number, large: number, skip = -1) =>
    arr.map((_, k) => (k === skip ? null : k >= lo && k < small ? 'small' : k >= small && k < large ? 'large' : null))
  while (stack.length > 0) {
    const [lo, hi] = stack.pop()!
    if (lo > hi) continue
    const range = { lo, hi, label }
    if (lo === hi) {
      sorted[lo] = true
      r.push(`範囲が ${arr[lo]} の1個だけなので、そのまま確定`, { range })
      continue
    }
    const p = arr[hi]
    r.push(`左から${lo + 1}〜${hi + 1}番目の${hi - lo + 1}個を分ける。右端の ${p} を基準にする`, { pivot: hi, range })
    let i = lo
    for (let j = lo; j < hi; j++) {
      const a = arr[j]
      if (a < p) {
        // 左から lo〜i-1 番目には、基準より小さい数が集まっている
        const b = arr[i]
        const where = i === j ? `すでに左から${i + 1}番目にあるのでそのまま` : `左から${i + 1}番目の ${b} と入れ替える`
        r.compare(`基準 ${p} と ${a} を比べる：${a} < ${p} なので小さいグループ。${where}`, { compare: [j, hi], pivot: hi, range, group: groups(lo, i, j) })
        if (i !== j) r.swap(i, j, `${a} と ${b} を入れ替えた（小さい ${a} を左に寄せた）`, { pivot: hi, range, group: groups(lo, i + 1, j + 1) })
        i++
      } else {
        r.compare(`基準 ${p} と ${a} を比べる：${a} > ${p} なので大きいグループ。そのまま`, { compare: [j, hi], pivot: hi, range, group: groups(lo, i, j) })
      }
    }
    sorted[i] = true
    if (i !== hi) {
      const b = arr[i]
      const side = i === lo ? `${p} の右はすべて ${p} より大きい数` : `${p} の左は小さい数、右は大きい数`
      r.swap(i, hi, `基準 ${p} を左から${i + 1}番目の ${b} と入れ替えて確定。${side}に分かれた`, { pivot: i, range, group: groups(lo, i, hi + 1, i) })
    } else {
      r.push(`基準 ${p} より大きい数が無いので、${p} はこのまま確定`, { pivot: i, range, group: groups(lo, hi, hi) })
    }
    // 右の範囲を先に積み、左の範囲から片付ける
    stack.push([i + 1, hi], [lo, i - 1])
  }
  r.done()
  return r.frames
}

/** アルゴリズムの全手順（最初の並び〜完了）。frames[0] は最初の並び */
export function sortFrames(algorithm: SortAlgorithm, initial: number[]): SortFrame[] {
  if (new Set(initial).size !== initial.length) throw new Error('値はすべて異なる数にする')
  switch (algorithm) {
    case 'bubble':
      return bubble(initial)
    case 'selection':
      return selection(initial)
    case 'insertion':
      return insertion(initial)
    case 'quick':
      return quick(initial)
  }
}

export type Preset = 'random' | 'nearly' | 'reversed'

export const PRESETS: { id: Preset; name: string }[] = [
  { id: 'random', name: 'ばらばら' },
  { id: 'nearly', name: 'ほぼ整列済み' },
  { id: 'reversed', name: '逆順' },
]

/** 最初の並び（既定） */
export const DEFAULT_VALUES = [5, 2, 8, 1, 9, 3, 7, 4]

/** 1〜9 から異なる8個を選んだ並び。rand は 0 以上 1 未満を返す関数 */
export function makeValues(preset: Preset, rand: () => number = Math.random, n = 8): number[] {
  const pool = Array.from({ length: 9 }, (_, k) => k + 1)
  // 1〜9 から1つ外して8個にする
  pool.splice(Math.floor(rand() * pool.length), 1)
  const asc = pool.slice(0, n)
  if (preset === 'reversed') return [...asc].reverse()
  if (preset === 'nearly') {
    // 整列済みの並びの、隣どうし1か所だけを入れ替える
    const k = Math.floor(rand() * (n - 1))
    const a = [...asc]
    ;[a[k], a[k + 1]] = [a[k + 1], a[k]]
    return a
  }
  // ばらばら：フィッシャー–イェーツでシャッフル（整列済み・逆順・ほぼ整列済みになったらやり直す）
  for (let tries = 0; tries < 50; tries++) {
    const a = [...asc]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    if (inversions(a) >= 6 && inversions(a) <= (n * (n - 1)) / 2 - 6) return a
  }
  return [...DEFAULT_VALUES]
}

/** 転倒数（左にあるのに大きい組の数）。隣どうしの交換で整列するときの交換回数に等しい */
export function inversions(a: number[]): number {
  let c = 0
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) c++
  return c
}
