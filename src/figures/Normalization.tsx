import { motion, useReducedMotionConfig, type Transition } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 正規化（5コマ）。
 * 0 非正規形（受注1001 の1行に商品が2組）→ 1 第1正規形（1行1つの値・主キー＝受注番号＋商品番号）
 * → 2 第2正規形（部分関数従属で 受注・受注明細・商品 に分ける）→ 3 第3正規形（推移的関数従属で顧客を分ける）
 * → 4 更新時異状が起きにくい・結合で元に戻せる
 */

type Col = 'ono' | 'date' | 'cno' | 'cname' | 'pno' | 'pname' | 'price' | 'qty'
type Row = Record<Col, string>
type Tone = 'accent' | 'info' | 'amber' | 'ok' | 'warn'

const NAME: Record<Col, string> = {
  ono: '受注番号',
  date: '受注日',
  cno: '顧客番号',
  cname: '顧客名',
  pno: '商品番号',
  pname: '商品名',
  price: '単価',
  qty: '数量',
}
const ALL: Col[] = ['ono', 'date', 'cno', 'cname', 'pno', 'pname', 'price', 'qty']

/** 第1正規形の受注表（非正規形では 1・2 行目が受注1001 の1行） */
const FLAT: Row[] = [
  { ono: '1001', date: '4/1', cno: 'C01', cname: '山田商店', pno: 'P1', pname: 'ペン', price: '100', qty: '3' },
  { ono: '1001', date: '4/1', cno: 'C01', cname: '山田商店', pno: 'P2', pname: 'ノート', price: '150', qty: '2' },
  { ono: '1002', date: '4/2', cno: 'C02', cname: '佐藤書店', pno: 'P1', pname: 'ペン', price: '100', qty: '5' },
  { ono: '1003', date: '4/3', cno: 'C01', cname: '山田商店', pno: 'P3', pname: '消しゴム', price: '80', qty: '4' },
]

