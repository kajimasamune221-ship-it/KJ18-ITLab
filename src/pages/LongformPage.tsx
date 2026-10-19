import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronRight, Timer } from 'lucide-react'
import { QUESTIONS } from '../lib/data'
import { findChubunrui } from '../data/syllabus'
import { recordAnswer } from '../lib/storage'
import type { Question } from '../lib/types'
import Markdown from '../components/Markdown'
import QuestionCard from '../components/QuestionCard'
import NotFoundPage from './NotFoundPage'
import { useHoldReload } from '../pwa'

const MIN_PER_QUESTION = 7

function groups(): { id: string; title: string; qs: Question[] }[] {
  const map = new Map<string, Question[]>()
  for (const q of QUESTIONS) if (q.group) map.set(q.group, [...(map.get(q.group) ?? []), q])
  return [...map.entries()].map(([id, qs]) => ({ id, title: qs[0].groupTitle ?? id, qs: qs.sort((a, b) => a.id.localeCompare(b.id)) }))
}

/** 長文読解型の演習（応用情報レベル）。1問7分を目安に、本文を読んで組になった設問を解く */
export default function LongformPage() {
  const { group } = useParams()
  const all = useMemo(groups, [])
  if (group) {
    const g = all.find((x) => x.id === group)
    return g ? <LongformRun g={g} /> : <NotFoundPage />
  }
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">長文演習（応用情報レベル）</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">事例の本文を読み、組になった設問に答えます。目安は1問{MIN_PER_QUESTION}分です。</p>
      </div>
      {all.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">準備中です。</p>
      ) : (
        <ul className="space-y-2">
          {all.map((g) => (
            <li key={g.id}>
              <Link to={`/longform/${g.id}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900">
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{g.title}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {findChubunrui(g.qs[0].ref.chubunrui)?.name}・{g.qs.length}問・目安 {g.qs.length * MIN_PER_QUESTION}分
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 text-slate-500 dark:text-slate-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function LongformRun({ g }: { g: { id: string; title: string; qs: Question[] } }) {
  const [start] = useState(() => Date.now())
  const [now, setNow] = useState(() => Date.now())
  const [done, setDone] = useState<Record<string, boolean>>({})
  const finished = Object.keys(done).length === g.qs.length
  // この画面にいる間（解き終えて解説・得点を見ている間を含む）は、新しい版が届いても読み込み直さない。画面を離れたときに適用する
  useHoldReload(true)
  useEffect(() => {
    if (finished) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [finished])
  const sec = Math.floor((now - start) / 1000)
  const target = g.qs.length * MIN_PER_QUESTION * 60
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  return (
    <div className="space-y-4">
      <p className="text-sm">
        <Link to="/longform" className="text-teal-700 hover:underline dark:text-teal-300">
          長文演習
        </Link>
      </p>
      <h1 className="text-lg font-bold sm:text-xl">{g.title}</h1>
      <p className={`flex items-center gap-1 text-sm tabular-nums sm:text-base ${sec > target ? 'text-red-700 dark:text-red-300' : 'text-slate-600 dark:text-slate-400'}`} role="timer">
        <Timer className="h-4 w-4" />
        経過 {fmt(sec)}／目安 {fmt(target)}
      </p>
      {/* 本文の文字は、広い画面では設問と同じ基準の大きさにする（15px のままだと小さく見える） */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-6 dark:border-slate-700 dark:bg-slate-950">
        <p className="mb-2 text-sm font-bold text-slate-600 dark:text-slate-300">本文</p>
        <Markdown md={g.qs[0].passage ?? ''} className="text-[15px] sm:text-base" />
      </section>
      {g.qs.map((q, i) => (
        <QuestionCard
          key={q.id}
          question={{ ...q, passage: undefined }}
          label={`設問${i + 1}`}
          onAnswered={(ok) => {
            recordAnswer(q.id, ok)
            setDone((d) => ({ ...d, [q.id]: ok }))
          }}
        />
      ))}
      {finished && (
        <p className="rounded-xl bg-white p-4 text-center font-bold sm:text-lg dark:bg-slate-900">
          {Object.values(done).filter(Boolean).length} / {g.qs.length} 問正解・所要 {fmt(sec)}
        </p>
      )}
    </div>
  )
}
