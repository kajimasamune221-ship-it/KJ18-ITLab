import { useMemo, useRef, useState, type ReactNode } from 'react'
import { C, Svg } from './kit'
import {
  MAX_AMOUNT,
  MAX_RATE_PERCENT,
  MONEY_UNITS,
  clean,
  computeBreakEven,
  fmtNum,
  fmtPercent,
  isRounded,
  niceAxis,
  parseAmount,
  salesForProfit,
  type BreakEvenInput,
  type BreakEvenResult,
  type CostMode,
  type MoneyUnit,
} from '../lib/breakevencalc'

interface Preset {
  label: string
  sales: string
  fixed: string
  mode: CostMode
  variable: string
  rate: string
}

const PRESETS: Preset[] = [
  { label: '例1：黒字', sales: '1000', fixed: '200', mode: 'amount', variable: '600', rate: '60' },
  { label: '例2：赤字', sales: '300', fixed: '160', mode: 'amount', variable: '180', rate: '60' },
  { label: '例3：変動費率で入力', sales: '800', fixed: '150', mode: 'rate', variable: '560', rate: '70' },
  { label: '例4：割り切れない', sales: '600', fixed: '250', mode: 'rate', variable: '240', rate: '40' },
]

/**
 * 損益分岐点ツール：売上高・固定費・変動費（または変動費率）を入れると、
 * 損益分岐点売上高＝固定費÷(1−変動費率) と利益を計算し、
 * 売上高線と総費用線の交点（損益分岐点）をグラフで示す。
 */
