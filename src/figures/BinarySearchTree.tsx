import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, Token, type FigureProps } from './kit'

/**
 * 2分探索木（6コマ）。
 * 0 きまり（左 ＜ 親 ＜ 右）→ 1 45 を探す：50 と比べて左へ → 2 30 と比べて右へ
 * 3 45 が見つかる（比較3回）→ 4 35 を追加（50→30→45 の左）→ 5 比較回数はおよそ log₂n
 * 比較の向き（＜・＞）と回数は木から実際にたどって求める（説明文と食い違わないように）
 */

type Key = 50 | 30 | 70 | 20 | 45 | 60 | 80 | 35

const R = 22
/** 段ごとの中心の y */
const LEVEL_Y = [52, 132, 212, 292]

const POS: Record<Key, { x: number; y: number }> = {
  50: { x: 255, y: LEVEL_Y[0] },
  30: { x: 145, y: LEVEL_Y[1] },
  70: { x: 365, y: LEVEL_Y[1] },
  20: { x: 90, y: LEVEL_Y[2] },
  45: { x: 200, y: LEVEL_Y[2] },
  60: { x: 310, y: LEVEL_Y[2] },
  80: { x: 420, y: LEVEL_Y[2] },
  35: { x: 165, y: LEVEL_Y[3] },
}

/** 親 → 左の子・右の子（35 は 4 コマ目で 45 の左に追加する） */
const BASE_CHILDREN: Partial<Record<Key, { left?: Key; right?: Key }>> = {
  50: { left: 30, right: 70 },
  30: { left: 20, right: 45 },
  70: { left: 60, right: 80 },
}
const ROOT: Key = 50
const BASE_KEYS: Key[] = [50, 30, 70, 20, 45, 60, 80]

interface Visit {
  node: Key
  /** 比べた結果（探す値と節の値） */
  rel: '＜' | '＞' | '＝'
  /** 次に進む向き（一致したら null） */
  dir: 'left' | 'right' | null
}

/** 根から値をたどる。一致するか、進む先が空くまで比べる */
function walk(value: number): { visits: Visit[]; emptySide: 'left' | 'right' | null } {
  const visits: Visit[] = []
  let cur: Key | undefined = ROOT
  while (cur !== undefined) {
    if (value === cur) {
      visits.push({ node: cur, rel: '＝', dir: null })
      return { visits, emptySide: null }
    }
    const dir: 'left' | 'right' = value < cur ? 'left' : 'right'
    visits.push({ node: cur, rel: value < cur ? '＜' : '＞', dir })
    const next: Key | undefined = BASE_CHILDREN[cur]?.[dir]
    if (next === undefined) return { visits, emptySide: dir }
    cur = next
  }
  return { visits, emptySide: null }
}

const SEARCH = walk(45)
const INSERT = walk(35)
/** 35 を置く親（たどった最後の節） */
const INSERT_PARENT = INSERT.visits[INSERT.visits.length - 1].node

const DIR_JA = { left: '左', right: '右' } as const

/** k とその下にある節（元の7個の木で） */
function subtree(k: Key): Key[] {
  const c = BASE_CHILDREN[k]
  return [k, ...(c?.left !== undefined ? subtree(c.left) : []), ...(c?.right !== undefined ? subtree(c.right) : [])]
}

/** 比べた結果、調べなくてよくなった側（進まなかった方の子とその下） */
function skippedGroups(visits: Visit[]): { by: Key; side: 'left' | 'right'; keys: Key[] }[] {
  const out: { by: Key; side: 'left' | 'right'; keys: Key[] }[] = []
  for (const v of visits) {
    if (!v.dir) continue
    const side = v.dir === 'left' ? 'right' : 'left'
    const top = BASE_CHILDREN[v.node]?.[side]
    if (top !== undefined) out.push({ by: v.node, side, keys: subtree(top) })
  }
  return out
}

/** 2つの節を結ぶ線の端（円の外周から外周まで） */
function edgeEnds(a: Key, b: Key, gapEnd = 0) {
  const p = POS[a]
  const q = POS[b]
  const dx = q.x - p.x
  const dy = q.y - p.y
  const len = Math.hypot(dx, dy)
  const ux = dx / len
  const uy = dy / len
  return { x1: p.x + ux * R, y1: p.y + uy * R, x2: q.x - ux * (R + gapEnd), y2: q.y - uy * (R + gapEnd) }
}

/** 辺の横に置く「左へ」「右へ」の位置（辺と重ならないよう外側にずらす） */
const DIR_LABEL_POS: Record<string, { x: number; y: number }> = {
  '50-30': { x: 176, y: 84 },
  '30-45': { x: 200, y: 168 },
  '45-35': { x: 152, y: 256 },
}

