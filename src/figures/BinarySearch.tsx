import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 2分探索（5コマ）。整列済みの15個から 37 を探す。
 * 0 範囲 1〜15 → 1 中央8番目 41 と比較・左半分へ → 2 中央4番目 23 と比較・右半分へ
 * 3 中央6番目 37 と一致 → 4 比較3回と線形探索6回の比較、log₂n＋1
 * 各コマは「中央と比べる」→（少し遅れて）「範囲を絞る」の2段で動く。
 */

const VALUES = [5, 9, 14, 23, 30, 37, 39, 41, 46, 52, 58, 63, 71, 77, 85]
const TARGET = 37
const N = VALUES.length

type Cmp = '<' | '>' | '='
interface Probe {
  lo: number
  hi: number
  mid: number
  value: number
  cmp: Cmp
  /** 比べたあとの範囲（一致したときは同じ範囲のまま） */
  nextLo: number
  nextHi: number
}

/** 問題文の配列から、2分探索の比較を順に計算する（番号は1始まり） */
function traceBinary(): Probe[] {
  const probes: Probe[] = []
  let lo = 1
  let hi = N
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    const value = VALUES[mid - 1]
    if (value === TARGET) {
      probes.push({ lo, hi, mid, value, cmp: '=', nextLo: lo, nextHi: hi })
      break
    }
    const cmp: Cmp = TARGET < value ? '<' : '>'
    const nextLo = cmp === '<' ? lo : mid + 1
    const nextHi = cmp === '<' ? mid - 1 : hi
    probes.push({ lo, hi, mid, value, cmp, nextLo, nextHi })
    lo = nextLo
    hi = nextHi
  }
  return probes
}

const PROBES = traceBinary()
/** 線形探索（1番目から順）で見つかるまでの比較回数 */
const LINEAR = VALUES.indexOf(TARGET) + 1
const FOUND = PROBES[PROBES.length - 1].mid

// ---------------- 配置 ----------------
const CELL_W = 40
const GAP = 3
const X0 = 64
const CELL_Y = 100
const CELL_H = 50
const INDEX_Y = 168
const POINTER_Y = 176
const BRACKET_Y = 88
const RANGE_LABEL_Y = 80

const cellX = (i: number) => X0 + (i - 1) * (CELL_W + GAP)
const cellCx = (i: number) => cellX(i) + CELL_W / 2
const left = (i: number) => cellX(i)
const right = (i: number) => cellX(i) + CELL_W

const PANEL = { x: 16, y: 228, w: 688, h: 158 }

/** 範囲の上に引くかっこ（左右の端は下向き） */
const bracketPath = (lo: number, hi: number) => `M${left(lo)} ${BRACKET_Y + 9} V${BRACKET_Y} H${right(hi)} V${BRACKET_Y + 9}`

const sign = (c: Cmp) => (c === '<' ? '＜' : c === '>' ? '＞' : '＝')

/** 表の各列の x */
const COL = { no: 32, range: 96, mid: 196, value: 326, result: 400 }

