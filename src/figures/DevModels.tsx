import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 開発モデル（4コマ）。
 * 0 ウォーターフォール：要件定義→設計→製造→テストと、工程を順に1回ずつ進める
 * 1 前の工程に戻ることは想定せず、完成品は最後にまとめて渡す
 * 2 アジャイル：短い期間（イテレーション）で計画・開発・テストを繰り返す
 * 3 毎回動くソフトウェアを作って利用者の意見を取り入れ、変化に素早く対応する
 * 上段に階段状のウォーターフォール、下段にアジャイルの小さなサイクル（イテレーション1・2・3、各回でリリース）
 */

// ---------------- 上段：ウォーターフォール ----------------
const STAGES = [
  { name: '要件定義', sub: '何を作るか決める' },
  { name: '設計', sub: '作り方を決める' },
  { name: '製造', sub: 'プログラムを作る' },
  { name: 'テスト', sub: '動作を確かめる' },
  { name: '運用', sub: '使い始める' },
]
// 広い画面では図の高さが画面の高さで決まるので、縦を詰めて（段の間隔を箱の高さより少し狭く）
// 横幅いっぱいに近い大きさで描けるようにする。段どうしは横に 12 離れているので重ならない
const SW = 112
const SH = 38
const SX0 = 20
const SY0 = 32
const SDX = 124
const SDY = 34
const sx = (i: number) => SX0 + i * SDX
const sy = (i: number) => SY0 + i * SDY
/** 階段の矢印が出る高さ（箱の上から）。下りる区間が矢じりより長くなるよう、箱の中ほどより少し上から出す */
const STAIR_OUT = 13

/** 工程 i の右端から、次の工程の上端へ下りる矢印 */
const stairD = (i: number) => `M${sx(i) + SW} ${sy(i) + STAIR_OUT} H${sx(i + 1) + 22} V${sy(i + 1)}`

/** 「戻る」矢印：製造の左端から設計の下端へ */
const BACK = { from: { x: sx(2), y: sy(2) + SH / 2 }, ctrl: { x: sx(1) + SW / 2, y: sy(2) + 32 }, to: { x: sx(1) + SW / 2, y: sy(1) + SH + 2 } }
/** 「前の工程に戻ることは想定しない」の位置（✕ の下、製造の箱より下） */
const BACK_NOTE = { x: 190, y: sy(3) + 22 }
/** ✕ の位置：矢じりと重ならないよう、曲線の始点寄り（t=0.38）に置く */
const BACK_T = 0.38
const BACK_MID = {
  x: (1 - BACK_T) ** 2 * BACK.from.x + 2 * BACK_T * (1 - BACK_T) * BACK.ctrl.x + BACK_T ** 2 * BACK.to.x,
  y: (1 - BACK_T) ** 2 * BACK.from.y + 2 * BACK_T * (1 - BACK_T) * BACK.ctrl.y + BACK_T ** 2 * BACK.to.y,
}

/** 完成品（テストの後、運用の上） */
const PRODUCT = { cx: sx(4) + 90, y: sy(3) - 26, w: 72, h: 26 }

// ---------------- 下段：アジャイル ----------------
const DIVIDER_Y = sy(4) + SH + 12
const AG_TITLE_Y = DIVIDER_Y + 22
const IT_LABEL_Y = AG_TITLE_Y + 24
const CX = [120, 360, 600]
const CY = IT_LABEL_Y + 70
const R = 46
const PILL_W = 50
const PILL_H = 22
const NODES = [
  { name: '計画', deg: -90 },
  { name: '開発', deg: 30 },
  { name: 'テスト', deg: 150 },
]
/** 円の上の矢印（度。時計回り）。札と重ならない範囲だけを描く */
const ARCS: [number, number][] = [
  [-50, 10],
  [56, 124],
  [170, 230],
]
const REL_Y = CY + R + 23
const REL_W = 150
const REL_H = 42
const FB_W = 40
const FB_H = 15
const USER_Y = REL_Y + REL_H + 18
const USER_H = 26
const H = USER_Y + USER_H + 8