export default function BreakEvenCalc() {
  const [unit, setUnit] = useState<MoneyUnit>('万円')
  const [mode, setMode] = useState<CostMode>('amount')
  const [salesText, setSalesText] = useState('1000')
  const [fixedText, setFixedText] = useState('200')
  const [variableText, setVariableText] = useState('600')
  const [rateText, setRateText] = useState('60')
  const [targetText, setTargetText] = useState('300')

  const sales = parseAmount(salesText)
  const fixed = parseAmount(fixedText)
  const variable = parseAmount(variableText)
  const ratePct = parseAmount(rateText)

  const salesErr =
    sales === null ? '0 以上の数を入力してください' : sales <= 0 ? '売上高は 0 より大きい数にしてください' : sales > MAX_AMOUNT ? '1億までの数にしてください' : ''
  const fixedErr = fixed === null ? '0 以上の数を入力してください' : fixed > MAX_AMOUNT ? '1億までの数にしてください' : ''
  const variableErr =
    mode !== 'amount' ? '' : variable === null ? '0 以上の数を入力してください' : variable > MAX_AMOUNT ? '1億までの数にしてください' : ''
  const rateErr =
    mode !== 'rate' ? '' : ratePct === null ? '0 以上の数を入力してください' : ratePct > MAX_RATE_PERCENT ? '1,000% までの数にしてください' : ''
  const allOk = !salesErr && !fixedErr && !variableErr && !rateErr

  // 入力の途中（空欄など）でも表示が消えないよう、直前の正しい入力で表示を続ける
  const lastGood = useRef<BreakEvenInput>({ sales: 1000, fixed: 200, mode: 'amount', variableCost: 600, ratePercent: 60 })
  if (allOk) {
    lastGood.current = { sales: sales!, fixed: fixed!, mode, variableCost: variable ?? 0, ratePercent: ratePct ?? 0 }
  }
  const input = lastGood.current
  const res = useMemo(() => computeBreakEven(input), [input])

  const target = parseAmount(targetText)
  const targetSales = target === null ? null : salesForProfit(input, target)

  function switchMode(m: CostMode) {
    if (m === mode) return
    // 切り替えても同じ条件になるよう、もう一方の入力欄を計算し直して入れる
    if (m === 'rate' && sales && sales > 0 && variable !== null) setRateText(String(clean(Math.round((variable / sales) * 1e6) / 1e4)))
    if (m === 'amount' && sales !== null && ratePct !== null) setVariableText(String(clean((sales * ratePct) / 100)))
    setMode(m)
  }

  function applyPreset(p: Preset) {
    setSalesText(p.sales)
    setFixedText(p.fixed)
    setVariableText(p.variable)
    setRateText(p.rate)
    setMode(p.mode)
  }

  const u = unit
  const n = (x: number) => fmtNum(x)
  // 変動費率で入れたとき（12.345% → 0.12345 など）も式の数が丸まらないよう、小数 6 桁まで出す（丸めたら「約」）
  const rateStr = fmtNum(res.rate, 6)
  const rateApprox = isRounded(res.rate, 4)
  const marginStr = fmtNum(res.marginRate, 6)

  const pill = (active: boolean) =>
    `cursor-pointer rounded-full border-2 px-3 py-1 ${
      active
        ? 'border-teal-700 bg-teal-700 font-bold text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950'
        : 'border-slate-300 bg-white hover:border-teal-600 dark:border-slate-600 dark:bg-slate-800'
    }`

  return (
    <div className="space-y-5 text-[15px] lg:space-y-6 lg:text-base">
      {/* 入力 */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 text-sm lg:gap-2 lg:text-base">
          <span className="text-slate-600 dark:text-slate-300">例：</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p)}
              aria-label={`${p.label}（売上高 ${p.sales}・固定費 ${p.fixed}・${p.mode === 'amount' ? `変動費 ${p.variable}` : `変動費率 ${p.rate}%`}）を入れる`}
              className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 hover:border-teal-600 lg:px-3.5 lg:py-1 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-teal-400"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm lg:gap-x-6 lg:text-base">
          <fieldset className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <legend className="sr-only">変動費の入れ方</legend>
            <span aria-hidden className="text-slate-600 dark:text-slate-300">
              変動費の入れ方：
            </span>
            {(
              [
                { m: 'amount', label: '金額' },
                { m: 'rate', label: '変動費率（%）' },
              ] as const
            ).map((o) => (
              <label key={o.m} className={pill(mode === o.m)}>
                <input type="radio" name="be-mode" className="sr-only" checked={mode === o.m} onChange={() => switchMode(o.m)} />
                {mode === o.m && <span aria-hidden>✓ </span>}
                {o.label}
              </label>
            ))}
          </fieldset>
          <label className="flex items-center gap-1.5">
            <span className="text-slate-600 dark:text-slate-300">金額の単位：</span>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as MoneyUnit)}
              className="rounded-lg border-2 border-slate-300 bg-white px-1 py-1 dark:border-slate-600 dark:bg-slate-800"
            >
              {MONEY_UNITS.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:gap-5">
          <NumField id="be-sales" label="売上高" value={salesText} onChange={setSalesText} error={salesErr} suffix={u} />
          <NumField id="be-fixed" label="固定費" value={fixedText} onChange={setFixedText} error={fixedErr} suffix={u} note="売上に関係なくかかる費用（家賃・人件費など）" />
          {mode === 'amount' ? (
            <NumField
              id="be-var"
              label="変動費"
              value={variableText}
              onChange={setVariableText}
              error={variableErr}
              suffix={u}
              note="売上に比例して増える費用（材料費・仕入れなど）"
            />
          ) : (
            <NumField id="be-rate" label="変動費率" value={rateText} onChange={setRateText} error={rateErr} suffix="%" note="売上高に対する変動費の割合">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.min(100, ratePct ?? 0)}
                onChange={(e) => setRateText(e.target.value)}
                className="w-full accent-teal-700"
                aria-label="変動費率（%）のスライダー"
              />
            </NumField>
          )}
        </div>
        {!allOk && (
          <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 lg:text-base dark:bg-amber-950 dark:text-amber-200">
            入力を直すと計算し直します（下は直前の正しい値での結果）。
          </p>
        )}
      </div>

      {/* グラフ：入力欄のすぐ下に置く（値を変えたら、スクロールしないで線と交点の動きが見えるように）。計算の手順はグラフの下 */}
      <section className="space-y-2">
        <h3 className="font-bold">
          グラフ <span className="text-xs font-normal text-slate-500 lg:text-sm dark:text-slate-400">売上高線と総費用線が交わる点が損益分岐点</span>
        </h3>
        {/* 広い画面では、グラフの高さを「画面の高さ − 例のボタン・入力欄の分」までに抑える（例のボタンからグラフの下端までが1画面に収まる。
            低すぎて読めなくならないよう 22rem は残す） */}
        <div className="lg:[&_svg]:max-h-[max(22rem,calc(100dvh-20rem))]">
          <Chart res={res} unit={u} />
        </div>
        <p className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">
          総費用線＝固定費＋変動費。売上高が 0 のときも固定費の分だけ費用がかかるので、総費用線は固定費の高さから始まる。
          {res.breakEven !== null
            ? '交点より右（売上高線が上）が利益、左（総費用線が上）が損失。'
            : res.fixed === 0 && res.rate === 1
              ? 'いまは総費用線が売上高線と重なっていて、どの売上高でも利益は 0。'
              : 'いまは総費用線がいつも売上高線より上にあり、2本の線は交わらない（損益分岐点が無い）。'}
        </p>
      </section>

      {/* 計算の手順 */}
      <ol className="space-y-2 rounded-xl bg-slate-100 p-3 text-sm sm:text-[15px] lg:space-y-2.5 lg:p-4 lg:text-base dark:bg-slate-800">
        <Step mark="①" title={input.mode === 'amount' ? '変動費率' : '変動費'}>
          {input.mode === 'amount' ? (
            <>
              変動費 ÷ 売上高 = <Num>{n(res.variableCost)}</Num> ÷ <Num>{n(res.sales)}</Num> = <Num strong>{fmtNum(res.rate, 4)}</Num>
              <span className="whitespace-nowrap">（{fmtPercent(res.rate)}）</span>
            </>
          ) : (
            <>
              売上高 × 変動費率 = <Num>{n(res.sales)}</Num> × <Num>{rateStr}</Num> = <Num strong>{n(res.variableCost)}</Num> {u}
            </>
          )}
        </Step>
        <Step mark="②" title="1 − 変動費率" note="売上のうち、固定費をまかなって利益になる分の割合（限界利益率）">
          {rateApprox && input.mode === 'amount' ? (
            <>
              (売上高 − 変動費) ÷ 売上高 = <Num>{n(res.contribution)}</Num> ÷ <Num>{n(res.sales)}</Num> = <Num strong>{fmtNum(res.marginRate, 4)}</Num>
            </>
          ) : (
            <>
              1 − <Num>{rateStr}</Num> = <Num strong>{marginStr}</Num>
            </>
          )}
        </Step>
        <Step mark="③" title="損益分岐点売上高">
          {res.breakEven === null ? (
            <span className="text-red-700 dark:text-red-300">
              1 − 変動費率 が 0 以下なので、損益分岐点は無い。売上を増やしても、変動費がそれと同じかそれ以上に増えるため、利益が出ない。
            </span>
          ) : (
            <>
              固定費 ÷ (1 − 変動費率) = <Num>{n(res.fixed)}</Num> ÷{' '}
              {rateApprox && input.mode === 'amount' ? (
                <>
                  (<Num>{n(res.contribution)}</Num> ÷ <Num>{n(res.sales)}</Num>) = <Num>{n(res.fixed)}</Num> × <Num>{n(res.sales)}</Num> ÷{' '}
                  <Num>{n(res.contribution)}</Num>
                </>
              ) : (
                <Num>{marginStr}</Num>
              )}{' '}
              ={' '}
              <span className="font-mono text-lg font-bold whitespace-nowrap text-teal-800 dark:text-teal-300">
                {n(res.breakEven)} {u}
              </span>
            </>
          )}
        </Step>
        <Step mark="④" title="利益">
          売上高 − 変動費 − 固定費 = <Num>{n(res.sales)}</Num> − <Num>{n(res.variableCost)}</Num> − <Num>{n(res.fixed)}</Num> ={' '}
          <span
            className={`font-mono text-lg font-bold whitespace-nowrap ${
              res.profit > 0 ? 'text-green-700 dark:text-green-400' : res.profit < 0 ? 'text-red-700 dark:text-red-400' : ''
            }`}
          >
            {n(res.profit)} {u}
          </span>{' '}
          <ProfitTag profit={res.profit} unit={u} hasBreakEven={res.breakEven !== null} />
        </Step>
        {res.breakEven !== null && !rateApprox && (
          <li className="text-xs text-slate-600 lg:text-sm dark:text-slate-300">
            確かめ：(売上高 − 損益分岐点売上高) × (1 − 変動費率) = (<Num>{n(res.sales)}</Num> − <Num>{n(res.breakEven)}</Num>) × <Num>{marginStr}</Num> ={' '}
            {/* (売上高 − 損益分岐点売上高) × (1 − 変動費率) は 売上高 − 変動費 − 固定費 と等しい。割り算の誤差を避けて利益をそのまま出す */}
            <Num>{n(res.profit)}</Num>。
            {res.profit >= 0 ? '損益分岐点を超えた売上の分だけ利益になる。' : '損益分岐点に足りない売上の分だけ損失になる。'}
          </li>
        )}
      </ol>

      {/* ほかの指標 */}
      <dl className="grid gap-2 sm:grid-cols-3 lg:gap-3">
        <Item label="限界利益（売上高 − 変動費）" value={`${n(res.contribution)} ${u}`} />
        <Item label="損益分岐点比率（損益分岐点売上高 ÷ 売上高）" value={res.bepRatio === null ? '—' : fmtPercent(res.bepRatio, 1)} />
        <Item
          label="安全余裕率（1 − 損益分岐点比率）"
          value={res.safetyMargin === null ? '—' : fmtPercent(res.safetyMargin, 1)}
          note={res.safetyMargin === null ? undefined : res.safetyMargin < 0 ? 'マイナス＝赤字' : '大きいほど赤字になりにくい'}
        />
      </dl>

      {/* 目標利益 */}
      <section className="space-y-2 rounded-xl border border-slate-200 p-3 lg:p-4 dark:border-slate-700">
        <h3 className="font-bold">目標利益を出すのに必要な売上高</h3>
        <div className="flex flex-wrap items-center gap-2 text-sm lg:text-base">
          <label htmlFor="be-target">目標利益</label>
          <input
            id="be-target"
            value={targetText}
            onChange={(e) => setTargetText(e.target.value)}
            inputMode="decimal"
            autoComplete="off"
            aria-invalid={target === null}
            className={`w-28 rounded-lg border-2 bg-white px-2 py-1 font-mono text-base lg:w-36 dark:bg-slate-800 ${
              target === null ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'
            }`}
          />
          <span>{u}</span>
        </div>
        {target === null ? (
          <p className="text-sm text-red-600 lg:text-base dark:text-red-400">0 以上の数を入力してください。</p>
        ) : targetSales === null ? (
          <p className="text-sm lg:text-base">1 − 変動費率 が 0 以下なので、どれだけ売っても利益は出ない。</p>
        ) : (
          <p className="text-sm lg:text-base">
            (固定費 ＋ 目標利益) ÷ (1 − 変動費率) = (<Num>{n(res.fixed)}</Num> ＋ <Num>{n(target)}</Num>) ÷{' '}
            {rateApprox && input.mode === 'amount' ? (
              <>
                (<Num>{n(res.contribution)}</Num> ÷ <Num>{n(res.sales)}</Num>)
              </>
            ) : (
              <Num>{marginStr}</Num>
            )}{' '}
            = <span className="font-mono text-lg font-bold whitespace-nowrap">{n(targetSales)} {u}</span>
          </p>
        )}
        <p className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">目標利益を 0 にすると、損益分岐点売上高と同じになる。</p>
      </section>

      <p className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">
        変動費率は、売上高が変わっても一定とみなして計算する。損益分岐点では 売上高 ＝ 総費用（利益 0）になる。
      </p>
    </div>
  )
}

