import { motion, useReducedMotionConfig } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * スタックとキュー（6コマ）。
 * 0 スタックに 1 を push → 1 2・3 を積む（3 が一番上）→ 2 pop で 3 が出る（LIFO）
 * 3 キューに 1 を enqueue → 4 2・3 を並べる → 5 dequeue で 1 が出る（FIFO）
 */

type Tone = 'accent' | 'info' | 'amber'
/** 座標。配列は経由点つきの動き（先頭の null は「今の位置から」） */
type Coord = number | [null, ...number[]]

const ITEM_H = 38

/** 中心座標を箱の左上の座標にずらす */
const shift = (v: Coord, d: number): Coord => (Array.isArray(v) ? [null, ...v.slice(1).map((n) => (n as number) - d)] : v - d)
/** 今の位置から、経由点を順にたどる動き */
const via = (...pts: number[]): Coord => [null, ...pts]

/** 番号付きのデータ（箱）。位置と表示を step に応じて動かす */
function Item({
  x,
  y,
  w,
  label,
  tone,
  visible,
  from,
  delay = 0,
  reduced,
}: {
  x: Coord
  y: Coord
  w: number
  label: string
  tone: Tone
  visible: boolean
  from: { x: number; y: number }
  delay?: number
  reduced: boolean
}) {
  return (
    <motion.g
      initial={{ x: from.x - w / 2, y: from.y - ITEM_H / 2, opacity: 0 }}
      animate={{ x: shift(x, w / 2), y: shift(y, ITEM_H / 2), opacity: visible ? 1 : 0 }}
      transition={reduced ? { duration: 0 } : { duration: 0.8, ease: 'easeInOut', delay }}
    >
      <rect width={w} height={ITEM_H} rx={6} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={2.5} />
      <text x={w / 2} y={ITEM_H / 2 + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill={C.fg}>
        {label}
      </text>
    </motion.g>
  )
}

// ---------------- スタック（左） ----------------
const ST = { cx: 120, left: 70, right: 170, top: 150, bottom: 300 }
const ST_W = 84
/** 下から 1 段目・2 段目・3 段目の中心 y */
const ST_SLOTS = [ST.bottom - 6 - ITEM_H / 2, ST.bottom - 6 - ITEM_H / 2 - 46, ST.bottom - 6 - ITEM_H / 2 - 92]
const ST_FROM = { x: ST.cx, y: 70 }
const ST_OUT = { x: 240, y: 106 }

// ---------------- キュー（右） ----------------
const QU = { left: 362, right: 590, top: 176, bottom: 232 }
const QU_CY = (QU.top + QU.bottom) / 2
const QU_W = 58
/** 先頭（右端）から順の中心 x */
const QU_SLOTS = [554, 488, 422]
const QU_FROM = { x: 330, y: QU_CY }
const QU_OUT = { x: 670, y: QU_CY }

const STACK_PANEL = { x: 8, y: 8, w: 290, h: 350 }
const QUEUE_PANEL = { x: 306, y: 8, w: 406, h: 350 }

export default function StackQueue({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  /** 文字の出し方（動きを減らす設定では待たずにすぐ出す） */
  const fade = (delay = 0) => (reduced ? { duration: 0 } : { duration: 0.4, delay })
  const stackOn = step <= 2
  const queueOn = step >= 3

  // スタックの各データの位置
  const st1 = { x: ST.cx, y: ST_SLOTS[0], visible: true }
  const st2 = step >= 1 ? { x: ST.cx, y: ST_SLOTS[1], visible: true } : { ...ST_FROM, visible: false }
  // 3 は筒の口（真上）を通って出入りする（壁を突き抜けない）
  const st3 =
    step >= 2
      ? { x: via(ST.cx, ST_OUT.x), y: via(ST_OUT.y, ST_OUT.y), visible: true }
      : step === 1
        ? { x: via(ST.cx, ST.cx), y: via(ST_OUT.y, ST_SLOTS[2]), visible: true }
        : { ...ST_FROM, visible: false }

  // キューの各データの位置
  const qu1 = step >= 5 ? { ...QU_OUT, visible: true } : step >= 3 ? { x: QU_SLOTS[0], y: QU_CY, visible: true } : { ...QU_FROM, visible: false }
  const qu2 = step >= 5 ? { x: QU_SLOTS[0], y: QU_CY, visible: true } : step === 4 ? { x: QU_SLOTS[1], y: QU_CY, visible: true } : { ...QU_FROM, visible: false }
  const qu3 = step >= 5 ? { x: QU_SLOTS[1], y: QU_CY, visible: true } : step === 4 ? { x: QU_SLOTS[2], y: QU_CY, visible: true } : { ...QU_FROM, visible: false }

  const stCx = STACK_PANEL.x + STACK_PANEL.w / 2
  const quCx = QUEUE_PANEL.x + QUEUE_PANEL.w / 2

  // 狭い画面（図が横スクロールになるとき）は、いま動いている側（スタック／キュー）を見える位置へ寄せる
  const anchor = useRef<SVGGElement>(null)
  useEffect(() => {
    const box = anchor.current?.ownerSVGElement?.parentElement
    if (!box || box.scrollWidth <= box.clientWidth + 1) return
    box.scrollTo({ left: queueOn ? box.scrollWidth - box.clientWidth : 0, behavior: reduced ? 'auto' : 'smooth' })
  }, [queueOn, reduced])

  return (
    <Svg w={720} h={366} title="スタックは最後に入れたデータから取り出し（LIFO）、キューは最初に入れたデータから取り出す（FIFO）">
      <g ref={anchor} />
      {/* 枠 */}
      <rect x={STACK_PANEL.x} y={STACK_PANEL.y} width={STACK_PANEL.w} height={STACK_PANEL.h} rx={12} fill="none" stroke={stackOn ? C.accent : C.line} strokeWidth={stackOn ? 2 : 1} />
      <rect x={QUEUE_PANEL.x} y={QUEUE_PANEL.y} width={QUEUE_PANEL.w} height={QUEUE_PANEL.h} rx={12} fill="none" stroke={queueOn ? C.info : C.line} strokeWidth={queueOn ? 2 : 1} />
      <Label x={stCx} y={34} size={16} weight={700}>
        スタック
      </Label>
      <Label x={quCx} y={34} size={16} weight={700}>
        キュー
      </Label>

      {/* ---------------- スタック ---------------- */}
      <motion.g initial={false} animate={{ opacity: stackOn ? 1 : 0.4 }} transition={fade()}>
        <Label x={stCx} y={54} size={12} color={C.muted}>
          上から入れて、上から出す
        </Label>

        {/* 筒（上だけ開いている） */}
        <rect x={ST.left} y={ST.top} width={ST.right - ST.left} height={ST.bottom - ST.top} fill={C.panel} />
        <path d={`M${ST.left} ${ST.top}V${ST.bottom}H${ST.right}V${ST.top}`} fill="none" stroke={C.fg} strokeWidth={2.5} />

        {/* push の矢印 */}
        <line x1={98} y1={84} x2={98} y2={ST.top - 6} stroke={step <= 1 ? C.accent : C.line} strokeWidth={step <= 1 ? 3 : 1.8} markerEnd={step <= 1 ? 'url(#arrow-accent)' : 'url(#arrow)'} />
        <Label x={88} y={108} size={13} anchor="end" weight={700} color={step <= 1 ? C.accent : C.muted}>
          push
        </Label>
        <Label x={88} y={126} size={11} anchor="end" color={C.muted}>
          （積む）
        </Label>

        {/* pop の矢印 */}
        {step >= 2 && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
            <path
              d={`M142 ${ST.top - 6}V${ST_OUT.y}H${ST_OUT.x - ST_W / 2 - 6}`}
              fill="none"
              stroke={step === 2 ? C.accent : C.line}
              strokeWidth={step === 2 ? 3 : 1.8}
              markerEnd={step === 2 ? 'url(#arrow-accent)' : 'url(#arrow)'}
            />
            <Label x={ST_OUT.x} y={76} size={12} weight={700}>
              pop（取り出す）
            </Label>
            <Label x={ST_OUT.x} y={146} size={12} color={C.muted}>
              出てきた
            </Label>
          </motion.g>
        )}

        <Item {...st1} w={ST_W} label="1" tone="accent" from={ST_FROM} reduced={reduced} />
        <Item {...st2} w={ST_W} label="2" tone="accent" from={ST_FROM} reduced={reduced} />
        <Item {...st3} w={ST_W} label="3" tone={step >= 2 ? 'amber' : 'accent'} from={ST_FROM} delay={step === 1 ? 0.5 : 0} reduced={reduced} />

        {/* 注記（筒の右） */}
        {step === 0 && (
          <motion.g key="s0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
            <Label x={178} y={ST_SLOTS[0] + 4} size={12} anchor="start" weight={700} color={C.accent}>
              ← 1 を積んだ
            </Label>
          </motion.g>
        )}
        {step === 1 && (
          <motion.g key="s1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade(1.2)}>
            <Label x={178} y={ST_SLOTS[2] - 3} size={12} anchor="start" weight={700} color={C.accent}>
              ← 一番上
            </Label>
            <Label x={178} y={ST_SLOTS[2] + 15} size={11} anchor="start">
              （最後に入れた 3）
            </Label>
          </motion.g>
        )}
        {step === 2 && (
          <motion.g key="s2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
            <Label x={178} y={ST_SLOTS[1] + 4} size={12} anchor="start" weight={700} color={C.accent}>
              ← 次に出るのは 2
            </Label>
          </motion.g>
        )}

        {/* 入れた順・出た順 */}
        <Label x={stCx} y={326} size={12}>
          入れた順：{step === 0 ? '1' : '1 → 2 → 3'}
        </Label>
        <Label x={stCx} y={348} size={12} weight={step >= 2 ? 700 : 400} color={step >= 2 ? C.fg : C.muted}>
          {step >= 2 ? '出た順：3（後入れ先出し＝LIFO）' : '出た順：（まだ取り出していない）'}
        </Label>
      </motion.g>

      {/* ---------------- キュー ---------------- */}
      <motion.g initial={false} animate={{ opacity: queueOn ? 1 : 0.4 }} transition={fade()}>
        <Label x={quCx} y={54} size={12} color={C.muted}>
          後ろに並べて、先頭から出す
        </Label>

        {/* 列（左右が開いた通路） */}
        <rect x={QU.left} y={QU.top} width={QU.right - QU.left} height={QU.bottom - QU.top} fill={C.panel} />
        <line x1={QU.left} y1={QU.top} x2={QU.right} y2={QU.top} stroke={C.fg} strokeWidth={2.5} />
        <line x1={QU.left} y1={QU.bottom} x2={QU.right} y2={QU.bottom} stroke={C.fg} strokeWidth={2.5} />
        {step < 3 && (
          <Label x={(QU.left + QU.right) / 2} y={QU_CY + 4} size={12} color={C.muted}>
            （まだ空）
          </Label>
        )}

        {/* enqueue（左＝後ろ） */}
        <line x1={316} y1={QU_CY} x2={QU.left - 4} y2={QU_CY} stroke={step === 3 || step === 4 ? C.info : C.line} strokeWidth={step === 3 || step === 4 ? 3 : 1.8} markerEnd={step === 3 || step === 4 ? 'url(#arrow-info)' : 'url(#arrow)'} />
        <Label x={346} y={142} size={13} weight={700} color={step === 3 || step === 4 ? C.info : C.muted}>
          enqueue
        </Label>
        <Label x={346} y={160} size={11} color={C.muted}>
          後ろに並べる
        </Label>

        {/* dequeue（右＝先頭） */}
        <line x1={QU.right + 4} y1={QU_CY} x2={QU_OUT.x - QU_W / 2 - 5} y2={QU_CY} stroke={step === 5 ? C.info : C.line} strokeWidth={step === 5 ? 3 : 1.8} markerEnd={step === 5 ? 'url(#arrow-info)' : 'url(#arrow)'} />
        <Label x={612} y={142} size={13} weight={700} color={step === 5 ? C.info : C.muted}>
          dequeue
        </Label>
        <Label x={612} y={160} size={11} color={C.muted}>
          先頭から出す
        </Label>

        <Item {...qu1} w={QU_W} label="1" tone={step >= 5 ? 'amber' : 'info'} from={QU_FROM} reduced={reduced} />
        <Item {...qu2} w={QU_W} label="2" tone="info" from={QU_FROM} reduced={reduced} />
        <Item {...qu3} w={QU_W} label="3" tone="info" from={QU_FROM} delay={step === 4 ? 0.5 : 0} reduced={reduced} />

        {/* 注記（列の下） */}
        {step === 3 && (
          <motion.g key="q3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
            <Label x={QU_SLOTS[0]} y={QU.bottom + 26} size={12} weight={700} color={C.info}>
              ↑ 列が空なので先頭へ
            </Label>
          </motion.g>
        )}
        {step === 4 && (
          <motion.g key="q4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade(1.2)}>
            <Label x={QU_SLOTS[0]} y={QU.bottom + 26} size={12} weight={700} color={C.info}>
              ↑ 先頭は最初に入れた 1
            </Label>
            <Label x={QU_SLOTS[2]} y={QU.bottom + 26} size={12} anchor="middle">
              ↑ 最後尾は 3
            </Label>
          </motion.g>
        )}
        {step === 5 && (
          <motion.g key="q5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
            <Label x={QU_SLOTS[0]} y={QU.bottom + 26} size={12} weight={700} color={C.info}>
              ↑ 次に出るのは 2
            </Label>
            <Label x={QU_OUT.x} y={QU.bottom + 26} size={12} color={C.muted}>
              出てきた
            </Label>
          </motion.g>
        )}

        {/* 入れた順・出た順 */}
        <Label x={quCx} y={326} size={12} color={step >= 3 ? C.fg : C.muted}>
          入れた順：{step < 3 ? '（まだ）' : step === 3 ? '1' : '1 → 2 → 3'}
        </Label>
        <Label x={quCx} y={348} size={12} weight={step >= 5 ? 700 : 400} color={step >= 5 ? C.fg : C.muted}>
          {step >= 5 ? '出た順：1（先入れ先出し＝FIFO）' : '出た順：（まだ取り出していない）'}
        </Label>
      </motion.g>
    </Svg>
  )
}
