import { useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import Markdown from './Markdown'
import FigureView from './FigureView'
import { CHOICE_LABELS, LEVEL_LABEL, type Question } from '../lib/types'
import { isCorrect, type Response } from '../lib/grading'
import { fillBlanks } from '../lib/programCheck'
import CodeView from './CodeView'
import PseudoTracer from './PseudoTracer'

interface Props {
  question: Question
  /** 見出し（「問1」「確認問題」など） */
  label?: string
  /** 解答した瞬間に呼ばれる（記録・復習キュー登録は呼び出し側で行う） */
  onAnswered?: (correct: boolean, response: Response) => void
  /** 見直し表示（模試の結果など）。response が null なら未解答として正答と解説だけを出す */
  review?: { response: Response | null }
}

/**
 * 1問分の表示と採点。即時採点し、4択は全選択肢に「なぜ正しい／誤りか」を出す。
 * key に問題IDを渡して使う（問題が変わったら状態をリセットするため）
 */
export default function QuestionCard({ question: q, label, onAnswered, review }: Props) {
  const [response, setResponse] = useState<Response | null>(review ? review.response : null)
  const [input, setInput] = useState(review && typeof review.response === 'string' ? review.response : '')
  const [order, setOrder] = useState<number[]>([])
  const [showTracer, setShowTracer] = useState(false)
  const answered = response !== null || !!review
  const correct = response !== null && isCorrect(q, response)

  const submit = (r: Response) => {
    if (answered) return
    setResponse(r)
    onAnswered?.(isCorrect(q, r), r)
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-slate-900">
      <header className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        {label && <span className="font-bold text-slate-500 dark:text-slate-400">{label}</span>}
        {q.levels.map((lv) => (
          <span key={lv} className="rounded-full bg-teal-100 px-2 py-0.5 font-semibold text-teal-800 dark:bg-teal-900 dark:text-teal-200">
            {LEVEL_LABEL[lv]}
          </span>
        ))}
        <span className="text-slate-500 dark:text-slate-400">{'★'.repeat(q.difficulty)}</span>
        {q.new && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-900 dark:text-amber-200">新制度</span>}
      </header>

      {q.passage && (
        <details open className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950">
          <summary className="cursor-pointer text-sm font-bold text-slate-600 dark:text-slate-300">本文（事例）</summary>
          <Markdown md={q.passage} className="mt-2 text-[15px] sm:text-base" />
        </details>
      )}
      <Markdown md={q.stem} className="text-[15px] sm:text-base" />
      {q.program && (
        <div className="mt-3">
          <CodeView code={q.program.code} />
        </div>
      )}
      {q.figure && (
        <div className="mt-4">
          <FigureView name={q.figure} />
        </div>
      )}

      {q.format === 'choice4' && q.choices && (
        <ol className="mt-4 space-y-2">
          {q.choices.map((c, i) => {
            const isAns = i === q.answer
            const chosen = response === i
            let tone = 'border-slate-200 hover:border-teal-500 hover:bg-teal-50 dark:border-slate-700 dark:hover:bg-slate-800'
            if (answered) {
              if (isAns) tone = 'border-green-600 bg-green-50 dark:border-green-500 dark:bg-green-950'
              else if (chosen) tone = 'border-red-600 bg-red-50 dark:border-red-500 dark:bg-red-950'
              else tone = 'border-slate-200 dark:border-slate-700'
            }
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={answered}
                  onClick={() => submit(i)}
                  className={`flex w-full items-start gap-3 rounded-xl border-2 px-3 py-3 text-left transition-colors disabled:cursor-default ${tone}`}
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold dark:bg-slate-800">
                    {CHOICE_LABELS[i]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <Markdown md={c} />
                    {answered && q.choiceNotes?.[i] && (
                      <span className={`mt-2 block text-sm lg:text-[0.95rem] ${isAns ? 'text-green-800 dark:text-green-300' : 'text-slate-600 dark:text-slate-300'}`}>
                        {q.choiceNotes[i]}
                      </span>
                    )}
                  </span>
                  {answered && isAns && <CheckCircle2 aria-label="正答" className="h-5 w-5 shrink-0 text-green-600" />}
                  {answered && chosen && !isAns && <XCircle aria-label="あなたの解答（誤り）" className="h-5 w-5 shrink-0 text-red-600" />}
                </button>
              </li>
            )
          })}
        </ol>
      )}

      {(q.format === 'calc' || q.format === 'fill' || q.format === 'trace') && (
        <form
          className="mt-4 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (input.trim()) submit(input)
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={answered}
            inputMode={q.format === 'calc' ? 'decimal' : 'text'}
            aria-label="解答"
            placeholder="答えを入力"
            className="min-w-0 flex-1 rounded-xl border-2 border-slate-300 bg-white px-3 py-2 font-mono text-lg sm:max-w-sm dark:border-slate-600 dark:bg-slate-800"
          />
          <button type="submit" disabled={answered || !input.trim()} className="rounded-xl bg-teal-700 px-5 py-2 font-bold text-white disabled:opacity-40">
            解答する
          </button>
        </form>
      )}

      {q.format === 'order' && q.choices && (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">正しい順にタップしてください（もう一度タップで取り消し）</p>
          <div className="flex flex-wrap gap-2">
            {q.choices.map((c, i) => {
              const pos = order.indexOf(i)
              return (
                <button
                  key={i}
                  type="button"
                  disabled={answered}
                  onClick={() => setOrder((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))}
                  className={`rounded-xl border-2 px-3 py-2 text-left ${pos >= 0 ? 'border-teal-600 bg-teal-50 dark:bg-teal-950' : 'border-slate-300 dark:border-slate-600'}`}
                >
                  {pos >= 0 && <span className="mr-2 font-bold text-teal-700 dark:text-teal-300">{pos + 1}</span>}
                  {c}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            disabled={answered || order.length !== q.choices.length}
            onClick={() => submit(order)}
            className="rounded-xl bg-teal-700 px-5 py-2 font-bold text-white disabled:opacity-40"
          >
            解答する
          </button>
        </div>
      )}

      {answered && (
        <section
          aria-live="polite"
          className={`mt-4 rounded-xl p-4 ${correct ? 'bg-green-50 dark:bg-green-950' : 'bg-red-50 dark:bg-red-950'}`}
        >
          <p className={`mb-2 flex items-center gap-2 font-bold ${correct ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'}`}>
            {correct ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
            {correct ? '正解' : response === null ? '未解答' : '不正解'}
            {q.format !== 'choice4' && (
              <span className="font-normal text-slate-700 dark:text-slate-300">
                （正答：{Array.isArray(q.answer) ? q.answer.map((i) => q.choices?.[i]).join(' → ') : String(q.answer)}）
              </span>
            )}
          </p>
          <Markdown md={q.explanation} className="text-sm sm:text-[15px] lg:text-base" />
          {typeof q.source === 'object' && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">出典：{q.source.ipa}</p>}
        </section>
      )}

      {answered && q.program && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowTracer((v) => !v)}
            aria-expanded={showTracer}
            className="rounded-xl border-2 border-teal-700 px-4 py-2 text-sm font-bold text-teal-800 dark:text-teal-300"
          >
            {showTracer ? 'トレーサを閉じる' : 'トレーサで動きを確かめる'}
          </button>
          {showTracer && (
            <div className="mt-3">
              <PseudoTracer
                code={q.program.blanks?.length && typeof q.answer === 'number' ? fillBlanks(q.program, q.answer) : q.program.code}
                call={q.program.cases[0]?.call}
                editable
              />
            </div>
          )}
        </div>
      )}
    </article>
  )
}