/* ---------------- 入力・表示の部品 ---------------- */

function NumField({
  id,
  label,
  value,
  onChange,
  error,
  suffix,
  note,
  children,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  error: string
  suffix: string
  note?: string
  children?: ReactNode
}) {
  const describedBy = [error ? `${id}-err` : '', note ? `${id}-note` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div className="flex min-w-0 flex-col gap-1 text-sm lg:text-base">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <span className="flex items-center gap-1.5">
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={`w-full min-w-0 rounded-lg border-2 bg-white px-2 py-1.5 font-mono text-base lg:px-3 lg:py-2 lg:text-lg dark:bg-slate-800 ${
            error ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'
          }`}
        />
        <span className="shrink-0 text-slate-600 dark:text-slate-300">{suffix}</span>
      </span>
      {children}
      {error && (
        <span id={`${id}-err`} className="text-xs text-red-600 lg:text-sm dark:text-red-400">
          {error}
        </span>
      )}
      {note && (
        <span id={`${id}-note`} className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">
          {note}
        </span>
      )}
    </div>
  )
}

function Step({ mark, title, note, children }: { mark: string; title: string; note?: string; children: ReactNode }) {
  return (
    <li>
      <span className="font-bold">
        {mark} {title}：
      </span>
      {children}
      {note && <span className="block text-xs text-slate-600 lg:text-sm dark:text-slate-300">{note}</span>}
    </li>
  )
}

