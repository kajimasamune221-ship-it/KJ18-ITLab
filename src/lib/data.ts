/**
 * src/data 配下の JSON をまとめて読み込む（ビルド時にバンドルされ、PWA でプリキャッシュされる）
 */
import type { ChapterTest, Lesson, Level, Question } from './types'

const lessonModules = import.meta.glob<Lesson>('../data/lessons/*.json', { eager: true, import: 'default' })
const questionModules = import.meta.glob<Question[]>('../data/questions/*.json', { eager: true, import: 'default' })
const testModules = import.meta.glob<ChapterTest>('../data/tests/*.json', { eager: true, import: 'default' })

export const LESSONS: Lesson[] = Object.values(lessonModules).sort(
  (a, b) => a.ref.chubunrui - b.ref.chubunrui || a.ref.shobunrui - b.ref.shobunrui || a.id.localeCompare(b.id),
)

export const QUESTIONS: Question[] = Object.values(questionModules).flat()

export const CHAPTER_TESTS: ChapterTest[] = Object.values(testModules)

const questionMap = new Map(QUESTIONS.map((q) => [q.id, q]))
const lessonMap = new Map(LESSONS.map((l) => [l.id, l]))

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
