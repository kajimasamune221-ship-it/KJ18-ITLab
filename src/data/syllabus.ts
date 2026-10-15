import type { Level } from '../lib/types'

/**
 * 準拠するシラバス（いずれも IPA の「案」。改訂されたらここを更新し、
 * 各問題・レッスンの ref.syllabusVersion と照らして差分を確認する）
 * https://www.ipa.go.jp/shiken/syllabus/henkou/2026/20260630.html
 */
export const SYLLABUS_VERSIONS = {
  FE: { id: 'FE-0.1', name: '基本情報技術者試験 シラバス案 Ver.0.1', date: '2026-09-30' },
  IP: { id: 'IP-0.1', name: 'ITパスポート試験 シラバス案 Ver.0.1', date: '2026-08-31' },
  A1: { id: 'A1-0.1', name: 'PDS・支援士 科目A-1（共通知識）シラバス案 Ver.0.1', date: '2026-09-30' },
  PDS: { id: 'PDS-0.2', name: 'プロフェッショナルデジタルスキル（システム）試験 シラバス案 Ver.0.2', date: '2026-07-31' },
} as const

export const KNOWN_SYLLABUS_IDS: string[] = Object.values(SYLLABUS_VERSIONS).map((v) => v.id)

export interface Shobunrui {
  no: number
  name: string
}

export interface Chubunrui {
  no: number
  name: string
  daibunrui: number // 0 = 未確認
  levels: Level[]
  shobunrui: Shobunrui[]
}

export interface Daibunrui {
  no: number
  name: string
}

/*
 * 【要確認】この環境からは IPA のシラバス案 PDF を取得できなかったため、
 * 中分類の番号と名称は CLAUDE.md に書かれたもの、
 * 中分類16 の小分類は CLAUDE.md の表（1 ネットワーク方式／2 データ通信と制御／3 通信プロトコル）と
 * 現行 FE シラバス（Ver.9）の構成（4 ネットワーク管理／5 ネットワーク応用）をもとに仮置きしている。
 * 大分類の名称も未確認のため番号表記にしている。PDF で確認して修正すること。
 */
export const DAIBUNRUI: Daibunrui[] = [
  { no: 4, name: '大分類4' },
  // 0 は「大分類の番号を未確認」の仮置き（シラバス確認後に正しい番号へ移す）
  { no: 0, name: '大分類（確認中）' },
]

export const CHUBUNRUI: Chubunrui[] = [
  { no: 14, name: 'システムの種類・構成', daibunrui: 0, levels: ['IP', 'FE', 'AP'], shobunrui: [] },
  { no: 15, name: 'クラウド', daibunrui: 0, levels: ['IP', 'FE', 'AP'], shobunrui: [] },
  {
    no: 16,
    name: 'ネットワーク',
    daibunrui: 4,
    levels: ['IP', 'FE', 'AP'],
    shobunrui: [
      { no: 1, name: 'ネットワーク方式' },
      { no: 2, name: 'データ通信と制御' },
      { no: 3, name: '通信プロトコル' },
      { no: 4, name: 'ネットワーク管理' },
      { no: 5, name: 'ネットワーク応用' },
    ],
  },
  { no: 17, name: 'データベース', daibunrui: 0, levels: ['IP', 'FE', 'AP'], shobunrui: [] },
  { no: 18, name: 'AI技術', daibunrui: 0, levels: ['IP', 'FE', 'AP'], shobunrui: [] },
  { no: 19, name: '情報デザイン', daibunrui: 0, levels: ['IP', 'FE', 'AP'], shobunrui: [] },
  { no: 22, name: 'アルゴリズム・プログラミング', daibunrui: 0, levels: ['IP', 'FE', 'AP'], shobunrui: [] },
  { no: 23, name: 'セキュリティ（23〜26）', daibunrui: 0, levels: ['IP', 'FE', 'AP'], shobunrui: [] },
]

export function findChubunrui(no: number): Chubunrui | undefined {
  return CHUBUNRUI.find((c) => c.no === no)
}
