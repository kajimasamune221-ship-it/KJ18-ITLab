import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, Token, type FigureProps } from './kit'

/**
 * ランサムウェアとバックアップ（5コマ）。
 * 0 感染PCのファイルが暗号化 → 1 ファイルサーバ（共有フォルダ）も暗号化 → 2 常時接続のバックアップも暗号化
 * → 3 切り離したオフラインバックアップ（世代管理）は無事 → 4 無事なバックアップから復旧。身代金を払っても保証はない
 *
 * 上の行：感染PC ─LAN─ ファイルサーバ ─LAN─ バックアップ先（常時接続）
 * 下の行：左に説明パネル、右にオフラインバックアップ（ファイルサーバの下で、線を切り離してある）
 */
type State = 'normal' | 'locked' | 'restored'
type Tone = 'warn' | 'ok'

const TOP = 44 // 上の行の箱の上端
const DH = 140 // 上の行の箱の高さ
const DW = 160 // 上の行の箱の幅
const LAN_Y = TOP + 70 // LAN の線の高さ
const PC = { x: 16, title: '感染PC', sub: '（利用者のPC）', files: ['報告書.docx', '写真.jpg', '見積書.xlsx'], junk: ['x7#Qa%f2!k', 'Zp@4&m9*Ld', 'q$83!Rw#t0'] }
const SV = { x: 280, title: 'ファイルサーバ', sub: '（共有フォルダ）', files: ['顧客名簿.xlsx', '議事録.docx', '設計図.pdf'], junk: ['%Hk2@x!9Qe', 'b#71Lz&p$W', 'Mv!0q%8#cR'] }
const BK = { x: 544, title: 'バックアップ先', sub: '常時接続（NASなど）', files: ['顧客名簿.xlsx', '議事録.docx', '設計図.pdf'], junk: ['T&5w#Kq!2s', 'g@9%Pz7!Lm', 'R#x4$0q&Vn'] }

const OFF = { x: 284, y: 240, w: 420, h: 124 } // オフラインバックアップ
const CUT_X = 360 // ファイルサーバからオフラインバックアップへの（切り離した）線
const PANEL = { x: 16, y: 200, w: 232, h: 164 }
const RESTORE_X = 300 // 復旧の矢印（オフラインバックアップ → ファイルサーバ）
const BRANCH_Y = 214 // PC へ分かれる高さ（ファイルサーバへの矢じりより下）
const BRANCH_X = (PANEL.x + PANEL.w + SV.x) / 2 // 説明パネルとファイルサーバのあいだを上る
const PC_RESTORE_Y = 160 // PC の右側に入る高さ（LAN の線より下）
const GENS = [
  { label: '世代1：10月13日', x: 296 },
  { label: '世代2：10月14日', x: 430 },
  { label: '世代3：10月15日', x: 564 },
]
const GEN_W = 124

const cx = (b: { x: number }) => b.x + DW / 2

/** 鍵（南京錠）マーク。(x, y) は本体の中心 */
function Lock({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g>
      <path d={`M${x - 3.2} ${y - 2}v-2.6a3.2 3.2 0 0 1 6.4 0v2.6`} fill="none" stroke={color} strokeWidth={1.7} />
      <rect x={x - 5} y={y - 2.5} width={10} height={8} rx={1.5} fill={color} />
    </g>
  )
}

