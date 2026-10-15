import { motion, useReducedMotionConfig } from 'framer-motion'
import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * 単方向の連結リスト（5コマ）。
 * 0 要素＝値＋ポインタ → 1 先頭から D を探す → 2 挿入①：C のポインタを D に向ける
 * → 3 挿入②：B のポインタを C に付け替える → 4 削除：A のポインタを B の次（C）に付け替える
 * 要素の位置は最後まで動かさない（ポインタの付け替えだけで挿入・削除できることを見せる）
 */

type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'
const TONES: Tone[] = ['accent', 'info', 'warn', 'ok', 'amber']

const NODE_W = 104
const VAL_W = 64
const NODE_H = 48
/** 本来の列（A・B・D）と、新しい要素 C を置く下の段 */
const ROW1 = 100
const ROW2 = 214
const CY1 = ROW1 + NODE_H / 2
const CY2 = ROW2 + NODE_H / 2
/** 削除のときに A から C へ回り込む矢印の高さ */
const DETOUR_Y = 300

interface Pos {
  x: number
  y: number
}

const HEAD = { x: 12, y: ROW1, w: 70, h: NODE_H }
const A: Pos = { x: 118, y: ROW1 }
const B: Pos = { x: 282, y: ROW1 }
const C_NODE: Pos = { x: 406, y: ROW2 }
const D: Pos = { x: 530, y: ROW1 }
const NULL_X = 690

/** ポインタ欄の点（矢印の出発点） */
const dot = (n: Pos) => ({ x: n.x + VAL_W + (NODE_W - VAL_W) / 2, y: n.y + NODE_H / 2 })
const mid = (n: Pos) => n.x + NODE_W / 2

const PATH = {
  headA: `M${HEAD.x + HEAD.w} ${CY1}H${A.x - 3}`,
  AB: `M${dot(A).x} ${CY1}H${B.x - 3}`,
  BD: `M${dot(B).x} ${CY1}H${D.x - 3}`,
  Dnull: `M${dot(D).x} ${CY1}H${NULL_X - 22}`,
  CD: `M${dot(C_NODE).x} ${CY2}H${mid(D)}V${ROW1 + NODE_H + 3}`,
  BC: `M${dot(B).x} ${CY1}V${CY2}H${C_NODE.x - 3}`,
  AC: `M${dot(A).x} ${CY1}V${DETOUR_Y}H${mid(C_NODE)}V${ROW2 + NODE_H + 3}`,
}

type ArrowState = 'hidden' | 'normal' | 'hl' | 'old'

/** ポインタの矢印。hl＝付け替えた・たどった矢印（強調）、old＝外した矢印（赤の点線） */
function Arrow({ d, state, delay = 0, reduced }: { d: string; state: ArrowState; delay?: number; reduced: boolean }) {
  const tr = (show: boolean) => (reduced ? { duration: 0 } : { duration: 0.4, delay: show ? delay : 0 })
  const base = state === 'normal' || state === 'hl'
  return (
    <g>
      <motion.path d={d} fill="none" stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" initial={false} animate={{ opacity: base ? 1 : 0 }} transition={tr(base)} />
      <motion.path
        d={d}
        fill="none"
        stroke={C.warn}
        strokeWidth={2.2}
        strokeDasharray="6 5"
        markerEnd="url(#arrow-warn)"
        initial={false}
        animate={{ opacity: state === 'old' ? 1 : 0 }}
        transition={tr(state === 'old')}
      />
      <motion.path
        d={d}
        fill="none"
        stroke={C.accent}
        strokeWidth={2.6}
        markerEnd="url(#arrow-accent)"
        initial={false}
        animate={{ opacity: state === 'hl' ? 1 : 0 }}
        transition={tr(state === 'hl')}
      />
    </g>
  )
}

/** 要素（ノード）：左が値、右がポインタ（点から矢印が出る） */
function ListNode({
  n,
  label,
  tone,
  visible = true,
  dim = false,
  delay = 0,
  reduced,
}: {
  n: Pos
  label: string
  tone?: Tone
  visible?: boolean
  dim?: boolean
  delay?: number
  reduced: boolean
}) {
  const tr = reduced ? { duration: 0 } : { duration: 0.4, delay }
  const p = dot(n)
  return (
    <motion.g initial={false} animate={{ opacity: !visible ? 0 : dim ? 0.5 : 1 }} transition={tr}>
      <rect x={n.x} y={n.y} width={NODE_W} height={NODE_H} rx={6} fill={C.panel} stroke={C.line} strokeWidth={1.8} />
      {TONES.map((t) => (
        <motion.rect
          key={t}
          x={n.x}
          y={n.y}
          width={NODE_W}
          height={NODE_H}
          rx={6}
          fill={C[`${t}Soft` as const]}
          stroke={C[t]}
          strokeWidth={3}
          initial={false}
          animate={{ opacity: tone === t ? 1 : 0 }}
          transition={tr}
        />
      ))}
      <line x1={n.x + VAL_W} y1={n.y} x2={n.x + VAL_W} y2={n.y + NODE_H} stroke={C.line} strokeWidth={1.5} />
      <text x={n.x + VAL_W / 2} y={n.y + NODE_H / 2 + 7} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.fg}>
        {label}
      </text>
      <circle cx={p.x} cy={p.y} r={4.5} fill={C.fg} />
    </motion.g>
  )
}

