import { motion } from 'framer-motion'
import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * ARP（4コマ）。0 相手のMACが分からない → 1 ブロードキャストで問合せ → 2 該当機器だけが応答 → 3 ARPテーブルに保存
 */
const SWITCH = { x: 290, y: 30, w: 140, h: 46 }
const PCS = [
  { name: 'PC-A', ip: '192.168.1.10', mac: '00:1A:2B:3C:4D:01' },
  { name: 'PC-B', ip: '192.168.1.20', mac: '00:1A:2B:3C:4D:02' },
  { name: 'PC-C', ip: '192.168.1.30', mac: '00:1A:2B:3C:4D:03' },
  { name: 'PC-D', ip: '192.168.1.40', mac: '00:1A:2B:3C:4D:04' },
]
const PC_W = 160
const PC_Y = 170
const pcX = (i: number) => 14 + i * 178

export default function ArpMac({ step }: FigureProps) {
  const sx = SWITCH.x + SWITCH.w / 2
  const sy = SWITCH.y + SWITCH.h
  return (
    <Svg w={720} h={340} title="ARPで、同じLAN内の相手のIPアドレスからMACアドレスを調べる">
      <Box x={SWITCH.x} y={SWITCH.y} w={SWITCH.w} h={SWITCH.h} label="スイッチングハブ" fontSize={12} />

      {PCS.map((p, i) => {
        const cx = pcX(i) + PC_W / 2
        const isA = i === 0
        const isC = i === 2
        const broadcast = step === 1 && !isA
        const reply = step === 2 && (isC || isA)
        const lineColor = broadcast ? C.warn : reply ? C.accent : C.line
        const ignored = step === 2 && !isA && !isC
        return (
          <g key={p.name}>
            <line x1={sx} y1={sy} x2={cx} y2={PC_Y} stroke={lineColor} strokeWidth={broadcast || reply ? 3 : 1.5} strokeDasharray={broadcast ? '6 4' : undefined} />
            <Box
              x={pcX(i)}
              y={PC_Y}
              w={PC_W}
              h={64}
              label={p.name}
              sub={p.ip}
              active={(isA && step !== 1) || (isC && step >= 2) || broadcast}
              tone={broadcast ? 'warn' : 'accent'}
              dim={ignored}
            />
            <Label x={cx} y={PC_Y + 82} size={10} color={C.muted} mono>
              MAC {p.mac}
            </Label>
            {ignored && (
              <Label x={cx} y={PC_Y + 100} size={11} color={C.muted}>
                自分宛てではないので無視
              </Label>
            )}
          </g>
        )
      })}

      {/* PC-A の説明（コマ0・コマ3）は、ハブ → PC-A の線より上の左上に置く（線が箱を通り抜けないように） */}
      {step === 0 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={14} y={40} width={250} height={48} rx={8} fill={C.bg} stroke={C.accent} />
          <Label x={139} y={60} size={12} weight={700}>
            192.168.1.30 に送りたい。
          </Label>
          <Label x={139} y={78} size={12} weight={700} color={C.warn}>
            でも相手のMACアドレスが分からない
          </Label>
        </motion.g>
      )}
      {step === 1 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={448} y={18} width={262} height={66} rx={8} fill={C.warnSoft} stroke={C.warn} />
          <Label x={579} y={38} size={12} weight={700} color={C.warn}>
            ARP要求（ブロードキャスト）
          </Label>
          <Label x={579} y={56} size={11}>
            「192.168.1.30 の機器はMACを教えて」
          </Label>
          <Label x={579} y={74} size={10} mono color={C.muted}>
            宛先MAC FF:FF:FF:FF:FF:FF＝全員
          </Label>
        </motion.g>
      )}
      {step === 2 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={448} y={18} width={262} height={52} rx={8} fill={C.accentSoft} stroke={C.accent} />
          <Label x={579} y={38} size={12} weight={700} color={C.accent}>
            ARP応答（PC-Cだけ・PC-A宛て）
          </Label>
          <Label x={579} y={58} size={10.5} mono>
            私のMACは 00:1A:2B:3C:4D:03
          </Label>
        </motion.g>
      )}
      {step === 3 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={14} y={14} width={250} height={80} rx={8} fill={C.bg} stroke={C.accent} strokeWidth={2} />
          <Label x={139} y={34} size={12} weight={700}>
            PC-A の ARPテーブル
          </Label>
          <line x1={24} y1={42} x2={254} y2={42} stroke={C.line} />
          <Label x={30} y={60} size={11} anchor="start" color={C.muted}>
            IPアドレス → MACアドレス
          </Label>
          <Label x={30} y={81} size={11} anchor="start" mono weight={700}>
            192.168.1.30 → 00:1A:2B:3C:4D:03
          </Label>
        </motion.g>
      )}
    </Svg>
  )
}
