import { motion } from 'framer-motion'
import { Box, C, Label, Line, Svg, Token, type FigureProps } from './kit'

/**
 * パケット分割と再送（6コマ）。
 * 0 元データ → 1 分割 → 2 別経路で送信 → 3 3番が消失 → 4 再送要求 → 5 並べ直して復元
 */
const PARTS = ['HEL', 'LO_', 'WOR', 'LD'] // "_" は空白を見えるようにしたもの
const SENDER = { x: 20, y: 130, w: 120, h: 70 }
const RECEIVER = { x: 580, y: 130, w: 120, h: 70 }
const ROUTER_A = { x: 300, y: 30 }
const ROUTER_B = { x: 300, y: 250 }
/** 消えた3番を置く場所。ルータA → 受信側の線より上の空いた所に置き、横に「消失」の注記を並べる */
const LOST = { x: ROUTER_A.x + 180, y: ROUTER_A.y + 6 }
/** 受信側に届いたパケットを並べる高さ（ルータB → 受信側の線から、左端の札を離す） */
const BUFFER_Y = RECEIVER.y + RECEIVER.h + 50

/** 各コマでの各パケットの中心座標と表示 */
function placement(id: number, step: number): { x: number; y: number; visible: boolean; tone?: 'accent' | 'warn' | 'ok' } {
  const stackX = SENDER.x + SENDER.w / 2
  const upper = id === 0 || id === 2 // 1番・3番は上の経路
  const router = upper ? ROUTER_A : ROUTER_B
  if (step === 0) return { x: stackX, y: SENDER.y + SENDER.h / 2, visible: false }
  // 送信側の上に横並び（ルータAへの線にかからない高さ・間隔にする）
  if (step === 1) return { x: SENDER.x + 17 + id * 53, y: SENDER.y - 44, visible: true }
  if (step === 2) return { x: router.x + 60 + (id >= 2 ? 28 : -28), y: upper ? router.y - 16 : router.y + 66, visible: true }
  // 受信側のバッファ（届いた順に並ぶ：2,4,1）。ルータBからの線にかからないよう、受信側の少し下に並べる
  const arrivedOrder = [1, 3, 0]
  if (step === 3 || step === 4) {
    if (id === 2) return { x: LOST.x, y: LOST.y, visible: step === 3, tone: 'warn' }
    const k = arrivedOrder.indexOf(id)
    return { x: RECEIVER.x - 40 + k * 54, y: BUFFER_Y, visible: true }
  }
  // step 5：番号順に並べ直す
  return { x: RECEIVER.x - 60 + id * 54, y: BUFFER_Y, visible: true, tone: id === 2 ? 'ok' : 'accent' }
}

export default function PacketSplit({ step }: FigureProps) {
  return (
    <Svg w={720} h={340} title="データを番号付きパケットに分割し、失われたパケットだけ再送して復元する">
      {/* 経路 */}
      <Line x1={SENDER.x + SENDER.w} y1={SENDER.y + 20} x2={ROUTER_A.x} y2={ROUTER_A.y + 25} active={step === 2} />
      <Line x1={ROUTER_A.x + 120} y1={ROUTER_A.y + 25} x2={RECEIVER.x} y2={RECEIVER.y + 20} active={step === 2} />
      <Line x1={SENDER.x + SENDER.w} y1={SENDER.y + SENDER.h - 20} x2={ROUTER_B.x} y2={ROUTER_B.y + 25} active={step === 2} />
      <Line x1={ROUTER_B.x + 120} y1={ROUTER_B.y + 25} x2={RECEIVER.x} y2={RECEIVER.y + RECEIVER.h - 20} active={step === 2} />
      <Box x={ROUTER_A.x} y={ROUTER_A.y} w={120} h={50} label="ルータA" sub="経路1" active={step === 2} />
      <Box x={ROUTER_B.x} y={ROUTER_B.y} w={120} h={50} label="ルータB" sub="経路2" active={step === 2} />

      <Box x={SENDER.x} y={SENDER.y} w={SENDER.w} h={SENDER.h} label="送信側" sub={step === 0 ? 'HELLO WORLD' : undefined} active={step <= 1 || step === 4} />
      <Box x={RECEIVER.x} y={RECEIVER.y} w={RECEIVER.w} h={RECEIVER.h} label="受信側" sub={step === 5 ? 'HELLO WORLD' : undefined} active={step >= 3} tone={step === 5 ? 'ok' : 'accent'} />

      {step >= 3 && (
        <Label x={RECEIVER.x + RECEIVER.w / 2} y={BUFFER_Y + 34} size={12} color={step === 5 ? C.ok : C.muted} weight={700}>
          {step === 5 ? '番号順に並べて復元' : '受信した順（2→4→1）'}
        </Label>
      )}

      {/* 消失の印 */}
      {step === 3 && (
        <motion.g initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}>
          <Label x={LOST.x + 34} y={LOST.y + 5} size={13} weight={700} color={C.warn} anchor="start">
            ✕ 3番が消失
          </Label>
        </motion.g>
      )}

      {/* 再送要求 */}
      {step === 4 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Line x1={RECEIVER.x} y1={RECEIVER.y + RECEIVER.h / 2} x2={SENDER.x + SENDER.w} y2={SENDER.y + SENDER.h / 2} arrow active tone="warn" dashed />
          <rect x={290} y={RECEIVER.y + 18} width={140} height={26} rx={6} fill={C.warnSoft} stroke={C.warn} />
          <Label x={360} y={RECEIVER.y + 36} size={13} weight={700} color={C.warn}>
            3番を再送して
          </Label>
        </motion.g>
      )}

      {PARTS.map((p, id) => {
        const s = placement(id, step)
        return <Token key={id} x={s.x} y={s.y} label={`${id + 1}:${p}`} w={50} tone={s.tone ?? 'accent'} visible={s.visible} />
      })}

      {/* 再送されたパケット3（コマ4で送信側から出て、コマ5で並ぶ） */}
      {step === 4 && <Token x={SENDER.x + SENDER.w / 2} y={SENDER.y - 16} label="3:WOR" w={50} tone="ok" />}

      {step === 1 && (
        <Label x={SENDER.x - 8} y={SENDER.y - 64} size={12} anchor="start" color={C.muted}>
          番号:中身（_は空白）
        </Label>
      )}
    </Svg>
  )
}
