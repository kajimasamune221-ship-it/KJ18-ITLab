import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * アローダイアグラムとクリティカルパス（5コマ）。
 * 0 矢印＝作業・丸＝結合点、Aが終わるとB・Cを始められる → 1 経路 A→B→D（9日）→ 2 経路 A→C→E（14日）
 * → 3 最長の A→C→E がクリティカルパス（全体14日）→ 4 クリティカルパスの遅れは全体の遅れ・A→B→D は余裕5日
 * 日数・合計・余裕は下の作業データから計算する（説明文の数値と食い違わないように）
 */
type NodeId = 1 | 2 | 3 | 4 | 5
type TaskId = 'A' | 'B' | 'C' | 'D' | 'E'
type Tone = 'accent' | 'info' | 'warn' | 'ok'

const R = 22
const NODES: Record<NodeId, { x: number; y: number }> = {
  1: { x: 70, y: 135 },
  2: { x: 240, y: 135 },
  3: { x: 450, y: 60 },
  4: { x: 450, y: 210 },
  5: { x: 640, y: 135 },
}

/** 作業（矢印）。side は日数の文字を矢印の上・下どちらに置くか */
const TASKS: Record<TaskId, { from: NodeId; to: NodeId; days: number; side: 'up' | 'down' }> = {
  A: { from: 1, to: 2, days: 3, side: 'up' },
  B: { from: 2, to: 3, days: 4, side: 'up' },
  C: { from: 2, to: 4, days: 6, side: 'down' },
  D: { from: 3, to: 5, days: 2, side: 'up' },
  E: { from: 4, to: 5, days: 5, side: 'down' },
}
const TASK_IDS = Object.keys(TASKS) as TaskId[]

/** 0：経路 A→B→D、1：経路 A→C→E */
const PATHS: TaskId[][] = [
  ['A', 'B', 'D'],
  ['A', 'C', 'E'],
]
const TOTALS = PATHS.map((p) => p.reduce((s, t) => s + TASKS[t].days, 0))
const PROJECT = Math.max(...TOTALS)
const CRIT = TOTALS.indexOf(PROJECT)
const OTHER = 1 - CRIT
const SLACK = PROJECT - TOTALS[OTHER]

const pathName = (p: TaskId[]) => p.join('→')
const formula = (i: number) => `${PATHS[i].map((t) => TASKS[t].days).join('+')}＝${TOTALS[i]}日`

/* ---------------- 上：アローダイアグラム ---------------- */

interface EdgeLook {
  tone: Tone | null
  width: number
}

function edgeLook(id: TaskId, step: number): EdgeLook {
  if (step === 0) return id === 'A' || id === 'B' || id === 'C' ? { tone: 'accent', width: 3.5 } : { tone: null, width: 2 }
  if (step === 1) return PATHS[0].includes(id) ? { tone: 'info', width: 4 } : { tone: null, width: 2 }
  if (step === 2) return PATHS[1].includes(id) ? { tone: 'accent', width: 4 } : { tone: null, width: 2 }
  return PATHS[CRIT].includes(id) ? { tone: 'warn', width: 7 } : { tone: null, width: 2 }
}

function nodeTone(n: NodeId, step: number): Tone | null {
  if (step === 0) return n === 2 ? 'accent' : null
  const on = (path: TaskId[]) => path.some((t) => TASKS[t].from === n || TASKS[t].to === n)
  if (step === 1) return on(PATHS[0]) ? 'info' : null
  if (step === 2) return on(PATHS[1]) ? 'accent' : null
  return on(PATHS[CRIT]) ? 'warn' : null
}

