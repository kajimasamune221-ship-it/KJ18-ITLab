import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { Check, ChevronLeft, ChevronRight, ChevronsRight, Pause, Play, RotateCcw } from 'lucide-react'
import { C } from './kit'
import { ALGORITHMS, DEFAULT_VALUES, PRESETS, makeValues, sortFrames, type Preset, type SortAlgorithm, type SortFrame } from '../lib/sortvisualizer'

/** 自動再生の1手の長さ（ミリ秒） */
const AUTO_MS = 900
/**
 * 値 9 の棒の高さ。スマホでは 150px、広い画面（lg 以上）では画面の高さに合わせて最大 280px まで伸ばす
 * （棒が横に広がるぶん、低いままだと平たく見えて高さの差が読みにくい。操作ボタンと一緒に画面に収まる高さにする）
 */
const BAR_AREA = '[--bar-max:150px] lg:[--bar-max:clamp(150px,30dvh,280px)]'
const MAX_VALUE = 9

type State = 'swap' | 'pivot' | 'min' | 'compare' | 'sorted' | 'small' | 'large' | 'normal'

/** 状態ごとの色（kit の配色）と文字。色だけで伝えないよう、棒の下に必ず文字を出す */
const STATE: Record<State, { stroke: string; fill: string; tag: ReactNode; legend: string }> = {
  swap: {
    stroke: C.warn,
    fill: C.warnSoft,
    tag: '交換',
    legend: '交換した2本',
  },
  pivot: {
    stroke: C.accent,
    fill: C.accentSoft,
    tag: '基準',
    legend: '基準（ピボット）',
  },
  min: {
    stroke: C.accent,
    fill: C.accentSoft,
    tag: (
      <>
        最小<span className="hidden sm:inline">候補</span>
      </>
    ),
    legend: '最小候補',
  },
  compare: {
    stroke: C.amber,
    fill: C.amberSoft,
    tag: '比較',
    legend: '比較中の2本',
  },
  sorted: { stroke: C.ok, fill: C.okSoft, tag: '確定', legend: '位置が確定' },
  small: { stroke: C.info, fill: C.infoSoft, tag: '小', legend: '基準より小さい' },
  large: { stroke: C.line, fill: C.panel, tag: '大', legend: '基準より大きい' },
  normal: { stroke: C.line, fill: C.panel, tag: null, legend: '' },
}

/** 位置 i の状態（優先順：交換 → 基準 → 最小候補 → 比較 → 確定 → 基準との大小） */
function stateOf(f: SortFrame, i: number): State {
  if (f.swap?.includes(i)) return 'swap'
  if (f.pivot === i) return 'pivot'
  if (f.min === i) return 'min'
  if (f.compare?.includes(i)) return 'compare'
  if (f.sorted[i]) return 'sorted'
  if (f.group?.[i]) return f.group[i]!
  return 'normal'
}

const LEGEND: Record<SortAlgorithm, State[]> = {
  bubble: ['compare', 'swap', 'sorted'],
  selection: ['min', 'compare', 'swap', 'sorted'],
  insertion: ['compare', 'swap', 'sorted'],
  quick: ['pivot', 'compare', 'swap', 'small', 'large', 'sorted'],
}

const NOTES: Record<SortAlgorithm, string> = {
  bubble: '比較回数は並びによらず n(n−1)÷2＝8×7÷2＝28回。交換回数は「左にあるのに右より大きい組」の数と同じ。計算量は O(n²)。',
  selection: '比較回数は並びによらず28回（n(n−1)÷2）。交換は1周に1回までなので7回以下。計算量は O(n²)。',
  insertion: 'ほぼ整列済みなら比較が少なくて速い（整列済みなら7回）。逆順だと最も多い28回。計算量は O(n²)（最良は O(n)）。',
  quick: '平均の計算量は O(n log n) で速い。ただし基準が毎回いちばん大きい数・小さい数になる（整列済みなど）と、28回比べる最悪の O(n²) になる。',
}

