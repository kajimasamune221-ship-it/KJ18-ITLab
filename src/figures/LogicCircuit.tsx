import { useState, type ReactNode } from 'react'
import { C } from './kit'
import { ALL_INPUTS, GATES, GATE_KINDS, deMorganRows, gate, not, type Bit, type DeMorganLaw, type GateKind } from '../lib/logic'

/** 真理値表：スマホでは横幅いっぱい、広い画面では列が離れすぎないよう幅を抑え、文字を大きくする */
const TABLE = 'w-full border-collapse text-center font-mono text-[13px] sm:text-[15px] lg:max-w-4xl lg:text-lg'
/** 表のマス（広い画面では上下にも余白をとる）。A・B などの1文字の列は、スマホでも左右に少し余白をとる */
const CELL = 'px-0.5 py-1 sm:px-1 lg:py-1.5'
const CELL_AB = 'px-1 py-1 lg:py-1.5'

/**
 * 論理回路ツール：入力 A・B を 0／1 で切り替え、AND・OR・NOT・XOR・NAND・NOR の出力を
 * ゲートの記号と真理値表で示す。ド・モルガンの法則が 4 通りすべてで成り立つことを表で確かめる。
 * 6つのゲートは横長のバーを縦に積む（カードを横に並べない）。広い画面ではバーの中に各ゲートの決まりも書き、記号を大きくする。
 * 真理値表は列が離れすぎないよう、広い画面では幅を抑える。
 */