const pt = (cx: number, deg: number) => {
  const r = (deg * Math.PI) / 180
  return { x: cx + R * Math.cos(r), y: CY + R * Math.sin(r) }
}
const arcD = (cx: number, a: number, b: number) => {
  const p = pt(cx, a)
  const q = pt(cx, b)
  return `M${p.x.toFixed(1)} ${p.y.toFixed(1)} A${R} ${R} 0 0 1 ${q.x.toFixed(1)} ${q.y.toFixed(1)}`
}

function Stage({ i, step, k }: { i: number; step: number; k: number }) {
  const s = STAGES[i]
  const x = sx(i)
  const y = sy(i)
  const on = step <= 1
  const intro = step === 0
  return (
    <g>
      <rect x={x} y={y} width={SW} height={SH} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <circle cx={x + 12} cy={y + 12} r={8} fill={C.muted} />
      {on && (
        <motion.g
          key={intro ? 'intro' : 'on'}
          initial={intro ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 * k, delay: intro ? i * 0.45 * k : 0 }}
        >
          <rect x={x} y={y} width={SW} height={SH} rx={8} fill={C.accentSoft} stroke={C.accent} strokeWidth={2.5} />
          <circle cx={x + 12} cy={y + 12} r={8} fill={C.accent} />
        </motion.g>
      )}
      <Label x={x + 12} y={y + 16} size={11} weight={700} color={C.bg}>
        {i + 1}
      </Label>
      <Label x={x + SW / 2} y={y + 16.5} size={14} weight={700}>
        {s.name}
      </Label>
      <Label x={x + SW / 2} y={y + 32} size={11} color={on ? C.fg : C.muted}>
        {s.sub}
      </Label>
    </g>
  )
}

function StairArrow({ i, step, k }: { i: number; step: number; k: number }) {
  const on = step <= 1
  const intro = step === 0
  return (
    <g>
      <path d={stairD(i)} fill="none" stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
      {on && (
        <motion.path
          key={intro ? 'intro' : 'on'}
          initial={intro ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 * k, delay: intro ? (i * 0.45 + 0.3) * k : 0 }}
          d={stairD(i)}
          fill="none"
          stroke={C.accent}
          strokeWidth={2.5}
          markerEnd="url(#arrow-accent)"
        />
      )}
    </g>
  )
}

function Cycle({ j, step, k }: { j: number; step: number; k: number }) {
  const cx = CX[j]
  const on = step >= 2
  const intro = step === 2
  return (
    <g>
      <Label x={cx} y={IT_LABEL_Y} size={13} weight={700}>
        イテレーション{j + 1}
      </Label>
      {ARCS.map(([a, b]) => (
        <path key={a} d={arcD(cx, a, b)} fill="none" stroke={C.line} strokeWidth={1.6} markerEnd="url(#arrow)" />
      ))}
      {NODES.map((n) => {
        const p = pt(cx, n.deg)
        return <rect key={n.name} x={p.x - PILL_W / 2} y={p.y - PILL_H / 2} width={PILL_W} height={PILL_H} rx={11} fill={C.panel} stroke={C.line} strokeWidth={1.4} />
      })}
      {on && (
        <motion.g
          key={intro ? 'intro' : 'on'}
          initial={intro ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 * k, delay: intro ? j * 0.6 * k : 0 }}
        >
          {ARCS.map(([a, b]) => (
            <path key={a} d={arcD(cx, a, b)} fill="none" stroke={C.accent} strokeWidth={2} markerEnd="url(#arrow-accent)" />
          ))}
          {NODES.map((n) => {
            const p = pt(cx, n.deg)
            return <rect key={n.name} x={p.x - PILL_W / 2} y={p.y - PILL_H / 2} width={PILL_W} height={PILL_H} rx={11} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
          })}
        </motion.g>
      )}
      {NODES.map((n) => {
        const p = pt(cx, n.deg)
        return (
          <Label key={n.name} x={p.x} y={p.y + 4.5} size={12} weight={700}>
            {n.name}
          </Label>
        )
      })}
      <Label x={cx} y={CY - 2} size={11} color={C.muted}>
        例：2週間
      </Label>
    </g>
  )
}