function Num({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return <span className={`font-mono whitespace-nowrap ${strong ? 'font-bold' : ''}`}>{children}</span>
}

function ProfitTag({ profit, unit, hasBreakEven }: { profit: number; unit: string; hasBreakEven: boolean }) {
  if (profit > 0) return <span className="rounded bg-green-700 px-1.5 text-xs font-bold lg:text-sm whitespace-nowrap text-white dark:bg-green-400 dark:text-slate-950">黒字</span>
  if (profit < 0)
    return (
      <span className="rounded bg-red-700 px-1.5 text-xs font-bold lg:text-sm whitespace-nowrap text-white dark:bg-red-400 dark:text-slate-950">
        赤字（損失 {fmtNum(-profit)} {unit}）
      </span>
    )
  return (
    <span className="rounded bg-teal-700 px-1.5 text-xs font-bold lg:text-sm whitespace-nowrap text-white dark:bg-teal-400 dark:text-slate-950">
      {/* 変動費率 100%・固定費 0 のときは、どの売上高でも利益 0（損益分岐点は1点に決まらない） */}
      {hasBreakEven ? '損益分岐点ちょうど' : '利益も損失も 0'}
    </span>
  )
}

function Item({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg bg-slate-100 px-3 py-2 lg:px-4 lg:py-3 dark:bg-slate-800">
      <dt className="text-xs text-slate-600 lg:text-sm dark:text-slate-300">{label}</dt>
      <dd className="font-mono font-bold lg:mt-0.5 lg:text-xl">
        {value}
        {note && <span className="block font-sans text-xs font-normal text-slate-500 lg:text-sm dark:text-slate-400">{note}</span>}
      </dd>
    </div>
  )
}

/* ---------------- グラフ ---------------- */

const W = 720
const X0 = 92
const X1 = 572
const Y0 = 64
const Y1 = 344
const ROW2 = Y1 + 42
const ROW3 = Y1 + 68
const PILL_H = 22

type Rect = { x: number; y: number; w: number; h: number }
type Seg = [number, number, number, number]

/** 文字の幅の見積もり（半角は 0.6 文字ぶん、全角は 1 文字ぶん） */
function textW(s: string, fs: number): number {
  let w = 0
  for (const ch of s) w += /[\x20-\x7e]/.test(ch) ? fs * 0.6 : fs
  return w
}

/** 線分が（pad だけ広げた）長方形と交わるか（Liang–Barsky） */
function segHitsRect([x1, y1, x2, y2]: Seg, r: Rect, pad: number): boolean {
  const xmin = r.x - pad
  const xmax = r.x + r.w + pad
  const ymin = r.y - pad
  const ymax = r.y + r.h + pad
  const dx = x2 - x1
  const dy = y2 - y1
  const p = [-dx, dx, -dy, dy]
  const q = [x1 - xmin, xmax - x1, y1 - ymin, ymax - y1]
  let t0 = 0
  let t1 = 1
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false
      continue
    }
    const t = q[i] / p[i]
    if (p[i] < 0) {
      if (t > t1) return false
      if (t > t0) t0 = t
    } else {
      if (t < t0) return false
      if (t < t1) t1 = t
    }
  }
  return true
}

