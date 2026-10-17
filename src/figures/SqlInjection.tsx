import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * SQLインジェクション（5コマ）。
 * 0 入力値を文字列としてつなげてSQL文を組み立てる → 1 攻撃者がパスワード欄に ' OR '1'='1
 * → 2 条件が常に真になりログインできてしまう → 3 対策：プレースホルダで文の形を先に固定
 * → 4 入力値は「値」としてだけ扱われ、SQL文として解釈されない
 *
 * 上の段：ログイン画面 → Webアプリ（SQL文の作り方）
 * 中の段：データベースに送られるもの（SQL文。入力した部分を枠で囲む）
 * 下の段：データベース（users 表）と結果
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const CODE_SIZE = 14

/**
 * 等幅フォント（--font-mono）の半角1文字の幅（em）。実際に使われるフォントで1回だけ測る。
 * BIZ UDGothic は 0.5em、BIZ UDGothic の無い端末で代わりに使われる等幅フォント（DejaVu Sans Mono・Menlo など）は約 0.6em。
 * 升目の幅を決め打ちにすると、フォントによって文字の間が空きすぎたり、文字どうしが重なったりする
 */
let monoEm: number | null = null
function monoWidthEm(): number {
  if (monoEm !== null) return monoEm
  let em = 0.6
  try {
    const family = getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim()
    // 字体の指定（CSS）がまだ読めないときは、覚えずに 0.6em で描き、次の描画で測り直す
    if (!family) return em
    const ctx = document.createElement('canvas').getContext('2d')
    if (ctx) {
      ctx.font = `100px ${family}`
      const w = ctx.measureText('0123456789').width / 1000
      if (w > 0.3 && w < 0.9) em = w
    }
  } catch {
    // 測れないときは 0.6em とみなす
  }
  monoEm = em
  return em
}

/** SQL文の1文字の升目の幅（文字は各升目の中央に置く。枠・下線の位置は文字数×この幅で決める） */
function cellW() {
  return CODE_SIZE * monoWidthEm()
}

/** 入力した部分を囲む枠の前後にあける間（枠の線が、となりの ' などの文字に触れないように） */
const GAP = 5

/** i 文字目の升目の左端。gaps に挙げた位置（文字の番号）の手前ごとに GAP ずつ右へずらす */
function cellX(x: number, i: number, gaps: number[] = []) {
  return x + i * cellW() + GAP * gaps.filter((g) => g <= i).length
}

// 広い画面では図が画面の高さで縮むので、中の段・下の段の高さは中身が収まる分だけにする（図を横長に近づける）
const FORM = { x: 16, y: 12, w: 232, h: 168 }
const APP = { x: 290, y: 12, w: 414, h: 168 }
const SENT = { x: 16, y: 202, w: 688, h: 124 }
const DB = { x: 16, y: 348, w: 250, h: 104 }
const RES = { x: 290, y: 348, w: 414, h: 104 }
const H = DB.y + DB.h + 12 // 図の高さ

const SQL_X = 32
const SQL_Y = SENT.y + 52

/** 通常のログイン */
const NORMAL = { id: 'taro', pw: 'hana2026' }
/** 攻撃 */
const ATTACK = { id: 'admin', pw: "' OR '1'='1" }

const HEAD = "SELECT * FROM users WHERE id='"
const MID = "' AND pw='"
const TAIL = "'"

/** 組み立てたSQL文と、入力した部分の範囲（文字の位置） */
function build(v: { id: string; pw: string }) {
  const text = HEAD + v.id + MID + v.pw + TAIL
  const idFrom = HEAD.length
  const pwFrom = HEAD.length + v.id.length + MID.length
  return {
    text,
    inputs: [
      [idFrom, idFrom + v.id.length],
      [pwFrom, pwFrom + v.pw.length],
    ] as [number, number][],
  }
}

