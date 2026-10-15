/**
 * KJ18-ITLab のデータ型（CLAUDE.md 3章）。
 * コンテンツはすべて src/data 配下の JSON で持ち、この型に合わせる。
 */

/** 試験レベル。IP＝ITパスポート、FE＝基本情報、AP＝応用情報レベル（後継試験の科目A-1） */
export type Level = 'IP' | 'FE' | 'AP'

export const LEVELS: Level[] = ['IP', 'FE', 'AP']

export const LEVEL_LABEL: Record<Level, string> = {
  IP: 'ITパスポート',
  FE: '基本情報',
  AP: '応用情報',
}

/** シラバス参照 */
export interface SyllabusRef {
  daibunrui: number // 大分類 1〜7
  chubunrui: number // 中分類 1〜30
  shobunrui: number // 小分類
  syllabusVersion: string // 例 "FE-0.1"
}

/** レッスン（小分類単位） */
export interface Lesson {
  id: string // "c16-s1" = 中分類16 小分類1
  title: string
  levels: Level[]
  ref: SyllabusRef
  blocks: Block[]
  quizIds: string[] // 小テストの問題ID（5問）
}

export type Block =
  | { type: 'text'; md: string }
  | { type: 'figure'; component: string; caption: string }
  | { type: 'animation'; component: string; caption: string; steps: string[] }
  | { type: 'term'; term: string; reading?: string; en?: string; desc: string; new?: boolean }
  | { type: 'check'; questionId: string }

export type QuestionFormat = 'choice4' | 'calc' | 'trace' | 'order' | 'fill'

/** 問題 */
export interface Question {
  id: string
  levels: Level[]
  ref: SyllabusRef
  format: QuestionFormat
  stem: string // 問題文（Markdown 可）
  figure?: string // 図のコンポーネント名
  choices?: string[] // ア〜エ
  answer: number | string | number[]
  explanation: string
  choiceNotes?: string[] // choice4 は必須
  difficulty: 1 | 2 | 3
  source: 'original' | { ipa: string }
  /** 新制度で新しく追加された用語を扱う問題 */
  new?: boolean
}

/** 章末テスト */
export interface ChapterTest {
  id: string // "c16-test"
  chubunrui: number
  title: string
  questionIds: string[]
}

export const CHOICE_LABELS = ['ア', 'イ', 'ウ', 'エ'] as const
