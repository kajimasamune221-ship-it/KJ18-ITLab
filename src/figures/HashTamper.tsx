import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * ハッシュ値による改ざんの検知（4コマ）。
 * 0 元のファイルからハッシュ値を求めて別に保管 → 1 途中で書き換えられる
 * → 2 受け取ったファイルのハッシュ値が保管したものと一致しない → 3 一方向性（元に戻せない）・改ざんの検知に使う
 *
 * 上の行：元のファイル → ハッシュ関数 → ハッシュ値（右の「保管したハッシュ値」へ）
 * 下の行：受け取ったファイル → ハッシュ関数 → ハッシュ値 ≠ 保管したハッシュ値
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const BH = 72 // 箱の高さ
// 上に何も描かない帯を作らない（広い画面では図が画面の高さで縮むので、余白の分だけ小さくなる）
const R1 = 16 // 上の行（送る前）
const R2 = 228 // 下の行（受け取った後）
const FILE = { x: 16, w: 150 }
const FN = { x: 206, w: 114 }
const HV = { x: 358, w: 150 }
const ST = { x: 560, w: 148 } // 保管したハッシュ値（下の行の右）

const HASH_OK = '7f3a…9b2e'
const HASH_NG = 'c01e…54d8'

const cx = (b: { x: number; w: number }) => b.x + b.w / 2

/** 枠だけの箱。doc は右上を折った紙（ファイル） */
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

/** 矢印。active で色と太さを強調し、visible の切り替えはフェードで出し入れする */
function Arrow({ d, tone, active, dashed = false, visible = true }: { d: string; tone: Tone; active: boolean; dashed?: boolean; visible?: boolean }) {
  const color = active ? C[tone] : C.line
  const marker = active && tone !== 'amber' ? `url(#arrow-${tone})` : 'url(#arrow)'
  return (
    <motion.path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={active ? 3 : 1.8}
      strokeDasharray={dashed ? '6 5' : undefined}
      strokeLinejoin="round"
      markerEnd={marker}
      initial={false}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.4 }}
    />
  )
}

/** ファイルの中身（白い欄に「振込先 口座…」）。changed は書き換えられた部分 */
function FileBody({ x, y, w, title, acct, changed = false }: { x: number; y: number; w: number; title: string; acct: string; changed?: boolean }) {
  return (
    <>
      <Label x={x + (w - 10) / 2} y={y + 22} size={12} weight={700}>
        {title}
      </Label>
      <rect x={x + 10} y={y + 33} width={w - 20} height={28} rx={4} fill={C.bg} stroke={changed ? C.warn : C.line} strokeWidth={changed ? 2 : 1} />
      <text x={x + w / 2} y={y + 52} textAnchor="middle" fontSize={13} fill={C.fg}>
        振込先 口座
        <tspan fontWeight={700} fill={changed ? C.warn : C.fg} textDecoration={changed ? 'underline' : undefined}>
          {acct}
        </tspan>
      </text>
    </>
  )
}

/** ハッシュ関数の箱の中身 */
function FnBody({ y, sub }: { y: number; sub: string }) {
  return (
    <>
      <Label x={cx(FN)} y={y + 32} size={14} weight={700}>
        ハッシュ関数
      </Label>
      <Label x={cx(FN)} y={y + 52} size={11} color={C.muted}>
        {sub}
      </Label>
    </>
  )
}

/** ハッシュ値の箱の中身 */
function HashBody({ x, w, y, title, value, color }: { x: number; w: number; y: number; title: string; value: string; color: string }) {
  return (
    <>
      <Label x={x + w / 2} y={y + 26} size={12} weight={700}>
        {title}
      </Label>
      <Label x={x + w / 2} y={y + 52} size={15} weight={700} color={color} mono>
        {value}
      </Label>
    </>
  )
}

