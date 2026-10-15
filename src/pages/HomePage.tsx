import { Link } from 'react-router-dom'
import { BookOpen, ChevronRight, Code2, FileText, Images, Library, RotateCcw, Timer, type LucideIcon } from 'lucide-react'
import { LESSONS, QUESTIONS } from '../lib/data'
import { dueReviewIds, getAnswerLog, getCompletedLessons } from '../lib/storage'
import { LEVELS, LEVEL_LABEL, type Level } from '../lib/types'
import { useLevel } from '../lib/useLevel'
import { LEVEL_SHORT } from '../components/LevelBadges'

const LEVEL_DESC: Record<Level, string> = {
  IP: '4択 120分・100問',
  FE: '科目A 90分・60問／科目B 100分・20問',
  AP: '応用レベルの知識問題・長文読解',
}

export default function HomePage() {
  const [level, setLevel] = useLevel()
  const log = getAnswerLog()
  const done = new Set(getCompletedLessons())
  const due = dueReviewIds().length

  const levelQs = QUESTIONS.filter((q) => q.levels.includes(level))
  const answered = levelQs.filter((q) => log[q.id])
  const correctNow = answered.filter((q) => log[q.id].lastCorrect).length
  const levelLessons = LESSONS.filter((l) => l.levels.includes(level))
  const lessonsDone = levelLessons.filter((l) => done.has(l.id)).length
  const nextLesson = levelLessons.find((l) => !done.has(l.id))

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-xl font-bold sm:text-2xl">IT国家試験 学習ラボ</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">図解とアニメで仕組みをつかみ、試験形式の問題で仕上げる。</p>
      </section>

      <section aria-labelledby="level-h">
        <h2 id="level-h" className="mb-2 text-sm font-bold text-slate-500 dark:text-slate-400">
          目標レベル
        </h2>
        <div className="space-y-2">
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              aria-pressed={level === l}
              className={`block w-full rounded-xl border-2 p-3 text-left transition-colors ${
                level === l ? 'border-teal-600 bg-teal-50 dark:bg-teal-950' : 'border-slate-200 bg-white hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <span className="flex items-baseline gap-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{LEVEL_SHORT[l]}</span>
                <span className="font-bold">{LEVEL_LABEL[l]}</span>
                {level === l && <span className="ml-auto text-xs font-bold text-teal-700 dark:text-teal-300">選択中</span>}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">{LEVEL_DESC[l]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2 text-center">
        <Stat label="レッスン" value={`${lessonsDone}/${levelLessons.length}`} />
        <Stat label="解いた問題" value={`${answered.length}/${levelQs.length}`} />
        <Stat label="正答率（直近）" value={answered.length ? `${Math.round((correctNow / answered.length) * 100)}%` : '—'} />
      </section>

      <section className="space-y-3">
        <Link
          to="/review"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900"
        >
          <RotateCcw className="h-8 w-8 shrink-0 text-amber-600" />
          <span className="flex-1">
            <span className="block text-sm text-slate-500 dark:text-slate-400">今日の復習</span>
            <span className="text-2xl font-bold">{due}</span> 問
          </span>
          <ChevronRight className="h-5 w-5 text-slate-500 dark:text-slate-400" />
        </Link>
        <Link
          to={nextLesson ? `/lesson/${nextLesson.id}` : '/chapters'}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900"
        >
          <BookOpen className="h-8 w-8 shrink-0 text-teal-600" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-slate-500 dark:text-slate-400">{nextLesson ? '次のレッスン' : '章一覧'}</span>
            <span className="block truncate font-bold">{nextLesson ? nextLesson.title : 'すべてのレッスンを見る'}</span>
          </span>
          <ChevronRight className="h-5 w-5 text-slate-500 dark:text-slate-400" />
        </Link>
      </section>

      <section aria-labelledby="tools-h" className="space-y-2">
        <h2 id="tools-h" className="text-sm font-bold text-slate-500 dark:text-slate-400">
          道具
        </h2>
        <ToolLink to="/mock" icon={Timer} title="模擬試験" sub="本番と同じ問題数・時間で解く" />
        <ToolLink to="/longform" icon={FileText} title="長文演習（応用情報レベル）" sub="事例を読んで組になった設問に答える。目安は1問7分" />
        <ToolLink to="/tracer" icon={Code2} title="擬似言語トレーサ" sub="科目B のプログラムを1行ずつ実行して変数を追う" />
        <ToolLink to="/glossary" icon={Library} title="用語辞典" sub="レッスンの用語を検索。新制度で追加された用語で絞り込み" />
        <ToolLink to="/figures" icon={Images} title="図解ギャラリー" sub="アニメーションと計算ツールの一覧" />
      </section>
    </div>
  )
}

function ToolLink({ to, icon: Icon, title, sub }: { to: string; icon: LucideIcon; title: string; sub: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900">
      <Icon className="h-6 w-6 shrink-0 text-teal-700 dark:text-teal-300" />
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">{sub}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />
    </Link>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      <div className="text-lg font-bold sm:text-xl">{value}</div>
      <div className="text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">{label}</div>
    </div>
  )
}
