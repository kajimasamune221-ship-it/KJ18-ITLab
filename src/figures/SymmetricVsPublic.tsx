import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * 共通鍵暗号と公開鍵暗号の比較（5コマ）。
 * 上段：0 同じ共通鍵で暗号化・復号 → 1 鍵を届ける途中で盗まれる（鍵配送問題）
 * 下段：2 受信者が鍵ペアを作り公開鍵だけを公開 → 3 公開鍵で暗号化して送る（盗まれても読めない）→ 4 秘密鍵で復号
 */
type Tone = 'accent' | 'info' | 'amber' | 'warn'

const W = 720
const H = 404
const MID = W / 2

const S_X = 14
const R_X = 578
const BOX_W = 128
const BOX_H = 52
const S_C = S_X + BOX_W / 2 // 送信者の中心 x
const R_C = R_X + BOX_W / 2 // 受信者の中心 x

/** 上段（共通鍵暗号）の y 座標 */
const T = { title: 20, box: 32, ch: 58, above: 42, key: 104, cap: 134, spy: 118, spyText: 170 }
/** 下段（公開鍵暗号）の y 座標 */
const B = { title: 216, box: 228, ch: 254, above: 238, pub: 298, sec: 330, cap: 360, spy: 294, spyText1: 346, spyText2: 364, result: 394 }

const PLAIN = '会議は3時'

/** 鍵のタグ（鍵の形＋「共通鍵」などの文字）。位置と表示を切り替えると動く */
function KeyTag({
  x,
  y,
  label,
  tone,
  visible = true,
  strong = false,
  w = 100,
}: {
  x: number
  y: number
  label: string
  tone: Tone
  visible?: boolean
  strong?: boolean
  w?: number
}) {
  const h = 24
  const color = C[tone]
  const cy = h / 2
  return (
    <motion.g
      initial={false}
      animate={{ x: x - w / 2, y: y - h / 2, opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.8, ease: 'easeInOut' }}
    >
      <rect width={w} height={h} rx={12} fill={C[`${tone}Soft` as const]} stroke={color} strokeWidth={strong ? 3 : 1.5} />
      {/* 鍵の形（持ち手の輪＋軸＋歯） */}
      <circle cx={17} cy={cy} r={5.5} fill="none" stroke={color} strokeWidth={2.2} />
      <path d={`M22.5 ${cy} H37 M32 ${cy} v5 M37 ${cy} v4`} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <text x={(42 + w) / 2} y={cy + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.fg}>
        {label}
      </text>
    </motion.g>
  )
}

/** 暗号文（中身は読めないデータ） */
function Cipher({ x, y, visible = true }: { x: number; y: number; visible?: boolean }) {
  const w = 76
  const h = 24
  return (
    <motion.g initial={false} animate={{ x: x - w / 2, y: y - h / 2, opacity: visible ? 1 : 0 }} transition={{ duration: 0.9, ease: 'easeInOut' }}>
      <rect width={w} height={h} rx={5} fill={C.fg} />
      <text x={w / 2} y={h / 2 + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.bg}>
        暗号文
      </text>
    </motion.g>
  )
}

/** 盗聴者（通信路から線を引いて盗み見る） */
function Spy({ chY, y }: { chY: number; y: number }) {
  return (
    <g>
      <line x1={MID} y1={chY} x2={MID} y2={y} stroke={C.warn} strokeWidth={1.5} strokeDasharray="4 3" />
      <rect x={MID - 55} y={y} width={110} height={28} rx={6} fill={C.warnSoft} stroke={C.warn} />
      <Label x={MID} y={y + 19} size={12.5} weight={700} color={C.warn}>
        盗聴者
      </Label>
    </g>
  )
}

const Fade = ({ show, children }: { show: boolean; children: ReactNode }) => (
  <motion.g initial={false} animate={{ opacity: show ? 1 : 0 }} transition={{ duration: 0.4 }} style={{ pointerEvents: 'none' }}>
    {children}
  </motion.g>
)