const SQL_NORMAL = build(NORMAL)
const SQL_ATTACK = build(ATTACK)
// 攻撃のSQL文の中で：id='admin' AND pw='' の部分（偽）と、OR の右の '1'='1' の部分（常に真）
// AND は OR より先に結びつくので (id='admin' AND pw='') OR ('1'='1') と読まれる
const PART_FALSE: [number, number] = [SQL_ATTACK.text.indexOf('id='), SQL_ATTACK.text.indexOf(' OR ')]
const OR_AT = SQL_ATTACK.text.indexOf(' OR ') + 1 // OR の先頭
const PART_TRUE: [number, number] = [SQL_ATTACK.text.indexOf("'1'='1'"), SQL_ATTACK.text.length]
const CLOSE_QUOTE = SQL_ATTACK.inputs[1][0] // 入力の先頭の ' （pw の文字列を閉じる）

// ? の左右に空白を置き、? を囲む枠が隣の = と重ならないようにする
const PREPARED = 'SELECT * FROM users WHERE id = ? AND pw = ?'
const PREP_Q1 = PREPARED.indexOf('?')
const PREP_Q2 = PREPARED.lastIndexOf('?')
const PREP_LINE2 = 'WHERE id = ? AND pw = ?'
const LINE2_Q1 = PREP_LINE2.indexOf('?')
const LINE2_Q2 = PREP_LINE2.lastIndexOf('?')

/** 等幅の文字列。1文字ずつマスに置く（枠・下線の位置を文字数から決められる） */
function Code({
  x,
  y,
  text,
  color,
  weight,
  size = CODE_SIZE,
  gaps,
}: {
  x: number
  y: number
  text: string
  color?: (i: number) => string
  weight?: (i: number) => number
  size?: number
  /** この番号の文字の手前に間をあける（CharBox と同じものを渡す） */
  gaps?: number[]
}) {
  const CW = cellW()
  // 字体は <text> ごとに style で指定する（index.css の「svg text」の指定が <text> に直接当たるので、<g> からの継承では等幅にならない）
  return (
    <g>
      {[...text].map((ch, i) =>
        ch === ' ' ? null : (
          <text
            key={i}
            x={cellX(x, i, gaps) + CW / 2}
            y={y}
            textAnchor="middle"
            fontSize={size}
            fill={color ? color(i) : C.fg}
            fontWeight={weight ? weight(i) : 400}
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {ch}
          </text>
        ),
      )}
    </g>
  )
}

/** 文字の範囲 [from, to) を囲む枠 */
function CharBox({
  x,
  y,
  range,
  tone,
  dashed = false,
  fill = true,
  gaps,
  pad = 2,
}: {
  x: number
  y: number
  range: [number, number]
  tone: Tone
  dashed?: boolean
  fill?: boolean
  gaps?: number[]
  /** 升目の外へはみ出す幅（枠の線が、枠の中の最初・最後の文字に触れないように） */
  pad?: number
}) {
  const [from, to] = range
  const left = cellX(x, from, gaps) - pad
  const right = cellX(x, to - 1, gaps) + cellW() + pad
  return (
    <rect
      x={left}
      y={y - 16}
      width={right - left}
      height={22}
      rx={4}
      fill={fill ? C[`${tone}Soft` as const] : 'none'}
      stroke={C[tone]}
      strokeWidth={2}
      strokeDasharray={dashed ? '4 3' : undefined}
    />
  )
}

/** 枠（パネル）。active で強調 */
function Panel({ b, active, tone = 'accent', children }: { b: { x: number; y: number; w: number; h: number }; active: boolean; tone?: Tone; children?: ReactNode }) {
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={10} fill={C.panel} stroke={active ? C[tone] : C.line} strokeWidth={active ? 2.5 : 1.2} />
      {children}
    </g>
  )
}

/** 下向き・右向きの矢印 */
function Arrow({ d, active, tone = 'accent' }: { d: string; active: boolean; tone?: 'accent' | 'warn' | 'ok' | 'info' }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={active ? C[tone] : C.line}
      strokeWidth={active ? 3 : 1.8}
      markerEnd={active ? `url(#arrow-${tone})` : 'url(#arrow)'}
    />
  )
}

