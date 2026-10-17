import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react'
import { LESSONS, getLesson, getQuestion, practiceQuestions } from '../lib/data'
import { findChubunrui } from '../data/syllabus'
import { recordAnswer } from '../lib/storage'
import { LEVELS, LEVEL_LABEL } from '../lib/types'
import Markdown from '../components/Markdown'
import FigureView from '../components/FigureView'
import TermCard from '../components/TermCard'
import QuestionCard from '../components/QuestionCard'
import PseudoTracer from '../components/PseudoTracer'
import LevelBadges from '../components/LevelBadges'
import NotFoundPage from './NotFoundPage'

export default function LessonPage() {
  const { id = '' } = useParams()
  const lesson = getLesson(id)
  if (!lesson) return <NotFoundPage />

  const chu = findChubunrui(lesson.ref.chubunrui)
  const idx = LESSONS.indexOf(lesson)
  const prev = LESSONS[idx - 1]
  const next = LESSONS[idx + 1]
  let checkNo = 0

  return (
    <article className="space-y-5">
      <header>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          <Link to="/chapters" className="hover:underline">
            中分類{lesson.ref.chubunrui} {chu?.name}
          </Link>{' '}
          ／ 小分類{lesson.ref.shobunrui}
        </p>
        <h1 className="mt-1 text-xl font-bold sm:text-2xl lg:text-[1.75rem] lg:leading-snug">{lesson.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <LevelBadges levels={lesson.levels} />
          <span className="text-xs text-slate-500 dark:text-slate-400">準拠：{lesson.ref.syllabusVersion}</span>
        </div>
      </header>

      {lesson.blocks.map((b, i) => {
        switch (b.type) {
          case 'text':
            return <Markdown key={`${lesson.id}-${i}`} md={b.md} className="text-[15px] sm:text-base" />
          case 'figure':
            return <FigureView key={`${lesson.id}-${i}`} name={b.component} caption={b.caption} />
          case 'animation':
            return <FigureView key={`${lesson.id}-${i}`} name={b.component} caption={b.caption} steps={b.steps} />
          case 'term':
            return (
              <div key={`${lesson.id}-${i}`} id={`term-${b.term}`} className="scroll-mt-20">
                <TermCard term={b} />
              </div>
            )
          case 'program':
            return (
              <figure key={`${lesson.id}-${i}`} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 dark:border-slate-700 dark:bg-slate-900">
                {b.caption && <figcaption className="mb-2 text-sm font-bold text-slate-600 dark:text-slate-300">{b.caption}</figcaption>}
                <PseudoTracer code={b.code} call={b.call} editable />
              </figure>
            )
          case 'check': {
            const q = getQuestion(b.questionId)
            if (!q) return null
            checkNo++
            return (
              <QuestionCard
                key={`${lesson.id}-${i}-${q.id}`}
                question={q}
                label={`確認問題 ${checkNo}`}
                onAnswered={(ok) => recordAnswer(q.id, ok)}
              />
            )
          }
        }
      })}

      <section className="space-y-3 rounded-2xl border-2 border-teal-600 bg-white p-4 sm:p-5 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 font-bold sm:text-lg">
          <ClipboardList className="h-5 w-5 text-teal-700 dark:text-teal-300" />
          このレッスンの問題
        </h2>
        {/* スマホ：小テストのボタン（幅いっぱい）の下にレベル別のタイル3つ。
            sm 以上：ボタンとタイル3つの計4つを1行に並べ、枠の幅いっぱいを等分する（タイルの入れ物は sm:contents で外す。
            等分になるよう、ボタンにも透明の枠線を付けて左右の余白と枠線をタイルと揃える）。
            文字は折り返さない幅を最小幅にするので、狭くなったら（文字を大きくしたときなど）行ごと折り返して、その行いっぱいに広がる */}
        <div className="space-y-3 sm:flex sm:flex-wrap sm:gap-3 sm:space-y-0">
          <Link
            to={`/quiz/lesson/${lesson.id}`}
            className="flex items-center justify-center rounded-xl border border-transparent bg-teal-700 px-4 py-3 text-center font-bold text-white hover:bg-teal-800 sm:flex-1 sm:px-3 sm:whitespace-nowrap lg:text-lg"
          >
            小テスト（{lesson.quizIds.length}問）
          </Link>
          <div className="grid grid-cols-3 gap-2 sm:contents">
            {LEVELS.map((lv) => {
              const n = practiceQuestions(lesson.ref.chubunrui, lesson.ref.shobunrui, lv).length
              return n > 0 ? (
                <Link
                  key={lv}
                  to={`/quiz/practice/${lesson.id}?level=${lv}`}
                  className="flex flex-col justify-center rounded-xl border border-slate-300 px-2 py-2 text-center text-sm hover:border-teal-500 sm:flex-1 sm:px-3 sm:whitespace-nowrap lg:py-2.5 lg:text-base dark:border-slate-600"
                >
                  <span className="block font-bold">{LEVEL_LABEL[lv]}</span>
                  <span className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">演習 {n}問</span>
                </Link>
              ) : (
                <span
                  key={lv}
                  className="flex flex-col justify-center rounded-xl border border-dashed border-slate-200 px-2 py-2 text-center text-xs text-slate-500 sm:flex-1 sm:px-3 sm:whitespace-nowrap lg:py-2.5 lg:text-sm dark:border-slate-700 dark:text-slate-400"
                >
                  <span className="block">{LEVEL_LABEL[lv]}</span>
                  <span>準備中</span>
                </span>
              )
            })}
          </div>
        </div>
      </section>

      <nav className="flex justify-between gap-4 text-sm sm:text-base">
        {prev ? (
          <Link to={`/lesson/${prev.id}`} className="flex min-w-0 items-center gap-1 text-teal-700 hover:underline dark:text-teal-300">
            <ChevronLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`/lesson/${next.id}`} className="flex min-w-0 items-center gap-1 text-right text-teal-700 hover:underline dark:text-teal-300">
            <span className="truncate">{next.title}</span>
            <ChevronRight className="h-4 w-4 shrink-0" />
          </Link>
        )}
      </nav>
    </article>
  )
}