/** 2本の線分が交わるか（端どうしが触れるだけのものも含む） */
function segsCross([x1, y1, x2, y2]: Seg, [x3, y3, x4, y4]: Seg): boolean {
  const d = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
  const d1 = d(x3, y3, x4, y4, x1, y1)
  const d2 = d(x3, y3, x4, y4, x2, y2)
  const d3 = d(x1, y1, x2, y2, x3, y3)
  const d4 = d(x1, y1, x2, y2, x4, y4)
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true
  const on = (ax: number, ay: number, bx: number, by: number, px: number, py: number) =>
    Math.min(ax, bx) - 0.5 <= px && px <= Math.max(ax, bx) + 0.5 && Math.min(ay, by) - 0.5 <= py && py <= Math.max(ay, by) + 0.5
  return (
    (d1 === 0 && on(x3, y3, x4, y4, x1, y1)) ||
    (d2 === 0 && on(x3, y3, x4, y4, x2, y2)) ||
    (d3 === 0 && on(x1, y1, x2, y2, x3, y3)) ||
    (d4 === 0 && on(x1, y1, x2, y2, x4, y4))
  )
}

function rectsOverlap(a: Rect, b: Rect, pad: number): boolean {
  return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad
}

interface Placed {
  text: string
  fs: number
  cx: number
  cy: number
  rect: Rect
  bold?: boolean
  bg?: boolean
  leader?: Seg
}

/** グラフの中の文字の置き場所を、線・ほかの文字と重ならない候補から選ぶ */
class Placer {
  segs: Seg[] = []
  rects: Rect[] = []
  bounds: Rect = { x: X0 + 3, y: Y0 + 2, w: X1 - X0 - 6, h: Y1 - Y0 - 5 }

  free(r: Rect): boolean {
    const b = this.bounds
    if (r.x < b.x || r.y < b.y || r.x + r.w > b.x + b.w || r.y + r.h > b.y + b.h) return false
    if (this.segs.some((s) => segHitsRect(s, r, 3))) return false
    return !this.rects.some((o) => rectsOverlap(o, r, 3))
  }

  /** 置いた文字の枠（引き出し線がほかの文字を横切らないかの確認に使う） */
  labelRects: Rect[] = []

  /**
   * 中心の候補を順に試し、最初に空いている所に置く。
   * anchor があって候補がどれも埋まっているときは、グラフの中の空いている所を anchor に近い順に探し、引き出し線でつなぐ
   * （損益分岐点が原点の近くにある・利益の幅がとても細い、など）
   */
  place(text: string, fs: number, centers: [number, number][], opts: { bold?: boolean; bg?: boolean; anchor?: [number, number] } = {}): Placed | null {
    const w = textW(text, fs) + (opts.bg ? 8 : 0)
    const h = fs * 1.2 + (opts.bg ? 4 : 0)
    const leaderTo = (rect: Rect): Seg | undefined => {
      if (!opts.anchor) return undefined
      const [ax, ay] = opts.anchor
      const nx = Math.max(rect.x, Math.min(ax, rect.x + rect.w))
      const ny = Math.max(rect.y, Math.min(ay, rect.y + rect.h))
      return Math.hypot(nx - ax, ny - ay) > 18 ? [ax, ay, nx, ny] : undefined
    }
    const commit = (cx: number, cy: number, rect: Rect, leader: Seg | undefined): Placed => {
      this.rects.push(rect)
      this.labelRects.push(rect)
      if (leader) this.segs.push(leader)
      return { text, fs, cx, cy, rect, bold: opts.bold, bg: opts.bg, leader }
    }
    for (const [cx, cy] of centers) {
      const rect = { x: cx - w / 2, y: cy - h / 2, w, h }
      if (this.free(rect)) return commit(cx, cy, rect, leaderTo(rect))
    }
    if (!opts.anchor) return null
    const [ax, ay] = opts.anchor
    const b = this.bounds
    const grid: [number, number][] = []
    for (let cy = b.y + h / 2 + 1; cy <= b.y + b.h - h / 2 - 1; cy += 6) for (let cx = b.x + w / 2 + 1; cx <= b.x + b.w - w / 2 - 1; cx += 6) grid.push([cx, cy])
    grid.sort((p, q) => Math.hypot(p[0] - ax, p[1] - ay) - Math.hypot(q[0] - ax, q[1] - ay))
    // 1回目：引き出し線が線（売上高線など）も文字も横切らない所。2回目：文字だけ避ける
    for (const avoidLines of [true, false]) {
      for (const [cx, cy] of grid) {
        const rect = { x: cx - w / 2, y: cy - h / 2, w, h }
        if (!this.free(rect)) continue
        const leader = leaderTo(rect)
        if (leader) {
          if (this.labelRects.some((r) => segHitsRect(leader, r, 2))) continue
          if (avoidLines) {
            // 起点（線の上の点）のすぐ近くは除いて調べる
            const len = Math.hypot(leader[2] - ax, leader[3] - ay)
            const t = Math.min(0.9, 10 / len)
            const part: Seg = [ax + (leader[2] - ax) * t, ay + (leader[3] - ay) * t, leader[2], leader[3]]
            if (this.segs.some((s) => segsCross(part, s))) continue
          }
        }
        return commit(cx, cy, rect, leader)
      }
    }
    return null
  }
}