export default function BinarySearch({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  /** 「範囲を絞る」動きはコマの途中で起こす（中央と比べたあと） */
  const LATER = 0.8
  const tr = (delay = 0, duration = 0.5) => (reduced ? { duration: 0 } : { duration, delay, ease: 'easeInOut' as const })

  const probe = step >= 1 && step <= PROBES.length ? PROBES[step - 1] : null
  const done = step > PROBES.length
  const count = Math.min(step, PROBES.length)

  // 絞ったあとの範囲（コマ0は全体）。最後のコマはかっこを隠すだけで範囲は動かさない
  // （戻るときに、いったん全体に広がったかっこが一瞬見えないように）
  const last = PROBES[PROBES.length - 1]
  const range = probe ? { lo: probe.nextLo, hi: probe.nextHi } : done ? { lo: last.nextLo, hi: last.nextHi } : { lo: 1, hi: N }
  const showRange = !done
  const mid = probe?.mid ?? null

  const isFoundStep = probe?.cmp === '=' || done

  // ヘッダーの説明（1行目：比べる、2行目：結果）
  let line1 = `小さい順に並んだ ${N} 個から ${TARGET} を探す`
  let line2 = `まず範囲は全体（1〜${N}番目）`
  if (probe) {
    line1 = `中央 ${probe.mid}番目の ${probe.value} と比べる：${TARGET} ${sign(probe.cmp)} ${probe.value}`
    line2 =
      probe.cmp === '='
        ? '→ 一致。見つかった！'
        : probe.cmp === '<'
          ? `→ 左半分にある。範囲を ${probe.nextLo}〜${probe.nextHi}番目に絞る`
          : `→ 右半分にある。範囲を ${probe.nextLo}〜${probe.nextHi}番目に絞る`
  } else if (done) {
    line1 = `2分探索は ${PROBES.length} 回の比較で見つかった`
    line2 = `線形探索（先頭から順に）なら ${LINEAR} 回かかる`
  }

  // 除外した部分（範囲の左右）と、その理由
  const excluded: { lo: number; hi: number; text: string }[] = []
  if (showRange && range.lo > 1) excluded.push({ lo: 1, hi: range.lo - 1, text: `✕ 対象外（${VALUES[range.lo - 2]}以下）` })
  if (showRange && range.hi < N) excluded.push({ lo: range.hi + 1, hi: N, text: `✕ 対象外（${VALUES[range.hi]}以上）` })

  return (
    <Svg w={720} h={396} title={`整列済みの15個の配列から ${TARGET} を2分探索で探し、中央の値と比べて範囲を半分ずつ絞る`}>
      {/* ---------------- ヘッダー ---------------- */}
      <rect x={16} y={10} width={156} height={48} rx={8} fill={C.panel} stroke={C.line} />
      <Label x={30} y={39} size={13} anchor="start" weight={700}>
        探す値
      </Label>
      <rect x={96} y={18} width={64} height={32} rx={6} fill={C.infoSoft} stroke={C.info} strokeWidth={2} />
      <Label x={128} y={41} size={20} weight={700}>
        {TARGET}
      </Label>

      <motion.g key={`h${step}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tr(0, 0.4)}>
        <Label x={360} y={30} size={14} weight={700}>
          {line1}
        </Label>
      </motion.g>
      <motion.g key={`h2-${step}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tr(step === 0 || done ? 0 : LATER, 0.4)}>
        <Label x={360} y={51} size={12} weight={probe?.cmp === '=' ? 700 : 400} color={probe?.cmp === '=' ? C.ok : C.fg}>
          {line2}
        </Label>
      </motion.g>

      <rect x={548} y={10} width={156} height={48} rx={8} fill={step >= 1 ? C.accentSoft : C.panel} stroke={step >= 1 ? C.accent : C.line} strokeWidth={step >= 1 ? 2 : 1} />
      <Label x={562} y={39} size={13} anchor="start" weight={700}>
        比較回数
      </Label>
      <Label x={690} y={41} size={20} anchor="end" weight={700} color={step >= 1 ? C.accent : C.fg}>
        {count} 回
      </Label>

      {/* ---------------- 探索範囲のかっこ ---------------- */}
      <motion.g initial={false} animate={{ opacity: showRange ? 1 : 0 }} transition={tr(0, 0.3)}>
        <motion.path
          initial={false}
          animate={{ d: bracketPath(range.lo, range.hi) }}
          transition={tr(LATER, 0.6)}
          fill="none"
          stroke={C.accent}
          strokeWidth={2.5}
        />
        <motion.g initial={false} animate={{ x: (left(range.lo) + right(range.hi)) / 2 }} transition={tr(LATER, 0.6)}>
          {/* 範囲の文字は、かっこが縮み終わってから新しい範囲に替える */}
          <motion.g key={`${range.lo}-${range.hi}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tr(step === 0 ? 0 : LATER + 0.4, 0.3)}>
            <Label x={0} y={RANGE_LABEL_Y} size={12} weight={700} color={C.accent}>
              探索範囲 {range.lo}〜{range.hi} 番目
            </Label>
          </motion.g>
        </motion.g>
      </motion.g>
      {excluded.map((r) => (
        // 前のコマと同じ「対象外」はそのまま残す（コマごとに消えて出直さない）
        <motion.g key={`${r.lo}-${r.hi}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tr(probe ? LATER : 0, 0.4)}>
          <Label x={(left(r.lo) + right(r.hi)) / 2} y={RANGE_LABEL_Y} size={12} color={C.muted}>
            {r.text}
          </Label>
        </motion.g>
      ))}

      {/* コマ4：線形探索の道のり（1番目から順に） */}
      {done && (
        // 範囲の文字が消えてから出す（同じ高さで重ならないように）
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tr(0.3, 0.4)}>
          <line x1={cellCx(1)} y1={BRACKET_Y + 2} x2={cellCx(LINEAR) - 8} y2={BRACKET_Y + 2} stroke={C.amber} strokeWidth={2.5} />
          <path d={`M${cellCx(LINEAR)} ${BRACKET_Y + 2} l-10 -6 v12 z`} fill={C.amber} />
          {VALUES.slice(0, LINEAR - 1).map((_, k) => (
            <circle key={k} cx={cellCx(k + 1)} cy={BRACKET_Y + 2} r={3.5} fill={C.amber} />
          ))}
          <Label x={(cellCx(1) + cellCx(LINEAR)) / 2} y={RANGE_LABEL_Y - 4} size={12} weight={700} color={C.amber}>
            線形探索なら 1番目から順に {LINEAR} 回
          </Label>
        </motion.g>
      )}

      {/* ---------------- 配列 ---------------- */}
      <Label x={16} y={CELL_Y + CELL_H / 2 + 5} size={12} anchor="start" color={C.muted}>
        値
      </Label>
      <Label x={16} y={INDEX_Y} size={12} anchor="start" color={C.muted}>
        番目
      </Label>
      {VALUES.map((v, k) => {
        const i = k + 1
        const isMid = probe !== null && i === mid
        const isFound = isFoundStep && i === FOUND
        const compared = done && PROBES.some((p) => p.mid === i)
        const dim = showRange && !isMid && (i < range.lo || i > range.hi)
        const tone = isFound ? 'ok' : isMid || compared ? 'accent' : null
        // このコマで新しく外れる要素だけ、中央と比べたあとに薄くする（前から外れていたものはすぐ薄いまま）
        const newlyOut = probe !== null && i >= probe.lo && i <= probe.hi
        return (
          <motion.g key={i} initial={false} animate={{ opacity: dim ? 0.3 : 1 }} transition={tr(newlyOut ? LATER : 0, 0.5)}>
            <motion.rect
              x={cellX(i)}
              y={CELL_Y}
              width={CELL_W}
              height={CELL_H}
              rx={6}
              fill={tone ? C[`${tone}Soft` as const] : C.panel}
              stroke={tone ? C[tone] : C.line}
              initial={false}
              animate={{ strokeWidth: tone ? 3 : 1.5 }}
              transition={tr(0, 0.3)}
            />
            <Label x={cellCx(i)} y={CELL_Y + CELL_H / 2 + 6} size={17} weight={700}>
              {v}
            </Label>
            <Label x={cellCx(i)} y={INDEX_Y} size={12} color={isMid || isFound ? C.fg : C.muted} weight={isMid || isFound ? 700 : 400}>
              {i}
            </Label>
          </motion.g>
        )
      })}

      {/* 中央を指す印 */}
      {/* 隠れるとき（最後のコマ）は今の位置のまま消す（横に滑らせない） */}
      <motion.g initial={false} animate={{ x: cellCx(mid ?? (done ? FOUND : PROBES[0].mid)), opacity: probe ? 1 : 0 }} transition={tr(0, 0.6)}>
        <path d={`M0 ${POINTER_Y} l-8 12 h16 z`} fill={probe?.cmp === '=' ? C.ok : C.accent} />
        <Label x={0} y={POINTER_Y + 30} size={12} weight={700} color={probe?.cmp === '=' ? C.ok : C.accent}>
          {probe?.cmp === '=' ? '中央（一致）' : '中央'}
        </Label>
      </motion.g>

      {/* コマ4：2分探索で比べた順 */}
      {done &&
        PROBES.map((p, k) => (
          <motion.g key={p.mid} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tr(0, 0.4)}>
            <path d={`M${cellCx(p.mid)} ${POINTER_Y} l-8 12 h16 z`} fill={p.cmp === '=' ? C.ok : C.accent} />
            <Label x={cellCx(p.mid)} y={POINTER_Y + 30} size={12} weight={700} color={p.cmp === '=' ? C.ok : C.accent}>
              {k + 1}回目{p.cmp === '=' ? '（一致）' : ''}
            </Label>
          </motion.g>
        ))}

      {/* ---------------- 下のパネル ---------------- */}
      <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={10} fill={C.bg} stroke={C.line} />
      {!done ? (
        <g>
          <Label x={COL.no} y={PANEL.y + 22} size={13} anchor="start" weight={700}>
            比較の記録
          </Label>
          <Label x={PANEL.x + PANEL.w - 14} y={PANEL.y + 22} size={11} anchor="end" color={C.muted}>
            中央の位置＝（左端＋右端）÷2（小数点以下は切り捨て）
          </Label>
          <Label x={COL.no} y={PANEL.y + 48} size={11} anchor="start" color={C.muted}>
            回
          </Label>
          <Label x={COL.range} y={PANEL.y + 48} size={11} anchor="start" color={C.muted}>
            範囲
          </Label>
          <Label x={COL.mid} y={PANEL.y + 48} size={11} anchor="start" color={C.muted}>
            中央の位置
          </Label>
          <Label x={COL.value} y={PANEL.y + 48} size={11} anchor="start" color={C.muted}>
            中央の値
          </Label>
          <Label x={COL.result} y={PANEL.y + 48} size={11} anchor="start" color={C.muted}>
            比べた結果 → 次の範囲
          </Label>
          <line x1={PANEL.x + 10} y1={PANEL.y + 56} x2={PANEL.x + PANEL.w - 10} y2={PANEL.y + 56} stroke={C.line} />

          {step === 0 && (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tr(0, 0.4)}>
              <Label x={360} y={PANEL.y + 92} size={12} color={C.muted}>
                {TARGET} と中央の値を比べ、小さければ左半分・大きければ右半分に絞る
              </Label>
              <Label x={360} y={PANEL.y + 116} size={12} color={C.muted}>
                （まだ比べていない）
              </Label>
            </motion.g>
          )}
          {PROBES.map((p, k) => {
            const visible = k < count
            const isNew = k === count - 1
            const y = PANEL.y + 80 + k * 26
            const resultText =
              p.cmp === '='
                ? `${TARGET} ＝ ${p.value} → 一致。見つかった！`
                : `${TARGET} ${sign(p.cmp)} ${p.value} → ${p.cmp === '<' ? '左' : '右'}半分 ${p.nextLo}〜${p.nextHi}番目へ`
            return (
              <motion.g key={k} initial={false} animate={{ opacity: visible ? 1 : 0 }} transition={tr(isNew ? LATER : 0, 0.4)}>
                {isNew && <rect x={PANEL.x + 8} y={y - 17} width={PANEL.w - 16} height={24} rx={5} fill={p.cmp === '=' ? C.okSoft : C.accentSoft} />}
                <Label x={COL.no} y={y} size={12} anchor="start" weight={700}>
                  {k + 1}回目
                </Label>
                <Label x={COL.range} y={y} size={12} anchor="start">
                  {p.lo}〜{p.hi}番目
                </Label>
                <Label x={COL.mid} y={y} size={12} anchor="start">
                  ({p.lo}+{p.hi})÷2＝{p.mid}番目
                </Label>
                <Label x={COL.value} y={y} size={12} anchor="start" weight={700}>
                  {p.value}
                </Label>
                <Label x={COL.result} y={y} size={12} anchor="start" weight={700} color={p.cmp === '=' ? C.ok : C.fg}>
                  {resultText}
                </Label>
              </motion.g>
            )
          })}
        </g>
      ) : (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={tr(0, 0.4)}>
          <Label x={COL.no} y={PANEL.y + 22} size={13} anchor="start" weight={700}>
            比べた回数（{TARGET} を探す）
          </Label>
          <ChipRow y={PANEL.y + 48} label="2分探索" tone="accent" values={PROBES.map((p) => p.value)} note="（中央と比べて半分ずつ）" />
          <ChipRow y={PANEL.y + 82} label="線形探索" tone="amber" values={VALUES.slice(0, LINEAR)} note="（先頭から順に）" />
          <line x1={PANEL.x + 10} y1={PANEL.y + 104} x2={PANEL.x + PANEL.w - 10} y2={PANEL.y + 104} stroke={C.line} />
          <Label x={COL.no} y={PANEL.y + 126} size={13} anchor="start" weight={700}>
            要素数 n のとき、2分探索の比較は最大でも 約 log₂n＋1 回
          </Label>
          <Label x={COL.no} y={PANEL.y + 147} size={12} anchor="start" color={C.muted}>
            例：n＝15 なら最大 4 回、n＝1,000 でも最大 10 回（線形探索は最大 n 回）
          </Label>
        </motion.g>
      )}
    </Svg>
  )
}