function Edge({ id, look }: { id: TaskId; look: EdgeLook }) {
  const t = TASKS[id]
  const p = NODES[t.from]
  const q = NODES[t.to]
  const len = Math.hypot(q.x - p.x, q.y - p.y)
  const ux = (q.x - p.x) / len
  const uy = (q.y - p.y) / len
  const color = look.tone ? C[look.tone] : C.line
  // 矢じり（太さに合わせて大きくする）
  const tip = { x: q.x - ux * (R + 3), y: q.y - uy * (R + 3) }
  const head = 10 + look.width * 1.3
  const half = 5 + look.width * 0.8
  const base = { x: tip.x - ux * head, y: tip.y - uy * head }
  const pts = [tip, { x: base.x - uy * half, y: base.y + ux * half }, { x: base.x + uy * half, y: base.y - ux * half }]
  // 日数の文字（矢印の上か下）
  const n = t.side === 'up' ? { x: uy, y: -ux } : { x: -uy, y: ux }
  const off = 22
  const mx = (p.x + q.x) / 2 + n.x * off
  const my = (p.y + q.y) / 2 + n.y * off
  return (
    <g>
      <motion.line
        x1={p.x + ux * (R + 2)}
        y1={p.y + uy * (R + 2)}
        x2={base.x + ux * 2}
        y2={base.y + uy * 2}
        stroke={color}
        initial={false}
        animate={{ strokeWidth: look.width }}
        transition={{ duration: 0.3 }}
        strokeLinecap="round"
      />
      <polygon points={pts.map((v) => `${v.x},${v.y}`).join(' ')} fill={color} />
      <Label x={mx} y={my + 5} size={14} weight={700} color={look.tone ? C[look.tone] : C.fg}>
        {id} {t.days}日
      </Label>
    </g>
  )
}

function Node({ id, tone }: { id: NodeId; tone: Tone | null }) {
  const { x, y } = NODES[id]
  return (
    <g>
      <circle cx={x} cy={y} r={R} fill={tone ? C[`${tone}Soft` as const] : C.panel} stroke={tone ? C[tone] : C.line} strokeWidth={tone ? 3 : 1.5} />
      <Label x={x} y={y + 6} size={17} weight={700}>
        {id}
      </Label>
    </g>
  )
}

/** 角の丸い札（文字の幅は全角13px・半角8px で見積もる） */
function Tag({ x, y, text, tone, size = 13 }: { x: number; y: number; text: string; tone: Tone; size?: number }) {
  const w = [...text].reduce((s, ch) => s + (/[\x20-\x7e]/.test(ch) ? size * 0.62 : size), 0) + 24
  return (
    <g>
      <rect x={x - w / 2} y={y - 13} width={w} height={26} rx={13} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={2} />
      <Label x={x} y={y + 5} size={size} weight={700} color={C[tone]}>
        {text}
      </Label>
    </g>
  )
}

/* ---------------- 下：経路ごとの日数（横棒） ---------------- */

const PANEL = { x: 8, y: 284, w: 704, h: 174 }
const X0 = 160
const PX = 26
const BAR_H = 28
const ROW_Y = [318, 360]
const AXIS_Y = 400
const dayX = (d: number) => X0 + d * PX

function Bars({ path, y, tone, reduced }: { path: TaskId[]; y: number; tone: Tone; reduced: boolean }) {
  let start = 0
  return (
    <g>
      {path.map((id, i) => {
        const x = dayX(start)
        const w = TASKS[id].days * PX
        start += TASKS[id].days
        const delay = reduced ? 0 : i * 0.35
        return (
          <g key={id}>
            <motion.rect
              x={x}
              y={y}
              height={BAR_H}
              rx={3}
              fill={C[`${tone}Soft` as const]}
              stroke={C[tone]}
              strokeWidth={1.5}
              initial={{ width: 0 }}
              animate={{ width: w }}
              transition={{ delay, duration: reduced ? 0 : 0.35, ease: 'easeOut' }}
            />
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced ? 0 : delay + 0.25, duration: reduced ? 0 : 0.2 }}>
              <Label x={x + w / 2} y={y + 19} size={12} weight={700}>
                {id} {TASKS[id].days}日
              </Label>
            </motion.g>
          </g>
        )
      })}
    </g>
  )
}