export default function LogicCircuit() {
  const [a, setA] = useState<Bit>(1)
  const [b, setB] = useState<Bit>(0)
  const [sel, setSel] = useState<GateKind>('AND')
  const [law, setLaw] = useState<DeMorganLaw>(1)
  const [wrong, setWrong] = useState(false)

  const setInputs = (x: Bit, y: Bit) => {
    setA(x)
    setB(y)
  }
  const info = GATES[sel]
  const selOut = gate(sel, a, b)

  return (
    <div className="space-y-6 text-[15px] sm:text-base lg:space-y-8">
      {/* 入力 */}
      <section className="space-y-2" aria-label="入力">
        <div className="flex flex-wrap items-center gap-3">
          <InputSwitch name="A" value={a} onToggle={() => setA(not(a))} />
          <InputSwitch name="B" value={b} onToggle={() => setB(not(b))} />
          <p className="min-w-0 flex-1 basis-40 text-xs text-slate-500 sm:text-sm dark:text-slate-400">押すと 0 と 1 が切り替わる（下の表の行を押しても切り替えられる）</p>
        </div>
      </section>

      {/* ゲート */}
      <section className="space-y-2" aria-label="論理ゲートの出力">
        <h3 className="text-sm font-bold lg:text-base">6つの論理ゲートの出力</h3>
        <div className="space-y-2">
          {GATE_KINDS.map((k) => (
            <GateBar key={k} kind={k} a={a} b={b} selected={k === sel} onSelect={() => setSel(k)} />
          ))}
        </div>
        <p className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm lg:px-4 lg:text-base dark:border-teal-800 dark:bg-teal-950/60">
          <span className="font-bold">
            {sel}（{info.ja}）
          </span>
          ：{info.rule}。いまは {info.inputs === 1 ? `A=${a}` : `A=${a}、B=${b}`} なので、出力は <span className="font-mono text-base font-bold lg:text-lg">{selOut}</span>
          {sel === 'NAND' && '。NAND だけを組み合わせれば、どんな論理回路も作れる'}
        </p>
      </section>

      {/* 真理値表 */}
      <section className="space-y-2" aria-label="真理値表">
        <h3 className="text-sm font-bold lg:text-base">真理値表（入力の 4 通りすべて）</h3>
        <div className="overflow-x-auto">
          <table className={TABLE}>
            <thead>
              <tr className="border-b-2 border-slate-300 dark:border-slate-600">
                <th className={`${CELL} font-sans text-[11px] font-normal text-slate-500 sm:text-xs dark:text-slate-400`}>いま</th>
                <th className={CELL_AB}>A</th>
                <th className={`${CELL_AB} border-r-2 border-slate-300 dark:border-slate-600`}>B</th>
                {GATE_KINDS.map((k) => (
                  <th key={k} className={`${CELL} ${k === sel ? 'bg-teal-100 dark:bg-teal-900/70' : ''}`}>
                    <span className="block font-sans text-[11px] leading-tight font-bold sm:text-xs lg:text-sm">{k}</span>
                    <span className="mt-1 block text-[12px] leading-tight font-normal sm:text-sm lg:text-base">
                      <Formula kind={k} />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ALL_INPUTS.map(([x, y]) => {
                const now = x === a && y === b
                return (
                  <tr
                    key={`${x}${y}`}
                    onClick={() => setInputs(x, y)}
                    className={`cursor-pointer border-b border-slate-200 dark:border-slate-700 ${now ? 'bg-amber-100 font-bold dark:bg-amber-900/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                  >
                    <td className={CELL}>
                      <RowButton x={x} y={y} now={now} onPick={() => setInputs(x, y)} />
                    </td>
                    <td className={CELL_AB}>{x}</td>
                    <td className={`${CELL_AB} border-r-2 border-slate-300 dark:border-slate-600`}>{y}</td>
                    {GATE_KINDS.map((k) => {
                      const v = gate(k, x, y)
                      return (
                        <td
                          key={k}
                          className={`${CELL} ${k === sel ? (now ? 'outline-2 -outline-offset-2 outline-teal-600 dark:outline-teal-400' : 'bg-teal-100/80 dark:bg-teal-900/50') : ''} ${v === 1 ? 'text-teal-800 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400'}`}
                        >
                          {v}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
          ● の行がいまの入力。色の付いた列が選んだゲート（{sel}）。NOT は A だけを反転する。
        </p>
        <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs leading-relaxed sm:text-sm lg:px-4 dark:bg-slate-800">
          {/* 式の途中（「not (A」と「and B)」の間など）で改行しないよう、式ごとに nowrap で包む。式と式の間では折り返せる */}
          <span className="font-bold">記号の読み方：</span>
          <span className="whitespace-nowrap">A・B ＝ A and B（論理積）</span>、<span className="whitespace-nowrap">A＋B ＝ A or B（論理和）</span>、
          <span className="whitespace-nowrap">
            <Over>A</Over> ＝ not A（否定）
          </span>
          、<span className="whitespace-nowrap">A⊕B ＝ A xor B（排他的論理和）</span>。上の線は、線の下全体を否定する
          <span className="whitespace-nowrap">
            （<Over>A・B</Over> ＝ not (A and B)）
          </span>
          。
        </p>
      </section>

      {/* ド・モルガンの法則 */}
      <section className="space-y-3" aria-label="ド・モルガンの法則">
        <h3 className="text-sm font-bold lg:text-base">ド・モルガンの法則を表で確かめる</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label="確かめる法則">
          {([1, 2] as const).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={law === n}
              onClick={() => setLaw(n)}
              className={`rounded-lg border-2 px-3 py-1.5 text-sm font-bold lg:px-4 lg:text-base ${
                law === n ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-900' : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
              }`}
            >
              {law === n && '✓ '}第{n}法則
            </button>
          ))}
        </div>
        <DeMorgan law={law} wrong={wrong} a={a} b={b} onPick={setInputs} />
        <label className="flex items-start gap-2 text-sm lg:text-base">
          <input type="checkbox" checked={wrong} onChange={(e) => setWrong(e.target.checked)} className="mt-1 size-4 shrink-0 accent-red-600" />
          <span>
            よくある間違いを試す：{law === 1 ? 'and を or に' : 'or を and に'}入れ替えずに、右辺を{' '}
            <span className="font-mono whitespace-nowrap">(not A) {law === 1 ? 'and' : 'or'} (not B)</span> <span className="whitespace-nowrap">にして比べる</span>
          </span>
        </label>
      </section>
    </div>
  )
}

/** 入力スイッチ（押すと 0／1 が切り替わる） */
function InputSwitch({ name, value, onToggle }: { name: string; value: Bit; onToggle: () => void }) {
  const on = value === 1
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      aria-label={`入力${name}（いまは ${value}）を切り替える`}
      className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 lg:gap-3 lg:px-4 lg:py-2.5 ${
        on ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-900' : 'border-slate-300 bg-white text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100'
      }`}
    >
      <span className="text-sm font-bold lg:text-base">入力 {name}</span>
      <span className={`w-9 rounded-md py-0.5 text-center font-mono text-2xl leading-none font-bold lg:w-11 lg:text-3xl ${on ? 'bg-white/20 dark:bg-slate-900/20' : 'bg-slate-100 dark:bg-slate-700'}`}>{value}</span>
      <span className="text-xs lg:text-sm">{on ? 'オン' : 'オフ'}</span>
    </button>
  )
}

/** 真理値表の行を選ぶボタン（● がいまの入力） */
function RowButton({ x, y, now, onPick }: { x: Bit; y: Bit; now: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onPick()
      }}
      aria-pressed={now}
      aria-label={`入力を A=${x}、B=${y} にする`}
      className="w-5 font-sans text-sm leading-none lg:w-6 lg:text-base"
    >
      {now ? '●' : '○'}
    </button>
  )
}

/** 上線（否定）を付けた式。上線は見た目だけなので、読み上げ用に「not (…)」を添える */
function Over({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="sr-only">not (</span>
      <span className="overline decoration-[1.5px]">{children}</span>
      <span className="sr-only">)</span>
    </>
  )
}

/** ゲートの式（試験で使う記号） */
function Formula({ kind }: { kind: GateKind }) {
  const f = GATES[kind].formula
  return kind === 'NOT' || kind === 'NAND' || kind === 'NOR' ? <Over>{f}</Over> : <>{f}</>
}

/**
 * ゲート 1 つ分の横長のバー（押すと真理値表のその列を強調する）。
 * 左に名前と式、まん中に記号（入力 → ゲート → 出力）、広い画面では右にそのゲートの決まりを書く
 */
function GateBar({ kind, a, b, selected, onSelect }: { kind: GateKind; a: Bit; b: Bit; selected: boolean; onSelect: () => void }) {
  const g = GATES[kind]
  const out = gate(kind, a, b)
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${kind}（${g.ja}）。出力 ${out}。押すと真理値表のこの列を強調`}
      className={`flex w-full min-w-0 items-center gap-3 rounded-xl border-2 px-3 py-1 text-left transition-colors sm:gap-5 lg:gap-8 lg:px-5 ${
        selected ? 'border-teal-600 bg-teal-50 dark:border-teal-400 dark:bg-teal-950/60' : 'border-slate-200 bg-white hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900'
      }`}
    >
      <span className="w-28 shrink-0 leading-tight sm:w-32 lg:w-40">
        <span className="block font-bold lg:text-lg">
          {selected && '✓ '}
          {kind}
        </span>
        <span className="block text-xs text-slate-500 lg:text-sm dark:text-slate-400">{g.ja}</span>
        <span className="mt-1 block font-mono text-sm lg:text-base">
          <Formula kind={kind} />
        </span>
      </span>
      <GateIcon kind={kind} a={a} b={b} out={out} />
      <span className="hidden min-w-0 flex-1 text-sm text-slate-600 sm:block lg:text-base dark:text-slate-300">{g.rule}</span>
    </button>
  )
}

/** 入力の線（1 は太い実線、0 は細い点線） */
function Wire({ x1, x2, y, v }: { x1: number; x2: number; y: number; v: Bit }) {
  return (
    <line
      x1={x1}
      y1={y}
      x2={x2}
      y2={y}
      stroke={v === 1 ? C.accent : C.line}
      strokeWidth={v === 1 ? 3 : 2}
      strokeDasharray={v === 1 ? undefined : '4 3'}
      style={{ transition: 'stroke .25s' }}
    />
  )
}

/** ゲートの記号（MIL 記号）と入出力の値 */
function GateIcon({ kind, a, b, out }: { kind: GateKind; a: Bit; b: Bit; out: Bit }) {
  const single = kind === 'NOT'
  const isOr = kind === 'OR' || kind === 'NOR' || kind === 'XOR'
  const bubble = kind === 'NOT' || kind === 'NAND' || kind === 'NOR'
  // 本体の右端（出力が出る位置）
  const tip = kind === 'NOT' ? 88 : isOr ? 94 : 92
  const outStart = bubble ? tip + 8 : tip
  const body = { fill: C.panel, stroke: C.fg, strokeWidth: 2, strokeLinejoin: 'round' as const }
  return (
    <svg
      viewBox="0 0 150 62"
      role="img"
      aria-label={`${kind} の記号。${single ? `入力 A=${a}` : `入力 A=${a}、B=${b}`}、出力 ${out}`}
      className="block h-14 w-auto shrink-0 sm:h-16 lg:h-[4.75rem]"
    >
      {/* 入力 */}
      {single ? (
        <>
          <text x={2} y={35} fontSize={14} fill={C.fg} fontWeight={700}>
            A={a}
          </text>
          <Wire x1={34} x2={60} y={30} v={a} />
        </>
      ) : (
        <>
          <text x={2} y={25} fontSize={14} fill={C.fg} fontWeight={700}>
            A={a}
          </text>
          <text x={2} y={45} fontSize={14} fill={C.fg} fontWeight={700}>
            B={b}
          </text>
          <Wire x1={34} x2={62} y={20} v={a} />
          <Wire x1={34} x2={62} y={40} v={b} />
        </>
      )}
      {/* 本体 */}
      {kind === 'NOT' && <path d="M52 12 L88 30 L52 48 Z" {...body} />}
      {(kind === 'AND' || kind === 'NAND') && <path d="M52 10 H72 A20 20 0 0 1 72 50 H52 Z" {...body} />}
      {isOr && <path d="M50 10 Q62 30 50 50 Q80 50 94 30 Q80 10 50 10 Z" {...body} />}
      {kind === 'XOR' && <path d="M43 10 Q55 30 43 50" fill="none" stroke={C.fg} strokeWidth={2} />}
      {bubble && <circle cx={tip + 4} cy={30} r={4} fill={C.panel} stroke={C.fg} strokeWidth={2} />}
      {/* 出力 */}
      <Wire x1={outStart} x2={121} y={30} v={out} />
      <circle cx={134} cy={30} r={13} fill={out === 1 ? C.accentSoft : C.panel} stroke={out === 1 ? C.accent : C.line} strokeWidth={out === 1 ? 3 : 2} style={{ transition: 'fill .25s, stroke .25s' }} />
      <text x={134} y={35} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.fg}>
        {out}
      </text>
      <text x={134} y={59} textAnchor="middle" fontSize={11} fill={C.muted}>
        出力
      </text>
    </svg>
  )
}

/** ド・モルガンの法則の表 */
function DeMorgan({ law, wrong, a, b, onPick }: { law: DeMorganLaw; wrong: boolean; a: Bit; b: Bit; onPick: (x: Bit, y: Bit) => void }) {
  const rows = deMorganRows(law, wrong)
  const inOp = law === 1 ? 'and' : 'or'
  // 右辺で使う演算子（正しくは入れ替える）
  const rightOr = law === 1 ? !wrong : wrong
  const outOp = rightOr ? 'or' : 'and'
  const inSym = law === 1 ? 'A・B' : 'A＋B'
  const right = rightOr ? (
    <>
      <Over>A</Over>＋<Over>B</Over>
    </>
  ) : (
    <>
      <Over>A</Over>・<Over>B</Over>
    </>
  )
  const ng = rows.filter((r) => !r.equal).length
  const cur = rows.find((r) => r.a === a && r.b === b)!

  return (
    <div className="space-y-2">
      <div className={`rounded-lg border-2 px-3 py-2 lg:px-4 lg:py-3 ${wrong ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/50' : 'border-teal-200 bg-teal-50 dark:border-teal-800 dark:bg-teal-950/60'}`}>
        <p className="font-mono text-sm font-bold sm:text-base lg:text-lg">
          <span className="whitespace-nowrap">not (A {inOp} B)</span> {wrong ? 'と' : '＝'} <span className="whitespace-nowrap">(not A) {outOp} (not B)</span>
          {wrong && ' を比べる'}
        </p>
        <p className="mt-1 text-sm lg:text-base">
          記号で書くと{' '}
          <span className="font-mono whitespace-nowrap">
            <Over>{inSym}</Over> {wrong ? 'と' : '＝'} {right}
          </span>
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <thead>
            <tr className="border-b-2 border-slate-300 dark:border-slate-600">
              <th className={`${CELL} font-sans text-[11px] font-normal text-slate-500 sm:text-xs dark:text-slate-400`}>いま</th>
              <th className={CELL_AB}>A</th>
              <th className={`${CELL_AB} border-r-2 border-slate-300 dark:border-slate-600`}>B</th>
              <Th note="かっこの中">{inSym}</Th>
              <Th note="左辺" strong>
                <Over>{inSym}</Over>
              </Th>
              <Th>
                <Over>A</Over>
              </Th>
              <Th>
                <Over>B</Over>
              </Th>
              <Th note="右辺" strong>
                {right}
              </Th>
              <th className={`${CELL} font-sans text-[11px] sm:text-xs lg:text-sm`}>比べる</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const now = r.a === a && r.b === b
              return (
                <tr
                  key={`${r.a}${r.b}`}
                  onClick={() => onPick(r.a, r.b)}
                  className={`cursor-pointer border-b border-slate-200 dark:border-slate-700 ${now ? 'bg-amber-100 font-bold dark:bg-amber-900/40' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                >
                  <td className={CELL}>
                    <RowButton x={r.a} y={r.b} now={now} onPick={() => onPick(r.a, r.b)} />
                  </td>
                  <td className={CELL_AB}>{r.a}</td>
                  <td className={`${CELL_AB} border-r-2 border-slate-300 dark:border-slate-600`}>{r.b}</td>
                  <td className={`${CELL} text-slate-500 dark:text-slate-400`}>{r.inner}</td>
                  <td className={`${CELL} ${now ? '' : 'bg-sky-50 dark:bg-sky-950/60'}`}>{r.left}</td>
                  <td className={`${CELL_AB} text-slate-500 dark:text-slate-400`}>{r.notA}</td>
                  <td className={`${CELL_AB} text-slate-500 dark:text-slate-400`}>{r.notB}</td>
                  <td className={`${CELL} ${now ? '' : 'bg-sky-50 dark:bg-sky-950/60'}`}>{r.right}</td>
                  <td className={`${CELL} font-sans text-[12px] font-bold whitespace-nowrap sm:text-sm lg:text-base ${r.equal ? 'text-teal-700 dark:text-teal-300' : 'text-red-600 dark:text-red-400'}`}>
                    {r.equal ? '✓ 一致' : '✕ 不一致'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm lg:text-base">
        <span className="font-bold">いまの入力 A={a}、B={b}：</span>
        左辺 not ({a} {inOp} {b}) ＝ not {cur.inner} ＝ <span className="font-mono font-bold">{cur.left}</span>、右辺 (not {a}) {outOp} (not {b}) ＝ {cur.notA} {outOp} {cur.notB} ＝{' '}
        <span className="font-mono font-bold">{cur.right}</span> <span className="whitespace-nowrap">→ {cur.equal ? '✓ 一致' : '✕ 不一致'}</span>
      </p>
      {ng === 0 ? (
        <p className="rounded-lg bg-teal-50 px-3 py-2 text-sm lg:px-4 lg:text-base dark:bg-teal-950/60">
          <span className="font-bold">✓ 4 通りすべてで左辺と右辺が一致</span>する。だからこの 2 つの式は同じ意味（ド・モルガンの法則）。not をかっこの中に入れると、
          {law === 1 ? 'and は or に' : 'or は and に'}変わる。記号で言えば「上の線を切り離したら、{law === 1 ? '・を＋に' : '＋を・に'}変える」。
        </p>
      ) : (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm lg:px-4 lg:text-base dark:bg-red-950/50">
          <span className="font-bold">✕ 4 通りのうち {ng} 通り（A と B が異なる行）で不一致</span>
          。1 つでも合わない組合せがあれば、2 つの式は同じ意味ではない。not をかっこの中に入れるときは {law === 1 ? 'and を or に' : 'or を and に'}入れ替える。
        </p>
      )}
    </div>
  )
}

/** ド・モルガンの表の見出し（式＋役割） */
function Th({ children, note, strong = false }: { children: ReactNode; note?: string; strong?: boolean }) {
  return (
    <th className={`${CELL_AB} font-normal ${strong ? 'bg-sky-50 font-bold dark:bg-sky-950/60' : ''}`}>
      <span className="mt-1 block leading-tight whitespace-nowrap">{children}</span>
      {note && <span className="block font-sans text-[11px] leading-tight text-slate-500 sm:text-xs dark:text-slate-400">{note}</span>}
    </th>
  )
}
