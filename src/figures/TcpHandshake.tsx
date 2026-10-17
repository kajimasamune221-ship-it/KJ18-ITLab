import { motion } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * TCP の3ウェイハンドシェイクと UDP の比較（5コマ）。
 * 0 SYN → 1 SYN/ACK → 2 ACK（確立）→ 3 データと確認応答 → 4 UDP は送るだけ
 */
interface Msg {
  from: 'c' | 's'
  y: number
  label: string
  show: number // このコマから表示
  tone?: string
}

const TCP: Msg[] = [
  { from: 'c', y: 76, label: 'SYN（接続したい）', show: 0 },
  { from: 's', y: 116, label: 'SYN/ACK（了解・こちらも接続したい）', show: 1 },
  { from: 'c', y: 156, label: 'ACK（了解）', show: 2 },
  { from: 'c', y: 214, label: 'データ1', show: 3, tone: C.info },
  { from: 's', y: 244, label: 'ACK（データ1受け取った）', show: 3, tone: C.info },
]

const UDP: Msg[] = [
  { from: 'c', y: 96, label: 'データ1', show: 4, tone: C.info },
  { from: 'c', y: 136, label: 'データ2', show: 4, tone: C.info },
  { from: 'c', y: 176, label: 'データ3', show: 4, tone: C.info },
]

function Lane({ x1, x2, msgs, step, title, active }: { x1: number; x2: number; msgs: Msg[]; step: number; title: string; active: boolean }) {
  return (
    <motion.g animate={{ opacity: active ? 1 : 0.4 }}>
      <Label x={(x1 + x2) / 2} y={22} size={15} weight={700}>
        {title}
      </Label>
      {[
        { x: x1, name: 'クライアント' },
        { x: x2, name: 'サーバ' },
      ].map((p) => (
        <g key={p.name}>
          <rect x={p.x - 46} y={32} width={92} height={26} rx={6} fill={C.panel} stroke={C.line} />
          <Label x={p.x} y={50} size={12} weight={700}>
            {p.name}
          </Label>
          <line x1={p.x} y1={58} x2={p.x} y2={272} stroke={C.line} strokeWidth={1.5} strokeDasharray="3 4" />
        </g>
      ))}
      {msgs.map((m, i) => {
        const visible = step >= m.show
        const [a, b] = m.from === 'c' ? [x1, x2] : [x2, x1]
        const color = m.tone ?? C.accent
        return (
          <motion.g key={i} initial={false} animate={{ opacity: visible ? 1 : 0 }} transition={{ duration: 0.4 }}>
            <line x1={a} y1={m.y} x2={b} y2={m.y + 18} stroke={color} strokeWidth={2.5} markerEnd={m.tone === C.info ? 'url(#arrow-info)' : 'url(#arrow-accent)'} />
            <rect x={(a + b) / 2 - m.label.length * 6.2} y={m.y - 6} width={m.label.length * 12.4} height={18} rx={4} fill={C.bg} />
            <Label x={(a + b) / 2} y={m.y + 7} size={12} weight={700} color={color}>
              {m.label}
            </Label>
          </motion.g>
        )
      })}
    </motion.g>
  )
}

export default function TcpHandshake({ step }: FigureProps) {
  return (
    <Svg w={720} h={300} title="TCPは3ウェイハンドシェイクで接続を確立し確認応答を返す。UDPは確認なしで送るだけ">
      <Lane x1={60} x2={360} msgs={TCP} step={step} title="TCP（コネクション型）" active={step <= 3} />
      {step >= 2 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={150} y={182} width={120} height={22} rx={11} fill={C.okSoft} stroke={C.ok} />
          <Label x={210} y={197} size={12} weight={700} color={C.ok}>
            接続が確立
          </Label>
        </motion.g>
      )}
      <line x1={440} y1={10} x2={440} y2={290} stroke={C.line} />
      <Lane x1={500} x2={670} msgs={UDP} step={step} title="UDP（コネクションレス型）" active={step === 4} />
      {step === 4 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Label x={585} y={232} size={12} weight={700} color={C.warn}>
            接続の手順も確認応答もなし
          </Label>
          <Label x={585} y={252} size={11} color={C.muted}>
            速いが、届いたかは分からない
          </Label>
        </motion.g>
      )}
    </Svg>
  )
}