/** 各回のリリース（動くソフト。機能が少しずつ増える）と、利用者へ渡す矢印 */
function Release({ j, k }: { j: number; k: number }) {
  const cx = CX[j]
  const n = j + 1
  const total = n * FB_W + (n - 1) * 4
  const fx = cx - total / 2
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: j * 0.5 * k }}>
      <line x1={cx} y1={CY + R + 5} x2={cx} y2={REL_Y - 2} stroke={C.ok} strokeWidth={2} markerEnd="url(#arrow-ok)" />
      <rect x={cx - REL_W / 2} y={REL_Y} width={REL_W} height={REL_H} rx={8} fill={C.okSoft} stroke={C.ok} strokeWidth={2} />
      <Label x={cx} y={REL_Y + 15.5} size={12} weight={700}>
        リリース{n}：動くソフト
      </Label>
      {Array.from({ length: n }, (_, b) => (
        <g key={b}>
          <rect x={fx + b * (FB_W + 4)} y={REL_Y + 21} width={FB_W} height={FB_H} rx={3} fill={C.bg} stroke={C.ok} strokeWidth={1.4} />
          <Label x={fx + b * (FB_W + 4) + FB_W / 2} y={REL_Y + 32.5} size={11}>
            機能{'ABC'[b]}
          </Label>
        </g>
      ))}
      <line x1={cx} y1={REL_Y + REL_H} x2={cx} y2={USER_Y - 2} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
      <Label x={cx + 8} y={USER_Y - 6} size={11} anchor="start" color={C.muted}>
        使う
      </Label>
    </motion.g>
  )
}

