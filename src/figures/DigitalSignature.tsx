import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * デジタル署名（5コマ）。
 * 0 送信者が本文からハッシュ値 → 1 送信者の秘密鍵で暗号化＝署名 → 2 本文と署名を送る
 * → 3 受信者が送信者の公開鍵で復号（ハッシュ値A）・本文からハッシュ値B を求めて比べる → 4 一致＝本人・改ざんなし
 *
 * 送信者の行：本文 → ハッシュ関数 → ハッシュ値 → 暗号化（送信者の秘密鍵）→ デジタル署名
 * 受信者の上の行（右から左）：デジタル署名 → 復号（送信者の公開鍵）→ ハッシュ値A
 * 受信者の下の行：本文 → ハッシュ関数 → ハッシュ値B。A と B を上下で比べる
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const COL = [
  { x: 16, w: 112 },
  { x: 158, w: 124 },
  { x: 312, w: 112 },
  { x: 454, w: 128 },
  { x: 612, w: 96 },
] as const
const BH = 64 // 箱の高さ
// 縦の間隔は詰めて横長に近づける（広い画面では図が画面の高さで縮むので、その分だけ大きく表示される）
const SY = 36 // 送信者の行
const R1 = 186 // 受信者の上の行（署名からハッシュ値A）
const R2 = 290 // 受信者の下の行（本文からハッシュ値B）
const RECV_Y = 164 // 受信者の枠の上端
const NOTE_Y = R2 + BH + 26 // ポイントの枠の上端
const H = NOTE_Y + 62 // 図の高さ

const HASH = '3f9a…c2e1'
const SIG = 'x7Kq…9eZ'

const cx = (i: number) => COL[i].x + COL[i].w / 2

/** 枠だけの箱。中身は children（座標は呼び出し側で絶対指定） */
function Card({
  x,
  y,
  w,
  active,
  tone = 'accent',
  visible = true,
  doc = false,
  children,
}: {
  x: number
  y: number
  w: number
  active: boolean
  tone?: Tone
  visible?: boolean
  doc?: boolean
  children: ReactNode
}) {
  const stroke = active ? C[tone] : C.line
  const fill = active ? C[`${tone}Soft` as const] : C.panel
  const sw = active ? 3 : 1.5
  return (
    <motion.g initial={false} animate={{ opacity: visible ? 1 : 0 }} transition={{ duration: 0.4 }}>
      {doc ? (
        <>
          {/* 右上を折った紙（文書） */}
          <path d={`M${x} ${y}h${w - 16}l16 16v${BH - 16}h${-w}z`} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <path d={`M${x + w - 16} ${y}v16h16`} fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
        </>
      ) : (
        <rect x={x} y={y} width={w} height={BH} rx={8} fill={fill} stroke={stroke} strokeWidth={sw} />
      )}
      {children}
    </motion.g>
  )
}

/** 鍵のマーク（色だけに頼らず、横に必ず「送信者の秘密鍵」などの文字を置く） */
function KeyIcon({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={2} fill="none" strokeLinecap="round">
      <circle cx={x} cy={y} r={5} />
      <line x1={x + 5} y1={y} x2={x + 14} y2={y} />
      <line x1={x + 10} y1={y} x2={x + 10} y2={y + 4} />
      <line x1={x + 14} y1={y} x2={x + 14} y2={y + 5} />
    </g>
  )
}

function DocBox({ x, y, active, visible = true }: { x: number; y: number; active: boolean; visible?: boolean }) {
  const w = COL[0].w
  return (
    <Card x={x} y={y} w={w} active={active} visible={visible} doc>
      <Label x={x + w / 2 - 6} y={y + 27} size={13} weight={700}>
        本文
      </Label>
      <Label x={x + w / 2 - 4} y={y + 49} size={11.5}>
        代金は10万円
      </Label>
    </Card>
  )
}

function HashFuncBox({ y, active, visible = true, note }: { y: number; active: boolean; visible?: boolean; note: string }) {
  const { x, w } = COL[1]
  return (
    <Card x={x} y={y} w={w} active={active} visible={visible}>
      <Label x={x + w / 2} y={y + 27} size={13} weight={700}>
        ハッシュ関数
      </Label>
      <Label x={x + w / 2} y={y + 49} size={11} color={C.muted}>
        {note}
      </Label>
    </Card>
  )
}

function HashBox({ y, title, active, tone = 'accent', visible = true }: { y: number; title: string; active: boolean; tone?: Tone; visible?: boolean }) {
  const { x, w } = COL[2]
  return (
    <Card x={x} y={y} w={w} active={active} tone={tone} visible={visible}>
      <Label x={x + w / 2} y={y + 27} size={13} weight={700}>
        {title}
      </Label>
      <Label x={x + w / 2} y={y + 49} size={12} weight={700} mono>
        {HASH}
      </Label>
    </Card>
  )
}

