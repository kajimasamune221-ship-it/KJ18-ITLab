/**
 * 模擬試験の出題（CLAUDE.md 2章 5）。
 * L1：100問120分 ／ L2科目A：60問90分 ／ L2科目B：20問100分（アルゴリズム16問・セキュリティ4問）
 * L3 は後継試験の科目A-1 相当として 60問90分（仮。シラバス案の公表に合わせて見直す）
 */
import type { MockMode } from './storage'
import type { Question } from './types'

export interface MockModeDef {
  mode: MockMode
  label: string
  sub: string
  minutes: number
  count: number
  /** 合格の目安（正答率） */
  passRate: number
}

export const MOCK_MODES: MockModeDef[] = [
  { mode: 'IP', label: 'ITパスポート', sub: '4択 100問・120分', minutes: 120, count: 100, passRate: 0.6 },
  { mode: 'FE_A', label: '基本情報 科目A', sub: '4択 60問・90分', minutes: 90, count: 60, passRate: 0.6 },
  { mode: 'FE_B', label: '基本情報 科目B', sub: '擬似言語・セキュリティ 20問・100分', minutes: 100, count: 20, passRate: 0.6 },
  { mode: 'AP', label: '応用情報レベル', sub: '知識問題 60問・90分（科目A-1 相当・仮）', minutes: 90, count: 60, passRate: 0.6 },
]

export function modeDef(mode: MockMode): MockModeDef {
  return MOCK_MODES.find((m) => m.mode === mode)!
}

/** モードごとの出題対象 */
export function poolOf(mode: MockMode, all: Question[]): Question[] {
  // 長文の組問は模試に入れない（長文演習で扱う）。並べ替え問題は模試の解答欄で扱えないので入れない
  const single = all.filter((q) => !q.group && q.format !== 'order')
  switch (mode) {
    case 'IP':
      return single.filter((q) => q.levels.includes('IP') && q.kamoku !== 'B')
    case 'FE_A':
      return single.filter((q) => q.levels.includes('FE') && q.kamoku !== 'B')
    case 'FE_B':
      return single.filter((q) => q.kamoku === 'B')
    case 'AP':
      return single.filter((q) => q.levels.includes('AP') && q.kamoku !== 'B')
  }
}

function shuffle<T>(a: T[], rand: () => number): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

/**
 * 中分類ごとの問題数の比に合わせて抽選する（特定の分野に偏らないように）。
 * 対象が足りなければ、あるだけを出す
 */
export function drawStratified(pool: Question[], count: number, rand: () => number = Math.random): Question[] {
  if (pool.length <= count) return shuffle(pool, rand)
  const byChu = new Map<number, Question[]>()
  for (const q of pool) byChu.set(q.ref.chubunrui, [...(byChu.get(q.ref.chubunrui) ?? []), q])
  const groups = [...byChu.entries()].map(([chu, qs]) => ({ chu, qs: shuffle(qs, rand), quota: (qs.length / pool.length) * count }))
  // まず切り捨てで割り当て、余りは端数の大きい順に配る
  const picked = groups.map((g) => ({ ...g, n: Math.floor(g.quota) }))
  let rest = count - picked.reduce((s, g) => s + g.n, 0)
  for (const g of [...picked].sort((a, b) => b.quota - Math.floor(b.quota) - (a.quota - Math.floor(a.quota)))) {
    if (rest <= 0) break
    if (g.n < g.qs.length) {
      g.n++
      rest--
    }
  }
  const out = picked.flatMap((g) => g.qs.slice(0, g.n))
  // 並びは中分類順（本番と同じく分野ごとにまとまる）
  return out.sort((a, b) => a.ref.chubunrui - b.ref.chubunrui)
}

/** 科目B：アルゴリズム・プログラミング（中分類22）16問、セキュリティ（中分類23〜26）4問 */
export function drawKamokuB(pool: Question[], rand: () => number = Math.random): Question[] {
  const algo = shuffle(pool.filter((q) => q.ref.chubunrui === 22), rand)
  const sec = shuffle(pool.filter((q) => q.ref.chubunrui >= 23 && q.ref.chubunrui <= 26), rand)
  const a = algo.slice(0, 16)
  const s = sec.slice(0, 4)
  // どちらかが足りなければ、もう一方で埋める
  const fill = [...algo.slice(16), ...sec.slice(4)].slice(0, Math.max(0, 20 - a.length - s.length))
  return [...a, ...fill.filter((q) => q.ref.chubunrui === 22), ...s, ...fill.filter((q) => q.ref.chubunrui !== 22)]
}

export function buildMock(mode: MockMode, all: Question[], rand: () => number = Math.random): Question[] {
  const pool = poolOf(mode, all)
  if (mode === 'FE_B') return drawKamokuB(pool, rand)
  return drawStratified(pool, modeDef(mode).count, rand)
}