export default function SymmetricVsPublic({ step }: FigureProps) {
  const topOn = step <= 1
  const bottomOn = step >= 2

  return (
    <Svg w={W} h={H} title="共通鍵暗号は同じ鍵で暗号化・復号するが、鍵を届ける途中で盗まれると読まれる。公開鍵暗号は受信者の公開鍵で暗号化し、受信者の秘密鍵でだけ復号できる">
      {/* ───── 上段：共通鍵暗号 ───── */}
      <motion.g initial={false} animate={{ opacity: topOn ? 1 : 0.35 }} transition={{ duration: 0.4 }}>
        <Label x={14} y={T.title} size={14} anchor="start" weight={700}>
          共通鍵暗号（暗号化も復号も同じ鍵）
        </Label>
        <line x1={S_X + BOX_W} y1={T.ch} x2={R_X} y2={T.ch} stroke={C.line} strokeWidth={2} />
        <Box x={S_X} y={T.box} w={BOX_W} h={BOX_H} label="送信者" sub={`平文「${PLAIN}」`} fontSize={14} active={step === 0} tone="amber" />
        <Box x={R_X} y={T.box} w={BOX_W} h={BOX_H} label="受信者" sub={step === 0 ? `復号→「${PLAIN}」` : undefined} fontSize={14} active={step === 0} tone="amber" />

        {/* 両者の共通鍵 */}
        <KeyTag x={S_C} y={T.key} label="共通鍵" tone="amber" />
        <KeyTag x={R_C} y={T.key} label="共通鍵" tone="amber" visible={step === 0} />
        <Label x={S_C} y={T.cap} size={11} color={C.muted}>
          {step === 0 ? 'この鍵で暗号化' : '鍵を相手に送る'}
        </Label>
        <Fade show={step === 0}>
          <Label x={R_C} y={T.cap} size={11} color={C.muted}>
            同じ鍵で復号
          </Label>
        </Fade>
        <Fade show={step >= 1}>
          <Label x={R_C} y={T.cap} size={11} color={C.muted}>
            （鍵が届くのを待つ）
          </Label>
        </Fade>

        {/* コマ0：暗号文を送る */}
        <Fade show={step === 0}>
          <Label x={200} y={T.above} size={12} weight={700} color={C.amber}>
            暗号化 →
          </Label>
          <Label x={520} y={T.above} size={12} weight={700} color={C.amber}>
            → 復号
          </Label>
          <Label x={MID} y={T.key + 4} size={12.5} weight={700}>
            送信者と受信者が同じ「共通鍵」を持つ
          </Label>
        </Fade>

        {/* コマ1以降：鍵を届ける途中で盗まれる */}
        <Fade show={step >= 1}>
          <Label x={250} y={T.above} size={12} weight={700} color={C.amber}>
            共通鍵を届ける →
          </Label>
          <Spy chY={T.ch} y={T.spy} />
          <Label x={MID - 66} y={T.spy + 19} size={13} anchor="end" weight={700} color={C.warn}>
            鍵配送問題
          </Label>
          <Label x={MID} y={T.spyText} size={12} weight={700} color={C.warn}>
            ✕ 盗んだ共通鍵で暗号文を復号 →「{PLAIN}」が読まれる
          </Label>
        </Fade>
        {/* 盗まれた鍵のコピー */}
        <KeyTag x={step >= 1 ? 476 : MID} y={step >= 1 ? T.spy + 14 : T.ch} label="共通鍵" tone="amber" visible={step >= 1} strong />
        {/* 届ける途中の鍵 */}
        <KeyTag x={step >= 1 ? 250 : S_C} y={step >= 1 ? T.ch : T.key} label="共通鍵" tone="amber" visible={step >= 1} />
        {/* 暗号文 */}
        <Cipher x={step === 0 ? MID : 480} y={T.ch} />
      </motion.g>

      <line x1={14} y1={190} x2={706} y2={190} stroke={C.line} strokeDasharray="5 5" />

      {/* ───── 下段：公開鍵暗号 ───── */}
      <motion.g initial={false} animate={{ opacity: bottomOn ? 1 : 0.35 }} transition={{ duration: 0.4 }}>
        <Label x={14} y={B.title} size={14} anchor="start" weight={700}>
          公開鍵暗号（公開鍵で暗号化・秘密鍵で復号）
        </Label>
        <line x1={S_X + BOX_W} y1={B.ch} x2={R_X} y2={B.ch} stroke={C.line} strokeWidth={2} />
        <Box x={S_X} y={B.box} w={BOX_W} h={BOX_H} label="送信者" sub={`平文「${PLAIN}」`} fontSize={14} active={step === 3} tone="info" />
        <Box
          x={R_X}
          y={B.box}
          w={BOX_W}
          h={BOX_H}
          label="受信者"
          sub={step === 4 ? `復号→「${PLAIN}」` : undefined}
          fontSize={14}
          active={step === 2 || step === 4}
          tone="accent"
        />

        {/* 受信者の鍵ペア */}
        <Fade show={step >= 2}>
          <path d={`M${R_X + 10} ${B.pub - 12} h-6 v${B.sec - B.pub + 24} h6`} fill="none" stroke={C.muted} strokeWidth={1.5} />
          <Label x={R_X - 2} y={(B.pub + B.sec) / 2 - 2} size={12} anchor="end" weight={700}>
            鍵ペア
          </Label>
          <Label x={R_X - 2} y={(B.pub + B.sec) / 2 + 14} size={11} anchor="end" color={C.muted}>
            受信者が作る
          </Label>
          <Label x={R_C + 6} y={B.cap} size={11} weight={700} color={C.accent}>
            秘密鍵は渡さない
          </Label>
        </Fade>
        <KeyTag x={R_C + 6} y={B.pub} label="公開鍵" tone="info" visible={step >= 2} />
        <KeyTag x={R_C + 6} y={B.sec} label="秘密鍵" tone="accent" visible={step >= 2} strong={step === 4} />

        {/* コマ2：公開鍵だけを公開する */}
        <Fade show={step === 2}>
          <line x1={R_X - 4} y1={B.ch} x2={S_X + BOX_W + 6} y2={B.ch} stroke={C.info} strokeWidth={3} strokeDasharray="7 5" markerEnd="url(#arrow-info)" />
          <Label x={MID} y={B.above} size={12} weight={700} color={C.info}>
            ← 公開鍵だけを公開する（だれに渡してもよい）
          </Label>
        </Fade>
        {/* 送信者が受け取った公開鍵 */}
        <KeyTag x={step >= 2 ? S_C : R_C + 6} y={B.pub} label="公開鍵" tone="info" visible={step >= 2} strong={step === 3} />
        <Fade show={step >= 2}>
          <Label x={S_C} y={B.pub + 30} size={11} color={C.muted}>
            受信者の公開鍵
          </Label>
        </Fade>
        <Fade show={step >= 3}>
          <Label x={S_C} y={B.pub + 46} size={11} weight={700} color={C.info}>
            これで暗号化
          </Label>
        </Fade>

        {/* コマ3：公開鍵で暗号化して送る。盗まれても読めない */}
        <Fade show={step === 3}>
          <Label x={232} y={B.above} size={12} weight={700} color={C.info}>
            公開鍵で暗号化して送る →
          </Label>
        </Fade>
        <Fade show={step >= 3}>
          <Spy chY={B.ch} y={B.spy} />
          <Label x={MID} y={B.spyText1} size={12} color={C.fg}>
            暗号文と公開鍵を手に入れても
          </Label>
          <Label x={MID} y={B.spyText2} size={12} weight={700} color={C.warn}>
            ✕ 公開鍵では復号できない（読めない）
          </Label>
        </Fade>
        {/* 盗聴者も公開鍵は手に入る（公開されているので） */}
        <KeyTag x={240} y={B.spy + 14} label="公開鍵" tone="info" visible={step >= 3} />

        {/* コマ4：受信者だけが秘密鍵で復号 */}
        <Fade show={step === 4}>
          <Label x={482} y={B.above} size={12} weight={700} anchor="end" color={C.accent}>
            届いた暗号文を秘密鍵で復号 →
          </Label>
          <Label x={706} y={B.result} size={12.5} anchor="end" weight={700} color={C.accent}>
            ✓ 秘密鍵を持つ受信者だけが読める
          </Label>
        </Fade>
        <Cipher x={step <= 2 ? S_C + 110 : step === 3 ? MID : 528} y={B.ch} visible={step >= 3} />
      </motion.g>
    </Svg>
  )
}