function KeyBox({ y, title, keyName, active, tone, visible = true }: { y: number; title: string; keyName: string; active: boolean; tone: Tone; visible?: boolean }) {
  const { x, w } = COL[3]
  return (
    <Card x={x} y={y} w={w} active={active} tone={tone} visible={visible}>
      <Label x={x + w / 2} y={y + 26} size={13} weight={700}>
        {title}
      </Label>
      <KeyIcon x={x + 15} y={y + 44} color={C[tone]} />
      <Label x={x + 34} y={y + 48} size={11.5} anchor="start" weight={700} color={active ? C.fg : C.muted}>
        {keyName}
      </Label>
    </Card>
  )
}

function SigBox({ x, y, active, visible = true }: { x: number; y: number; active: boolean; visible?: boolean }) {
  const w = COL[4].w
  return (
    <Card x={x} y={y} w={w} active={active} tone="amber" visible={visible}>
      <Label x={x + w / 2} y={y + 27} size={13} weight={700}>
        デジタル署名
      </Label>
      <Label x={x + w / 2} y={y + 49} size={12} weight={700} mono>
        {SIG}
      </Label>
    </Card>
  )
}

/** 横向きの矢印。from の箱の端から to の箱の端へ */
function Arrow({ x1, x2, y, active, visible = true, tone = 'accent' }: { x1: number; x2: number; y: number; active: boolean; visible?: boolean; tone?: Tone }) {
  const color = active ? C[tone] : C.line
  const marker = active && (tone === 'accent' || tone === 'info' || tone === 'ok' || tone === 'warn') ? `url(#arrow-${tone})` : 'url(#arrow)'
  return (
    <motion.line
      x1={x1}
      y1={y}
      x2={x2}
      y2={y}
      stroke={color}
      strokeWidth={active ? 3 : 1.8}
      markerEnd={marker}
      initial={false}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.4 }}
    />
  )
}

/** 帯の見出し（枠線の上にのせる札） */
function Tab({ y, children }: { y: number; children: ReactNode }) {
  return (
    <g>
      <rect x={285} y={y - 11} width={150} height={22} rx={11} fill={C.bg} stroke={C.line} />
      <Label x={360} y={y + 4.5} size={12} weight={700}>
        {children}
      </Label>
    </g>
  )
}

const NOTES: { lines: [string, string]; tone?: Tone }[] = [
  {
    lines: ['ハッシュ値（メッセージダイジェスト）：本文を、決まった手順で短い値にまとめたもの', '本文が1文字でも変わると、まったく違うハッシュ値になる'],
  },
  {
    lines: ['秘密鍵は送信者だけが持っている（ほかの人には渡さない）', '→ このデジタル署名を作れるのは、送信者本人だけ'],
  },
  {
    lines: ['本文とデジタル署名をセットで送る。本文そのものは暗号化していない', '（デジタル署名は、盗み見を防ぐための仕組みではない）'],
  },
  {
    lines: ['送信者の公開鍵は誰でも入手できる（受信者も持っている）', '公開鍵で正しく復号できるのは、対になる秘密鍵で暗号化したものだけ'],
  },
  {
    lines: ['✓ 本人が送った（なりすましでない）：送信者の公開鍵で正しく復号できた → 送信者の秘密鍵で作った署名', '✓ 改ざんされていない：本文から求めたハッシュ値B が、署名から取り出したハッシュ値A と同じ'],
    tone: 'ok',
  },
]