/** 紙（ファイル）のマーク。(x, y) は中心 */
function Doc({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 4.5} ${y - 6}h6l3 3v9h-9z`} fill={C.bg} stroke={C.muted} strokeWidth={1.2} strokeLinejoin="round" />
}

/** 上の行の機器（ファイル3つと状態の札つき） */
function Device({ d, state, active }: { d: typeof PC; state: State; active: boolean }) {
  const tone: Tone | null = state === 'locked' ? 'warn' : state === 'restored' ? 'ok' : null
  const stroke = tone ? C[tone] : C.line
  const fill = tone ? C[`${tone}Soft` as const] : C.panel
  const mid = cx(d)
  return (
    <g>
      <motion.rect
        x={d.x}
        y={TOP}
        width={DW}
        height={DH}
        rx={8}
        initial={false}
        animate={{ fill, stroke, strokeWidth: active ? 3 : 1.5 }}
        transition={{ duration: 0.4 }}
      />
      <Label x={mid} y={TOP + 22} size={13} weight={700}>
        {d.title}
      </Label>
      <Label x={mid} y={TOP + 39} size={11} color={C.muted}>
        {d.sub}
      </Label>
      {d.files.map((f, i) => {
        const y = TOP + 60 + i * 19
        return (
          <g key={f}>
            {state === 'locked' ? <Lock x={d.x + 18} y={y - 3} color={C.warn} /> : <Doc x={d.x + 18} y={y - 4} />}
            {state === 'locked' ? (
              <Label x={d.x + 30} y={y} size={11} anchor="start" color={C.warn} mono>
                {d.junk[i]}
              </Label>
            ) : (
              <Label x={d.x + 30} y={y} size={11} anchor="start">
                {f}
              </Label>
            )}
          </g>
        )
      })}
      {/* 状態の札 */}
      <rect x={d.x + 10} y={TOP + DH - 32} width={DW - 20} height={22} rx={11} fill={C.bg} stroke={stroke} />
      {state === 'locked' ? (
        <g>
          <Lock x={mid - 52} y={TOP + DH - 21} color={C.warn} />
          <Label x={mid - 42} y={TOP + DH - 17} size={11.5} anchor="start" weight={700} color={C.warn}>
            暗号化済・開けない
          </Label>
        </g>
      ) : state === 'restored' ? (
        <Label x={mid} y={TOP + DH - 17} size={11.5} weight={700} color={C.ok}>
          ✓ 復旧済
        </Label>
      ) : (
        <Label x={mid} y={TOP + DH - 17} size={11.5} color={C.muted}>
          正常に使える
        </Label>
      )}
    </g>
  )
}

/** LAN の線（2台のあいだ）。tone があればその色の矢印 */
function Lan({ x1, x2, tone, label }: { x1: number; x2: number; tone: Tone | null; label?: string }) {
  const color = tone ? C[tone] : C.line
  const m = (x1 + x2) / 2
  return (
    <g>
      <line
        x1={x1}
        y1={LAN_Y}
        x2={x2}
        y2={LAN_Y}
        stroke={color}
        strokeWidth={tone ? 3 : 1.8}
        markerEnd={tone ? `url(#arrow-${tone})` : undefined}
      />
      <Label x={m} y={LAN_Y - 8} size={11} color={C.muted}>
        LAN
      </Label>
      {label && tone && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Label x={m} y={LAN_Y + 19} size={11} weight={700} color={C[tone]}>
            {label}
          </Label>
        </motion.g>
      )}
    </g>
  )
}

