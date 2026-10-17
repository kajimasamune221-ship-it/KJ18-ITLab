import { Fragment, useState, type ReactNode } from 'react'
import {
  WEIGHTS,
  bin8,
  bitsOf,
  divisionSteps,
  fmt,
  groupBits,
  parseBinary,
  parseDecimal,
  signedOf,
  stepValue,
  toBase,
  toByte,
  twosComplementSteps,
  valueOf,
  weightTerms,
  type BitGroup,
} from '../lib/baseconverter'

const PRESETS = [10, 100, 255, -1, -42, -128]
/** 2・8・16・10進数の答え（広い画面では一回り大きく） */
const BIG = 'font-mono text-lg font-bold lg:text-2xl'
/** 答えに添える補足 */
const NOTE = 'text-xs text-slate-600 lg:text-sm dark:text-slate-300'

/**
 * 基数変換ツール：10進数・2進数のどちらからでも入力でき、2・8・16進数と、
 * 8ビットの各桁の重み（128,64,…,1）、負の数の2の補数（反転して1を足す）を並べて見せる。
 * ビットは押すと 0 と 1 が切り替わる。
 */
export default function BaseConverter() {
  const [byte, setByte] = useState(42)
  const [signed, setSigned] = useState(false)
  const [decText, setDecText] = useState('42')
  const [binText, setBinText] = useState(bin8(42))
  const [notice, setNotice] = useState('')

  const value = valueOf(byte, signed)
  const decOk = parseDecimal(decText) !== null
  const binOk = parseBinary(binText) !== null

  /** 値（とその読み方）を決めて、両方の入力欄をそろえる */
  function apply(b: number, s: boolean, msg = '') {
    setByte(b)
    setSigned(s)
    setDecText(String(valueOf(b, s)))
    setBinText(bin8(b))
    setNotice(msg)
  }

  function onDec(text: string) {
    setDecText(text)
    setNotice('')
    const v = parseDecimal(text)
    if (v === null) return
    // 負の数を入れたら2の補数として、128 以上を入れたら符号なしとして読む
    const s = v < 0 ? true : v > 127 ? false : signed
    setByte(toByte(v))
    setSigned(s)
    setBinText(bin8(toByte(v)))
  }

  function onBin(text: string) {
    setBinText(text)
    setNotice('')
    const b = parseBinary(text)
    if (b === null) return
    setByte(b)
    setDecText(String(valueOf(b, signed)))
  }

  function step(delta: number) {
    const r = stepValue(value, delta, signed)
    const range = signed ? '2の補数の8ビットで表せる範囲（−128〜127）' : '符号なしの8ビットで表せる範囲（0〜255）'
    apply(
      toByte(r.value),
      signed,
      r.overflow ? `${fmt(value)} ${delta > 0 ? 'に 1 を足す' : 'から 1 を引く'}と、${range}をあふれて ${fmt(r.value)} になった（オーバーフロー）` : '',
    )
  }

  const bits = bitsOf(byte)
  const pattern = bin8(byte)
  const trimmed = byte.toString(2)
  const target = value < 0 ? value : value >= 1 && value <= 128 ? -value : null
  const tc = target === null ? null : twosComplementSteps(target)

  // 入力欄は読みやすい幅に抑える（スマホでは横幅いっぱい、広い画面では数字の桁数に合った幅）
  const input = 'w-full rounded-lg border-2 bg-white px-2 py-1.5 font-mono text-base lg:text-lg dark:bg-slate-800'
  const smallBtn =
    'rounded-lg border-2 border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold hover:border-teal-600 lg:px-3 lg:text-base dark:border-slate-600 dark:bg-slate-800 dark:hover:border-teal-400'

  return (
    <div className="space-y-5 text-[15px] sm:text-base lg:space-y-6">
      {/* 入力 */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <div className="flex w-full flex-col gap-1 text-sm sm:w-auto lg:text-base">
            <label htmlFor="bc-dec">10進数（−128〜255）</label>
            <span className="flex gap-1">
              <input
                id="bc-dec"
                value={decText}
                onChange={(e) => onDec(e.target.value)}
                autoComplete="off"
                aria-invalid={!decOk}
                aria-describedby={decOk ? undefined : 'bc-dec-err'}
                className={`${input} min-w-0 flex-1 sm:w-36 sm:flex-none lg:w-44 ${decOk ? 'border-slate-300 dark:border-slate-600' : 'border-red-500'}`}
              />
              <button type="button" className={smallBtn} onClick={() => step(-1)} aria-label="1減らす">
                −1
              </button>
              <button type="button" className={smallBtn} onClick={() => step(1)} aria-label="1増やす">
                ＋1
              </button>
            </span>
            {/* エラー文は列の幅を広げない（sm 以上は w-0＋min-w-full で、列の幅＝入力欄の行の幅の中で折り返す）。
                広げると右隣の「2進数」の入力欄が、打っている最中に右へずれる */}
            {!decOk && (
              <span id="bc-dec-err" className="text-xs text-red-600 sm:w-0 sm:min-w-full lg:text-sm dark:text-red-400">
                −128〜255 の整数を入力してください（下は直前の値のまま）
              </span>
            )}
          </div>
          <div className="flex w-full flex-col gap-1 text-sm sm:w-auto lg:text-base">
            <label htmlFor="bc-bin">2進数（0と1を8桁まで）</label>
            <input
              id="bc-bin"
              value={binText}
              onChange={(e) => onBin(e.target.value)}
              inputMode="numeric"
              autoComplete="off"
              aria-invalid={!binOk}
              aria-describedby={binOk ? undefined : 'bc-bin-err'}
              className={`${input} tracking-widest sm:w-52 lg:w-60 ${binOk ? 'border-slate-300 dark:border-slate-600' : 'border-red-500'}`}
            />
            {!binOk && (
              <span id="bc-bin-err" className="text-xs text-red-600 sm:w-0 sm:min-w-full lg:text-sm dark:text-red-400">
                0 と 1 だけを 1〜8桁で入力してください（下は直前の値のまま）
              </span>
            )}
          </div>
        </div>

        <fieldset className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm lg:text-base">
          <legend className="sr-only">2進数の読み方</legend>
          <span aria-hidden className="text-slate-600 dark:text-slate-300">
            読み方：
          </span>
          {[
            { s: false, label: '符号なし（0〜255）' },
            { s: true, label: '2の補数（−128〜127）' },
          ].map((o) => (
            <label
              key={o.label}
              className={`cursor-pointer rounded-full border-2 px-3 py-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-600 dark:has-[:focus-visible]:outline-teal-400 ${
                signed === o.s
                  ? 'border-teal-700 bg-teal-700 font-bold text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950'
                  : 'border-slate-300 bg-white hover:border-teal-600 dark:border-slate-600 dark:bg-slate-800'
              }`}
            >
              <input type="radio" name="bc-mode" className="sr-only" checked={signed === o.s} onChange={() => apply(byte, o.s)} />
              {signed === o.s && <span aria-hidden>✓ </span>}
              {o.label}
            </label>
          ))}
        </fieldset>

        <div className="flex flex-wrap items-center gap-1.5 text-sm lg:gap-2 lg:text-base">
          <span className="text-slate-600 dark:text-slate-300">例：</span>
          {PRESETS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => apply(toByte(n), n < 0 ? true : n > 127 ? false : signed)}
              aria-label={`10進数に ${fmt(n)} を入れる`}
              className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 font-mono hover:border-teal-600 lg:px-3 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-teal-400"
            >
              {fmt(n)}
            </button>
          ))}
        </div>
        <p aria-live="polite" className={notice ? 'rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 lg:text-base dark:bg-amber-950 dark:text-amber-200' : 'sr-only'}>
          {notice && <span className="font-bold">あふれ：</span>}
          {notice}
        </p>
      </div>

      {/* 各桁の重み */}
      <section className="space-y-2">
        <h3 className="font-bold lg:text-lg">
          各桁の重み <span className="text-xs font-normal text-slate-500 lg:text-sm dark:text-slate-400">ビットを押すと 0 と 1 が切り替わる</span>
        </h3>
        {/* 8つのビットは横幅いっぱいに等分する（広い画面ではビットのボタンも数字も大きくする） */}
        <table className="w-full table-fixed border-separate border-spacing-x-0.5 border-spacing-y-1 text-center font-mono lg:border-spacing-x-1">
          <colgroup>
            <col className="w-12 sm:w-24 lg:w-32" />
          </colgroup>
          <tbody>
            <tr className="text-xs text-slate-500 sm:text-sm lg:text-base dark:text-slate-400">
              <th scope="row" className="text-left font-sans text-[11px] font-normal sm:text-xs lg:text-sm">
                桁
              </th>
              {WEIGHTS.map((_, i) => (
                <td key={i}>
                  2<sup className="text-[11px] lg:text-xs">{7 - i}</sup>
                </td>
              ))}
            </tr>
            <tr className="text-xs font-bold sm:text-sm lg:text-lg">
              <th scope="row" className="text-left font-sans text-[11px] font-normal text-slate-600 sm:text-xs lg:text-sm dark:text-slate-300">
                重み
              </th>
              {WEIGHTS.map((w) => (
                <td key={w}>{w}</td>
              ))}
            </tr>
            <tr>
              <th scope="row" className="text-left font-sans text-[11px] font-normal text-slate-600 sm:text-xs lg:text-sm dark:text-slate-300">
                ビット
              </th>
              {bits.map((bit, i) => (
                <td key={i}>
                  <button
                    type="button"
                    onClick={() => apply(byte ^ (1 << (7 - i)), signed)}
                    aria-label={`2の${7 - i}乗の桁（重み ${WEIGHTS[i]}）：いまは ${bit}。押すと ${bit ? 0 : 1} にする`}
                    aria-pressed={bit === 1}
                    className={`h-10 w-full rounded-md border-2 text-lg font-bold sm:h-11 sm:text-xl lg:h-14 lg:rounded-lg lg:text-3xl ${
                      bit
                        ? 'border-teal-700 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-500 dark:text-slate-950'
                        : 'border-slate-300 bg-white text-slate-500 hover:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {bit}
                  </button>
                </td>
              ))}
            </tr>
            <tr className="text-xs sm:text-sm lg:text-base">
              <th scope="row" className="text-left font-sans text-[11px] leading-tight font-normal text-slate-600 sm:text-xs lg:text-sm dark:text-slate-300">
                2の補数の重み
              </th>
              {WEIGHTS.map((w, i) => (
                <td key={w} className={i === 0 ? 'font-bold text-amber-700 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'}>
                  {i === 0 ? '−128' : w}
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        <ul className="space-y-1.5 text-sm lg:space-y-2 lg:text-base">
          <SumLine active={!signed} title="符号なしとして読む" note="1 の桁の重みを足す">
            <SumExpr byte={byte} signed={false} />
          </SumLine>
          <SumLine
            active={signed}
            title="2の補数として読む"
            note={bits[0] === 0 ? '先頭が 0 なので0以上の数。符号なしと同じ' : '先頭が 1 なので負の数。先頭の重みを −128 として足す'}
          >
            <SumExpr byte={byte} signed />
          </SumLine>
        </ul>
      </section>

      {/* 2・8・16進数 */}
      <section className="space-y-2">
        <h3 className="font-bold lg:text-lg">
          {value < 0 ? (
            <>
              ビット列 <span className="font-mono">{pattern}</span> を8進数・16進数で書く
            </>
          ) : (
            <>
              <span className="font-mono">{value}</span> を2進数・8進数・16進数で書く
            </>
          )}
        </h3>
        {value < 0 && <p className="text-xs text-slate-600 lg:text-sm dark:text-slate-300">負の数は、8ビットの2の補数のビット列をそのまま8進数・16進数に直す。</p>}
        <dl className="space-y-2">
          <Row label="2進数">
            <span className={BIG}>{trimmed}</span>
            {value < 0 && <span className={NOTE}>（8ビットの2の補数）</span>}
            {trimmed.length < 8 && (
              <span className={NOTE}>
                （8ビットで書くと <span className="font-mono">{pattern}</span>）
              </span>
            )}
          </Row>
          <Row label="8進数" note="右から3桁ずつ区切る">
            <Groups groups={groupBits(trimmed, 3)} />
            <span aria-hidden className="lg:text-xl">→</span>
            <span className={BIG}>{toBase(byte, 8)}</span>
          </Row>
          <Row label="16進数" note="右から4桁ずつ区切る">
            <Groups groups={groupBits(trimmed, 4)} />
            <span aria-hidden className="lg:text-xl">→</span>
            <span className={BIG}>{toBase(byte, 16)}</span>
          </Row>
          <Row label="10進数">
            <span className={BIG}>{fmt(value)}</span>
            <span className={NOTE}>（{signed ? '2の補数' : '符号なし'}として読んだ値）</span>
          </Row>
        </dl>
        <p className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">16進数では 10〜15 を A〜F の1文字で書く（A=10, B=11, C=12, D=13, E=14, F=15）。</p>
      </section>

      {/* 2の補数 */}
      <section className="space-y-2 rounded-xl bg-slate-100 p-3 text-sm sm:p-4 lg:space-y-3 lg:px-5 lg:text-base dark:bg-slate-800">
        <h3 className="text-[15px] font-bold sm:text-base lg:text-lg">負の数の表し方（8ビットの2の補数）</h3>
        {tc && target !== null ? (
          <>
            <p>
              <span className="font-mono font-bold">{fmt(target)}</span> を表すには、絶対値 <span className="font-mono">{tc.abs}</span> の0と1を反転して1を足す。
            </p>
            <div className="w-fit space-y-0.5 rounded-lg bg-white px-3 py-2 lg:space-y-1 lg:px-5 lg:py-3 lg:text-xl dark:bg-slate-900">
              <Calc mark="①" bits={tc.absBits} note={`絶対値 ${tc.abs}`} />
              <Calc mark="②" bits={tc.inverted} note="0と1を反転" />
              <Calc mark="＋" bits={'1'.padStart(8, ' ')} note="1を足す" />
              <div className="border-t-2 border-slate-400 dark:border-slate-500" aria-hidden />
              <Calc mark="③" bits={tc.result} note={`${fmt(target)} の2の補数`} strong />
            </div>
            <p>
              確かめ：<span className="font-mono">{tc.absBits}</span>（{tc.abs}）＋ <span className="font-mono">{tc.result}</span>（{fmt(target)}）＝{' '}
              <span className="font-mono">1 00000000</span>。8ビットからあふれた9桁目の 1 を捨てると <span className="font-mono">00000000</span>＝0 になる。
            </p>
            {value > 0 && (
              <button
                type="button"
                onClick={() => apply(toByte(target), true)}
                className="rounded-lg border-2 border-teal-700 px-3 py-1 font-bold text-teal-800 hover:bg-teal-50 dark:border-teal-400 dark:text-teal-300 dark:hover:bg-teal-950"
              >
                {fmt(target)} を入れて確かめる
              </button>
            )}
          </>
        ) : value === 0 ? (
          <p>
            0 は反転すると <span className="font-mono">11111111</span>、1を足すと <span className="font-mono">1 00000000</span>。あふれた 1 を捨てると{' '}
            <span className="font-mono">00000000</span> に戻る。2の補数では 0 の表し方は1通りだけ。
          </p>
        ) : (
          <p>
            <span className="font-mono">{fmt(-value)}</span> は、8ビットの2の補数で表せる範囲（−128〜127）の外なので表せない。いまのビット列{' '}
            <span className="font-mono">{pattern}</span> を2の補数として読むと <span className="font-mono font-bold">{fmt(signedOf(byte))}</span> になる。
          </p>
        )}
        <p className="text-xs text-slate-600 lg:text-sm dark:text-slate-300">
          8ビットで表せる範囲：符号なしなら 0〜255、2の補数なら −128〜127（どちらも256通り）。2の補数では先頭のビットが 1 なら負の数。
        </p>
      </section>

      {/* 割り算で求める方法 */}
      <details className="rounded-xl border border-slate-200 p-3 sm:p-4 lg:px-5 dark:border-slate-700">
        <summary className="cursor-pointer text-sm font-bold lg:text-base">
          割り算で求める方法（{fmt(Math.abs(value))} を2で割る・16で割る）
        </summary>
        {/* 縦1列に並べる（左右2列にしない） */}
        <div className="mt-2 space-y-4 lg:mt-3">
          <Division n={Math.abs(value)} base={2} />
          <Division n={Math.abs(value)} base={16} />
        </div>
        {value < 0 && (
          <p className="mt-2 text-xs text-slate-600 lg:text-sm dark:text-slate-300">
            負の数は、まず絶対値（{-value}）を2進数にしてから2の補数（反転して1を足す）にする。
            {-value === byte ? (
              <>
                −128 だけは、絶対値 128 と2の補数のビット列がどちらも <span className="font-mono">{pattern}</span>（16進数で{' '}
                <span className="font-mono font-bold">{toBase(byte, 16)}</span>）になる。
              </>
            ) : (
              <>
                16進数も、絶対値の <span className="font-mono">{toBase(-value, 16)}</span> ではなく、2の補数のビット列{' '}
                <span className="font-mono">{pattern}</span> を4桁ずつ区切った <span className="font-mono font-bold">{toBase(byte, 16)}</span> になる。
              </>
            )}
          </p>
        )}
      </details>
    </div>
  )
}

/** 1の桁の重みを足した式：例 32 + 8 + 2 = 42（項の途中では改行しない） */
function SumExpr({ byte, signed }: { byte: number; signed: boolean }) {
  const terms = weightTerms(byte, signed)
  const total = terms.reduce((s, x) => s + x, 0)
  if (terms.length === 0) return <span>1 の桁が無いので <b className="font-mono">0</b></span>
  return (
    <span className="font-mono">
      {/* 項と項の間の空白は nowrap の外に置く（中に入れると折り返せず、スマホ幅で右にはみ出す） */}
      {terms.map((t, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span className="whitespace-nowrap">
            {i > 0 && '+ '}
            {fmt(t)}
          </span>
        </Fragment>
      ))}{' '}
      <span className="whitespace-nowrap">
        = <b>{fmt(total)}</b>
      </span>
    </span>
  )
}

function SumLine({ active, title, note, children }: { active: boolean; title: string; note: string; children: ReactNode }) {
  return (
    <li
      className={`rounded-lg border-2 px-3 py-1.5 lg:px-4 lg:py-2 ${active ? 'border-teal-600 bg-teal-50 dark:border-teal-400 dark:bg-teal-950' : 'border-transparent bg-slate-100 dark:bg-slate-800'}`}
    >
      <span className="mr-1 font-bold">{title}</span>
      {active && <span className="mr-1 rounded bg-teal-700 px-1 text-[11px] whitespace-nowrap text-white lg:px-1.5 lg:text-xs dark:bg-teal-400 dark:text-slate-950">いまの読み方</span>}
      <span className="text-xs text-slate-600 lg:text-sm dark:text-slate-300">{note}</span>
      <span className="mt-0.5 block lg:text-lg">{children}</span>
    </li>
  )
}

/** 横長のバー。スマホでは見出しの下に値、広い画面では見出しの右に値を置く（バーの中の文字だけを横に並べる） */
function Row({ label, note, children }: { label: string; note?: string; children: ReactNode }) {
  return (
    <div className="rounded-lg bg-slate-100 px-3 py-2 sm:flex sm:items-center sm:gap-4 lg:px-4 lg:py-3 dark:bg-slate-800">
      <dt className="text-xs text-slate-600 sm:w-32 sm:shrink-0 lg:w-40 lg:text-sm dark:text-slate-300">
        <span className="font-bold">{label}</span>
        {note && <span className="ml-2 sm:ml-0 sm:block">{note}</span>}
      </dt>
      <dd className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:mt-0 lg:gap-x-3">{children}</dd>
    </div>
  )
}

/** 区切ったビットの組と、それぞれが表す1桁 */
function Groups({ groups }: { groups: BitGroup[] }) {
  return (
    <span className="inline-flex flex-wrap gap-1 lg:gap-1.5">
      {groups.map((g, i) => (
        <span
          key={i}
          className="inline-flex flex-col items-center rounded border border-slate-300 bg-white px-1.5 py-0.5 leading-tight lg:rounded-md lg:px-3 lg:py-1 dark:border-slate-600 dark:bg-slate-900"
        >
          <span className="font-mono text-sm tracking-wider lg:text-lg">{g.bits}</span>
          <span className="font-mono text-sm font-bold text-teal-800 lg:text-lg dark:text-teal-300">
            {g.digit}
            {g.value >= 10 && <span className="text-[11px] font-normal text-slate-500 lg:text-xs dark:text-slate-400">（{g.value}）</span>}
          </span>
        </span>
      ))}
    </span>
  )
}

/** 筆算の1行（右そろえのビット列＋説明） */
function Calc({ mark, bits, note, strong = false }: { mark: string; bits: string; note: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="w-4 shrink-0 text-center text-slate-500 lg:w-6 dark:text-slate-400">{mark}</span>
      <span className={`font-mono tracking-wider whitespace-pre ${strong ? 'font-bold text-teal-800 dark:text-teal-300' : ''}`}>{bits}</span>
      <span className={`text-xs lg:text-sm ${strong ? 'font-bold' : 'text-slate-600 dark:text-slate-300'}`}>{note}</span>
    </div>
  )
}

/** 基数で割っていく筆算。余りを下から読む */
function Division({ n, base }: { n: number; base: 2 | 16 }) {
  const rows = divisionSteps(n, base)
  const answer = rows
    .map((r) => r.remainder.toString(base).toUpperCase())
    .reverse()
    .join('')
  return (
    <div className="text-sm lg:text-base">
      <p className="mb-1 font-bold">{base}で割っていく</p>
      <ol className="space-y-0.5 font-mono">
        {rows.map((r, i) => (
          <li key={i}>
            {r.dividend} ÷ {base} = {r.quotient} 余り <b>{r.remainder}</b>
            {base === 16 && r.remainder >= 10 && <span className="font-sans">（{r.remainder.toString(16).toUpperCase()}）</span>}
          </li>
        ))}
      </ol>
      <p className="mt-1">
        余りを下から読む → <b className="font-mono">{answer}</b>
      </p>
    </div>
  )
}