export default function DevModels({ step }: FigureProps) {
  // 動きを減らす設定では、時間差の演出をやめてすぐに描く
  const k = useReducedMotionConfig() ? 0 : 1
  const wfFocus = step <= 1
  return (
    <Svg w={720} h={H} title="ウォーターフォールモデル（工程を順に1回ずつ進める）とアジャイル開発（短い期間で計画・開発・テストを繰り返す）を比べる図">
      {/* ---------- 上段：ウォーターフォール ---------- */}
      <motion.g initial={false} animate={{ opacity: wfFocus ? 1 : 0.45 }} transition={{ duration: 0.35 * k }}>
        <Label x={20} y={22} size={15} weight={700} anchor="start">
          ウォーターフォールモデル
        </Label>
        <Label x={212} y={22} size={12} anchor="start" color={C.muted}>
          滝の水のように、上の工程から下へ順に進む
        </Label>

        {STAGES.slice(0, -1).map((_, i) => (
          <StairArrow key={i} i={i} step={step} k={k} />
        ))}
        {STAGES.map((_, i) => (
          <Stage key={i} i={i} step={step} k={k} />
        ))}

        {step === 0 && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 2 * k }}>
            <Label x={704} y={78} size={12} weight={700} anchor="end" color={C.accent}>
              各工程は1回ずつ。前の工程が終わってから次へ
            </Label>
          </motion.g>
        )}

        {/* 戻らない・完成品は最後に */}
        {step >= 1 && (
          <motion.g key="wf-end" initial={step === 1 ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
            <path
              d={`M${BACK.from.x} ${BACK.from.y} Q${BACK.ctrl.x} ${BACK.ctrl.y} ${BACK.to.x} ${BACK.to.y}`}
              fill="none"
              stroke={C.warn}
              strokeWidth={2.2}
              strokeDasharray="6 4"
              markerEnd="url(#arrow-warn)"
            />
            <circle cx={BACK_MID.x} cy={BACK_MID.y} r={10} fill={C.warn} />
            <Label x={BACK_MID.x} y={BACK_MID.y + 4.5} size={12} weight={700} color={C.bg}>
              ✕
            </Label>
            <Label x={BACK_NOTE.x} y={BACK_NOTE.y} size={12} weight={700} color={C.warn}>
              前の工程に戻ることは想定しない
            </Label>

            <rect x={PRODUCT.cx - PRODUCT.w / 2} y={PRODUCT.y} width={PRODUCT.w} height={PRODUCT.h} rx={5} fill={C.ok} />
            <Label x={PRODUCT.cx} y={PRODUCT.y + 17.5} size={12} weight={700} color={C.bg}>
              完成品
            </Label>
            <Label x={PRODUCT.cx} y={PRODUCT.y + PRODUCT.h + 20} size={12} weight={700}>
              最後にまとめて渡す
            </Label>
          </motion.g>
        )}
      </motion.g>

      <line x1={12} y1={DIVIDER_Y} x2={708} y2={DIVIDER_Y} stroke={C.line} strokeDasharray="5 5" />

      {/* ---------- 下段：アジャイル ---------- */}
      <motion.g initial={false} animate={{ opacity: step >= 2 ? 1 : 0.3 }} transition={{ duration: 0.35 * k }}>
        <Label x={20} y={AG_TITLE_Y} size={15} weight={700} anchor="start">
          アジャイル開発
        </Label>
        <Label x={138} y={AG_TITLE_Y} size={12} anchor="start" color={C.muted}>
          短い期間で小さく作り、何度も繰り返す
        </Label>
        {step === 2 && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 1.4 * k }}>
            <Label x={704} y={AG_TITLE_Y} size={12} weight={700} anchor="end" color={C.accent}>
              1回の期間（イテレーション）は1〜4週間ほど
            </Label>
          </motion.g>
        )}
        {step === 3 && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 1.4 * k }}>
            <Label x={704} y={AG_TITLE_Y} size={12} weight={700} anchor="end" color={C.accent}>
              変化（仕様の変更）にも次の回ですぐ対応
            </Label>
          </motion.g>
        )}

        {/* 次の回へ（イテレーションのつながり） */}
        {CX.map((cx, j) => {
          const last = j === CX.length - 1
          const x2 = last ? 708 : CX[j + 1] - 54
          const on = step >= 2
          return (
            <g key={cx}>
              <line x1={cx + 54} y1={CY} x2={x2} y2={CY} stroke={on ? C.accent : C.line} strokeWidth={on ? 2.2 : 1.8} markerEnd={on ? 'url(#arrow-accent)' : 'url(#arrow)'} />
              <Label x={(cx + 54 + x2) / 2} y={CY - 9} size={11.5} weight={step === 3 && !last ? 700 : 400} color={step === 3 && !last ? C.accent : C.muted}>
                {last ? '続く' : step === 3 ? '意見を反映' : '次の回へ'}
              </Label>
            </g>
          )
        })}

        {CX.map((_, j) => (
          <Cycle key={j} j={j} step={step} k={k} />
        ))}

        {step === 3 && (
          <g>
            {CX.map((_, j) => (
              <Release key={j} j={j} k={k} />
            ))}
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.3 * k }}>
              <rect x={20} y={USER_Y} width={680} height={USER_H} rx={USER_H / 2} fill={C.infoSoft} stroke={C.info} strokeWidth={1.8} />
              <Label x={36} y={USER_Y + 17.5} size={12} weight={700} anchor="start">
                利用者：毎回、動くソフトを使ってみて意見を出す
              </Label>
            </motion.g>
            {CX.slice(0, -1).map((cx, j) => (
              <motion.g key={cx} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: (j * 0.5 + 0.8) * k }}>
                <line x1={cx + 120} y1={USER_Y - 1} x2={cx + 120} y2={CY + 5} stroke={C.info} strokeWidth={2.2} markerEnd="url(#arrow-info)" />
                <Label x={cx + 127} y={REL_Y + 26} size={12} weight={700} anchor="start" color={C.info}>
                  意見
                </Label>
              </motion.g>
            ))}
          </g>
        )}
      </motion.g>
    </Svg>
  )
}