/** 説明パネルの中身（コマごと） */
function PanelBody({ step }: { step: number }) {
  const x = PANEL.x + 12
  const line = (i: number) => PANEL.y + 44 + i * 19
  const lines = (rows: ReactNode[]) =>
    rows.map((r, i) => (
      <Label key={i} x={x} y={line(i)} size={12} anchor="start">
        {r}
      </Label>
    ))
  const title = (t: string, tone: Tone) => (
    <Label x={x} y={PANEL.y + 22} size={12.5} anchor="start" weight={700} color={C[tone]}>
      {t}
    </Label>
  )
  if (step === 0)
    return (
      <>
        {title('感染のきっかけ（例）', 'warn')}
        {lines(['・メールの添付ファイルを開く', '・不正なリンクやWebサイト', '・VPN機器などの弱点を突かれる'])}
        <Label x={x} y={line(3) + 8} size={12} anchor="start" weight={700}>
          → PC内のファイルが暗号化され、
        </Label>
        <Label x={x + 18} y={line(4) + 8} size={12} anchor="start" weight={700}>
          開けなくなる
        </Label>
      </>
    )
  if (step === 1)
    return (
      <>
        {title('共有フォルダにも広がる', 'warn')}
        {lines(['PCからつながっている', 'ネットワークドライブ', '（共有フォルダ）のファイルも、', '同じように暗号化される'])}
      </>
    )
  if (step === 2)
    return (
      <>
        {title('常時接続のバックアップも', 'warn')}
        {lines(['いつでも書き込める場所にある', 'バックアップは、元のデータと', '一緒に暗号化される'])}
        <Label x={x} y={line(3) + 8} size={12} anchor="start" weight={700} color={C.warn}>
          → 戻すためのデータが無くなる
        </Label>
      </>
    )
  if (step === 3)
    return (
      <>
        {title('切り離したバックアップは無事', 'ok')}
        {lines(['ネットワークにつながって', 'いないので、届かない'])}
        <Label x={x} y={line(2) + 8} size={12} anchor="start" weight={700}>
          世代管理：日付ごとに
        </Label>
        <Label x={x} y={line(3) + 8} size={12} anchor="start">
          いくつかの世代を残しておく
        </Label>
        <Label x={x} y={line(4) + 8} size={12} anchor="start">
          → 感染に気づくのが遅れても、
        </Label>
        <Label x={x + 18} y={line(5) + 8} size={12} anchor="start">
          感染前のデータが残る
        </Label>
      </>
    )
  return (
    <>
      {title('身代金の要求（脅迫）', 'warn')}
      <rect x={x} y={PANEL.y + 32} width={PANEL.w - 24} height={50} rx={6} fill={C.warnSoft} stroke={C.warn} strokeDasharray="5 4" />
      <Label x={PANEL.x + PANEL.w / 2} y={PANEL.y + 52} size={12} weight={700}>
        「元に戻したければ、お金を払え」
      </Label>
      <Label x={PANEL.x + PANEL.w / 2} y={PANEL.y + 71} size={11} color={C.muted}>
        （暗号資産などで払わせようとする）
      </Label>
      <Label x={x} y={PANEL.y + 106} size={12} anchor="start" weight={700} color={C.warn}>
        ✕ 払っても復旧できる保証はない
      </Label>
      <Label x={x} y={PANEL.y + 128} size={12} anchor="start" weight={700} color={C.ok}>
        → 払わずに、無事なバックアップ
      </Label>
      <Label x={x + 18} y={PANEL.y + 147} size={12} anchor="start" weight={700} color={C.ok}>
        から戻す
      </Label>
    </>
  )
}

