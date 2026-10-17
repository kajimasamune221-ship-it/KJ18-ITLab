import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, ChevronsRight, Pause, Pencil, Play, RotateCcw } from 'lucide-react'
import { traceProgram, formatValue, type Trace } from '../pseudo'
import CodeView from './CodeView'

interface Props {
  code: string
  /** 実行する呼出し（例 "fact(4)"）。主処理だけのプログラムなら省略 */
  call?: string
  /** コードと呼出しを書き換えられるようにする */
  editable?: boolean
}

/** 配列の値（"{3, 5, 1}"）を要素に分ける。入れ子・文字列を含む配列や、要素が多すぎる配列は分けない */
function arrayCells(value: string | undefined): string[] | null {
  const m = value === undefined ? null : /^\{([^{}"]*)\}$/.exec(value)
  if (!m || !m[1].trim()) return null
  const cells = m[1].split(', ')
  return cells.length <= 40 ? cells : null
}

/**
 * 擬似言語トレーサ：1行ずつ実行し、現在行の強調と変数の表（呼出しごと）、出力を表示する。
 * 縦1列（コード → 操作 → 変数 → 出力）で、スマホでも同じ並び。
 * 広い画面では、配列を添字つきの箱の並びで見せ、手数のつまみ（スライダー）で好きな手へ移れる
 */
export default function PseudoTracer({ code: initialCode, call: initialCall = '', editable = false }: Props) {
  const [code, setCode] = useState(initialCode)
  const [call, setCall] = useState(initialCall)
  const [editing, setEditing] = useState(false)
  const [trace, setTrace] = useState<Trace>(() => traceProgram(initialCode, initialCall || undefined))
  /** いま表示している実行結果のもとになったコードと呼出し（書き換えただけでは変わらない） */
  const [ran, setRan] = useState({ code: initialCode, call: initialCall })
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    setCode(initialCode)
    setCall(initialCall)
    setTrace(traceProgram(initialCode, initialCall || undefined))
    setRan({ code: initialCode, call: initialCall })
    setIdx(0)
  }, [initialCode, initialCall])

  const total = trace.steps.length
  const finished = idx >= total
  const step = trace.steps[Math.min(idx, total - 1)]
  const prev = idx > 0 ? trace.steps[Math.min(idx - 1, total - 1)] : undefined

  useEffect(() => {
    if (!playing) return
    if (idx >= total) {
      setPlaying(false)
      return
    }
    const t = setTimeout(() => setIdx((i) => i + 1), 600)
    return () => clearTimeout(t)
  }, [playing, idx, total])

  const stale = code !== ran.code || call.trim() !== ran.call.trim()

  const run = () => {
    setTrace(traceProgram(code, call.trim() || undefined))
    setRan({ code, call: call.trim() })
    setIdx(0)
    setPlaying(false)
    setEditing(false)
  }

  /** 直前の手から値が変わった変数（同じ呼出し枠・同じ名前で比べる）と、直前の手での値 */
  const { changed, prevValues } = useMemo(() => {
    const set = new Set<string>()
    const before = new Map<string, string>()
    if (!step || !prev) return { changed: set, prevValues: before }
    step.frames.forEach((f, fi) => {
      const pf = prev.frames[fi]
      for (const v of f.vars) {
        const pv = pf?.name === f.name ? pf.vars.find((x) => x.name === v.name) : undefined
        if (pv) before.set(`${fi}:${v.name}`, pv.value)
        if (!pv || pv.value !== v.value) set.add(`${fi}:${v.name}`)
      }
    })
    return { changed: set, prevValues: before }
  }, [step, prev])

  const btn =
    'flex h-10 min-w-10 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-35 lg:h-11 lg:min-w-11 lg:px-3 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'

  const frames = finished ? trace.steps[total - 1]?.frames ?? [] : step?.frames ?? []
  const output = finished ? trace.result?.output ?? step?.output ?? [] : step?.output ?? []
  /** 注記（「fact を呼び出し」など）が出る実行か。出るなら1行ぶんの場所を空けておき、手を進めても変数の表が上下に動かないようにする */
  const hasNotes = useMemo(() => trace.steps.some((s) => s.note), [trace])
  const note = step?.note && !finished ? step.note : null
  const counter = finished ? '実行終了' : `${idx + 1} / ${total} 手目`

  return (
    <div className="space-y-3">
      {editing ? (
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          aria-label="プログラムの編集"
          rows={Math.min(24, Math.max(10, code.split('\n').length + 1))}
          className="block w-full resize-y rounded-xl border-2 border-teal-600 bg-white p-3 font-mono text-sm leading-6 lg:text-[0.95rem] lg:leading-7 dark:bg-slate-900"
        />
      ) : (
        <CodeView code={ran.code} current={finished ? undefined : step?.line} errorLine={finished ? trace.error?.line : undefined} />
      )}

      {stale && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          書き換えた内容は、まだ実行に反映されていません。「実行し直す」を押してください。
        </p>
      )}

      {(editable || editing) && (
        <div className="flex flex-wrap items-center gap-2">
          {/* 1行の入力欄は広い画面でも読みやすい幅に抑える */}
          <label className="flex min-w-0 flex-1 items-center gap-2 text-sm sm:max-w-xl">
            <span className="shrink-0">呼出し</span>
            <input
              value={call}
              onChange={(e) => setCall(e.target.value)}
              placeholder="例 fact(4)（主処理だけなら空欄）"
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono dark:border-slate-600 dark:bg-slate-800"
            />
          </label>
          <button type="button" className={btn} onClick={() => setEditing((e) => !e)} aria-pressed={editing}>
            <Pencil className="h-4 w-4" />
            {editing ? '編集を閉じる' : '編集'}
          </button>
          <button type="button" className={`${btn} border-teal-700 bg-teal-700! font-bold text-white! hover:bg-teal-800!`} onClick={run}>
            実行し直す
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={() => { setIdx(0); setPlaying(false) }} disabled={idx === 0} aria-label="最初から">
          <RotateCcw className="h-4 w-4" />
        </button>
        <button type="button" className={btn} onClick={() => { setIdx((i) => Math.max(0, i - 1)); setPlaying(false) }} disabled={idx === 0} aria-label="1手戻る">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          className={`${btn} bg-teal-700! px-4 font-bold text-white! hover:bg-teal-800!`}
          onClick={() => setPlaying((p) => !p)}
          disabled={finished}
          aria-label={playing ? '停止' : '再生'}
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {playing ? '停止' : '再生'}
        </button>
        <button type="button" className={btn} onClick={() => { setIdx((i) => Math.min(total, i + 1)); setPlaying(false) }} disabled={finished} aria-label="1手進む">
          <ChevronRight className="h-5 w-5" />
        </button>
        <button type="button" className={btn} onClick={() => { setIdx(total); setPlaying(false) }} disabled={finished} aria-label="最後まで実行">
          <ChevronsRight className="h-5 w-5" />
        </button>
        {/* 広い画面では残りの幅に手数のつまみを置き、好きな手へ移れるようにする */}
        <input
          type="range"
          min={0}
          max={total}
          value={Math.min(idx, total)}
          onChange={(e) => {
            setIdx(Number(e.target.value))
            setPlaying(false)
          }}
          disabled={total === 0}
          aria-label="表示する手"
          aria-valuetext={finished ? '実行終了' : `${idx + 1} 手目`}
          className="mx-2 hidden h-2 min-w-0 flex-1 cursor-pointer accent-teal-700 disabled:opacity-35 sm:block dark:accent-teal-400"
        />
        {/* 広い画面では、つまみの右に何手目かを出す */}
        <span className="hidden text-sm text-slate-500 tabular-nums sm:block sm:w-28 sm:text-right dark:text-slate-400">{counter}</span>
      </div>

      {/* 注記（「fact を呼び出し」など）の行。出ない手でも1行ぶんの高さを取っておき、手を進めても変数の表が上下に動かないようにする。
          スマホでは何手目かもこの行の右端に出す（ボタンの行に置くと「10 / 12 手目」から折り返して、表が下にずれるため） */}
      <div className={`flex min-h-5 items-baseline gap-3 text-sm ${hasNotes ? '' : 'sm:hidden'}`}>
        <p className="min-w-0 flex-1 text-amber-700 dark:text-amber-300">{note}</p>
        <span className="shrink-0 text-slate-500 tabular-nums sm:hidden dark:text-slate-400">{counter}</span>
      </div>

      <section aria-label="変数の値" className="space-y-2">
        {frames.map((f, fi) => (fi === 0 && f.vars.length === 0 && frames.length > 1 ? null : (
          // overflow-hidden：変化した行の背景色が角丸の外にはみ出さないように
          <div key={fi} className={`overflow-hidden rounded-xl border ${fi === frames.length - 1 ? 'border-teal-600' : 'border-slate-200 dark:border-slate-700'} bg-white dark:bg-slate-900`}>
            <p className="border-b border-slate-200 px-3 py-1.5 font-mono text-xs font-bold dark:border-slate-700">
              {fi === 0 ? '大域' : f.name}
              {fi === frames.length - 1 && fi > 0 && <span className="ml-2 font-sans font-normal text-teal-700 dark:text-teal-300">実行中</span>}
            </p>
            {f.vars.length === 0 ? (
              <p className="px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400">変数なし</p>
            ) : (
              <table className="w-full text-sm lg:text-base">
                <tbody>
                  {f.vars.map((v) => {
                    const key = `${fi}:${v.name}`
                    const isChanged = !finished && changed.has(key)
                    const cells = arrayCells(v.value)
                    const prevCells = isChanged ? arrayCells(prevValues.get(key)) : null
                    return (
                      <tr key={v.name} className={isChanged ? 'bg-amber-50 dark:bg-amber-950' : ''}>
                        {/* 広い画面では名前・型の列を固定幅にして、値が名前から遠く離れないようにする。
                            スマホでは名前の列を細めにして、値の列に「{3, 5, 8, 1, 4} ← 変化」が1行で収まるようにする。
                            値は「, 」の後ろで折り返す（収まらない長い語だけ途中で折る。数字を桁の途中で割らない） */}
                        <th className="w-1/5 px-3 py-1 text-left font-mono font-bold sm:w-36 lg:py-1.5">{v.name}</th>
                        <td className="w-1/4 px-1 py-1 text-xs text-slate-500 sm:w-36 lg:text-sm dark:text-slate-400">{v.type}</td>
                        <td className="px-2 py-1 font-mono wrap-anywhere sm:px-3 lg:py-1.5">
                          {cells ? (
                            <>
                              <span className="sm:sr-only">{v.value}</span>
                              {/* 配列は添字（1から）つきの箱の並びで見せる。変わった要素だけ色を付ける */}
                              <span className="hidden flex-wrap items-start gap-1 align-middle sm:inline-flex" aria-hidden>
                                {cells.map((c, ci) => {
                                  const hit = isChanged && (!prevCells || prevCells[ci] !== c)
                                  return (
                                    <span key={ci} className="flex flex-col items-center">
                                      <span
                                        className={`flex h-8 min-w-9 items-center justify-center rounded-md border px-1.5 lg:h-9 lg:min-w-10 ${
                                          hit ? 'border-amber-500 bg-amber-100 font-bold dark:border-amber-400 dark:bg-amber-900/70' : 'border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-800'
                                        }`}
                                      >
                                        {c}
                                      </span>
                                      <span className="font-sans text-[10px] leading-4 text-slate-500 lg:text-[11px] dark:text-slate-400">[{ci + 1}]</span>
                                    </span>
                                  )
                                })}
                              </span>
                            </>
                          ) : (
                            v.value
                          )}
                          {/* この印は折り返さない（「←」と「変化」が別の行に分かれない） */}
                          {isChanged && (
                            <span className={`ml-1 font-sans text-[11px] whitespace-nowrap text-amber-700 sm:ml-2 lg:text-xs dark:text-amber-300 ${cells ? 'sm:align-top' : ''}`}>← 変化</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        )))}
      </section>

      {output.length > 0 && (
        <section aria-label="出力" className="rounded-xl bg-slate-900 px-3 py-2 font-mono text-sm text-slate-100 lg:text-base">
          <p className="mb-1 font-sans text-xs text-slate-400">出力</p>
          {output.map((o, i) => (
            <div key={i}>{o}</div>
          ))}
        </section>
      )}

      {finished && trace.result && ran.call.trim() && (
        <p className="rounded-lg bg-green-50 px-3 py-2 text-sm dark:bg-green-950">
          <span className="font-mono">{ran.call}</span> の戻り値：<span className="font-mono font-bold">{formatValue(trace.result.value)}</span>
        </p>
      )}
      {trace.error && (finished || total === 0) && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">エラー：{trace.error.message}</p>
      )}
      {trace.truncated && <p className="text-xs text-slate-500 dark:text-slate-400">手数が多いため {total} 手目までを表示しています。</p>}
    </div>
  )
}
