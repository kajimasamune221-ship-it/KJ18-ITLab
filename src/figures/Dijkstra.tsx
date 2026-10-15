import { motion } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * ダイクストラ法（6コマ）。
 * 0 A=0・他は∞ → 1 Aを確定（B4・C2）→ 2 Cを確定（B3・D10・E12）→ 3 Bを確定（D8）→ 4 Dを確定（E10）→ 5 Eを確定（完了）
 * 各コマの状態はグラフから実際に計算する（説明文の数値と食い違わないように）
 */
type V = 'A' | 'B' | 'C' | 'D' | 'E'
const VS: V[] = ['A', 'B', 'C', 'D', 'E']

const EDGES: [V, V, number][] = [
  ['A', 'B', 4],
  ['A', 'C', 2],
  ['C', 'B', 1],
  ['B', 'D', 5],
  ['C', 'D', 8],
  ['C', 'E', 10],
  ['D', 'E', 2],
]

const POS: Record<V, { x: number; y: number }> = {
  A: { x: 52, y: 164 },
  B: { x: 232, y: 80 },
  C: { x: 232, y: 248 },
  D: { x: 442, y: 80 },
  E: { x: 442, y: 248 },
}
const R = 22
const RING = 27

/** 距離のバッジの中心（頂点の上か下） */
const BADGE: Record<V, { x: number; y: number }> = {
  A: { x: 52, y: 210 },
  B: { x: 232, y: 34 },
  C: { x: 232, y: 294 },
  D: { x: 442, y: 34 },
  E: { x: 442, y: 294 },
}
const BADGE_W = 96
const BADGE_H = 26

interface Update {
  v: V
  old: number
  next: number
  base: number
  w: number
}

interface State {
  dist: Record<V, number>
  prev: Record<V, V | null>
  done: Set<V>
  /** このコマで確定した頂点 */
  chosen: V | null
  /** 選ぶ前の未確定の頂点とその距離 */
  cands: { v: V; d: number }[]
  updates: Update[]
  /** 確定済みなので見直さなかった隣の頂点 */
  skipped: V[]
}

function neighbors(u: V): { v: V; w: number }[] {
  const out: { v: V; w: number }[] = []
  for (const [a, b, w] of EDGES) {
    if (a === u) out.push({ v: b, w })
    if (b === u) out.push({ v: a, w })
  }
  return out.sort((p, q) => p.v.localeCompare(q.v))
}

function simulate(): State[] {
  const dist = { A: 0, B: Infinity, C: Infinity, D: Infinity, E: Infinity } as Record<V, number>
  const prev = { A: null, B: null, C: null, D: null, E: null } as Record<V, V | null>
  const done = new Set<V>()
  const states: State[] = [{ dist: { ...dist }, prev: { ...prev }, done: new Set(), chosen: null, cands: [], updates: [], skipped: [] }]
  while (done.size < VS.length) {
    const cands = VS.filter((v) => !done.has(v)).map((v) => ({ v, d: dist[v] }))
    const u = cands.reduce((m, c) => (c.d < m.d ? c : m)).v
    done.add(u)
    const updates: Update[] = []
    const skipped: V[] = []
    for (const { v, w } of neighbors(u)) {
      if (done.has(v)) {
        skipped.push(v)
        continue
      }
      const nd = dist[u] + w
      if (nd < dist[v]) {
        updates.push({ v, old: dist[v], next: nd, base: dist[u], w })
        dist[v] = nd
        prev[v] = u
      }
    }
    states.push({ dist: { ...dist }, prev: { ...prev }, done: new Set(done), chosen: u, cands, updates, skipped })
  }
  return states
}

const STATES = simulate()

const fmt = (n: number) => (Number.isFinite(n) ? String(n) : '∞')

function route(s: State, v: V): string {
  if (v === 'A') return 'A（出発点）'
  if (!Number.isFinite(s.dist[v])) return '—'
  const path: V[] = [v]
  let cur = s.prev[v]
  while (cur) {
    path.unshift(cur)
    cur = s.prev[cur]
  }
  return path.join('→')
}

const edgeKey = (a: V, b: V) => [a, b].sort().join('')