export default function HashTamper({ step }: FigureProps) {
  const r1y = R1 + BH / 2
  const r2y = R2 + BH / 2
  const row1Active = step === 0 || step === 3
  const showRecv = step >= 1
  const showRow2 = step >= 2

  return (
    <Svg w={720} h={368} title="ファイルのハッシュ値を保管しておき、受け取ったファイルのハッシュ値と比べて改ざんを検知するしくみ">
      {/* ---------- 上の行：元のファイル ---------- */}
      <Card x={FILE.x} y={R1} w={FILE.w} active={row1Active} doc>
        <FileBody x={FILE.x} y={R1} w={FILE.w} title="元のファイル" acct="1234" />
      </Card>
      <Arrow d={`M${FILE.x + FILE.w + 2} ${r1y}H${FN.x - 2}`} tone="accent" active={row1Active} />
      <Card x={FN.x} y={R1} w={FN.w} active={row1Active}>
        <FnBody y={R1} sub="（SHA-256 など）" />
      </Card>
      <Arrow d={`M${FN.x + FN.w + 2} ${r1y}H${HV.x - 2}`} tone="accent" active={row1Active} />
      <Card x={HV.x} y={R1} w={HV.w} active={row1Active}>
        <HashBody x={HV.x} w={HV.w} y={R1} title="ハッシュ値" value={HASH_OK} color={C.accent} />
      </Card>

      {/* 保管へ（上の行のハッシュ値 → 右下の保管したハッシュ値） */}
      <Arrow d={`M${HV.x + HV.w + 2} ${r1y}H${cx(ST)}V${R2 - 3}`} tone="info" active={step === 0} />
      <Label x={cx(ST) - 10} y={144} size={12} anchor="end" weight={step === 0 ? 700 : 400} color={step === 0 ? C.info : C.muted}>
        別の場所に保管
      </Label>

      {/* ---------- 中段：送る途中 ---------- */}
      <Arrow d={`M${cx(FILE)} ${R1 + BH + 2}V${R2 - 3}`} tone="warn" active={step === 1} visible={showRecv} />
      <motion.g initial={false} animate={{ opacity: showRecv ? 1 : 0 }}>
        <Label x={cx(FILE) - 10} y={126} size={12} anchor="end" color={C.muted}>
          送る
        </Label>
      </motion.g>

      {/* 改ざん */}
      <motion.g initial={false} animate={{ opacity: showRecv ? (step === 3 ? 0.7 : 1) : 0 }} transition={{ duration: 0.4 }}>
        <line x1={cx(FILE)} y1={171} x2={104} y2={171} stroke={C.warn} strokeWidth={2} />
        <circle cx={cx(FILE)} cy={171} r={4} fill={C.warn} />
        <rect x={104} y={144} width={226} height={56} rx={8} fill={C.warnSoft} stroke={C.warn} strokeWidth={step === 1 ? 2.5 : 1.5} />
        <Label x={217} y={166} size={12.5} weight={700} color={C.warn}>
          攻撃者が途中で書き換え
        </Label>
        <Label x={217} y={188} size={12.5} mono>
          口座1234 → 口座9876
        </Label>
      </motion.g>

      {/* 一方向性：ハッシュ値から元のファイルへは戻れない */}
      <motion.g initial={false} animate={{ opacity: step === 3 ? 1 : 0 }} transition={{ duration: 0.4 }}>
        <path
          d={`M${cx(HV)} ${R1 + BH + 2}V106H130V${R1 + BH + 4}`}
          fill="none"
          stroke={C.warn}
          strokeWidth={2.5}
          strokeDasharray="6 5"
          strokeLinejoin="round"
          markerEnd="url(#arrow-warn)"
        />
        <circle cx={282} cy={106} r={11} fill={C.bg} stroke={C.warn} strokeWidth={2} />
        <Label x={282} y={111} size={13} weight={700} color={C.warn}>
          ✕
        </Label>
        <Label x={282} y={131} size={12} weight={700} color={C.warn}>
          ハッシュ値から元のデータは復元できない（一方向性）
        </Label>
      </motion.g>

      {/* ---------- 下の行：受け取ったファイル ---------- */}
      <Card x={FILE.x} y={R2} w={FILE.w} active={step === 1 || step === 2} tone="warn" visible={showRecv} doc>
        <FileBody x={FILE.x} y={R2} w={FILE.w} title="受け取ったファイル" acct="9876" changed />
      </Card>
      <Arrow d={`M${FILE.x + FILE.w + 2} ${r2y}H${FN.x - 2}`} tone="warn" active={step === 2} visible={showRow2} />
      <Card x={FN.x} y={R2} w={FN.w} active={step === 2} tone="warn" visible={showRow2}>
        <FnBody y={R2} sub="（同じ関数）" />
      </Card>
      <Arrow d={`M${FN.x + FN.w + 2} ${r2y}H${HV.x - 2}`} tone="warn" active={step === 2} visible={showRow2} />
      <Card x={HV.x} y={R2} w={HV.w} active={step === 2} tone="warn" visible={showRow2}>
        <HashBody x={HV.x} w={HV.w} y={R2} title="ハッシュ値" value={HASH_NG} color={C.warn} />
      </Card>

      <Card x={ST.x} y={R2} w={ST.w} active={step === 0 || step === 2} tone="info">
        <HashBody x={ST.x} w={ST.w} y={R2} title="保管したハッシュ値" value={HASH_OK} color={C.info} />
      </Card>

      {/* 比べる */}
      <motion.g initial={false} animate={{ opacity: showRow2 ? 1 : 0 }} transition={{ duration: 0.4 }}>
        <Label x={534} y={241} size={11} color={C.muted}>
          比べる
        </Label>
        <circle cx={534} cy={r2y + 4} r={16} fill={C.bg} stroke={C.warn} strokeWidth={2} />
        <Label x={534} y={r2y + 11} size={20} weight={700} color={C.warn}>
          ≠
        </Label>
      </motion.g>

      {/* ---------- 下：結果とまとめ ---------- */}
      {step === 2 && (
        <motion.g key="ng" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <rect x={372} y={314} width={328} height={32} rx={16} fill={C.warnSoft} stroke={C.warn} strokeWidth={2} />
          <Label x={536} y={335} size={13} weight={700} color={C.warn}>
            ✕ 不一致 → 書き換えられたと分かる
          </Label>
          <Label x={16} y={335} size={12} anchor="start" color={C.fg}>
            1文字違うだけでも、まったく別のハッシュ値になる
          </Label>
        </motion.g>
      )}
      {step === 3 && (
        <motion.g key="sum" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <rect x={372} y={312} width={328} height={50} rx={10} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
          <Label x={390} y={332} size={12.5} anchor="start" weight={700} color={C.ok}>
            ✓ 一致 → 改ざんされていない
          </Label>
          <Label x={390} y={353} size={12.5} anchor="start" weight={700} color={C.warn}>
            ✕ 不一致 → 改ざんされている（今回）
          </Label>
          <Label x={16} y={335} size={13} anchor="start" weight={700} color={C.accent}>
            ハッシュ値を比べて、改ざんの検知に使う
          </Label>
        </motion.g>
      )}
    </Svg>
  )
}
