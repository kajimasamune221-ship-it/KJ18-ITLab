/**
 * src/data 配下の JSON をまとめて読み込む。
 * 本体の JS から切り離して別ファイル（vite.config.ts の codeSplitting で数個にまとめる）にし、
 * 起動時に loadData() で一度だけ読み込む。どのファイルも PWA でプリキャッシュされ、機内モードでも読める。
 * 画面からは同期的に使えるよう、読み込んだ中身を下の配列・Map に詰める（main.tsx は読み込み後に描画を始める）
 */
import type { ChapterTest, Lesson, Level, Question } from './types'

const lessonLoaders = import.meta.glob<Lesson>('../data/lessons/*.json', { import: 'default' })
const questionLoaders = import.meta.glob<Question[]>('../data/questions/*.json', { import: 'default' })
const testLoaders = import.meta.glob<ChapterTest>('../data/tests/*.json', { import: 'default' })

export const LESSONS: Lesson[] = []
export const QUESTIONS: Question[] = []
export const CHAPTER_TESTS: ChapterTest[] = []

const questionMap = new Map<string, Question>()
const lessonMap = new Map<string, Lesson>()

let loading: Promise<void> | undefined

function loadAll<T>(loaders: Record<string, () => Promise<T>>): Promise<T[]> {
  return Promise.all(
    Object.keys(loaders)
      .sort()
      .map((k) => loaders[k]()),
  )
}

/** すべてのデータを読み込む（2回目以降は同じ Promise を返す） */
export function loadData(): Promise<void> {
  loading ??= Promise.all([loadAll(lessonLoaders), loadAll(questionLoaders), loadAll(testLoaders)]).then(([ls, qs, ts]) => {
    LESSONS.push(
      ...ls.sort((a, b) => a.ref.chubunrui - b.ref.chubunrui || a.ref.shobunrui - b.ref.shobunrui || a.id.localeCompare(b.id)),
    )
    QUESTIONS.push(...qs.flat())
    CHAPTER_TESTS.push(...ts)
    for (const q of QUESTIONS) questionMap.set(q.id, q)
    for (const l of LESSONS) lessonMap.set(l.id, l)
  })
  return loading
}

export function getQuestion(id: string): Question | undefined {
  return questionMap.get(id)
}

export function getQuestions(ids: string[]): Question[] {
  return ids.map((id) => questionMap.get(id)).filter((q): q is Question => !!q)
}

export function getLesson(id: string): Lesson | undefined {
  return lessonMap.get(id)
}

export function lessonsOf(chubunrui: number): Lesson[] {
  return LESSONS.filter((l) => l.ref.chubunrui === chubunrui)
}

export function chapterTestOf(chubunrui: number): ChapterTest | undefined {
  return CHAPTER_TESTS.find((t) => t.chubunrui === chubunrui)
}

/** 小分類の演習問題（レベルで絞り込み） */
export function practiceQuestions(chubunrui: number, shobunrui: number, level?: Level): Question[] {
  return QUESTIONS.filter(
    (q) => q.ref.chubunrui === chubunrui && q.ref.shobunrui === shobunrui && !q.id.includes('-t-') && !q.group && (!level || q.levels.includes(level)),
  )
}
