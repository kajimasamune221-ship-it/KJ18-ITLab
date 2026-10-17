import { Link } from 'react-router-dom'
import { CheckCircle2, ChevronDown, ClipboardCheck } from 'lucide-react'
import { CHUBUNRUI, DAIBUNRUI, type Chubunrui } from '../data/syllabus'
import { chapterTestOf, lessonsOf } from '../lib/data'
import { getCompletedLessons } from '../lib/storage'
import LevelBadges from '../components/LevelBadges'
import { useLevel } from '../lib/useLevel'
import { LEVELS, LEVEL_LABEL, type Level } from '../lib/types'

/**
 * 章一覧：大分類 → 中分類 → 小分類（レッスン）のツリー。
 * 選択中の目標レベルの出題範囲にある章・レッスンだけを並べ、範囲外の章は最後にたたんで置く
 */
export default function ChaptersPage() {
  const [level, setLevel] = useLevel()
  const done = new Set(getCompletedLessons())

  const inScope = CHUBUNRUI.filter((c) => c.levels.includes(level))
  const outOfScope = CHUBUNRUI.filter((c) => !c.levels.includes(level))
  const levelLessons = inScope.flatMap((c) => lessonsOf(c.no)).filter((l) => l.levels.includes(level))
  const doneCount = levelLessons.filter((l) => done.has(l.id)).length

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h1 className="text-xl font-bold lg:text-2xl">章一覧</h1>
        <div role="group" aria-label="目標レベル" className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              aria-pressed={level === l}
              className={`rounded-full border-2 px-3 py-1 text-sm font-bold transition-colors ${
                level === l
                  ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {LEVEL_LABEL[l]}
            </button>
          ))}
        </div>
        <p className="text-sm text-slate-600 sm:text-base dark:text-slate-400">
          {LEVEL_LABEL[level]}の範囲は <span className="font-bold text-slate-900 dark:text-slate-100">{inScope.length}章・{levelLessons.length}レッスン</span>
          （学習済み {doneCount}）
        </p>
      </section>

      {DAIBUNRUI.map((dai) => {
        const chus = inScope.filter((c) => c.daibunrui === dai.no)
        if (!chus.length) return null
        return (
          <section key={dai.no} aria-labelledby={`dai-${dai.no}`}>
            <h2 id={`dai-${dai.no}`} className="mb-2 text-sm font-bold text-slate-500 dark:text-slate-400">
              大分類{dai.no} {dai.name}
            </h2>
            <ul className="space-y-3">
              {chus.map((chu) => (
                <ChapterCard key={chu.no} chu={chu} level={level} done={done} />
              ))}
            </ul>
          </section>
        )
      })}

      {outOfScope.length > 0 && (
        <details className="group rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm text-slate-600 dark:text-slate-400 [&::-webkit-details-marker]:hidden">
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            <span>
              {LEVEL_LABEL[level]}の範囲外の章（{outOfScope.length}章：中分類{outOfScope.map((c) => c.no).join('・')}）も見る
            </span>
          </summary>
          <ul className="space-y-3 px-3 pb-3">
            {outOfScope.map((chu) => (
              <ChapterCard key={chu.no} chu={chu} level={level} done={done} outOfScope />
            ))}
          </ul>
        </details>
      )}

      <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
        ※ 大分類・中分類はシラバス案（Ver.0.1）の体系です。小分類は、中分類15・16・17・18・23 以外は確認できていないため仮置きです（シラバスの改訂に合わせて更新します）。
      </p>
    </div>
  )
}

function ChapterCard({ chu, level, done, outOfScope = false }: { chu: Chubunrui; level: Level; done: Set<string>; outOfScope?: boolean }) {
  // 範囲内の章では、そのレベルのレッスンだけを出す（範囲外の章はすべて出す）
  const lessons = lessonsOf(chu.no).filter((l) => outOfScope || l.levels.includes(level))
  const test = chapterTestOf(chu.no)
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold sm:text-lg">
          <span className="mr-1 text-sm text-slate-500 dark:text-slate-400">中分類{chu.no}</span>
          {chu.name}
        </h3>
        <LevelBadges levels={chu.levels} compact />
      </div>
      {outOfScope && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">選択中のレベル（{LEVEL_LABEL[level]}）の出題範囲外です。</p>}
      {lessons.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">準備中</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {lessons.map((l) => (
            <li key={l.id}>
              <Link to={`/lesson/${l.id}`} className={`flex items-center gap-3 py-2.5 hover:text-teal-700 ${outOfScope ? 'opacity-60' : ''}`}>
                <span className="w-10 shrink-0 text-xs text-slate-500 sm:text-sm dark:text-slate-400">小{l.ref.shobunrui}</span>
                <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span className="text-[15px] sm:text-base">{l.title}</span>
                  <LevelBadges levels={l.levels} compact />
                </span>
                {done.has(l.id) && <CheckCircle2 aria-label="学習済み" className="h-5 w-5 shrink-0 text-green-600" />}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {test && (
        <Link
          to={`/quiz/test/${test.id}`}
          className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 font-bold text-white hover:bg-teal-800 sm:w-fit sm:px-6"
        >
          <ClipboardCheck className="h-5 w-5" />
          {test.title}（{test.questionIds.length}問）
        </Link>
      )}
    </li>
  )
}