/** 点 (ax, ay) のまわりの候補（dirs の順に、近い所から） */
function around(ax: number, ay: number, w: number, h: number, dirs: [number, number][]): [number, number][] {
  const out: [number, number][] = []
  for (const gap of [8, 16, 28, 44, 62]) for (const [dx, dy] of dirs) out.push([ax + dx * (gap + w / 2), ay + dy * (gap + h / 2)])
  return out
}

function Chart({ res, unit }: { res: BreakEvenResult; unit: MoneyUnit }) {
  const g = useMemo(() => layout(res), [res])
  const title = `損益分岐点のグラフ。横軸は売上高、縦軸は金額（${unit}）。${
    res.breakEven === null ? '総費用線が売上高線と交わらず、損益分岐点は無い' : `売上高線と総費用線は売上高 ${fmtNum(res.breakEven)} で交わる`
  }。いまの売上高 ${fmtNum(res.sales)} では${res.profit >= 0 ? `利益 ${fmtNum(res.profit)}` : `損失 ${fmtNum(-res.profit)}`}`

  return (
    <Svg w={W} h={g.h} title={title}>
      {/* 凡例（グラフに出ている範囲だけ） */}
      {g.legend.map((l, i) => (
        <g key={l.text}>
          <rect x={24 + i * 172} y={12} width={16} height={14} rx={3} fill={l.fill} stroke={l.stroke} />
          <text x={46 + i * 172} y={24} fontSize={12} fill={C.fg}>
            {l.text}
          </text>
        </g>
      ))}

      {/* 目盛りと補助線 */}
      {g.yTicks.map((t) => (
        <g key={`y${t.v}`}>
          <line x1={X0} y1={t.y} x2={X1} y2={t.y} stroke={C.line} strokeOpacity={0.35} />
          <text x={X0 - 8} y={t.y + 4} textAnchor="end" fontSize={12} fill={C.muted}>
            {fmtNum(t.v, 2, false)}
          </text>
        </g>
      ))}
      {g.xTicks.map((t) => (
        <g key={`x${t.v}`}>
          <line x1={t.x} y1={Y0} x2={t.x} y2={Y1} stroke={C.line} strokeOpacity={0.35} />
          {t.show && (
            <text x={t.x} y={Y1 + 18} textAnchor="middle" fontSize={12} fill={C.muted}>
              {fmtNum(t.v, 2, false)}
            </text>
          )}
        </g>
      ))}
      <text x={X0} y={Y0 - 16} textAnchor="middle" fontSize={12} fill={C.muted}>
        金額（{unit}）
      </text>
      <text x={X1 + 8} y={Y1 + 2} fontSize={12} fill={C.muted}>
        売上高（{unit}）
      </text>

      {/* 利益・損失の範囲 */}
      {g.profitPoly && <polygon points={g.profitPoly} fill={C.okSoft} />}
      {g.lossPoly && <polygon points={g.lossPoly} fill={C.warnSoft} />}

      {/* 軸 */}
      <line x1={X0} y1={Y1} x2={X1} y2={Y1} stroke={C.muted} strokeWidth={1.5} />
      <line x1={X0} y1={Y0} x2={X0} y2={Y1} stroke={C.muted} strokeWidth={1.5} />

      {/* 縦の補助線（いまの売上高・損益分岐点から軸の下の札まで） */}
      <line x1={g.sx} y1={g.sLow} x2={g.sx} y2={g.sPillY - PILL_H / 2} stroke={C.muted} strokeWidth={1.5} strokeDasharray="4 4" />
      {g.bep && <line x1={g.bep.x} y1={g.bep.y} x2={g.bep.x} y2={ROW2 - PILL_H / 2} stroke={C.accent} strokeWidth={2} strokeDasharray="5 4" />}

      {/* 3本の線 */}
      <line x1={X0} y1={g.yF} x2={X1} y2={g.yF} stroke={C.muted} strokeWidth={2} strokeDasharray="7 5" />
      <line x1={X0} y1={g.yF} x2={X1} y2={g.costEndY} stroke={C.amber} strokeWidth={3} />
      <line x1={X0} y1={Y1} x2={X1} y2={g.salesEndY} stroke={C.info} strokeWidth={3} />

      {/* いまの売上高での利益（損失）の幅 */}
      {Math.abs(g.sSalesY - g.sCostY) > 0.5 && (
        <g stroke={res.profit >= 0 ? C.ok : C.warn} strokeWidth={4}>
          <line x1={g.sx} y1={g.sSalesY} x2={g.sx} y2={g.sCostY} />
          <line x1={g.sx - 6} y1={g.sSalesY} x2={g.sx + 6} y2={g.sSalesY} strokeWidth={2.5} />
          <line x1={g.sx - 6} y1={g.sCostY} x2={g.sx + 6} y2={g.sCostY} strokeWidth={2.5} />
        </g>
      )}
      <circle cx={g.sx} cy={g.sCostY} r={4.5} fill={C.amber} stroke={C.bg} strokeWidth={1.5} />
      <circle cx={g.sx} cy={g.sSalesY} r={4.5} fill={C.info} stroke={C.bg} strokeWidth={1.5} />

      {/* 損益分岐点 */}
      {g.bep && <circle cx={g.bep.x} cy={g.bep.y} r={6.5} fill={C.accent} stroke={C.bg} strokeWidth={2} />}

      {/* 線の名前（右端） */}
      {g.ends.map((e) => (
        <g key={e.text}>
          {Math.abs(e.labelY - e.lineY) > 2 && <line x1={X1 + 1} y1={e.lineY} x2={X1 + 6} y2={e.labelY} stroke={e.color} strokeWidth={1.5} />}
          <text x={X1 + 8} y={e.labelY + 4.5} fontSize={13} fontWeight={700} fill={C.fg}>
            {e.text}
          </text>
          <line x1={X1 + 8 + textW(e.text, 13) + 4} y1={e.labelY} x2={X1 + 8 + textW(e.text, 13) + 22} y2={e.labelY} stroke={e.color} strokeWidth={3} strokeDasharray={e.dashed ? '5 3' : undefined} />
        </g>
      ))}

      {/* グラフの中の文字 */}
      {g.labels.map((l) => (
        <g key={l.text}>
          {l.leader && <line x1={l.leader[0]} y1={l.leader[1]} x2={l.leader[2]} y2={l.leader[3]} stroke={C.muted} strokeWidth={1.2} />}
          {l.bg && <rect x={l.rect.x} y={l.rect.y} width={l.rect.w} height={l.rect.h} rx={4} fill={C.bg} fillOpacity={0.88} stroke={C.line} strokeWidth={1} />}
          <text x={l.cx} y={l.cy + l.fs * 0.36} textAnchor="middle" fontSize={l.fs} fontWeight={l.bold ? 700 : 400} fill={C.fg}>
            {l.text}
          </text>
        </g>
      ))}

      {/* 軸の下の札 */}
      {g.pills.map((p) => (
        <g key={p.text}>
          <rect x={p.x - p.w / 2} y={p.y - PILL_H / 2} width={p.w} height={PILL_H} rx={PILL_H / 2} fill={p.accent ? C.accent : C.panel} stroke={p.accent ? C.accent : C.line} />
          <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={p.accent ? C.bg : C.fg}>
            {p.text}
          </text>
        </g>
      ))}
    </Svg>
  )
}

