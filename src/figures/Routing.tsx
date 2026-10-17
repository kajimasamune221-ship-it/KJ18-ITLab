import { motion } from 'framer-motion'
import { Box, C, Label, Line, Svg, Token, type FigureProps } from './kit'

/**
 * ルーティング（5コマ）。PC → R1 → R2 → R4 → サーバ（10.3.0.5）
 */
/** 縦は詰めて、広い画面（1440×900）でも図・説明・ボタンが高さの上限内に収まるようにする */
const N = {
  pc: { x: 10, y: 108, w: 100, h: 52, label: 'PC', sub: '10.1.0.7' },
  r1: { x: 160, y: 108, w: 90, h: 52, label: 'R1' },
  r2: { x: 320, y: 28, w: 90, h: 52, label: 'R2' },
  r3: { x: 320, y: 188, w: 90, h: 52, label: 'R3' },
  r4: { x: 480, y: 108, w: 90, h: 52, label: 'R4' },
  sv: { x: 618, y: 108, w: 96, h: 52, label: 'サーバ', sub: '10.3.0.5' },
}
/** 経路表（とコマ0・コマ4の説明）を置く高さ */
const TABLE_Y = 264
type Key = keyof typeof N
const EDGES: [Key, Key][] = [
  ['pc', 'r1'],
  ['r1', 'r2'],
  ['r1', 'r3'],
  ['r2', 'r4'],
  ['r3', 'r4'],
  ['r4', 'sv'],
]
const PATH: Key[] = ['pc', 'r1', 'r2', 'r4', 'sv']

/** 各ルータの経路表（宛先ネットワーク → 次の転送先） */
const TABLES: Partial<Record<number, { router: string; rows: [string, string][]; hit: number }>> = {
  1: { router: 'R1', rows: [['10.2.0.0/16', 'R3'], ['10.3.0.0/16', 'R2'], ['0.0.0.0/0（その他）', 'R3']], hit: 1 },
  2: { router: 'R2', rows: [['10.1.0.0/16', 'R1'], ['10.3.0.0/16', 'R4']], hit: 1 },
  3: { router: 'R4', rows: [['10.1.0.0/16', 'R2'], ['10.3.0.0/16', '直接接続']], hit: 1 },
}

const c = (k: Key) => ({ x: N[k].x + N[k].w / 2, y: N[k].y + N[k].h / 2 })

/**
 * 箱の上に乗せる札の横のずれ。R1 は右上へ（R2 へ）、R4 は左上から（R2 から）斜めの線が出入りするので、
 * 札を線の反対側へ寄せて、線の端が札の下に隠れないようにする
 */
const TOKEN_DX: Partial<Record<Key, number>> = { r1: -20, r4: 20 }

export default function Routing({ step }: FigureProps) {
  const at = PATH[Math.min(step, PATH.length - 1)]
  const pos = c(at)
  const table = TABLES[step]
  const onPath = (a: Key, b: Key) => {
    const i = PATH.indexOf(a)
    return i >= 0 && PATH[i + 1] === b && i < step
  }
  return (
    <Svg w={720} h={376} title="ルータが経路表で宛先IPアドレスを調べ、次のルータへ転送していく">
      {EDGES.map(([a, b]) => {
        const p = c(a)
        const q = c(b)
        return <Line key={a + b} x1={p.x} y1={p.y} x2={q.x} y2={q.y} active={onPath(a, b)} />
      })}
      {(Object.keys(N) as Key[]).map((k) => {
        const n = N[k]
        return <Box key={k} x={n.x} y={n.y} w={n.w} h={n.h} label={n.label} sub={'sub' in n ? n.sub : undefined} active={k === at} tone={k === 'sv' && step === 4 ? 'ok' : 'accent'} />
      })}
      <Token x={pos.x + (TOKEN_DX[at] ?? 0)} y={pos.y - 36} label="宛先 10.3.0.5" w={96} />

      <Label x={14} y={24} size={12} anchor="start" weight={700} color={C.muted}>
        ホップ数：{Math.max(0, step - 1)}
      </Label>

      {table && (
        <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={150} y={TABLE_Y} width={420} height={30 + table.rows.length * 24} rx={8} fill={C.panel} stroke={C.accent} />
          <Label x={360} y={TABLE_Y + 20} size={12} weight={700}>
            {table.router} の経路表（宛先ネットワーク → 次の転送先）
          </Label>
          {table.rows.map(([dst, next], i) => (
            <g key={dst}>
              {i === table.hit && <rect x={156} y={TABLE_Y + 28 + i * 24} width={408} height={22} rx={4} fill={C.accentSoft} />}
              <Label x={250} y={TABLE_Y + 44 + i * 24} size={12} mono weight={i === table.hit ? 700 : 400}>
                {dst}
              </Label>
              <Label x={360} y={TABLE_Y + 44 + i * 24} size={12}>
                →
              </Label>
              <Label x={460} y={TABLE_Y + 44 + i * 24} size={12} weight={i === table.hit ? 700 : 400}>
                {next}
              </Label>
            </g>
          ))}
        </motion.g>
      )}
      {/* コマ0：まだルータに着いていないので、経路表の場所に PC の判断を出す（広い画面で下が空きすぎないように） */}
      {step === 0 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={150} y={TABLE_Y} width={420} height={62} rx={8} fill={C.panel} stroke={C.line} />
          <Label x={360} y={TABLE_Y + 24} size={12} weight={700}>
            宛先 10.3.0.5 は PC のネットワーク（10.1.0.0/16）の外
          </Label>
          <Label x={360} y={TABLE_Y + 48} size={12} color={C.accent} weight={700}>
            → 出口のルータ R1（デフォルトゲートウェイ）に渡す
          </Label>
        </motion.g>
      )}
      {step === 4 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Label x={360} y={TABLE_Y + 34} size={14} weight={700} color={C.ok}>
            届いた！ 経由したルータ R1→R2→R4
          </Label>
        </motion.g>
      )}
    </Svg>
  )
}