/** フェードで出す */
function Fade({ k, children }: { k: string; children: ReactNode }) {
  return (
    <motion.g key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      {children}
    </motion.g>
  )
}

/* ---------------- 上の段：ログイン画面 ---------------- */
function LoginForm({ step }: { step: number }) {
  const attack = step >= 1
  const v = attack ? ATTACK : NORMAL
  const tone: Tone = attack ? 'warn' : 'accent'
  const fieldX = FORM.x + 14
  const fieldW = FORM.w - 28
  return (
    <Panel b={FORM} active={step <= 1} tone={tone}>
      <Label x={fieldX} y={FORM.y + 26} size={14} anchor="start" weight={700}>
        ログイン画面
      </Label>
      <rect x={FORM.x + FORM.w - 76} y={FORM.y + 10} width={64} height={22} rx={11} fill={attack ? C.warnSoft : C.infoSoft} stroke={attack ? C.warn : C.info} />
      <Label x={FORM.x + FORM.w - 44} y={FORM.y + 25.5} size={12} weight={700} color={attack ? C.warn : C.info}>
        {attack ? '攻撃者' : '利用者'}
      </Label>

      <Label x={fieldX} y={FORM.y + 54} size={12} anchor="start" color={C.muted}>
        ID
      </Label>
      <rect x={fieldX} y={FORM.y + 60} width={fieldW} height={30} rx={4} fill={C.bg} stroke={C.line} />
      <Label x={fieldX + 10} y={FORM.y + 80} size={14} anchor="start" mono>
        {v.id}
      </Label>

      <Label x={fieldX} y={FORM.y + 110} size={12} anchor="start" color={step === 1 ? C.warn : C.muted} weight={step === 1 ? 700 : 400}>
        パスワード
      </Label>
      <rect x={fieldX} y={FORM.y + 116} width={fieldW} height={30} rx={4} fill={step === 1 ? C.warnSoft : C.bg} stroke={attack ? C.warn : C.line} strokeWidth={attack ? 2.5 : 1} />
      <Label x={fieldX + 10} y={FORM.y + 136} size={14} anchor="start" mono weight={attack ? 700 : 400} color={attack ? C.warn : C.fg}>
        {v.pw}
      </Label>
      <Label x={fieldX} y={FORM.y + FORM.h - 8} size={11} anchor="start" color={C.muted}>
        ※ 説明のため入力した文字を表示
      </Label>
    </Panel>
  )
}