function Badge({ v, s }: { v: V; s: State }) {
  const { x, y } = BADGE[v]
  const done = s.done.has(v)
  const up = s.updates.find((u) => u.v === v)
  const text = done ? `確定 ${fmt(s.dist[v])}` : up ? `暫定 ${fmt(up.old)}→${fmt(up.next)}` : `暫定 ${fmt(s.dist[v])}`
  const fill = done ? C.okSoft : up ? C.amberSoft : C.bg
  const stroke = done ? C.ok : up ? C.amber : C.line
  return (
    <motion.g key={text} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <rect x={x - BADGE_W / 2} y={y - BADGE_H / 2} width={BADGE_W} height={BADGE_H} rx={13} fill={fill} stroke={stroke} strokeWidth={done || up ? 2 : 1.2} />
      <Label x={x} y={y + 4.5} size={13} weight={700}>
        {text}
      </Label>
    </motion.g>
  )
}

function Node({ v, s }: { v: V; s: State }) {
  const { x, y } = POS[v]
  const done = s.done.has(v)
  const up = s.updates.some((u) => u.v === v)
  return (
    <g>
      {done && (
        <motion.circle
          key={`ring-${v}`}
          cx={x}
          cy={y}
          r={RING}
          fill="none"
          stroke={C.ok}
          strokeWidth={2.5}
          initial={s.chosen === v ? { opacity: 0, scale: 0.6 } : false}
          animate={{ opacity: 1, scale: 1 }}
          style={{ transformOrigin: `${x}px ${y}px`, transformBox: 'view-box' }}
          transition={{ duration: 0.5 }}
        />
      )}
      <circle cx={x} cy={y} r={R} fill={done ? C.okSoft : C.panel} stroke={done ? C.ok : up ? C.amber : C.line} strokeWidth={done || up ? 2.5 : 1.8} />
      <Label x={x} y={y + 6} size={17} weight={700}>
        {v}
      </Label>
    </g>
  )
}