type NodeState = 'normal' | 'current' | 'visited' | 'found' | 'added'

function Node({
  k,
  state,
  show = true,
  dim = false,
  delay = 0,
  reduced,
}: {
  k: Key
  state: NodeState
  show?: boolean
  dim?: boolean
  delay?: number
  reduced: boolean
}) {
  const { x, y } = POS[k]
  const tone = state === 'found' || state === 'added' ? C.ok : state === 'normal' ? C.line : C.accent
  const fill = state === 'found' || state === 'added' ? C.okSoft : state === 'current' ? C.accentSoft : C.panel
  const sw = state === 'normal' ? 1.8 : state === 'visited' ? 2.4 : 3
  return (
    <motion.g
      initial={{ opacity: 0 }}
      animate={{ opacity: show ? (dim ? 0.35 : 1) : 0 }}
      transition={reduced ? { duration: 0 } : { duration: 0.5, delay }}
    >
      <circle cx={x} cy={y} r={R} fill={fill} stroke={tone} strokeWidth={sw} />
      <text x={x} y={y + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill={C.fg}>
        {k}
      </text>
    </motion.g>
  )
}

/** 右側のパネルの1行 */
interface Row {
  text: string
  color?: string
  weight?: number
  size?: number
  gap?: number
}

const PANEL = { x: 488, y: 12, w: 222, h: 334 }

function Panel({ title, rows, counter }: { title: string; rows: Row[]; counter?: { n: number; note: string } }) {
  let y = PANEL.y + 30
  return (
    <g>
      <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={10} fill={C.bg} stroke={C.line} />
      <Label x={PANEL.x + 14} y={y} size={13.5} anchor="start" weight={700}>
        {title}
      </Label>
      <line x1={PANEL.x + 12} y1={y + 10} x2={PANEL.x + PANEL.w - 12} y2={y + 10} stroke={C.line} />
      {rows.map((r, i) => {
        y += (r.gap ?? 0) + (i === 0 ? 34 : 23)
        return (
          <Label key={i} x={PANEL.x + 14} y={y} size={r.size ?? 12} anchor="start" color={r.color ?? C.fg} weight={r.weight ?? 400}>
            {r.text}
          </Label>
        )
      })}
      {counter && (
        <g>
          <rect x={PANEL.x + 12} y={PANEL.y + PANEL.h - 76} width={PANEL.w - 24} height={64} rx={8} fill={C.accentSoft} stroke={C.accent} />
          <Label x={PANEL.x + 26} y={PANEL.y + PANEL.h - 50} size={12} anchor="start" weight={700} color={C.accent}>
            比較回数
          </Label>
          <Label x={PANEL.x + 26} y={PANEL.y + PANEL.h - 26} size={11} anchor="start" color={C.muted}>
            {counter.note}
          </Label>
          <Label x={PANEL.x + PANEL.w - 26} y={PANEL.y + PANEL.h - 32} size={28} anchor="end" weight={700}>
            {`${counter.n}回`}
          </Label>
        </g>
      )}
    </g>
  )
}

function visitLine(value: number, v: Visit, i: number): string {
  const head = `${i + 1}回目：${value} ${v.rel} ${v.node}`
  return v.dir ? `${head} → ${DIR_JA[v.dir]}へ` : `${head} → 一致`
}

export default function BinarySearchTree({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const searching = step >= 1 && step <= 3
  const inserting = step === 4
  const has35 = step >= 4

  // このコマまでにたどった節（探索は step 番目まで、追加はすべて）
  const visits = searching ? SEARCH.visits.slice(0, step) : inserting ? INSERT.visits : []
  const current = searching ? visits[visits.length - 1] : null
  const found = step === 3 && current?.rel === '＝' ? current.node : null
  // 探索で調べなくてよくなった節（薄くする）
  const skipped = searching ? skippedGroups(visits) : []
  const skippedKeys = skipped.flatMap((g) => g.keys)

  const stateOf = (k: Key): NodeState => {
    if (k === found) return 'found'
    if (k === 35 && inserting) return 'added'
    if (current && current.node === k) return 'current'
    if (visits.some((v) => v.node === k)) return 'visited'
    return 'normal'
  }

  // 強調する辺（たどった向き）
  const pathEdges: { from: Key; to: Key; dir: 'left' | 'right' }[] = []
  for (let i = 0; i < visits.length; i++) {
    const v = visits[i]
    if (!v.dir) continue
    const to = inserting && i === visits.length - 1 ? (35 as Key) : BASE_CHILDREN[v.node]?.[v.dir]
    if (to !== undefined) pathEdges.push({ from: v.node, to, dir: v.dir })
  }
  const isPath = (a: Key, b: Key) => pathEdges.some((e) => e.from === a && e.to === b)

  const allEdges: [Key, Key][] = [
    [50, 30],
    [50, 70],
    [30, 20],
    [30, 45],
    [70, 60],
    [70, 80],
  ]
  if (has35) allEdges.push([INSERT_PARENT, 35])

  // 探す値のトークン（比べている節の左に置く）
  const tokenAt = current ? POS[current.node] : POS[45]

  return (
    <Svg w={720} h={356} title="2分探索木で45を探し、35を追加する。根50、左30（左20・右45）、右70（左60・右80）">
      {/* 5コマ目：段の帯 */}
      {step === 5 &&
        LEVEL_Y.map((ly, i) => (
          <motion.g key={`band-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduced ? { duration: 0 } : { duration: 0.4, delay: i * 0.12 }}>
            {i % 2 === 0 && <rect x={6} y={ly - 30} width={468} height={66} rx={8} fill={C.panel} opacity={0.7} />}
            <Label x={14} y={ly - 2} size={12} anchor="start" weight={700}>
              {`${i + 1}段目`}
            </Label>
            <Label x={14} y={ly + 15} size={11} anchor="start" color={C.muted}>
              {`最大${2 ** i}個`}
            </Label>
          </motion.g>
        ))}

      {/* 0コマ目：左右の部分木の範囲 */}
      {step === 0 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={58} y={100} width={174} height={140} rx={14} fill={C.infoSoft} stroke={C.info} strokeDasharray="6 4" />
          <rect x={278} y={100} width={174} height={140} rx={14} fill={C.amberSoft} stroke={C.amber} strokeDasharray="6 4" />
          <Label x={145} y={262} size={12} weight={700} color={C.info}>
            左側（左の部分木）
          </Label>
          <Label x={145} y={281} size={12}>
            すべて 50 より小さい
          </Label>
          <Label x={365} y={262} size={12} weight={700} color={C.amber}>
            右側（右の部分木）
          </Label>
          <Label x={365} y={281} size={12}>
            すべて 50 より大きい
          </Label>
        </motion.g>
      )}

      {/* 辺 */}
      {allEdges.map(([a, b]) => {
        const on = isPath(a, b)
        const e = edgeEnds(a, b, on ? 3 : 0)
        const isNew = b === 35
        return (
          <motion.line
            key={`${a}-${b}`}
            {...e}
            stroke={on ? C.accent : C.line}
            strokeWidth={on ? 3 : 1.8}
            markerEnd={on ? 'url(#arrow-accent)' : undefined}
            initial={{ opacity: isNew ? 0 : 1 }}
            animate={{ opacity: skippedKeys.includes(b) ? 0.35 : 1 }}
            transition={reduced ? { duration: 0 } : { duration: 0.4, delay: isNew && inserting ? 0.5 : 0 }}
          />
        )
      })}

      {/* 進んだ向き */}
      {pathEdges.map((e) => {
        const p = DIR_LABEL_POS[`${e.from}-${e.to}`]
        if (!p) return null
        return (
          <Label key={`dir-${e.from}-${e.to}`} x={p.x} y={p.y} size={12} weight={700} color={C.accent}>
            {`${DIR_JA[e.dir]}へ`}
          </Label>
        )
      })}

      {/* 根の名前 */}
      <Label x={POS[50].x} y={18} size={11} color={C.muted}>
        根（ルート）
      </Label>

      {/* 節 */}
      {BASE_KEYS.map((k) => (
        <Node key={k} k={k} state={stateOf(k)} dim={skippedKeys.includes(k)} reduced={reduced} />
      ))}
      <Node k={35} state={stateOf(35)} show={has35} delay={inserting ? 0.7 : 0} reduced={reduced} />

      {/* 比べた順番（節の右） */}
      {visits.map((v, i) => (
        <Label key={`ord-${v.node}`} x={POS[v.node].x + R + 7} y={POS[v.node].y + 4} size={11} anchor="start" weight={700} color={C.accent}>
          {`${i + 1}回目`}
        </Label>
      ))}

      {/* 調べなくてよくなった側の説明（その部分木の下） */}
      {skipped.map((g) => {
        const xs = g.keys.map((k) => POS[k].x)
        const cx = (Math.min(...xs) + Math.max(...xs)) / 2
        const by = Math.max(...g.keys.map((k) => POS[k].y)) + R + 20
        return (
          <motion.g key={`skip-${g.by}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduced ? { duration: 0 } : { duration: 0.4, delay: 0.8 }}>
            <Label x={cx} y={by} size={12} weight={700} color={C.muted}>
              ✕ 調べない
            </Label>
            <Label x={cx} y={by + 17} size={11} color={C.muted}>
              {`（${g.by} より${g.side === 'right' ? '大きい' : '小さい'}側）`}
            </Label>
          </motion.g>
        )
      })}

      {/* 探す値（節の左）と比べた結果 */}
      {searching && <Token x={tokenAt.x - 60} y={tokenAt.y} label="45" />}
      {current && (
        <motion.g key={`rel-${step}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduced ? { duration: 0 } : { duration: 0.3, delay: 0.6 }}>
          <Label x={tokenAt.x - 32} y={tokenAt.y + 5} size={15} weight={700} color={C.accent}>
            {current.rel}
          </Label>
        </motion.g>
      )}

      {found !== null && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduced ? { duration: 0 } : { duration: 0.4, delay: 0.6 }}>
          <Label x={POS[found].x} y={POS[found].y + R + 22} size={12.5} weight={700} color={C.ok}>
            ✓ 見つかった
          </Label>
        </motion.g>
      )}
      {inserting && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduced ? { duration: 0 } : { duration: 0.4, delay: 0.9 }}>
          <Label x={POS[35].x} y={POS[35].y + R + 22} size={12.5} weight={700} color={C.ok}>
            ＋ 追加（空いていた場所）
          </Label>
        </motion.g>
      )}

      {/* 右のパネル */}
      <motion.g key={`panel-${step}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduced ? { duration: 0 } : { duration: 0.3 }}>
        {step === 0 && (
          <Panel
            title="2分探索木のきまり"
            rows={[
              { text: '左の子 ＜ 親 ＜ 右の子', weight: 700, size: 14, color: C.accent },
              { text: 'どの節（ノード）でも成り立つ', gap: 4 },
              { text: '例）20 ＜ 30 ＜ 45', gap: 10 },
              { text: '例）60 ＜ 70 ＜ 80' },
              { text: '根の 50 から見ると', gap: 10 },
              { text: '左側はすべて 50 より小さい', color: C.info, weight: 700 },
              { text: '右側はすべて 50 より大きい', color: C.amber, weight: 700 },
              { text: '→ 比べれば進む向きが決まる', gap: 10, color: C.muted, size: 11.5 },
            ]}
          />
        )}
        {searching && (
          <Panel
            title="45 を探す"
            rows={[
              ...visits.map<Row>((v, i) => ({
                text: visitLine(45, v, i),
                weight: i === visits.length - 1 ? 700 : 400,
                color: i === visits.length - 1 ? C.accent : C.fg,
              })),
              ...(step === 3
                ? [
                    { text: '見つかった', gap: 10, weight: 700, color: C.ok },
                    { text: `たどった節：${SEARCH.visits.map((v) => v.node).join(' → ')}`, size: 11.5 },
                  ]
                : [{ text: '小さければ左、大きければ右へ', gap: 10, color: C.muted, size: 11.5 }]),
              { text: '調べずに済んだ節', gap: 10, color: C.muted, size: 11.5 },
              { text: skippedKeys.join('・'), weight: 700 },
            ]}
            counter={{ n: visits.length, note: step === 3 ? '7個の中から3回で' : '1回比べて1段下りる' }}
          />
        )}
        {inserting && (
          <Panel
            title="35 を追加する"
            rows={[
              ...INSERT.visits.map<Row>((v, i) => ({ text: visitLine(35, v, i) })),
              {
                text: `${INSERT_PARENT} の${INSERT.emptySide ? DIR_JA[INSERT.emptySide] : ''}は空いている`,
                gap: 10,
                weight: 700,
                color: C.ok,
              },
              { text: '→ そこに 35 を置く', weight: 700, color: C.ok },
              { text: 'ほかの節は動かさない', gap: 6, color: C.muted, size: 11.5 },
            ]}
            counter={{ n: INSERT.visits.length, note: '探索と同じ道をたどる' }}
          />
        )}
        {step === 5 && (
          <Panel
            title="比較回数の目安"
            rows={[
              { text: '1段下りるたびに比較1回', weight: 700 },
              { text: '→ 比較は多くても段の数まで' },
              { text: '段が1つ増えると入る数は約2倍', gap: 8 },
              { text: '3段で7個、4段で15個', color: C.muted, size: 11.5 },
              { text: '高さがそろっていれば', gap: 8 },
              { text: '比較回数 ≒ log₂n（n は個数）', weight: 700, color: C.accent, size: 13 },
              { text: '1,023個 → 最大10回', gap: 8 },
              { text: '約100万個 → 最大20回' },
              { text: '※ かたよると最悪 n 回', gap: 8, color: C.warn, weight: 700 },
            ]}
          />
        )}
      </motion.g>
    </Svg>
  )
}