const TITLES = ['単方向リスト：要素がポインタで1列につながる', '探索：D を探す', '挿入：B と D の間に C を入れる', '挿入：B と D の間に C を入れる', '削除：B を取り除く']

const NOTES: { action: string; note: string; order: string }[] = [
  {
    action: '要素は「値」と「次の要素へのポインタ（次の要素がある場所）」の組',
    note: '要素はメモリ上のばらばらの場所にあってよい。つながりはポインタ（矢印）で表す',
    order: '先頭 → A → B → D → null',
  },
  {
    action: 'D を探す：先頭から A → B → D と、ポインタを1つずつたどる',
    note: '配列のように「3番目」へ直接は行けない。後ろの要素ほど、たどる回数が増える',
    order: '先頭 → A → B → D → null',
  },
  {
    action: '① 新しい要素 C を作り、C のポインタを D に向ける',
    note: 'B はまだ D を指したまま（先に B を付け替えると、D の場所が分からなくなる）',
    order: '先頭 → A → B → D → null（C はまだつながっていない）',
  },
  {
    action: '② B のポインタを D から C に付け替える。これで挿入が完了',
    note: 'A・B・D は動かさない（配列なら D から後ろを1つずつずらす必要がある）',
    order: '先頭 → A → B → C → D → null',
  },
  {
    action: 'B を削除：前の要素 A のポインタを、1つ先の C に付け替える',
    note: 'B はどこからも指されなくなり、リストから外れる（ほかの要素は動かさない）',
    order: '先頭 → A → C → D → null',
  },
]

/**
 * 探索のコマで、1つずつたどる時間差。
 * 自動再生は ×2 で1コマ 1.5 秒なので、最後の「見つかった」まで約 1.15 秒で出し終える
 */
const SEARCH = { headA: 0, A: 0.15, AB: 0.3, B: 0.45, BD: 0.6, D: 0.75 }