function RowHead({ i, y, tone }: { i: number; y: number; tone: Tone }) {
  return (
    <g>
      <Label x={24} y={y + 11} size={12.5} anchor="start" weight={700} color={C[tone]}>
        経路 {pathName(PATHS[i])}
      </Label>
      <Label x={24} y={y + 26} size={12} anchor="start">
        {formula(i)}
      </Label>
    </g>
  )
}

function Legend() {
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <line x1={30} y1={312} x2={78} y2={312} stroke={C.accent} strokeWidth={3} />
      <polygon points="92,312 76,305 76,319" fill={C.accent} />
      <Label x={108} y={317} size={12.5} anchor="start">
        矢印＝作業（そばの文字は作業名と日数）
      </Label>
      <circle cx={61} cy={350} r={14} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
      <Label x={61} y={355} size={13} weight={700}>
        2
      </Label>
      <Label x={108} y={355} size={12.5} anchor="start">
        丸＝結合点（作業と作業の区切り。番号は①〜⑤）
      </Label>
      <Label x={30} y={396} size={12.5} anchor="start">
        結合点に入る作業がすべて終わると、そこから出る作業を始められる
      </Label>
      <Label x={30} y={430} size={12.5} anchor="start" weight={700} color={C.accent}>
        例：Aが終わると結合点②に着き、BとCを始められる（BとCは並行して進む）
      </Label>
    </motion.g>
  )
}

function Chart({ step, reduced }: { step: number; reduced: boolean }) {
  const critTone: Tone = step >= 3 ? 'warn' : 'accent'
  const rowTone = (i: number): Tone => (i === CRIT ? critTone : 'info')
  return (
    <g>
      <Label x={24} y={306} size={12} anchor="start" weight={700} color={C.muted}>
        経路ごとの日数（横の長さ＝日数）
      </Label>

      {/* 日数の目盛り */}
      <line x1={dayX(0)} y1={AXIS_Y} x2={dayX(PROJECT + 1)} y2={AXIS_Y} stroke={C.line} strokeWidth={1.5} />
      {Array.from({ length: PROJECT + 2 }, (_, d) => (
        <line key={d} x1={dayX(d)} y1={AXIS_Y} x2={dayX(d)} y2={AXIS_Y + (d % 5 === 0 ? 7 : 4)} stroke={C.line} strokeWidth={1.2} />
      ))}
      {[0, 5, 10, 15].map((d) => (
        <Label key={d} x={dayX(d)} y={AXIS_Y + 20} size={11} color={C.muted}>
          {d}
        </Label>
      ))}
      <Label x={dayX(PROJECT + 1) + 14} y={AXIS_Y + 20} size={11} anchor="start" color={C.muted}>
        （日）
      </Label>

      {/* 行：経路 A→B→D（1コマ目から）、経路 A→C→E（2コマ目から） */}
      {[0, 1].map((i) => {
        const shownFrom = i === 0 ? 1 : 2
        if (step < shownFrom) return null
        const y = ROW_Y[i]
        const tone = rowTone(i)
        return (
          <g key={i}>
            <RowHead i={i} y={y} tone={tone} />
            <Bars path={PATHS[i]} y={y} tone={tone} reduced={reduced} />
          </g>
        )
      })}

      {/* 棒の右端の合計（4コマ目は余裕・遅れの表示に置きかえる） */}
      {step >= 1 && step <= 3 && (
        <motion.g key="t0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced || step > 1 ? 0 : 1.1 }}>
          <Label x={dayX(TOTALS[0]) + 8} y={ROW_Y[0] + 19} size={13} anchor="start" weight={700} color={C.info}>
            {TOTALS[0]}日
          </Label>
        </motion.g>
      )}
      {step >= 2 && step <= 3 && (
        <motion.g key="t1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduced || step > 2 ? 0 : 1.1 }}>
          <Label x={dayX(TOTALS[1]) + 8} y={ROW_Y[1] + 19} size={13} anchor="start" weight={700} color={step >= 3 ? C.warn : C.accent}>
            {step >= 3 ? `${TOTALS[1]}日（最長）` : `${TOTALS[1]}日`}
          </Label>
        </motion.g>
      )}

      {/* 全体の所要日数の線 */}
      {step >= 3 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <line x1={dayX(PROJECT)} y1={312} x2={dayX(PROJECT)} y2={AXIS_Y} stroke={C.warn} strokeWidth={2} strokeDasharray="5 4" />
          <Label x={dayX(PROJECT)} y={306} size={12} weight={700} color={C.warn}>
            全体 {PROJECT}日
          </Label>
        </motion.g>
      )}

      {step === 4 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {/* 余裕（A→B→D） */}
          <rect x={dayX(TOTALS[OTHER])} y={ROW_Y[OTHER]} width={SLACK * PX} height={BAR_H} rx={3} fill={C.okSoft} stroke={C.ok} strokeWidth={2} strokeDasharray="5 4" />
          <Label x={dayX(TOTALS[OTHER] + SLACK / 2)} y={ROW_Y[OTHER] + 19} size={12.5} weight={700} color={C.ok}>
            余裕 {SLACK}日
          </Label>
          {/* クリティカルパスが1日遅れたら */}
          <rect x={dayX(PROJECT)} y={ROW_Y[CRIT]} width={PX} height={BAR_H} rx={3} fill={C.warnSoft} stroke={C.warn} strokeWidth={2} strokeDasharray="4 3" />
          <Label x={dayX(PROJECT) + PX / 2} y={ROW_Y[CRIT] + 19} size={12} weight={700} color={C.warn}>
            +1
          </Label>
          <Label x={dayX(PROJECT + 1) + 8} y={ROW_Y[CRIT] + 12} size={12} anchor="start" weight={700} color={C.warn}>
            1日遅れると
          </Label>
          <Label x={dayX(PROJECT + 1) + 8} y={ROW_Y[CRIT] + 27} size={12} anchor="start" weight={700} color={C.warn}>
            全体も{PROJECT + 1}日
          </Label>
          <Label x={360} y={446} size={12} color={C.muted}>
            {`余裕0日のA・C・Eは遅らせられない／B・Dは合わせて${SLACK}日まで遅れても${PROJECT}日で終わる`}
          </Label>
        </motion.g>
      )}
    </g>
  )
}