/* ---------------- 上の段：Webアプリ（SQL文の作り方） ---------------- */
function AppPanel({ step }: { step: number }) {
  const CW = cellW()
  const safe = step >= 3
  const x0 = APP.x + 20
  const l1 = APP.y + 86
  const l2 = APP.y + 120
  const slotTone: Tone = step === 0 ? 'accent' : 'warn'
  // 危険な作り方：WHERE id='［ID］' AND pw='［パスワード］'
  const s1 = { x: x0 + 10 * CW + 2, w: 56 }
  const mid = s1.x + s1.w + 4
  const s2 = { x: mid + 10 * CW + 2, w: 98 }
  return (
    <Panel b={APP} active={step === 0 || step === 3} tone={safe ? 'ok' : 'accent'}>
      <Label x={x0 - 4} y={APP.y + 26} size={14} anchor="start" weight={700}>
        {safe ? 'Webアプリ：プレースホルダを使う' : 'Webアプリ：SQL文の組み立て'}
      </Label>
      {!safe ? (
        <Fade k="concat">
          <Label x={x0 - 4} y={APP.y + 50} size={12} anchor="start" color={step === 0 ? C.accent : C.fg} weight={700}>
            入力値を、文字列としてそのままつなげる
          </Label>
          <Code x={x0} y={l1} text="SELECT * FROM users" />
          <Code x={x0} y={l2} text="WHERE id='" />
          <rect x={s1.x} y={l2 - 18} width={s1.w} height={26} rx={4} fill={C[`${slotTone}Soft` as const]} stroke={C[slotTone]} strokeWidth={step <= 1 ? 2 : 1.4} strokeDasharray="4 3" />
          <Label x={s1.x + s1.w / 2} y={l2} size={12} weight={700}>
            ID
          </Label>
          <Code x={mid} y={l2} text="' AND pw='" />
          <rect x={s2.x} y={l2 - 18} width={s2.w} height={26} rx={4} fill={C[`${slotTone}Soft` as const]} stroke={C[slotTone]} strokeWidth={step <= 1 ? 2 : 1.4} strokeDasharray="4 3" />
          <Label x={s2.x + s2.w / 2} y={l2} size={12} weight={700}>
            パスワード
          </Label>
          <Code x={s2.x + s2.w + 4} y={l2} text="'" />
          <Label x={x0 - 4} y={APP.y + APP.h - 14} size={11.5} anchor="start" color={C.muted}>
            点線の枠の場所に、入力がそのまま入る
          </Label>
        </Fade>
      ) : (
        <Fade k="prepared">
          <Label x={x0 - 4} y={APP.y + 50} size={12} anchor="start" color={C.ok} weight={700}>
            SQL文の形を先に決め、値は ? の場所へ別に渡す
          </Label>
          <Code x={x0} y={l1} text="SELECT * FROM users" />
          <CharBox x={x0} y={l2} range={[LINE2_Q1, LINE2_Q1 + 1]} tone="ok" />
          <CharBox x={x0} y={l2} range={[LINE2_Q2, LINE2_Q2 + 1]} tone="ok" />
          <Code x={x0} y={l2} text={PREP_LINE2} weight={(i) => (i === LINE2_Q1 || i === LINE2_Q2 ? 700 : 400)} />
          <Label x={x0 + PREP_LINE2.length * CW + 12} y={l2} size={12} anchor="start" color={C.ok} weight={700}>
            ← ? ＝ 値だけが入る場所
          </Label>
          <Label x={x0 - 4} y={APP.y + APP.h - 14} size={11.5} anchor="start" color={C.muted}>
            ? をプレースホルダ、値を結びつけることをバインドという
          </Label>
        </Fade>
      )}
    </Panel>
  )
}