/** グラフの座標と、文字の置き場所を決める */
function layout(res: BreakEvenResult) {
  const S = res.sales
  const F = res.fixed
  const r = res.rate
  const bep = res.breakEven
  const xAxis = niceAxis(Math.max(S, bep ?? 0) * 1.2)
  const xMax = xAxis.max
  const cost = (x: number) => F + r * x
  // 損益分岐点があれば、横軸の最大でも 総費用 ≦ 売上高 なので縦軸は横軸と同じ目盛りにする
  const yAxis = bep !== null ? xAxis : niceAxis(Math.max(xMax, cost(xMax)))
  const yMax = yAxis.max
  const px = (x: number) => X0 + (x / xMax) * (X1 - X0)
  const py = (y: number) => Y1 - (y / yMax) * (Y1 - Y0)
  const pts = (list: [number, number][]) => list.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(' ')

  const yF = py(F)
  const costEndY = py(cost(xMax))
  const salesEndY = py(xMax)
  const sx = px(S)
  const sSalesY = py(S)
  const sCostY = py(cost(S))
  const sLow = Math.max(sSalesY, sCostY)
  const bepPt = bep === null ? null : { x: px(bep), y: py(bep) }

  // 範囲の塗り
  let profitPoly: string | null = null
  let lossPoly: string | null = null
  if (bep !== null) {
    profitPoly = pts([
      [bep, bep],
      [xMax, xMax],
      [xMax, cost(xMax)],
    ])
    if (F > 0)
      lossPoly = pts([
        [0, 0],
        [0, F],
        [bep, bep],
      ])
  } else if (F > 0 || r > 1) {
    lossPoly = pts([
      [0, 0],
      [0, F],
      [xMax, cost(xMax)],
      [xMax, xMax],
    ])
  }
  const legend = [
    ...(profitPoly ? [{ text: '利益が出る範囲（黒字）', fill: C.okSoft, stroke: C.ok }] : []),
    ...(lossPoly ? [{ text: '損失が出る範囲（赤字）', fill: C.warnSoft, stroke: C.warn }] : []),
  ]

  // 軸の下の札：損益分岐点売上高（2段目）と いまの売上高（重なるなら3段目）
  const pills: { text: string; x: number; y: number; w: number; accent: boolean }[] = []
  const pillAt = (text: string, x: number, y: number, accent: boolean) => {
    const w = textW(text, 12) + 18
    const cx = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x))
    return { text, x: cx, y, w, accent }
  }
  if (bepPt && bep !== null) pills.push(pillAt(`損益分岐点売上高 ${fmtNum(bep)}`, bepPt.x, ROW2, true))
  let sPill = pillAt(`いまの売上高 ${fmtNum(S)}`, sx, ROW2, false)
  if (pills.some((p) => Math.abs(p.x - sPill.x) < (p.w + sPill.w) / 2 + 6)) sPill = { ...sPill, y: ROW3 }
  pills.push(sPill)
  const sPillY = sPill.y
  const h = pills.some((p) => p.y === ROW3) ? ROW3 + 20 : ROW2 + 20

  // 横軸の目盛りの数字：縦の補助線と重なるものは出さない（札に値が出ている）
  const vLines = [sx, ...(bepPt ? [bepPt.x] : [])]
  const xTicks = xAxis.ticks.map((v) => {
    const x = px(v)
    const half = textW(fmtNum(v, 2, false), 12) / 2 + 4
    return { v, x, show: !vLines.some((lx) => Math.abs(lx - x) < half) }
  })
  const yTicks = yAxis.ticks.map((v) => ({ v, y: py(v) }))

  // 線の名前（右端）：近すぎるときは上下にずらす
  const ends = [
    { text: '売上高線', lineY: salesEndY, color: C.info, dashed: false, labelY: salesEndY },
    { text: '総費用線', lineY: costEndY, color: C.amber, dashed: false, labelY: costEndY },
    { text: '固定費線', lineY: yF, color: C.muted, dashed: true, labelY: yF },
  ].sort((a, b) => a.lineY - b.lineY || (a.text === '総費用線' ? -1 : 1))
  const GAP = 18
  const top = Y0 - 6
  const bottom = Y1 - 22
  for (let i = 0; i < ends.length; i++) {
    ends[i].labelY = Math.max(ends[i].labelY, top + i * GAP)
    if (i > 0) ends[i].labelY = Math.max(ends[i].labelY, ends[i - 1].labelY + GAP)
  }
  for (let i = ends.length - 1; i >= 0; i--) {
    const limit = i === ends.length - 1 ? bottom : ends[i + 1].labelY - GAP
    ends[i].labelY = Math.min(ends[i].labelY, limit)
  }

  // グラフの中の文字
  const placer = new Placer()
  placer.segs.push(
    [X0, yF, X1, yF],
    [X0, yF, X1, costEndY],
    [X0, Y1, X1, salesEndY],
    [sx, Y1, sx, Math.min(sSalesY, sCostY)],
  )
  if (bepPt) placer.segs.push([bepPt.x, bepPt.y, bepPt.x, Y1])
  for (const [cx, cy, rr] of [
    [sx, sSalesY, 6],
    [sx, sCostY, 6],
    ...(bepPt ? [[bepPt.x, bepPt.y, 8]] : []),
  ] as [number, number, number][])
    placer.rects.push({ x: cx - rr, y: cy - rr, w: rr * 2, h: rr * 2 })

  const labels: Placed[] = []
  const put = (p: Placed | null) => {
    if (p) labels.push(p)
  }

  if (bepPt) {
    const t = '損益分岐点'
    const w = textW(t, 13) + 8
    put(
      placer.place(
        t,
        13,
        around(bepPt.x, bepPt.y, w, 20, [
          [-1, -1],
          [0, -1],
          [1, 1],
          [1, -1],
          [0, 1],
          [-1, 0],
          [1, 0],
          [-1, 1],
        ]),
        { bold: true, bg: true, anchor: [bepPt.x, bepPt.y] },
      ),
    )
  }

  {
    const t = res.profit > 0 ? `利益 ${fmtNum(res.profit)}` : res.profit < 0 ? `損失 ${fmtNum(-res.profit)}` : '利益 0'
    const w = textW(t, 13) + 8
    const midY = (sSalesY + sCostY) / 2
    const side: [number, number][] =
      res.profit >= 0
        ? [
            [1, 0],
            [-1, 0],
            [1, -1],
            [-1, -1],
            [1, 1],
            [-1, 1],
            [0, -1],
            [0, 1],
          ]
        : [
            [-1, 0],
            [1, 0],
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
            [0, -1],
            [0, 1],
          ]
    put(placer.place(t, 13, around(sx, midY, w, 20, side), { bold: true, bg: true, anchor: [sx, midY] }))
  }

  /** 帯（下の線 lo(x)〜上の線 hi(x)）の中に置く候補。prefX に近い所から */
  const inBand = (text: string, x0: number, x1: number, lo: (x: number) => number, hi: (x: number) => number, prefX: number) => {
    const w = textW(text, 12)
    const cands: [number, number][] = []
    for (let cx = px(x0) + w / 2 + 4; cx <= px(x1) - w / 2 - 4; cx += 6) {
      const x = ((cx - X0) / (X1 - X0)) * xMax
      cands.push([cx, (py(lo(x)) + py(hi(x))) / 2])
    }
    cands.sort((a, b) => Math.abs(a[0] - prefX) - Math.abs(b[0] - prefX))
    put(placer.place(text, 12, cands))
  }
  if (F > 0) inBand('固定費', 0, xMax, () => 0, () => F, X1 - 50)
  if (r > 0) inBand('変動費', 0, xMax, () => F, cost, X1 - 50)
  if (bep !== null && res.profit < 0) inBand('利益', bep, xMax, cost, (x) => x, X1 - 30)
  if (bep !== null && bep > 0 && res.profit > 0) inBand('損失', 0, bep, (x) => x, cost, X0 + 30)

  return {
    h,
    yF,
    costEndY,
    salesEndY,
    sx,
    sSalesY,
    sCostY,
    sLow,
    sPillY,
    bep: bepPt,
    profitPoly,
    lossPoly,
    legend,
    pills,
    xTicks,
    yTicks,
    ends,
    labels,
  }
}