/** 右のパネル：①未確定で最小を選ぶ ②隣の距離を見直す */
function Panel({ s, step }: { s: State; step: number }) {
  const X = 536
  const W = 176
  return (
    <g>
      <rect x={X} y={10} width={W} height={298} rx={10} fill={C.panel} stroke={C.line} />
      {step === 0 ? (
        <motion.g key="init" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Label x={X + 12} y={34} size={12} anchor="start" weight={700}>
            はじめに（準備）
          </Label>
          <Label x={X + 12} y={62} size={12} anchor="start">
            A（出発点）＝ 0
          </Label>
          <Label x={X + 12} y={86} size={12} anchor="start">
            B・C・D・E ＝ ∞
          </Label>
          <Label x={X + 12} y={118} size={11} anchor="start" color={C.muted}>
            ∞（無限大）は「まだ
          </Label>
          <Label x={X + 12} y={136} size={11} anchor="start" color={C.muted}>
            行き方が分からない」印
          </Label>
          <Label x={X + 12} y={168} size={11} anchor="start" color={C.muted}>
            この時点では5つとも
          </Label>
          <Label x={X + 12} y={186} size={11} anchor="start" color={C.muted}>
            未確定
          </Label>
        </motion.g>
      ) : (
        <motion.g key={`p${step}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
          <Label x={X + 12} y={34} size={12} anchor="start" weight={700}>
            ① 未確定で最小を選ぶ
          </Label>
          {s.cands.map((c, i) => {
            const y = 58 + i * 22
            const pick = c.v === s.chosen
            return (
              <g key={c.v}>
                {pick && <rect x={X + 6} y={y - 15} width={W - 12} height={21} rx={5} fill={C.okSoft} stroke={C.ok} />}
                <Label x={X + 16} y={y} size={12} anchor="start" weight={700}>
                  {c.v}
                </Label>
                <Label x={X + 36} y={y} size={12} anchor="start" weight={pick ? 700 : 400}>
                  {fmt(c.d)}
                </Label>
                {pick && (
                  <Label x={X + W - 12} y={y} size={11} anchor="end" weight={700}>
                    ◀ 最小→確定
                  </Label>
                )}
              </g>
            )
          })}
          <Label x={X + 12} y={182} size={12} anchor="start" weight={700}>
            ② {s.chosen}の隣の距離を見直す
          </Label>
          {s.updates.map((u, i) => {
            const y = 206 + i * 22
            return (
              <g key={u.v}>
                <rect x={X + 6} y={y - 15} width={W - 12} height={21} rx={5} fill={C.amberSoft} stroke={C.amber} />
                <Label x={X + 16} y={y} size={12} anchor="start">
                  {`${u.v}：${u.base}+${u.w} = ${u.next} ＜ ${fmt(u.old)}`}
                </Label>
              </g>
            )
          })}
          {s.skipped.length > 0 && (
            <Label x={X + 12} y={206 + s.updates.length * 22} size={11} anchor="start" color={C.muted}>
              {s.skipped.join('・')} は確定済み（見直さない）
            </Label>
          )}
          {s.updates.length === 0 && (
            <>
              <Label x={X + 12} y={250} size={12} anchor="start" weight={700}>
                短くなる頂点はない
              </Label>
              <Label x={X + 12} y={274} size={12} anchor="start" weight={700}>
                ◎ 全頂点が確定して終了
              </Label>
            </>
          )}
        </motion.g>
      )}
    </g>
  )
}

/** 下の距離表 */
function Table({ s }: { s: State }) {
  const X0 = 10
  const HEAD_W = 110
  const COL_W = 118
  const Y0 = 344
  const rows = [
    { name: '頂点', h: 26 },
    { name: '距離', h: 28 },
    { name: '経路', h: 26 },
    { name: '状態', h: 26 },
  ]
  const ys: number[] = []
  let acc = Y0
  for (const r of rows) {
    ys.push(acc)
    acc += r.h
  }
  const total = acc - Y0
  const cx = (i: number) => X0 + HEAD_W + COL_W * i + COL_W / 2
  return (
    <g>
      <Label x={X0} y={334} size={12} anchor="start" weight={700}>
        距離表（出発点Aからの距離）
      </Label>
      <rect x={X0} y={Y0} width={HEAD_W + COL_W * 5} height={total} rx={6} fill={C.bg} stroke={C.line} />
      <rect x={X0 + 0.5} y={Y0 + 0.5} width={HEAD_W + COL_W * 5 - 1} height={rows[0].h - 1} rx={6} fill={C.panel} />
      {VS.map((v, i) => {
        const done = s.done.has(v)
        const up = s.updates.find((u) => u.v === v)
        const x = X0 + HEAD_W + COL_W * i
        return (
          <g key={v}>
            {up && <rect x={x + 3} y={ys[1] + 3} width={COL_W - 6} height={rows[1].h - 6} rx={4} fill={C.amberSoft} stroke={C.amber} />}
            {done && <rect x={x + 3} y={ys[3] + 3} width={COL_W - 6} height={rows[3].h - 6} rx={4} fill={C.okSoft} stroke={C.ok} />}
            <Label x={cx(i)} y={ys[0] + 18} size={13} weight={700}>
              {v}
            </Label>
            <Label x={cx(i)} y={ys[1] + 19} size={13} weight={700}>
              {up ? `${fmt(up.old)} → ${fmt(up.next)}` : fmt(s.dist[v])}
            </Label>
            <Label x={cx(i)} y={ys[2] + 17.5} size={12} color={Number.isFinite(s.dist[v]) ? C.fg : C.muted}>
              {route(s, v)}
            </Label>
            <Label x={cx(i)} y={ys[3] + 17.5} size={12} weight={done ? 700 : 400} color={done ? C.fg : C.muted}>
              {done ? (s.chosen === v ? '◎ 今回確定' : '◎ 確定') : '未確定'}
            </Label>
          </g>
        )
      })}
      {rows.map((r, j) => (
        <Label key={r.name} x={X0 + 12} y={ys[j] + r.h / 2 + 4.5} size={12} anchor="start" weight={700} color={j === 0 ? C.fg : C.muted}>
          {r.name}
        </Label>
      ))}
      {ys.slice(1).map((y) => (
        <line key={y} x1={X0} y1={y} x2={X0 + HEAD_W + COL_W * 5} y2={y} stroke={C.line} strokeWidth={1} />
      ))}
      {VS.map((v, i) => (
        <line key={v} x1={X0 + HEAD_W + COL_W * i} y1={Y0} x2={X0 + HEAD_W + COL_W * i} y2={Y0 + total} stroke={C.line} strokeWidth={1} />
      ))}
    </g>
  )
}

function Legend() {
  const y = 474
  return (
    <g>
      <circle cx={22} cy={y - 4} r={6} fill={C.okSoft} stroke={C.ok} strokeWidth={1.5} />
      <circle cx={22} cy={y - 4} r={9.5} fill="none" stroke={C.ok} strokeWidth={1.5} />
      <Label x={38} y={y} size={11} anchor="start">
        確定した頂点
      </Label>
      <line x1={130} y1={y - 4} x2={158} y2={y - 4} stroke={C.ok} strokeWidth={4} />
      <Label x={164} y={y} size={11} anchor="start">
        確定した最短経路
      </Label>
      <line x1={276} y1={y - 4} x2={304} y2={y - 4} stroke={C.amber} strokeWidth={3} strokeDasharray="6 4" />
      <Label x={310} y={y} size={11} anchor="start">
        暫定の経路（短くなると付け替え）
      </Label>
      <rect x={510} y={y - 12} width={20} height={15} rx={4} fill={C.amberSoft} stroke={C.amber} />
      <Label x={536} y={y} size={11} anchor="start">
        このコマで更新した距離
      </Label>
    </g>
  )
}

export default function Dijkstra({ step }: FigureProps) {
  const s = STATES[Math.max(0, Math.min(STATES.length - 1, step))]

  // 最短経路の木の辺（prev[v]–v）。v が確定済みなら確定、未確定なら暫定
  const tree = new Map<string, 'final' | 'tentative'>()
  for (const v of VS) {
    const p = s.prev[v]
    if (p) tree.set(edgeKey(p, v), s.done.has(v) ? 'final' : 'tentative')
  }

  return (
    <Svg w={720} h={490} title="ダイクストラ法で、出発点Aから各頂点への最短距離を、近い頂点から順に確定していく">
      {/* 辺（下地） */}
      {EDGES.map(([a, b]) => (
        <line key={`base-${a}${b}`} x1={POS[a].x} y1={POS[a].y} x2={POS[b].x} y2={POS[b].y} stroke={C.line} strokeWidth={1.8} />
      ))}
      {/* 最短経路の辺の強調 */}
      {EDGES.map(([a, b]) => {
        const kind = tree.get(edgeKey(a, b))
        if (!kind) return null
        const common = { x1: POS[a].x, y1: POS[a].y, x2: POS[b].x, y2: POS[b].y }
        return kind === 'final' ? (
          <motion.line
            key={`f-${a}${b}`}
            {...common}
            stroke={C.ok}
            strokeWidth={5}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6 }}
          />
        ) : (
          <motion.line
            key={`t-${a}${b}`}
            {...common}
            stroke={C.amber}
            strokeWidth={3.5}
            strokeDasharray="8 5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          />
        )
      })}
      {/* 重み */}
      {EDGES.map(([a, b, w]) => {
        const kind = tree.get(edgeKey(a, b))
        const mx = (POS[a].x + POS[b].x) / 2
        const my = (POS[a].y + POS[b].y) / 2
        const stroke = kind === 'final' ? C.ok : kind === 'tentative' ? C.amber : C.line
        return (
          <g key={`w-${a}${b}`}>
            <rect x={mx - 15} y={my - 11} width={30} height={22} rx={11} fill={C.bg} stroke={stroke} strokeWidth={kind ? 2 : 1.2} />
            <Label x={mx} y={my + 4.5} size={13} weight={700}>
              {w}
            </Label>
          </g>
        )
      })}

      <Label x={POS.A.x} y={127} size={11} color={C.muted}>
        出発点
      </Label>
      {VS.map((v) => (
        <Node key={v} v={v} s={s} />
      ))}
      {VS.map((v) => (
        <Badge key={v} v={v} s={s} />
      ))}

      <Panel s={s} step={step} />
      <Table s={s} />
      <Legend />
    </Svg>
  )
}