/** 表を分ける＝必要な列だけ取り出して、同じ行を1つにまとめる（射影） */
function project(cols: Col[]): Row[] {
  const seen = new Set<string>()
  return FLAT.filter((r) => {
    const k = cols.map((c) => r[c]).join('|')
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0)
/** 各列の左端（先頭からの累計） */
const lefts = (ws: number[]) => ws.map((_, i) => sum(ws.slice(0, i)))
/** 和文の文字幅の目安（全角1字＝文字の大きさ） */
const textW = (s: string, size: number) => [...s].reduce((a, ch) => a + (/[ -~]/.test(ch) ? size * 0.58 : size), 0)

// ---------------- 進み具合（上の帯） ----------------
const STAGES = ['非正規形', '第1正規形', '第2正規形', '第3正規形']

function Stages({ step }: { step: number }) {
  const cur = Math.min(step, 3)
  return (
    <g>
      {STAGES.map((s, i) => {
        const x = 82 + i * 148
        const on = i === cur
        return (
          <g key={s}>
            <rect x={x} y={8} width={112} height={26} rx={13} fill={on ? C.accentSoft : C.panel} stroke={on ? C.accent : C.line} strokeWidth={on ? 2.5 : 1} />
            <Label x={x + 56} y={26} size={12} weight={on ? 700 : 400} color={on ? C.fg : C.muted}>
              {s}
            </Label>
            {i < STAGES.length - 1 && <line x1={x + 116} y1={21} x2={x + 144} y2={21} stroke={C.line} strokeWidth={1.5} markerEnd="url(#arrow)" />}
          </g>
        )
      })}
    </g>
  )
}

// ---------------- コマ0・1：1枚の受注表 ----------------
const BW: Record<Col, number> = { ono: 84, date: 72, cno: 84, cname: 92, pno: 84, pname: 92, price: 64, qty: 64 }
const BX = 42
const BXS = lefts(ALL.map((c) => BW[c])).map((l) => BX + l)
const B_TOTAL = sum(ALL.map((c) => BW[c]))
const BHY = 84
const BHH = 34
const BRH = 34
const brow = (i: number) => BHY + BHH + i * BRH
const bx = (c: Col) => BXS[ALL.indexOf(c)]
const LEFT4: Col[] = ['ono', 'date', 'cno', 'cname']
const REPEAT_X = bx('pno')

function FlatView({ step, fade }: { step: number; fade: Transition }) {
  const nf0 = step === 0
  const bottom = brow(FLAT.length)
  return (
    <g>
      <Label x={BX} y={72} anchor="start" size={13} weight={700}>
        {nf0 ? '受注表（非正規形）' : '受注表（第1正規形）'}
      </Label>
      {nf0 ? (
        <motion.g key="rep" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
          <path d={`M${REPEAT_X + 2} 80 V75 H${BX + B_TOTAL - 2} V80`} fill="none" stroke={C.warn} strokeWidth={1.8} />
          <Label x={(REPEAT_X + BX + B_TOTAL) / 2} y={69} size={12} weight={700} color={C.warn}>
            繰り返し項目（商品ごとの項目）
          </Label>
        </motion.g>
      ) : (
        <motion.g key="pk" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
          <Label x={BX + B_TOTAL} y={72} anchor="end" size={12} weight={700} color={C.accent}>
            主キー＝受注番号＋商品番号（下線）
          </Label>
        </motion.g>
      )}

      {/* 背景 */}
      <rect x={BX} y={BHY} width={B_TOTAL} height={BHH} fill={C.panel} />
      {FLAT.map((_, i) => (
        <rect key={i} x={BX} y={brow(i)} width={B_TOTAL} height={BRH} fill={!nf0 && i === 1 ? C.okSoft : C.bg} />
      ))}
      {nf0 && <rect x={REPEAT_X} y={brow(0)} width={BX + B_TOTAL - REPEAT_X} height={BRH * 2} fill={C.warnSoft} />}

      {/* 罫線 */}
      {BXS.slice(1).map((x) => (
        <line key={x} x1={x} y1={BHY} x2={x} y2={bottom} stroke={C.line} strokeWidth={1} />
      ))}
      {FLAT.map((_, i) => {
        const y = brow(i)
        if (nf0 && i === 1) return <line key={i} x1={REPEAT_X} y1={y} x2={BX + B_TOTAL} y2={y} stroke={C.warn} strokeWidth={1} strokeDasharray="4 3" />
        return <line key={i} x1={BX} y1={y} x2={BX + B_TOTAL} y2={y} stroke={C.line} strokeWidth={i === 0 ? 1.5 : 1} />
      })}
      <rect x={BX} y={BHY} width={B_TOTAL} height={bottom - BHY} fill="none" stroke={C.fg} strokeWidth={1.5} />
      {nf0 && <rect x={REPEAT_X} y={brow(0)} width={BX + B_TOTAL - REPEAT_X} height={BRH * 2} fill="none" stroke={C.warn} strokeWidth={2.5} />}

      {/* 見出し（第1正規形では主キーに下線） */}
      {ALL.map((c) => {
        const cx = bx(c) + BW[c] / 2
        const pk = !nf0 && (c === 'ono' || c === 'pno')
        const tw = textW(NAME[c], 13)
        return (
          <g key={c}>
            <Label x={cx} y={BHY + 22} size={13} weight={700}>
              {NAME[c]}
            </Label>
            {pk && <line x1={cx - tw / 2} y1={BHY + 27} x2={cx + tw / 2} y2={BHY + 27} stroke={C.fg} strokeWidth={1.6} />}
          </g>
        )
      })}

      {/* 値 */}
      {FLAT.map((r, i) =>
        ALL.map((c) => (
          <Label key={`${i}-${c}`} x={bx(c) + BW[c] / 2} y={brow(i) + 22} size={13}>
            {r[c]}
          </Label>
        )),
      )}

      {/* 非正規形：受注1001 の左4列は1つの欄（1行の中に商品が2組） */}
      <motion.g initial={false} animate={{ opacity: nf0 ? 1 : 0 }} transition={fade}>
        {LEFT4.map((c) => (
          <g key={c}>
            <rect x={bx(c)} y={brow(0)} width={BW[c]} height={BRH * 2} fill={C.bg} stroke={C.line} strokeWidth={1} />
            <Label x={bx(c) + BW[c] / 2} y={brow(1) + 5} size={13}>
              {FLAT[0][c]}
            </Label>
          </g>
        ))}
        <line x1={BX} y1={brow(0)} x2={REPEAT_X} y2={brow(0)} stroke={C.line} strokeWidth={1.5} />
        <line x1={BX} y1={BHY} x2={BX} y2={bottom} stroke={C.fg} strokeWidth={1.5} />
      </motion.g>

      {/* 説明 */}
      <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
        <rect x={BX} y={274} width={B_TOTAL} height={100} rx={10} fill={C.panel} stroke={nf0 ? C.warn : C.ok} strokeWidth={1.5} />
        {nf0 ? (
          <>
            <Label x={BX + 16} y={301} anchor="start" size={12.5} weight={700} color={C.warn}>
              ✕ 受注1001 の1行に、商品の項目（商品番号〜数量）が2組入っている
            </Label>
            <Label x={BX + 16} y={327} anchor="start" size={12}>
              1つの欄に値が2つ入るので、1行＝1件のデータにならず、表として扱いにくい
            </Label>
            <Label x={BX + 16} y={353} anchor="start" size={12} color={C.muted}>
              → 繰り返し項目を別々の行に分ける（第1正規形へ）
            </Label>
          </>
        ) : (
          <>
            <Label x={BX + 16} y={301} anchor="start" size={12.5} weight={700} color={C.ok}>
              ✓ 1つの欄に値は1つだけ。受注1001 は2行に分けた（上から2行目が増えた行）
            </Label>
            <Label x={BX + 16} y={327} anchor="start" size={12}>
              主キー（下線）＝受注番号＋商品番号。この2つの組み合わせで1行が決まる
            </Label>
            <Label x={BX + 16} y={353} anchor="start" size={12} color={C.muted}>
              ただし「山田商店」「ペン・100」が何度も出てくる（重複）→ 次は表を分ける
            </Label>
          </>
        )}
      </motion.g>
    </g>
  )
}

// ---------------- コマ2〜4：分けた表 ----------------
const W: Record<Col, number> = { ono: 58, date: 50, cno: 58, cname: 64, pno: 58, pname: 64, price: 44, qty: 44 }
const TY = 198
const HEAD = 26
const ROWH = 24
const NOTE_Y = 340

interface TableProps {
  x: number
  title: string
  cols: Col[]
  pk: Col[]
  fk?: Col[]
  tone: Tone | 'line'
  tag?: string
  hiRow?: number
  dim?: boolean
  note?: string
  /** 新しく出てくる表の出発点（x） */
  enterFrom?: number
  move: Transition
}

function Table({ x, title, cols, pk, fk = [], tone, tag, hiRow, dim = false, note, enterFrom, move }: TableProps) {
  const rows = project(cols)
  const ws = cols.map((c) => W[c])
  const xs = lefts(ws)
  const total = sum(ws)
  const bottom = TY + HEAD + rows.length * ROWH
  const color = tone === 'line' ? C.fg : C[tone]
  const tagX = textW(title, 12.5) + 6
  return (
    <motion.g
      initial={enterFrom !== undefined ? { x: enterFrom, opacity: 0 } : false}
      animate={{ x, opacity: dim ? 0.55 : 1 }}
      transition={move}
    >
      <Label x={0} y={TY - 8} anchor="start" size={12.5} weight={700} color={color}>
        {title}
      </Label>
      {tag && (
        <g>
          <rect x={tagX} y={TY - 22} width={textW(tag, 11) + 14} height={18} rx={9} fill={tone === 'line' ? C.panel : C[`${tone}Soft` as const]} stroke={color} />
          <Label x={tagX + (textW(tag, 11) + 14) / 2} y={TY - 9} size={11} weight={700}>
            {tag}
          </Label>
        </g>
      )}
      <rect x={0} y={TY} width={total} height={HEAD} fill={C.panel} />
      {rows.map((_, i) => (
        <rect key={i} x={0} y={TY + HEAD + i * ROWH} width={total} height={ROWH} fill={hiRow === i ? C.okSoft : C.bg} />
      ))}
      {xs.slice(1).map((l) => (
        <line key={l} x1={l} y1={TY} x2={l} y2={bottom} stroke={C.line} strokeWidth={1} />
      ))}
      {rows.map((_, i) => (
        <line key={i} x1={0} y1={TY + HEAD + i * ROWH} x2={total} y2={TY + HEAD + i * ROWH} stroke={C.line} strokeWidth={i === 0 ? 1.5 : 1} />
      ))}
      <rect x={0} y={TY} width={total} height={bottom - TY} fill="none" stroke={color} strokeWidth={tone === 'line' ? 1.5 : 2} />
      {hiRow !== undefined && <rect x={0} y={TY + HEAD + hiRow * ROWH} width={total} height={ROWH} fill="none" stroke={C.ok} strokeWidth={2.5} />}
      {cols.map((c, j) => {
        const cx = xs[j] + ws[j] / 2
        const tw = textW(NAME[c], 12)
        return (
          <g key={c}>
            <Label x={cx} y={TY + 16} size={12} weight={700}>
              {NAME[c]}
            </Label>
            {pk.includes(c) && <line x1={cx - tw / 2} y1={TY + 20} x2={cx + tw / 2} y2={TY + 20} stroke={C.fg} strokeWidth={1.5} />}
            {fk.includes(c) && <line x1={cx - tw / 2} y1={TY + 23.5} x2={cx + tw / 2} y2={TY + 23.5} stroke={C.fg} strokeWidth={1.3} strokeDasharray="3 2" />}
          </g>
        )
      })}
      {rows.map((r, i) =>
        cols.map((c, j) => (
          <Label key={`${i}-${c}`} x={xs[j] + ws[j] / 2} y={TY + HEAD + i * ROWH + 16.5} size={12}>
            {r[c]}
          </Label>
        )),
      )}
      {note && (
        <Label x={total / 2} y={NOTE_Y} size={11} weight={700} color={tone === 'line' ? C.muted : color}>
          {note}
        </Label>
      )}
    </motion.g>
  )
}

/** 見出しだけの表（関数従属の矢印を書き込む） */
function HeaderStrip({ x, cols, pk }: { x: number; cols: Col[]; pk: Col[] }) {
  const ws = cols.map((c) => W[c])
  const xs = lefts(ws)
  const total = sum(ws)
  return (
    <g>
      <rect x={x} y={96} width={total} height={HEAD} fill={C.panel} stroke={C.fg} strokeWidth={1.5} />
      {xs.slice(1).map((l) => (
        <line key={l} x1={x + l} y1={96} x2={x + l} y2={96 + HEAD} stroke={C.line} />
      ))}
      {cols.map((c, j) => {
        const cx = x + xs[j] + ws[j] / 2
        const tw = textW(NAME[c], 12)
        return (
          <g key={c}>
            <Label x={cx} y={96 + 17} size={12} weight={700}>
              {NAME[c]}
            </Label>
            {pk.includes(c) && <line x1={cx - tw / 2} y1={96 + 21} x2={cx + tw / 2} y2={96 + 21} stroke={C.fg} strokeWidth={1.5} />}
          </g>
        )
      })}
    </g>
  )
}

/** 見出しの中心 x */
const colCenter = (x: number, cols: Col[], c: Col) => {
  const ws = cols.map((k) => W[k])
  const j = cols.indexOf(c)
  return x + lefts(ws)[j] + ws[j] / 2
}

/** 関数従属の矢印：from の列から to の各列へ（上側または下側を回る） */
function Dep({ x, cols, from, to, side, color, marker }: { x: number; cols: Col[]; from: Col; to: Col[]; side: 'top' | 'bottom'; color: string; marker: string }) {
  const fx = colCenter(x, cols, from)
  const txs = to.map((c) => colCenter(x, cols, c))
  const edge = side === 'top' ? 96 : 96 + HEAD
  const lane = side === 'top' ? 80 : 140
  const tip = side === 'top' ? 95 : 96 + HEAD + 1
  return (
    <g stroke={color} strokeWidth={2} fill="none">
      <line x1={fx} y1={edge} x2={fx} y2={lane} />
      <circle cx={fx} cy={edge + (side === 'top' ? -1 : 1)} r={2.5} fill={color} />
      <line x1={fx} y1={lane} x2={Math.max(...txs)} y2={lane} />
      {txs.map((tx) => (
        <line key={tx} x1={tx} y1={lane} x2={tx} y2={tip} markerEnd={marker} />
      ))}
    </g>
  )
}

const J2: Col[] = ['ono', 'date', 'cno', 'cname']
const J3: Col[] = ['ono', 'date', 'cno']
const KOKYAKU: Col[] = ['cno', 'cname']
const MEISAI: Col[] = ['ono', 'pno', 'qty']
const SHOHIN: Col[] = ['pno', 'pname', 'price']
const POS = { juchu: 10, kokyaku: 204, meisai: 354, shohin: 542 }

/** 表の下端の中心（結合の線の出発点） */
const tableFoot = (x: number, cols: Col[]) => ({ x: x + sum(cols.map((c) => W[c])) / 2, y: TY + HEAD + project(cols).length * ROWH })

function SplitView({ step, fade, move }: { step: number; fade: Transition; move: Transition }) {
  const s3 = step >= 3
  const s4 = step === 4
  const feet = [tableFoot(POS.juchu, J3), tableFoot(POS.kokyaku, KOKYAKU), tableFoot(POS.meisai, MEISAI), tableFoot(POS.shohin, SHOHIN)]
  const BUS = 336
  const RX = 140
  const RY = 364
  const rws = ALL.map((c) => W[c])
  const rxs = lefts(rws)
  return (
    <g>
      {/* 上：どの関数従属で分けたか（コマ4は更新時異状の比べ） */}
      <motion.g key={`top-${step}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
        {step === 2 && (
          <g>
            <Label x={360} y={54} size={12} color={C.muted}>
              第1正規形の受注表で、各項目が何で決まるか（関数従属）
            </Label>
            <Dep x={140} cols={ALL} from="ono" to={['date', 'cno', 'cname']} side="top" color={C.info} marker="url(#arrow-info)" />
            <Dep x={140} cols={ALL} from="pno" to={['pname', 'price']} side="bottom" color={C.amber} marker="url(#nf-arrow-amber)" />
            <HeaderStrip x={140} cols={ALL} pk={['ono', 'pno']} />
            <Label x={253} y={74} size={12} weight={700} color={C.info}>
              受注番号だけで決まる
            </Label>
            <Label x={456} y={158} size={12} weight={700} color={C.amber}>
              商品番号だけで決まる
            </Label>
            <Label x={14} y={104} anchor="start" size={12.5} weight={700}>
              部分関数従属
            </Label>
            <Label x={14} y={121} anchor="start" size={11} color={C.muted}>
              主キーの一部だけで
            </Label>
            <Label x={14} y={136} anchor="start" size={11} color={C.muted}>
              決まる項目がある
            </Label>
            <Label x={592} y={106} anchor="start" size={11} color={C.muted}>
              数量は主キー
            </Label>
            <Label x={592} y={121} anchor="start" size={11} color={C.muted}>
              全体で決まる
            </Label>
          </g>
        )}
        {step === 3 && (
          <g>
            <Label x={360} y={54} size={12} color={C.muted}>
              第2正規形の受注表で、顧客名が何で決まるか
            </Label>
            <Dep x={245} cols={J2} from="ono" to={['cno']} side="top" color={C.info} marker="url(#arrow-info)" />
            <Dep x={245} cols={J2} from="cno" to={['cname']} side="bottom" color={C.accent} marker="url(#arrow-accent)" />
            <HeaderStrip x={245} cols={J2} pk={['ono']} />
            <Label x={324} y={74} size={12} weight={700} color={C.info}>
              ① 受注番号で顧客番号が決まる
            </Label>
            <Label x={410} y={158} size={12} weight={700} color={C.accent}>
              ② 顧客番号で顧客名が決まる
            </Label>
            <Label x={14} y={104} anchor="start" size={12.5} weight={700}>
              推移的関数従属
            </Label>
            <Label x={14} y={121} anchor="start" size={11} color={C.muted}>
              主キー以外の項目で
            </Label>
            <Label x={14} y={136} anchor="start" size={11} color={C.muted}>
              決まる項目がある
            </Label>
            <Label x={500} y={106} anchor="start" size={11} color={C.muted}>
              受注番号 → 顧客番号 → 顧客名
            </Label>
            <Label x={500} y={121} anchor="start" size={11} color={C.muted}>
              と、間接的に決まる
            </Label>
          </g>
        )}
        {s4 && (
          <g>
            <rect x={10} y={46} width={345} height={116} rx={10} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.5} />
            <Label x={24} y={69} anchor="start" size={12.5} weight={700} color={C.warn}>
              正規化前：顧客名が受注表の3行に重複
            </Label>
            <Label x={24} y={93} anchor="start" size={12}>
              山田商店の名前を変えるには3行とも直す
            </Label>
            <Label x={24} y={115} anchor="start" size={12}>
              1行でも直し忘れると、同じ顧客で名前が食い違う
            </Label>
            <Label x={24} y={145} anchor="start" size={12.5} weight={700} color={C.warn}>
              ✕ 更新時異状（データの矛盾）が起きる
            </Label>
            <rect x={365} y={46} width={345} height={116} rx={10} fill={C.okSoft} stroke={C.ok} strokeWidth={1.5} />
            <Label x={379} y={69} anchor="start" size={12.5} weight={700} color={C.ok}>
              正規化後：顧客名は顧客表の1行だけ
            </Label>
            <Label x={379} y={93} anchor="start" size={12}>
              顧客表の C01 の1行を直せば済む
            </Label>
            <Label x={379} y={115} anchor="start" size={12}>
              受注表は顧客番号で顧客表を参照する
            </Label>
            <Label x={379} y={145} anchor="start" size={12.5} weight={700} color={C.ok}>
              ✓ 矛盾が起きにくい
            </Label>
          </g>
        )}
      </motion.g>

      {/* 分けた表 */}
      <Table
        x={POS.juchu}
        title="受注表"
        cols={s3 ? J3 : J2}
        pk={['ono']}
        fk={s3 ? ['cno'] : []}
        tone="info"
        hiRow={s4 ? 0 : undefined}
        note={s4 ? undefined : '受注番号で決まる項目'}
        move={move}
      />
      {s3 && (
        <Table
          x={POS.kokyaku}
          title="顧客表"
          cols={KOKYAKU}
          pk={['cno']}
          tone="accent"
          tag={step === 3 ? '分けた表' : undefined}
          hiRow={s4 ? 0 : undefined}
          note={s4 ? undefined : '顧客番号で決まる項目'}
          enterFrom={POS.juchu + 120}
          move={move}
        />
      )}
      <Table
        x={POS.meisai}
        title="受注明細表"
        cols={MEISAI}
        pk={['ono', 'pno']}
        fk={['ono', 'pno']}
        tone="line"
        hiRow={s4 ? 0 : undefined}
        dim={step === 3}
        note={s4 ? undefined : step === 3 ? '（変更なし）' : '主キー全体で決まる数量'}
        move={move}
      />
      <Table
        x={POS.shohin}
        title="商品表"
        cols={SHOHIN}
        pk={['pno']}
        tone="amber"
        hiRow={s4 ? 0 : undefined}
        dim={step === 3}
        note={s4 ? undefined : step === 3 ? '（変更なし）' : '商品番号で決まる項目'}
        move={move}
      />

      {/* 下：まとめ／結合で元に戻す */}
      <motion.g key={`bottom-${step}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
        {!s4 && (
          <g>
            <rect x={10} y={354} width={700} height={32} rx={8} fill={C.accentSoft} stroke={C.accent} />
            <Label x={360} y={375} size={12.5} weight={700}>
              {s3 ? '第3正規形：主キー以外の項目で決まる項目を別の表へ（推移的関数従属をなくす）' : '第2正規形：主キーの一部だけで決まる項目を別の表へ（部分関数従属をなくす）'}
            </Label>
            <Label x={360} y={410} size={11} color={C.muted}>
              表記：下線＝主キー　破線の下線＝外部キー（ほかの表の主キーを参照する項目）
            </Label>
          </g>
        )}
        {s4 && (
          <g>
            <g stroke={C.ok} strokeWidth={2} fill="none">
              {feet.map((f) => (
                <line key={f.x} x1={f.x} y1={f.y} x2={f.x} y2={BUS} />
              ))}
              <line x1={feet[0].x} y1={BUS} x2={feet[3].x} y2={BUS} />
              <line x1={360} y1={BUS} x2={360} y2={RY - 2} markerEnd="url(#arrow-ok)" />
            </g>
            <Label x={370} y={353} anchor="start" size={12} weight={700} color={C.ok}>
              結合（JOIN）：同じ番号どうしで行をつなぐ
            </Label>
            <Label x={14} y={385} anchor="start" size={12.5} weight={700}>
              結合して戻した行
            </Label>
            <Label x={14} y={403} anchor="start" size={11} color={C.muted}>
              （受注1001 の商品P1）
            </Label>
            <rect x={RX} y={RY} width={sum(rws)} height={24} fill={C.panel} />
            <rect x={RX} y={RY + 24} width={sum(rws)} height={24} fill={C.okSoft} />
            {rxs.slice(1).map((l) => (
              <line key={l} x1={RX + l} y1={RY} x2={RX + l} y2={RY + 48} stroke={C.line} />
            ))}
            <line x1={RX} y1={RY + 24} x2={RX + sum(rws)} y2={RY + 24} stroke={C.line} />
            <rect x={RX} y={RY} width={sum(rws)} height={48} fill="none" stroke={C.ok} strokeWidth={2} />
            {ALL.map((c, j) => (
              <g key={c}>
                <Label x={RX + rxs[j] + rws[j] / 2} y={RY + 16} size={12} weight={700}>
                  {NAME[c]}
                </Label>
                <Label x={RX + rxs[j] + rws[j] / 2} y={RY + 40} size={12}>
                  {FLAT[0][c]}
                </Label>
              </g>
            ))}
          </g>
        )}
      </motion.g>
    </g>
  )
}

export default function Normalization({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const fade: Transition = reduced ? { duration: 0 } : { duration: 0.45 }
  const move: Transition = reduced ? { duration: 0 } : { duration: 0.7, ease: 'easeInOut' }
  const split = step >= 2
  return (
    <Svg w={720} h={424} title="受注表を非正規形から第1・第2・第3正規形へと分けていき、関数従属にもとづいて表を分ける流れ">
      <defs>
        {/* 矢印の先は kit.tsx の共通の矢印と同じく、線の太さによらず 12 単位にそろえる（青・緑の矢印と同じ大きさ） */}
        <marker id="nf-arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill={C.amber} />
        </marker>
      </defs>
      <Stages step={step} />
      {split ? (
        <motion.g key="split" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
          <SplitView step={step} fade={fade} move={move} />
        </motion.g>
      ) : (
        <motion.g key="flat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
          <FlatView step={step} fade={fade} />
        </motion.g>
      )}
    </Svg>
  )
}