export default function LinkedList({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const fade = (delay = 0) => (reduced ? { duration: 0 } : { duration: 0.4, delay })
  const s = Math.min(Math.max(step, 0), 4)
  const note = NOTES[s]

  // 矢印の状態
  const headA: ArrowState = s === 1 ? 'hl' : 'normal'
  const ab: ArrowState = s === 1 ? 'hl' : s === 4 ? 'old' : 'normal'
  const bd: ArrowState = s === 1 ? 'hl' : s === 3 ? 'old' : s === 4 ? 'hidden' : 'normal'
  const cd: ArrowState = s < 2 ? 'hidden' : s === 2 ? 'hl' : 'normal'
  const bc: ArrowState = s < 3 ? 'hidden' : s === 3 ? 'hl' : 'normal'
  const ac: ArrowState = s === 4 ? 'hl' : 'hidden'

  // 要素の色（意味は必ず文字でも添える）
  const toneA: Tone | undefined = s === 0 || s === 4 ? 'accent' : s === 1 ? 'info' : undefined
  const toneB: Tone | undefined = s === 1 ? 'info' : s === 3 ? 'accent' : s === 4 ? 'warn' : undefined
  const toneC: Tone | undefined = s === 2 || s === 3 ? 'amber' : undefined
  const toneD: Tone | undefined = s === 1 ? 'ok' : undefined

  return (
    <Svg w={720} h={416} title="単方向の連結リスト。ポインタをたどって探し、ポインタの付け替えだけで挿入・削除する">
      <motion.g key={`t${s}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
        <Label x={14} y={30} size={15} anchor="start" weight={700}>
          {TITLES[s]}
        </Label>
      </motion.g>

      {/* 矢印（要素より先に描き、点の上に要素の線が来ないようにする） */}
      <Arrow d={PATH.headA} state={headA} delay={s === 1 ? SEARCH.headA : 0} reduced={reduced} />
      <Arrow d={PATH.AB} state={ab} delay={s === 1 ? SEARCH.AB : 0} reduced={reduced} />
      <Arrow d={PATH.BD} state={bd} delay={s === 1 ? SEARCH.BD : 0} reduced={reduced} />
      <Arrow d={PATH.Dnull} state="normal" reduced={reduced} />
      <Arrow d={PATH.CD} state={cd} delay={s === 2 ? 0.6 : 0} reduced={reduced} />
      <motion.g initial={false} animate={{ opacity: s === 4 ? 0.5 : 1 }} transition={fade(s === 4 ? 0.6 : 0)}>
        <Arrow d={PATH.BC} state={bc} delay={s === 3 ? 0.6 : 0} reduced={reduced} />
      </motion.g>
      <Arrow d={PATH.AC} state={ac} delay={0.6} reduced={reduced} />

      {/* 先頭・要素・null */}
      <Box x={HEAD.x} y={HEAD.y} w={HEAD.w} h={HEAD.h} label="先頭" active={s === 1} fontSize={14} />
      <ListNode n={A} label="A" tone={toneA} delay={s === 1 ? SEARCH.A : 0} reduced={reduced} />
      <ListNode n={B} label="B" tone={toneB} dim={s === 4} delay={s === 1 ? SEARCH.B : s === 4 ? 0.6 : 0} reduced={reduced} />
      <ListNode n={C_NODE} label="C" tone={toneC} visible={s >= 2} reduced={reduced} />
      <ListNode n={D} label="D" tone={toneD} delay={s === 1 ? SEARCH.D : 0} reduced={reduced} />
      <Label x={NULL_X} y={CY1 + 5} size={14} weight={700} mono>
        null
      </Label>

      {/* コマごとの書き込み */}
      {s === 0 && (
        <motion.g key="s0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
          <Label x={mid(A)} y={66} size={12} color={C.muted}>
            1つの要素（ノード）
          </Label>
          <Label x={A.x + VAL_W / 2} y={90} size={13} weight={700} color={C.accent}>
            値
          </Label>
          <Label x={dot(A).x} y={90} size={13} weight={700} color={C.accent}>
            ポインタ
          </Label>
          <Label x={HEAD.x} y={ROW1 + NODE_H + 24} size={12} anchor="start" color={C.muted}>
            最初の要素を指す
          </Label>
          <Label x={(A.x + NODE_W + B.x) / 2 - 7} y={ROW1 + NODE_H + 24} size={12} anchor="start" color={C.muted}>
            ↑ 矢印＝次の要素を指す
          </Label>
          <Label x={712} y={ROW1 + NODE_H + 24} size={12} anchor="end" color={C.muted}>
            次が無い＝終わり
          </Label>
        </motion.g>
      )}

      {s === 1 && (
        <g key="s1">
          {[
            { x: mid(A), text: '1回目 A：ちがう', color: C.info, delay: SEARCH.A },
            { x: mid(B), text: '2回目 B：ちがう', color: C.info, delay: SEARCH.B },
            { x: mid(D), text: '3回目 D：見つかった', color: C.ok, delay: SEARCH.D },
          ].map((c) => (
            <motion.g key={c.text} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade(c.delay)}>
              <Label x={c.x} y={88} size={12.5} weight={700} color={c.color}>
                {c.text}
              </Label>
            </motion.g>
          ))}
        </g>
      )}

      {(s === 2 || s === 3) && (
        <motion.g key="cnew" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
          <Label x={mid(C_NODE)} y={ROW2 - 12} size={12} weight={700} color={C.amber}>
            新しい要素 C
          </Label>
        </motion.g>
      )}
      {s === 2 && (
        <motion.g key="s2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade(0.6)}>
          <Label x={mid(D) + 10} y={(ROW1 + NODE_H + CY2) / 2 + 4} size={12.5} anchor="start" weight={700} color={C.accent}>
            ① D を指す
          </Label>
        </motion.g>
      )}
      {s === 3 && (
        <motion.g key="s3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
          <Label x={(B.x + NODE_W + D.x) / 2} y={CY1 - 10} size={12.5} weight={700} color={C.warn}>
            ✕ 外す
          </Label>
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade(0.6)}>
            <Label x={dot(B).x - 10} y={(ROW1 + NODE_H + CY2) / 2 + 4} size={12.5} anchor="end" weight={700} color={C.accent}>
              ② C を指す
            </Label>
          </motion.g>
        </motion.g>
      )}
      {s === 4 && (
        <motion.g key="s4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
          <Label x={(A.x + NODE_W + B.x) / 2} y={CY1 - 10} size={12.5} weight={700} color={C.warn}>
            ✕ 外す
          </Label>
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade(0.6)}>
            <Label x={mid(B)} y={88} size={12.5} weight={700} color={C.warn}>
              ✕ 削除
            </Label>
            <Label x={(dot(A).x + mid(C_NODE)) / 2} y={DETOUR_Y - 9} size={12.5} weight={700} color={C.accent}>
              B を飛ばして C を指す
            </Label>
          </motion.g>
        </motion.g>
      )}

      {/* 説明の欄 */}
      <rect x={8} y={322} width={704} height={86} rx={10} fill={C.bg} stroke={C.line} />
      <motion.g key={`n${s}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade()}>
        <Label x={22} y={346} size={13} anchor="start" weight={700} color={C.accent}>
          {note.action}
        </Label>
        <Label x={22} y={370} size={12} anchor="start">
          {note.note}
        </Label>
        <Label x={22} y={395} size={12.5} anchor="start" weight={700}>
          たどる順：{note.order}
        </Label>
      </motion.g>
    </Svg>
  )
}