export default function CriticalPath({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  return (
    <Svg w={720} h={466} title="アローダイアグラムで経路ごとの日数を比べ、最も長い経路（クリティカルパス）を見つける">
      {/* 開始と完了 */}
      <Label x={NODES[1].x} y={NODES[1].y - 34} size={12} color={C.muted}>
        開始
      </Label>
      <Label x={NODES[5].x} y={NODES[5].y - 34} size={12} color={C.muted}>
        完了
      </Label>

      {TASK_IDS.map((id) => (
        <Edge key={id} id={id} look={edgeLook(id, step)} />
      ))}
      {([1, 2, 3, 4, 5] as NodeId[]).map((n) => (
        <Node key={n} id={n} tone={nodeTone(n, step)} />
      ))}

      {step === 0 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Label x={150} y={176} size={12.5} weight={700} color={C.accent}>
            Aが終わると
          </Label>
          <Label x={150} y={194} size={12.5} weight={700} color={C.accent}>
            B・Cを始められる
          </Label>
        </motion.g>
      )}

      {step >= 3 && (
        <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Tag
            x={NODES[4].x}
            y={258}
            tone="warn"
            text={step === 3 ? `クリティカルパス：${pathName(PATHS[CRIT])}（${PROJECT}日）` : 'クリティカルパス上の作業が1日遅れると全体も1日遅れる'}
          />
        </motion.g>
      )}
      {step === 4 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Tag x={NODES[3].x} y={22} tone="ok" text={`経路 ${pathName(PATHS[OTHER])} は余裕 ${SLACK}日`} size={12.5} />
        </motion.g>
      )}

      {/* 下の枠 */}
      <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={10} fill="none" stroke={C.line} />
      {step === 0 ? <Legend /> : <Chart step={step} reduced={reduced} />}
    </Svg>
  )
}