export default function DigitalSignature({ step }: FigureProps) {
  const rowY = (y: number) => y + BH / 2
  const sent = step >= 2
  const verify = step >= 3
  const done = step === 4
  const note = NOTES[Math.min(Math.max(step, 0), NOTES.length - 1)]

  return (
    <Svg w={720} h={H} title="デジタル署名：送信者は本文のハッシュ値を自分の秘密鍵で暗号化して署名を作り、受信者は送信者の公開鍵で復号したハッシュ値と本文のハッシュ値を比べる">
      {/* ===== 送信者 ===== */}
      <rect x={6} y={14} width={708} height={SY + BH + 16 - 14} rx={12} fill="none" stroke={C.line} strokeDasharray="5 5" />
      <Tab y={14}>送信者（Aさん）</Tab>

      <DocBox x={COL[0].x} y={SY} active={step === 0 || step === 2} />
      <Arrow x1={COL[0].x + COL[0].w} x2={COL[1].x - 2} y={rowY(SY)} active={step === 0} />
      <HashFuncBox y={SY} active={step === 0} note="（例：SHA-256）" />
      <Arrow x1={COL[1].x + COL[1].w} x2={COL[2].x - 2} y={rowY(SY)} active={step === 0} />
      <HashBox y={SY} title="ハッシュ値" active={step <= 1} />
      <Arrow x1={COL[2].x + COL[2].w} x2={COL[3].x - 2} y={rowY(SY)} active={step === 1} visible={step >= 1} />
      <KeyBox y={SY} title="暗号化" keyName="送信者の秘密鍵" active={step === 1} tone="amber" visible={step >= 1} />
      <Arrow x1={COL[3].x + COL[3].w} x2={COL[4].x - 2} y={rowY(SY)} active={step === 1} visible={step >= 1} />
      <SigBox x={COL[4].x} y={SY} active={step === 1 || step === 2} visible={step >= 1} />

      {/* ===== 送る ===== */}
      <motion.g initial={false} animate={{ opacity: sent ? 1 : 0 }} transition={{ duration: 0.4 }}>
        <line x1={cx(0)} y1={SY + BH} x2={cx(0)} y2={R2 - 2} stroke={step === 2 ? C.accent : C.line} strokeWidth={step === 2 ? 3 : 1.8} strokeDasharray="7 5" markerEnd={step === 2 ? 'url(#arrow-accent)' : 'url(#arrow)'} />
        <line x1={cx(4)} y1={SY + BH} x2={cx(4)} y2={R1 - 2} stroke={step === 2 ? C.accent : C.line} strokeWidth={step === 2 ? 3 : 1.8} strokeDasharray="7 5" markerEnd={step === 2 ? 'url(#arrow-accent)' : 'url(#arrow)'} />
        <Label x={360} y={(SY + BH + RECV_Y) / 2 + 12} size={12} weight={700} color={step === 2 ? C.accent : C.muted}>
          インターネットで送る：本文 ＋ デジタル署名
        </Label>
      </motion.g>

      {/* ===== 受信者 ===== */}
      <rect x={6} y={RECV_Y} width={708} height={R2 + BH + 16 - RECV_Y} rx={12} fill="none" stroke={C.line} strokeDasharray="5 5" />
      <Tab y={RECV_Y}>受信者（Bさん）</Tab>
      <motion.g initial={false} animate={{ opacity: sent ? 0 : 1 }} transition={{ duration: 0.3 }}>
        <Label x={360} y={(RECV_Y + R2 + BH + 16) / 2 + 4} size={12} color={C.muted}>
          （まだ何も届いていない）
        </Label>
      </motion.g>

      {/* 上の行：デジタル署名 → 復号（送信者の公開鍵）→ ハッシュ値A（右から左へ） */}
      <Arrow x1={COL[4].x} x2={COL[3].x + COL[3].w + 2} y={rowY(R1)} active={step === 3} tone="info" visible={verify} />
      <KeyBox y={R1} title="復号" keyName="送信者の公開鍵" active={step === 3} tone="info" visible={verify} />
      <Arrow x1={COL[3].x} x2={COL[2].x + COL[2].w + 2} y={rowY(R1)} active={step === 3} tone="info" visible={verify} />
      <HashBox y={R1} title="ハッシュ値A" active={verify} tone={done ? 'ok' : 'info'} visible={verify} />

      {/* 下の行：本文 → ハッシュ関数 → ハッシュ値B */}
      <Arrow x1={COL[0].x + COL[0].w} x2={COL[1].x - 2} y={rowY(R2)} active={step === 3} visible={verify} />
      <HashFuncBox y={R2} active={step === 3} note="（送信者と同じ）" visible={verify} />
      <Arrow x1={COL[1].x + COL[1].w} x2={COL[2].x - 2} y={rowY(R2)} active={step === 3} visible={verify} />
      <HashBox y={R2} title="ハッシュ値B" active={verify} tone={done ? 'ok' : 'accent'} visible={verify} />

      {/* 比べる */}
      <motion.g initial={false} animate={{ opacity: verify ? 1 : 0 }} transition={{ duration: 0.4 }}>
        <line x1={cx(2)} y1={R1 + BH} x2={cx(2)} y2={R2} stroke={done ? C.ok : C.accent} strokeWidth={2} />
        <rect x={288} y={(R1 + BH + R2) / 2 - 12} width={160} height={24} rx={12} fill={done ? C.okSoft : C.bg} stroke={done ? C.ok : C.accent} strokeWidth={2} />
        <Label x={368} y={(R1 + BH + R2) / 2 + 4.5} size={12} weight={700} color={done ? C.ok : C.accent}>
          {done ? '✓ 一致（A ＝ B）' : 'A と B を比べる'}
        </Label>
      </motion.g>

      {/* 届いた本文と署名（送信者の箱から飛んでくる写し） */}
      <motion.g initial={false} animate={{ y: sent ? R2 - SY : 0 }} transition={{ duration: 0.9, ease: 'easeInOut' }}>
        <DocBox x={COL[0].x} y={SY} active={step === 2 || step === 3} visible={sent} />
      </motion.g>
      <motion.g initial={false} animate={{ y: sent ? R1 - SY : 0 }} transition={{ duration: 0.9, ease: 'easeInOut' }}>
        <SigBox x={COL[4].x} y={SY} active={step === 2 || step === 3} visible={sent} />
      </motion.g>

      {/* ===== ポイント ===== */}
      <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <rect x={6} y={NOTE_Y} width={708} height={56} rx={10} fill={note.tone ? C[`${note.tone}Soft` as const] : C.panel} stroke={note.tone ? C[note.tone] : C.line} strokeWidth={note.tone ? 2 : 1} />
        <Label x={20} y={NOTE_Y + 22} size={12} anchor="start" weight={note.tone ? 700 : 400} color={C.fg}>
          {note.lines[0]}
        </Label>
        <Label x={20} y={NOTE_Y + 44} size={12} anchor="start" weight={note.tone ? 700 : 400} color={C.fg}>
          {note.lines[1]}
        </Label>
      </motion.g>
    </Svg>
  )
}