/* ---------------- 中の段：データベースに送られるもの ---------------- */
function SentConcat({ step }: { step: number }) {
  const CW = cellW()
  const sql = step === 0 ? SQL_NORMAL : SQL_ATTACK
  // 入力した部分（枠）の前後に間をあける
  const gaps = sql.inputs.flat()
  const tone: Tone = step === 0 ? 'accent' : 'warn'
  // 構文として働く部分：pw を閉じる ' と、OR '1'='1'
  const inSyntax = (i: number) => i >= OR_AT && i < SQL_ATTACK.text.length
  const syntax = (i: number) => step === 2 && (inSyntax(i) || i === CLOSE_QUOTE)
  return (
    <Fade k={`concat-${step === 0 ? 'n' : 'a'}`}>
      {/* 凡例 */}
      <rect x={SENT.x + SENT.w - 128} y={SENT.y + 11} width={18} height={14} rx={3} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.5} />
      <Label x={SENT.x + SENT.w - 104} y={SENT.y + 23} size={11.5} anchor="start" color={C.muted}>
        ＝ 入力した部分
      </Label>

      {sql.inputs.map((r) => (
        <CharBox key={r[0]} x={SQL_X} y={SQL_Y} range={r} tone={tone} gaps={gaps} pad={3} />
      ))}
      <Code x={SQL_X} y={SQL_Y} text={sql.text} gaps={gaps} color={(i) => (syntax(i) ? C.warn : C.fg)} weight={(i) => (syntax(i) ? 700 : 400)} />

      {step === 0 && (
        <Label x={SQL_X} y={SQL_Y + 42} size={12} anchor="start">
          入力した taro と hana2026 が、SQL文の中にそのまま入る（ここではまだ問題ない）
        </Label>
      )}
      {step === 1 && (
        <Label x={SQL_X} y={SQL_Y + 42} size={12} anchor="start" color={C.warn} weight={700}>
          攻撃者の入力 ' OR '1'='1 も、そのままSQL文に入る
        </Label>
      )}
      {step === 2 && (
        <Fade k="why">
          {/* 偽の部分と、常に真の部分 */}
          {[
            { r: PART_FALSE, text: '偽（パスワード違い）', color: C.muted },
            { r: PART_TRUE, text: '常に真', color: C.warn },
          ].map(({ r, text, color }) => {
            const x1 = cellX(SQL_X, r[0], gaps)
            const x2 = cellX(SQL_X, r[1] - 1, gaps) + CW
            return (
              <g key={r[0]}>
                <path d={`M${x1} ${SQL_Y + 10}V${SQL_Y + 16}H${x2}V${SQL_Y + 10}`} fill="none" stroke={color} strokeWidth={2} />
                <Label x={(x1 + x2) / 2} y={SQL_Y + 31} size={12} weight={700} color={color}>
                  {text}
                </Label>
              </g>
            )
          })}
          {/* 右上の凡例と重ならないよう、SQL文と下の注記の間の高さに置く */}
          <rect x={546} y={SQL_Y - 20} width={150} height={46} rx={8} fill={C.warnSoft} stroke={C.warn} strokeWidth={2} />
          <Label x={621} y={SQL_Y - 2} size={12.5} weight={700} color={C.warn}>
            偽 OR 真 ＝ 真
          </Label>
          <Label x={621} y={SQL_Y + 16} size={12} weight={700} color={C.warn}>
            WHERE句の条件が常に真
          </Label>
          <Label x={SQL_X} y={SQL_Y + 57} size={12} anchor="start">
            入力の先頭の ' が pw の文字列を閉じ、続く OR '1'='1 が「SQLの構文」として働いてしまう
          </Label>
        </Fade>
      )}
    </Fade>
  )
}

function SentPrepared({ step }: { step: number }) {
  const CW = cellW()
  const y1 = SENT.y + 52
  const y2 = SENT.y + 104
  const codeX = 138
  const q1 = codeX + (PREP_Q1 + 0.5) * CW // 1つ目の ? の中心
  const q2 = codeX + (PREP_Q2 + 0.5) * CW // 2つ目の ? の中心
  const v1 = { cx: 338, w: 76 }
  const v2 = { cx: 458, w: 116 }
  const filled = step === 4
  return (
    <Fade k="prepared">
      {/* ① 文の形 */}
      <rect x={SENT.x + 8} y={y1 - 18} width={100} height={26} rx={13} fill={step === 3 ? C.okSoft : C.bg} stroke={step === 3 ? C.ok : C.line} strokeWidth={step === 3 ? 2 : 1.2} />
      <Label x={SENT.x + 58} y={y1} size={12} weight={700} color={step === 3 ? C.ok : C.fg}>
        ① SQL文の形
      </Label>
      <CharBox x={codeX} y={y1} range={[PREP_Q1, PREP_Q1 + 1]} tone="ok" />
      <CharBox x={codeX} y={y1} range={[PREP_Q2, PREP_Q2 + 1]} tone="ok" />
      <Code x={codeX} y={y1} text={PREPARED} weight={(i) => (i === PREP_Q1 || i === PREP_Q2 ? 700 : 400)} />
      <rect x={514} y={y1 - 18} width={178} height={26} rx={13} fill={C.okSoft} stroke={C.ok} strokeWidth={step === 3 ? 2 : 1.2} />
      <Label x={603} y={y1} size={12} weight={700} color={C.ok}>
        先に送って形を確定
      </Label>

      {/* ② 値 */}
      <rect x={SENT.x + 8} y={y2 - 18} width={100} height={26} rx={13} fill={filled ? C.okSoft : C.bg} stroke={filled ? C.ok : C.line} strokeWidth={filled ? 2 : 1.2} />
      <Label x={SENT.x + 58} y={y2} size={12} weight={700} color={filled ? C.ok : C.fg}>
        ② 値（別に）
      </Label>
      {[
        { q: q1, v: v1, text: ATTACK.id },
        { q: q2, v: v2, text: ATTACK.pw },
      ].map(({ q, v, text }) => (
        <g key={text}>
          <line x1={q} y1={y1 + 8} x2={v.cx} y2={y2 - 20} stroke={filled ? C.ok : C.line} strokeWidth={filled ? 2 : 1.4} strokeDasharray={filled ? undefined : '4 3'} />
          <rect
            x={v.cx - v.w / 2}
            y={y2 - 19}
            width={v.w}
            height={28}
            rx={5}
            fill={filled ? C.bg : 'none'}
            stroke={filled ? C.ok : C.line}
            strokeWidth={filled ? 2 : 1.4}
            strokeDasharray={filled ? undefined : '4 3'}
          />
          {filled ? (
            <Label x={v.cx} y={y2} size={CODE_SIZE} mono weight={700}>
              {text}
            </Label>
          ) : (
            <Label x={v.cx} y={y2 - 1} size={11.5} color={C.muted}>
              あとで渡す
            </Label>
          )}
        </g>
      ))}
      {filled ? (
        <Fade k="val">
          <Label x={530} y={y2 - 8} size={12} anchor="start" weight={700} color={C.ok}>
            ただの文字列（値）
          </Label>
          <Label x={530} y={y2 + 10} size={12} anchor="start" weight={700} color={C.ok}>
            として扱われる
          </Label>
        </Fade>
      ) : (
        <Label x={530} y={y2} size={12} anchor="start" color={C.muted}>
          値で文の形は変わらない
        </Label>
      )}
    </Fade>
  )
}

