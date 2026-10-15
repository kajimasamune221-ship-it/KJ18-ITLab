import { motion } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * OSI基本参照モデル7層とTCP/IP4層の対応、カプセル化（6コマ）。
 * 0 データ → 1 TCPヘッダ（セグメント）→ 2 IPヘッダ（パケット）→ 3 イーサネットヘッダ＋トレーラ（フレーム）→ 4 ビット列 → 5 受信側で外す
 */
const ROW_H = 34
const TOP = 34
const OSI = ['7 アプリケーション層', '6 プレゼンテーション層', '5 セッション層', '4 トランスポート層', '3 ネットワーク層', '2 データリンク層', '1 物理層']
const TCPIP = [
  { name: 'アプリケーション層', from: 0, to: 2 },
  { name: 'トランスポート層', from: 3, to: 3 },
  { name: 'インターネット層', from: 4, to: 4 },
  { name: 'ネットワーク\nインタフェース層', from: 5, to: 6 },
]

/** コマ → 強調する OSI の行（範囲） */
const ACTIVE: [number, number][] = [
  [0, 2],
  [3, 3],
  [4, 4],
  [5, 5],
  [6, 6],
  [0, 6],
]

/** カプセル化の各段（どの OSI 行の横に描くか） */
const PDU = [
  { row: 1, name: 'データ', parts: ['data'] },
  { row: 3, name: 'セグメント', parts: ['tcp', 'data'] },
  { row: 4, name: 'パケット', parts: ['ip', 'tcp', 'data'] },
  { row: 5, name: 'フレーム', parts: ['eth', 'ip', 'tcp', 'data', 'fcs'] },
  { row: 6, name: 'ビット列', parts: ['bits'] },
] as const

const PART_STYLE: Record<string, { x: number; w: number; label: string; fill: string }> = {
  eth: { x: 400, w: 62, label: 'Ethヘッダ', fill: C.amberSoft },
  ip: { x: 462, w: 52, label: 'IPヘッダ', fill: C.infoSoft },
  tcp: { x: 514, w: 62, label: 'TCPヘッダ', fill: C.okSoft },
  data: { x: 576, w: 84, label: 'データ', fill: C.panel },
  fcs: { x: 660, w: 52, label: 'トレーラ', fill: C.amberSoft },
  bits: { x: 400, w: 312, label: '0110100101110010…（電気・光・電波の信号）', fill: C.panel },
}

export default function OsiLayers({ step }: FigureProps) {
  const [a, b] = ACTIVE[step] ?? ACTIVE[0]
  const receiving = step === 5
  return (
    <Svg w={720} h={300} title="OSI基本参照モデルの7層とTCP/IPの4層の対応、送信側で各層のヘッダが付くカプセル化">
      <Label x={90} y={22} size={12} weight={700} color={C.muted}>
        OSI基本参照モデル
      </Label>
      <Label x={250} y={22} size={12} weight={700} color={C.muted}>
        TCP/IP
      </Label>
      <Label x={556} y={22} size={12} weight={700} color={C.muted}>
        {receiving ? '受信側：ヘッダを外して上の層へ渡す' : '送信側：上の層から順にヘッダを付ける'}
      </Label>

      {OSI.map((name, i) => {
        const on = i >= a && i <= b
        return (
          <g key={name}>
            <motion.rect x={8} y={TOP + i * ROW_H} width={170} height={ROW_H - 4} rx={5} fill={on ? C.accentSoft : C.panel} stroke={on ? C.accent : C.line} animate={{ strokeWidth: on ? 2.5 : 1 }} />
            <Label x={18} y={TOP + i * ROW_H + 20} size={12} anchor="start" weight={on ? 700 : 400}>
              {name}
            </Label>
          </g>
        )
      })}

      {TCPIP.map((t) => {
        const y = TOP + t.from * ROW_H
        const h = (t.to - t.from + 1) * ROW_H - 4
        const lines = t.name.split('\n')
        return (
          <g key={t.name}>
            <rect x={186} y={y} width={128} height={h} rx={5} fill={C.bg} stroke={C.line} />
            {lines.map((l, k) => (
              <Label key={k} x={250} y={y + h / 2 + 4 + (k - (lines.length - 1) / 2) * 15} size={12}>
                {l}
              </Label>
            ))}
          </g>
        )
      })}

      {PDU.map((p, i) => {
        const visible = receiving || i <= step
        const current = !receiving && i === step
        const y = TOP + p.row * ROW_H
        return (
          <motion.g key={p.name} initial={false} animate={{ opacity: visible ? (current || receiving ? 1 : 0.45) : 0 }} transition={{ duration: 0.5 }}>
            <Label x={392} y={y + 20} size={11} anchor="end" weight={700} color={C.muted}>
              {p.name}
            </Label>
            {p.parts.map((part) => {
              const s = PART_STYLE[part]
              return (
                <g key={part}>
                  <rect x={s.x} y={y + 2} width={s.w} height={ROW_H - 8} fill={s.fill} stroke={C.line} />
                  <Label x={s.x + s.w / 2} y={y + 20} size={part === 'bits' ? 11 : 10.5} weight={part === 'data' ? 700 : 400} mono={part === 'bits'}>
                    {s.label}
                  </Label>
                </g>
              )
            })}
          </motion.g>
        )
      })}

      {receiving && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <line x1={330} y1={TOP + 6 * ROW_H + 10} x2={330} y2={TOP + ROW_H + 10} stroke={C.accent} strokeWidth={3} markerEnd="url(#arrow-accent)" />
        </motion.g>
      )}
    </Svg>
  )
}