export default function RansomwareBackup({ step }: FigureProps) {
  const pcState: State = step === 4 ? 'restored' : 'locked'
  const svState: State = step === 4 ? 'restored' : step >= 1 ? 'locked' : 'normal'
  const bkState: State = step >= 2 ? 'locked' : 'normal'
  const safe = step >= 3
  const panelTone: Tone = step === 3 ? 'ok' : 'warn'

  return (
    <Svg w={720} h={372} title="ランサムウェアが感染PCからファイルサーバ・常時接続のバックアップまで暗号化し、切り離したオフラインバックアップだけが無事で復旧に使える様子">
      {/* LAN */}
      <Lan x1={PC.x + DW} x2={SV.x} tone={step === 4 ? null : step >= 1 ? 'warn' : null} label="感染が広がる" />
      <Lan x1={SV.x + DW} x2={BK.x} tone={step >= 2 && step <= 3 ? 'warn' : null} label="感染が広がる" />

      <Device d={PC} state={pcState} active={step === 0 || step === 4} />
      <Device d={SV} state={svState} active={step === 1 || step === 4} />
      <Device d={BK} state={bkState} active={step === 2} />

      {/* ランサムウェア（感染した機器の上に1つずつ増える） */}
      {step <= 3 && (
        <g>
          <Token x={cx(PC)} y={22} label="ランサムウェア" tone="warn" w={104} />
          <Token x={step >= 1 ? cx(SV) : cx(PC)} y={22} label="ランサムウェア" tone="warn" w={104} visible={step >= 1} />
          <Token x={step >= 2 ? cx(BK) : cx(SV)} y={22} label="ランサムウェア" tone="warn" w={104} visible={step >= 2} />
        </g>
      )}
      {step === 4 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Label x={360} y={27} size={12.5} weight={700} color={C.ok}>
            ① ランサムウェアを駆除 → ② 無事なバックアップから戻す
          </Label>
        </motion.g>
      )}

      {/* ファイルサーバとオフラインバックアップのあいだ（ふだんは切り離す） */}
      <line x1={CUT_X} y1={TOP + DH} x2={CUT_X} y2={198} stroke={C.line} strokeWidth={1.8} />
      <rect x={CUT_X - 7} y={198} width={14} height={6} rx={1.5} fill={C.line} />
      <rect x={CUT_X - 7} y={226} width={14} height={6} rx={1.5} fill={C.line} />
      <line x1={CUT_X} y1={232} x2={CUT_X} y2={OFF.y} stroke={C.line} strokeWidth={1.8} />
      {step === 3 ? (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Label x={CUT_X} y={220} size={14} weight={700} color={C.warn}>
            ✕
          </Label>
          <Label x={CUT_X + 16} y={220} size={12} anchor="start" weight={700}>
            切り離してあるので届かない
          </Label>
        </motion.g>
      ) : (
        <Label x={CUT_X + 16} y={220} size={11} anchor="start" color={C.muted}>
          ふだんは切り離しておく
        </Label>
      )}

      {/* 復旧（オフラインバックアップ → ファイルサーバ と 感染PC。PC のファイルもオフラインバックアップから戻す） */}
      {step === 4 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <line x1={RESTORE_X} y1={OFF.y} x2={RESTORE_X} y2={TOP + DH + 3} stroke={C.ok} strokeWidth={3} markerEnd="url(#arrow-ok)" />
          <Label x={RESTORE_X + 8} y={218} size={12} anchor="start" weight={700} color={C.ok}>
            復旧
          </Label>
          <path
            d={`M${RESTORE_X} ${BRANCH_Y}H${BRANCH_X}V${PC_RESTORE_Y}H${PC.x + DW + 4}`}
            fill="none"
            stroke={C.ok}
            strokeWidth={3}
            strokeLinejoin="round"
            markerEnd="url(#arrow-ok)"
          />
          <Label x={(PC.x + DW + BRANCH_X) / 2 + 2} y={PC_RESTORE_Y - 8} size={12} weight={700} color={C.ok}>
            復旧
          </Label>
        </motion.g>
      )}

      {/* オフラインバックアップ */}
      <motion.rect
        x={OFF.x}
        y={OFF.y}
        width={OFF.w}
        height={OFF.h}
        rx={8}
        initial={false}
        animate={{ fill: safe ? C.okSoft : C.panel, stroke: safe ? C.ok : C.line, strokeWidth: step === 3 ? 3 : 1.5 }}
        transition={{ duration: 0.4 }}
      />
      <Label x={OFF.x + 12} y={OFF.y + 21} size={13} anchor="start" weight={700}>
        オフラインバックアップ（世代管理）
      </Label>
      <Label x={OFF.x + 12} y={OFF.y + 39} size={11} anchor="start" color={C.muted}>
        外付けHDDやテープなど。とるとき以外はネットワークから切り離して保管
      </Label>
      {GENS.map((g, i) => {
        const use = step === 4 && i === GENS.length - 1
        return (
          <g key={g.label}>
            <rect x={g.x} y={OFF.y + 50} width={GEN_W} height={62} rx={6} fill={C.bg} stroke={use ? C.ok : C.line} strokeWidth={use ? 3 : 1.2} />
            <Label x={g.x + GEN_W / 2} y={OFF.y + 71} size={12} weight={700}>
              {g.label}
            </Label>
            {safe ? (
              <Label x={g.x + GEN_W / 2} y={OFF.y + 96} size={12} weight={700} color={C.ok}>
                {use ? '✓ これで戻す' : '✓ 無事'}
              </Label>
            ) : (
              <Label x={g.x + GEN_W / 2} y={OFF.y + 96} size={11.5} color={C.muted}>
                保管中
              </Label>
            )}
          </g>
        )
      })}

      {/* 説明パネル */}
      <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={8} fill={C.bg} stroke={C[panelTone]} strokeWidth={1.5} />
      <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
        <PanelBody step={step} />
      </motion.g>
    </Svg>
  )
}