/* ---------------- 下の段：データベースと結果 ---------------- */
const USERS = ['admin', 'taro', 'hanako']

function Database({ step }: { step: number }) {
  // 返ってくる行：通常は taro だけ、攻撃が通ると全員、対策後は0件
  const hit = (u: string) => (step === 0 ? u === 'taro' : step === 2)
  const tone: Tone = step === 0 ? 'ok' : 'warn'
  const rowY = (i: number) => DB.y + 57 + i * 18
  // 実行したコマだけ、返ってきた行の数を出す
  const count = step === 0 ? '返る行：1件' : step === 2 ? '返る行：3件' : step === 4 ? '返る行：0件' : null
  return (
    <Panel b={DB} active={step === 0 || step === 2 || step === 4} tone={step === 2 ? 'warn' : 'ok'}>
      <Label x={DB.x + 14} y={DB.y + 21} size={13} anchor="start" weight={700}>
        データベース（users 表）
      </Label>
      <Label x={DB.x + 24} y={DB.y + 38} size={11} anchor="start" color={C.muted}>
        id
      </Label>
      <Label x={DB.x + 104} y={DB.y + 38} size={11} anchor="start" color={C.muted}>
        pw
      </Label>
      {count && (
        <Label x={DB.x + DB.w - 20} y={DB.y + 38} size={12} anchor="end" weight={700} color={step === 2 ? C.warn : C.ok}>
          {count}
        </Label>
      )}
      <line x1={DB.x + 14} y1={DB.y + 43} x2={DB.x + DB.w - 14} y2={DB.y + 43} stroke={C.line} />
      {USERS.map((u, i) => (
        <g key={u}>
          {hit(u) && <rect x={DB.x + 14} y={rowY(i) - 13} width={DB.w - 28} height={17} rx={3} fill={C[`${tone}Soft` as const]} />}
          <Label x={DB.x + 24} y={rowY(i)} size={12} anchor="start" mono>
            {u}
          </Label>
          <Label x={DB.x + 104} y={rowY(i)} size={12} anchor="start" color={C.muted}>
            ●●●●●
          </Label>
          {hit(u) && (
            <Label x={DB.x + DB.w - 20} y={rowY(i)} size={12} anchor="end" weight={700} color={C[tone]}>
              ← 返る
            </Label>
          )}
        </g>
      ))}
    </Panel>
  )
}

