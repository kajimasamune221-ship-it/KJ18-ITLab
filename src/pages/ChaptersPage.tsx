import { Link } from 'react-router-dom'
import { CheckCircle2, ClipboardCheck } from 'lucide-react'
import { CHUBUNRUI, DAIBUNRUI } from '../data/syllabus'
import { chapterTestOf, lessonsOf } from '../lib/data'
import { getCompletedLessons } from '../lib/storage'
import LevelBadges from '../components/LevelBadges'
import { useLevel } from '../lib/useLevel'
import { LEVEL_LABEL } from '../lib/types'

/** 章一覧：大分類 → 中分類 → 小分類（レッスン）のツリー */
export default function ChaptersPage() {
  const [level] = useLevel()
  const done = new Set(getCompletedLessons())

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">章一覧</h1>
      {DAIBUNRUI.map((dai) => {
        const chus = CHUBUNRUI.filter((c) => c.daibunrui === dai.no)
        if (!chus.length) return null
        return (
          <section key={dai.no} aria-labelledby={`dai-${dai.no}`}>
            <h2 id={`dai-${dai.no}`} className="mb-2 text-sm font-bold text-slate-500 dark:text-slate-400">
              大分類{dai.no} {dai.name}
            </h2>
            <ul className="space-y-3">
              {chus.map((chu) => {
                const lessons = lessonsOf(chu.no)
                const test = chapterTestOf(chu.no)
                return (
                  <li key={chu.no} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold">
                        <span className="mr-1 text-sm text-slate-500 dark:text-slate-400">中分類{chu.no}</span>
                        {chu.name}
                      </h3>
                      <LevelBadges levels={chu.levels} compact />
                    </div>
                    {!chu.levels.includes(level) && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">選択中のレベル（{LEVEL_LABEL[level]}）の出題範囲外です。</p>}
                    {lessons.length === 0 ? (
                      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">準備中</p>
                    ) : (
                      <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                        {lessons.map((l) => {
                          const forLevel = l.levels.includes(level)
                          return (
                            <li key={l.id}>
                              <Link to={`/lesson/${l.id}`} className={`flex items-center gap-3 py-2.5 hover:text-teal-700 ${forLevel ? '' : 'opacity-60'}`}>
                                <span className="w-10 shrink-0 text-xs text-slate-500 dark:text-slate-400">小{l.ref.shobunrui}</span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[15px]">{l.title}</span>
                                  <LevelBadges levels={l.levels} compact />
                                </span>
                                {done.has(l.id) && <CheckCircle2 aria-label="学習済み" className="h-5 w-5 shrink-0 text-green-600" />}
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                    {test && (
                      <Link
                        to={`/quiz/test/${test.id}`}
                        className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 font-bold text-white hover:bg-teal-800"
                      >
                        <ClipboardCheck className="h-5 w-5" />
                        {test.title}（{test.questionIds.length}問）
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        ※ 大分類・中分類はシラバス案（Ver.0.1）の体系です。小分類は、中分類15・16・17・18・23 以外は確認できていないため仮置きです（シラバスの改訂に合わせて更新します）。
      </p>
    </div>
  )
}