/** コマ4の「比べた値」の並び（チップ＋矢印＋回数） */
function ChipRow({ y, label, tone, values, note }: { y: number; label: string; tone: 'accent' | 'amber'; values: number[]; note: string }) {
  const CHIP_W = 36
  const STEP = 62
  const X = 120
  const lastX = X + (values.length - 1) * STEP
  return (
    <g>
      <Label x={COL.no} y={y + 5} size={13} anchor="start" weight={700} color={C[tone]}>
        {label}
      </Label>
      {values.map((v, k) => {
        const x = X + k * STEP
        const hit = v === TARGET
        return (
          <g key={k}>
            <rect x={x} y={y - 12} width={CHIP_W} height={24} rx={5} fill={hit ? C.okSoft : C[`${tone}Soft` as const]} stroke={hit ? C.ok : C[tone]} strokeWidth={hit ? 2.5 : 1.5} />
            <Label x={x + CHIP_W / 2} y={y + 5} size={13} weight={700}>
              {v}
            </Label>
            {k < values.length - 1 && (
              <Label x={x + CHIP_W + (STEP - CHIP_W) / 2} y={y + 5} size={12} color={C.muted}>
                →
              </Label>
            )}
          </g>
        )
      })}
      <Label x={lastX + CHIP_W + 14} y={y + 5} size={14} anchor="start" weight={700}>
        {values.length} 回
      </Label>
      <Label x={lastX + CHIP_W + 50} y={y + 5} size={12} anchor="start" color={C.muted}>
        {note}
      </Label>
    </g>
  )
}