const RESULTS: { tone: Tone; title: string; lines: string[] }[] = [
  { tone: 'ok', title: '✓ 普通の使い方', lines: ['id が taro、pw が hana2026 の行を探す', '→ 一致した本人だけがログインできる'] },
  { tone: 'amber', title: '攻撃者は admin のパスワードを知らない', lines: ["それでもパスワード欄に ' OR '1'='1 と", '入れて、ログインを試す'] },
  { tone: 'warn', title: '✕ 条件が常に真 → 全員の行が返る', lines: ['パスワードを知らなくても', 'ログインできてしまう（不正ログイン）'] },
  { tone: 'ok', title: '形を先に固定する（バインド機構）', lines: ['DB は ? を含んだ形のままSQL文を解析する', '→ あとから来る値で、文の形は変わらない'] },
  { tone: 'ok', title: '✓ 攻撃を防げた（ログイン失敗）', lines: ["pw が「' OR '1'='1」という文字の", '利用者を探すだけ → 該当なし'] },
]

function Result({ step }: { step: number }) {
  const r = RESULTS[step]
  const color = C[r.tone]
  const soft = C[`${r.tone}Soft` as const]
  return (
    <g>
      <rect x={RES.x} y={RES.y} width={RES.w} height={RES.h} rx={10} fill={soft} stroke={color} strokeWidth={2} />
      <Fade k={`res-${step}`}>
        <Label x={RES.x + 18} y={RES.y + 30} size={14} anchor="start" weight={700} color={color}>
          {r.title}
        </Label>
        {r.lines.map((t, i) => (
          <Label key={t} x={RES.x + 18} y={RES.y + 60 + i * 24} size={12.5} anchor="start">
            {t}
          </Label>
        ))}
      </Fade>
    </g>
  )
}

export default function SqlInjection({ step }: FigureProps) {
  const safe = step >= 3
  const appBottom = APP.y + APP.h
  const sentArrowX = APP.x + APP.w / 2
  return (
    <Svg w={720} h={H} title="SQLインジェクション：入力値をSQL文につなげると、' OR '1'='1 で条件が常に真になる。プレースホルダで防ぐ">
      <LoginForm step={step} />

      {/* ログイン画面 → Webアプリ */}
      <Arrow d={`M${FORM.x + FORM.w + 2} ${FORM.y + 88}H${APP.x - 3}`} active={step <= 1} tone={step === 0 ? 'accent' : 'warn'} />
      <Label x={(FORM.x + FORM.w + APP.x) / 2} y={FORM.y + 78} size={11} color={C.muted}>
        送信
      </Label>

      <AppPanel step={step} />

      {/* Webアプリ → データベースに送る */}
      <Arrow d={`M${sentArrowX} ${appBottom + 2}V${SENT.y - 3}`} active={step !== 2} tone={step === 1 ? 'warn' : step === 0 ? 'accent' : 'ok'} />
      <Label x={sentArrowX + 10} y={appBottom + 16} size={11} anchor="start" color={C.muted}>
        データベースへ送る
      </Label>

      <Panel b={SENT} active tone={step === 0 ? 'accent' : safe ? 'ok' : 'warn'}>
        <Label x={SENT.x + 14} y={SENT.y + 23} size={13} anchor="start" weight={700}>
          {safe ? 'データベースに送るもの（文の形と値を別々に）' : 'データベースに送られるSQL文'}
        </Label>
      </Panel>
      {safe ? <SentPrepared step={step} /> : <SentConcat step={step} />}

      {/* 実行 */}
      <Arrow d={`M${DB.x + DB.w / 2} ${SENT.y + SENT.h + 2}V${DB.y - 3}`} active={step === 0 || step === 2 || step === 4} tone={step === 2 ? 'warn' : 'ok'} />
      <Label x={DB.x + DB.w / 2 + 10} y={SENT.y + SENT.h + 16} size={11} anchor="start" color={C.muted}>
        実行
      </Label>

      <Database step={step} />
      <Result step={step} />
    </Svg>
  )
}
