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
  /** 擬似言語のプログラム（トレーサで1行ずつ実行できる）。call は実行する呼出し（例 "fact(4)"） */
  | { type: 'program'; code: string; call?: string; caption?: string }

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
  /** 科目（基本情報の科目A／科目B）。省略時は A。科目B は擬似言語・セキュリティの事例問題 */
  kamoku?: 'A' | 'B'
  /** 擬似言語のプログラム（科目B）。解答後にトレーサで確かめられ、npm run validate で検算する */
  program?: QuestionProgram
  /** 長文・事例の共通本文（Markdown）。同じ group の問題は同じ passage を持つ */
  passage?: string
  /** 長文読解型（L3）の組問のグループID（例 "c16-l1"） */
  group?: string
  /** 組問の題名（同じ group で同じにする） */
  groupTitle?: string
}

/**
 * 擬似言語の問題の検算情報。
 * - 空欄なし：cases をそのまま実行し、期待どおりになることを確かめる
 * - 空欄あり：code の【a】【b】… を fills[選択肢番号] で置き換えて cases を実行し、
 *   正答の選択肢だけが全ケースで期待どおりになることを確かめる
 */
export interface QuestionProgram {
  code: string
  /** 空欄の名前（code 中では【a】のように書く） */
  blanks?: string[]
  /** 選択肢ごとの空欄の中身（fills[i][k] が選択肢 i の blanks[k]） */
  fills?: string[][]
  /** 実行例。returns は戻り値（formatValue の表記：文字列は "abc"、配列は {1, 2}）、output は出力の行 */
  cases: { call?: string; returns?: string; output?: string[] }[]
}

/** 章末テスト */
export interface ChapterTest {
  id: string // "c16-test"
  chubunrui: number
  title: string
  questionIds: string[]
}

export const CHOICE_LABELS = ['ア', 'イ', 'ウ', 'エ'] as const
