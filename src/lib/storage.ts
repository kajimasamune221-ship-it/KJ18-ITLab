/**
 * 保存層。localStorage への読み書きはすべてここを通す（将来のサーバ同期に備えて1か所に集約）。
 * プライベートモードや容量超過で例外が出ても画面は動き続けるよう、すべて try/catch で包む。
 */
import type { Level } from './types'

const PREFIX = 'kj18.'

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* 消せなくても致命的ではない */
  }
}

// ---- 学習レベル ----

export function getLevel(): Level {
  const v = readJSON<string>('level', 'FE')
  return v === 'IP' || v === 'AP' ? v : 'FE'
}

export function setLevel(level: Level): void {
  writeJSON('level', level)
}

// ---- 解答記録 ----

export interface AnswerRecord {
  attempts: number
  correct: number
  /** 直近の結果 */
  lastCorrect: boolean
  lastAt: number
}

export type AnswerLog = Record<string, AnswerRecord>

export function getAnswerLog(): AnswerLog {
  return readJSON<AnswerLog>('answers', {})
}

// ---- 復習キュー（間隔反復 1日→3日→7日→14日） ----

export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14]

export interface ReviewItem {
  /** REVIEW_INTERVALS_DAYS の何段目か */
  stage: number
  /** 次に出題する日時（ミリ秒） */
  due: number
}

export type ReviewQueue = Record<string, ReviewItem>

export function getReviewQueue(): ReviewQueue {
  return readJSON<ReviewQueue>('review', {})
}

const DAY = 24 * 60 * 60 * 1000

/** 1日の区切りはその日の 0 時（翌日の 0 時以降に復習対象になる） */
function startOfDay(t: number): number {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/**
 * 解答を記録し、復習キューを更新する。
 * 誤答 → 1日後に出題（段階リセット）。
 * キューにある問題に正答 → 次の段階へ。14日の段階で正答したらキューから外す。
 */
export function recordAnswer(questionId: string, correct: boolean, now = Date.now()): void {
  const log = getAnswerLog()
  const prev = log[questionId]
  log[questionId] = {
    attempts: (prev?.attempts ?? 0) + 1,
    correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
    lastCorrect: correct,
    lastAt: now,
  }
  writeJSON('answers', log)

  const queue = getReviewQueue()
  const item = queue[questionId]
  if (!correct) {
    queue[questionId] = { stage: 0, due: startOfDay(now) + REVIEW_INTERVALS_DAYS[0] * DAY }
  } else if (item) {
    const next = item.stage + 1
    if (next >= REVIEW_INTERVALS_DAYS.length) delete queue[questionId]
    else queue[questionId] = { stage: next, due: startOfDay(now) + REVIEW_INTERVALS_DAYS[next] * DAY }
  }
  writeJSON('review', queue)
}

/** 今日復習すべき問題ID */
export function dueReviewIds(now = Date.now()): string[] {
  const queue = getReviewQueue()
  return Object.entries(queue)
    .filter(([, v]) => v.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => id)
}

// ---- レッスンの既読 ----

export function getCompletedLessons(): string[] {
  return readJSON<string[]>('lessonsDone', [])
}

export function markLessonDone(lessonId: string): void {
  const done = new Set(getCompletedLessons())
  done.add(lessonId)
  writeJSON('lessonsDone', [...done])
}