export default function SortVisualizer() {
  const reduced = useReducedMotion() ?? false
  const [alg, setAlg] = useState<SortAlgorithm>('bubble')
  const [values, setValues] = useState<number[]>(DEFAULT_VALUES)
  const [pos, setPos] = useState(0)
  const [playing, setPlaying] = useState(false)

  const frames = useMemo(() => sortFrames(alg, values), [alg, values])
  const last = frames.length - 1
  const f = frames[Math.min(pos, last)]
  const done = pos >= last

  useEffect(() => {
    if (!playing) return
    if (pos >= last) {
      setPlaying(false)
      return
    }
    const t = setTimeout(() => setPos((p) => Math.min(p + 1, last)), AUTO_MS)
    return () => clearTimeout(t)
  }, [playing, pos, last])

  // 動きを減らす設定になったら自動再生を止める
  useEffect(() => {
    if (reduced) setPlaying(false)
  }, [reduced])

  const go = (p: number) => {
    setPlaying(false)
    setPos(Math.max(0, Math.min(last, p)))
  }
  const chooseAlg = (a: SortAlgorithm) => {
    setPlaying(false)
    setAlg(a)
    setPos(0)
  }
  const choosePreset = (p: Preset) => {
    setPlaying(false)
    setValues(makeValues(p))
    setPos(0)
  }
  const togglePlay = () => {
    if (playing) return setPlaying(false)
    if (done) setPos(0)
    setPlaying(true)
  }

  const info = ALGORITHMS.find((a) => a.id === alg)!
  const btn =
    'flex h-11 items-center justify-center gap-1 rounded-lg border-2 border-slate-300 bg-white px-2 text-sm font-bold text-slate-700 lg:h-12 lg:text-base transition-colors hover:border-teal-600 disabled:opacity-35 disabled:hover:border-slate-300 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-400 dark:disabled:hover:border-slate-600'
  const primary =
    'flex h-11 items-center justify-center gap-1 rounded-lg border-2 border-teal-700 bg-teal-700 px-2 text-sm font-bold text-white lg:h-12 lg:text-base transition-colors hover:bg-teal-800 disabled:opacity-35 dark:border-teal-500 dark:bg-teal-600 dark:hover:bg-teal-500'

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-3 text-[15px] lg:space-y-4 lg:text-base">
        {/* アルゴリズムの切替 */}
        <fieldset>
          <legend className="mb-1 text-sm font-bold text-slate-600 dark:text-slate-300">アルゴリズム</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ALGORITHMS.map((a) => {
              const on = a.id === alg
              return (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => chooseAlg(a.id)}
                  className={`flex h-11 items-center justify-center gap-1 rounded-lg border-2 px-1 text-sm font-bold transition-colors lg:h-12 lg:text-base ${
                    on
                      ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-900 dark:text-teal-50'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-400'
                  }`}
                >
                  {on && <Check size={16} aria-hidden className="shrink-0" />}
                  {a.name}
                </button>
              )
            })}
          </div>
        </fieldset>
        <p className="text-sm text-slate-600 lg:text-base dark:text-slate-300">
          <span className="font-bold">{info.name}：</span>
          {info.summary}
        </p>

        {/* 棒グラフ */}
        <div className={`rounded-xl border border-slate-200 bg-slate-50 p-2 sm:p-4 lg:px-6 dark:border-slate-700 dark:bg-slate-950 ${BAR_AREA}`}>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Counter label="比較" value={f.comparisons} />
            <Counter label="交換" value={f.swaps} />
            <span className="ml-auto text-xs text-slate-500 tabular-nums lg:text-sm dark:text-slate-400">
              {done ? <span className="font-bold text-teal-800 dark:text-teal-300">完了</span> : `手順 ${pos} / ${last}`}
            </span>
          </div>

          <div role="img" aria-label={`いまの並び（左から）：${f.arr.join('、')}`} className="mt-2">
            <div className="grid h-[calc(var(--bar-max)+26px)] grid-cols-8 items-end gap-1 sm:gap-2 lg:h-[calc(var(--bar-max)+34px)] lg:gap-4">
              {f.arr.map((v, i) => {
                const s = stateOf(f, i)
                const outside = f.range !== null && alg === 'quick' && (i < f.range.lo || i > f.range.hi) && !f.sorted[i]
                return (
                  <motion.div
                    key={v}
                    layout
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                    className="flex h-full flex-col items-center justify-end"
                    style={{ opacity: outside ? 0.4 : 1 }}
                  >
                    <span className="mb-0.5 font-mono text-sm font-bold sm:text-base lg:text-xl" style={{ color: C.fg }}>
                      {v}
                    </span>
                    <span className="block w-full rounded-t-md transition-colors duration-300 motion-reduce:transition-none lg:w-4/5" style={barStyle(s, v)} />
                  </motion.div>
                )
              })}
            </div>
            {/* 基線と位置の番号 */}
            <div className="border-t-2" style={{ borderColor: C.line }} />
            <div className="grid grid-cols-8 gap-1 sm:gap-2 lg:gap-4" aria-hidden>
              {f.arr.map((_, i) => (
                <span key={i} className="text-center text-[11px] text-slate-500 tabular-nums lg:text-sm dark:text-slate-400">
                  {i + 1}
                </span>
              ))}
            </div>
            {/* 状態の文字 */}
            <div className="mt-0.5 grid h-6 grid-cols-8 gap-1 sm:gap-2 lg:mt-1 lg:h-8 lg:gap-4" aria-hidden>
              {f.arr.map((_, i) => {
                const s = stateOf(f, i)
                return (
                  <span key={i} className="flex justify-center">
                    {STATE[s].tag && <Tag state={s}>{STATE[s].tag}</Tag>}
                  </span>
                )
              })}
            </div>
            {/* 範囲の括弧（挿入ソートの整列済み・クイックソートの分ける範囲） */}
            {(alg === 'insertion' || alg === 'quick') && (
              <div className="relative mt-1 grid h-9 grid-cols-8 gap-1 sm:gap-2 lg:gap-4" aria-hidden>
                {f.range && (
                  <div
                    className="relative h-2 rounded-b border-x-2 border-b-2"
                    style={{
                      gridColumn: `${f.range.lo + 1} / ${f.range.hi + 2}`,
                      borderColor: C.info,
                    }}
                  >
                    <span
                      className={`absolute top-3 whitespace-nowrap text-xs font-bold lg:text-sm ${
                        f.range.lo === 0 ? 'left-0' : f.range.hi === f.arr.length - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                      }`}
                      style={{ color: C.info }}
                    >
                      {f.range.label}
                      {f.range.lo === f.range.hi ? '' : `（${f.range.lo + 1}〜${f.range.hi + 1}番目）`}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* この手の説明 */}
        <p
          aria-live="polite"
          className="min-h-[5.5rem] rounded-xl bg-slate-100 px-3 py-2 text-sm leading-relaxed sm:min-h-[3.75rem] sm:text-[15px] lg:px-4 lg:py-3 lg:text-base dark:bg-slate-800"
        >
          {f.message}
        </p>

        {/* 操作 */}
        <div className={`grid grid-cols-2 gap-2 ${reduced ? 'sm:grid-cols-4' : 'sm:grid-cols-5'}`}>
          <button type="button" className={btn} onClick={() => go(pos - 1)} disabled={pos === 0}>
            <ChevronLeft size={18} aria-hidden />
            1手戻る
          </button>
          <button type="button" className={primary} onClick={() => go(pos + 1)} disabled={done}>
            1手進む
            <ChevronRight size={18} aria-hidden />
          </button>
          <button type="button" className={btn} onClick={() => go(0)} disabled={pos === 0}>
            <RotateCcw size={16} aria-hidden />
            最初から
          </button>
          <button type="button" className={btn} onClick={() => go(last)} disabled={done}>
            最後まで
            <ChevronsRight size={18} aria-hidden />
          </button>
          {!reduced && (
            <button type="button" className={`${btn} col-span-2 sm:col-span-1`} onClick={togglePlay} aria-pressed={playing}>
              {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
              {playing ? '一時停止' : '自動再生'}
            </button>
          )}
        </div>

        {/* 最初の並び */}
        <div className="flex flex-wrap items-center gap-2 text-sm lg:text-base">
          <span className="font-bold text-slate-600 dark:text-slate-300">別の並びで試す：</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => choosePreset(p.id)}
              aria-label={`${p.name}の並びを新しく作る`}
              className="rounded-full border-2 border-slate-300 bg-white px-3 py-1 text-sm font-bold text-slate-700 lg:px-4 lg:text-base hover:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-400"
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* 凡例と注記 */}
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs lg:gap-x-5 lg:text-sm">
          {LEGEND[alg].map((s) => (
            <span key={s} className="flex items-center gap-1">
              <Tag state={s}>{s === 'min' ? '最小候補' : STATE[s].tag}</Tag>
              <span className="text-slate-600 dark:text-slate-300">{STATE[s].legend}</span>
            </span>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-slate-500 lg:text-sm dark:text-slate-400">{NOTES[alg]}</p>
      </div>
    </MotionConfig>
  )
}

function barStyle(s: State, v: number): CSSProperties {
  const st = STATE[s]
  const w = s === 'swap' || s === 'pivot' || s === 'min' || s === 'compare' ? 3 : 2
  return {
    height: `calc(var(--bar-max) * ${v} / ${MAX_VALUE})`,
    background: st.fill,
    borderStyle: 'solid',
    borderColor: st.stroke,
    borderWidth: `${w}px ${w}px 0`,
  }
}

function Tag({ state, children }: { state: State; children: ReactNode }) {
  const st = STATE[state]
  return (
    <span
      className="inline-flex items-center whitespace-nowrap rounded px-1 text-[11px] leading-[18px] font-bold lg:px-1.5 lg:text-sm lg:leading-6"
      style={{
        color: C.fg,
        background: st.fill,
        boxShadow: `inset 0 0 0 1.5px ${st.stroke}`,
      }}
    >
      {children}
    </span>
  )
}

function Counter({ label, value }: { label: string; value: number }) {
  return (
    <span className="rounded-lg bg-white px-2.5 py-1 shadow-sm ring-1 ring-slate-200 lg:px-3 dark:bg-slate-800 dark:ring-slate-700">
      {label} <span className="font-mono text-base font-bold tabular-nums lg:text-lg">{value}</span> 回
    </span>
  )
}
