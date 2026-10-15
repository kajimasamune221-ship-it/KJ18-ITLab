import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Line, Svg, type FigureProps } from './kit'

/**
 * 機械学習（教師あり学習）の流れ（5コマ）。
 * 0 入力（画像）と正解ラベル（ねこ／いぬ）の組を大量に用意する
 * 1 モデルに入力し、予測（いぬ 70%）と正解（ねこ）を比べて誤差（0.7）を求める
 * 2 誤差が小さくなるようにパラメータ（w1〜w3）を少しずつ調整する（学習）→ 予測が正解に近づく
 * 3 学習済みモデルに正解のない新しい入力を与えて予測させる（推論）
 * 4 学習データに合わせすぎると検証データの正答率が下がる（過学習）。正答率のグラフで示す
 *
 * 上の段：データ → モデル → 予測と正解の比較（学習中は誤差で調整するループ）
 * 下の段：そのコマのくわしい説明（1組のデータ・誤差の計算・誤差の減り方・学習と推論の違い・過学習のグラフ）
 */
type Kind = 'cat' | 'dog'

const NAME: Record<Kind, string> = { cat: 'ねこ', dog: 'いぬ' }

/** 学習データのカード（2列×2段）。2段目は最後のコマで検証データになる */
const CARD_W = 100
const CARD_H = 70
const CARDS: { x: number; y: number; kind: Kind }[] = [
  { x: 14, y: 30, kind: 'cat' },
  { x: 124, y: 30, kind: 'dog' },
  { x: 14, y: 124, kind: 'dog' },
  { x: 124, y: 124, kind: 'cat' },
]
/** 推論で与える新しい入力 */
const NEW = { x: 30, y: 69, w: 170, h: 110 }

const MODEL = { x: 286, y: 56, w: 168, h: 136 }
const MODEL_CX = MODEL.x + MODEL.w / 2
const MODEL_CY = MODEL.y + MODEL.h / 2

const OUT_X = 506
const OUT_W = 204
const OUT_CX = OUT_X + OUT_W / 2
const PRED = { y: 40, h: 58 }
const ANS = { y: 110, h: 40 }
const RES = { y: 160, h: 50 }

/** パラメータのつまみ（0〜1）。調整の前と後 */
const KNOBS_BEFORE = [0.2, 0.75, 0.4]
const KNOBS_AFTER = [0.62, 0.32, 0.7]
const TRACK_X1 = MODEL.x + 44
const TRACK_X2 = MODEL.x + MODEL.w - 16

/** 下の段の枠 */
const PANEL = { x: 10, y: 272, w: 700, h: 160 }

/** 誤差の減り方（コマ2） */
const ERRORS = [
  { label: '1回目', value: 0.7 },
  { label: '2回目', value: 0.4 },
  { label: '3回目', value: 0.2 },
  { label: 'くり返し後', value: 0.1 },
]

/** 正答率のグラフ（コマ4）。学習の進み具合 0〜1 ごとの正答率（%） */
const TRAIN_ACC = [55, 68, 77, 84, 89, 92, 95, 97, 98, 99, 99]
const VALID_ACC = [54, 66, 74, 79, 81, 80, 78, 76, 73, 71, 70]
const PEAK = 4
const G = { x0: 90, x1: 500, top: 300, bottom: 400 }
const gx = (i: number) => G.x0 + (i / (TRAIN_ACC.length - 1)) * (G.x1 - G.x0)
const gy = (acc: number) => G.bottom - (acc - 50) * ((G.bottom - G.top) / 50)
const pathOf = (acc: number[]) => acc.map((a, i) => `${i === 0 ? 'M' : 'L'}${gx(i).toFixed(1)} ${gy(a).toFixed(1)}`).join(' ')

/** フェードで出す（key を変えると出し直す） */
function Fade({ children }: { children: ReactNode }) {
  const reduced = useReducedMotionConfig() ?? false
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : 0.4 }}>
      {children}
    </motion.g>
  )
}

/** ねこ・いぬの簡単な顔（中心 x,y、倍率 s） */
function Animal({ kind, x, y, s = 1 }: { kind: Kind; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={C.fg} strokeWidth={1.4} strokeLinejoin="round">
      {kind === 'cat' && (
        <>
          <path d="M-11 -3 L-9 -15 L-2 -9 Z" fill={C.bg} />
          <path d="M11 -3 L9 -15 L2 -9 Z" fill={C.bg} />
        </>
      )}
      <circle cx={0} cy={2} r={12} fill={C.bg} />
      {kind === 'dog' && (
        <>
          <ellipse cx={-12} cy={4} rx={4.5} ry={9} fill={C.muted} />
          <ellipse cx={12} cy={4} rx={4.5} ry={9} fill={C.muted} />
        </>
      )}
      <circle cx={-4.5} cy={0} r={1.6} fill={C.fg} stroke="none" />
      <circle cx={4.5} cy={0} r={1.6} fill={C.fg} stroke="none" />
      {kind === 'cat' ? (
        <>
          <path d="M-2 5 L2 5 L0 7.5 Z" fill={C.fg} />
          <path d="M-6 7 L-17 5 M-6 9 L-17 10 M6 7 L17 5 M6 9 L17 10" fill="none" strokeWidth={1} />
        </>
      ) : (
        <>
          <ellipse cx={0} cy={6} rx={3.2} ry={2.2} fill={C.fg} stroke="none" />
          <path d="M-3 10 Q0 12.5 3 10" fill="none" strokeWidth={1.2} />
        </>
      )}
    </g>
  )
}

/** 学習データ1組（画像＋正解ラベル） */
function Card({ x, y, kind, highlight }: { x: number; y: number; kind: Kind; highlight: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={CARD_W} height={CARD_H} rx={6} fill={C.bg} stroke={highlight ? C.accent : C.line} strokeWidth={highlight ? 3 : 1.5} />
      <rect x={x + 8} y={y + 6} width={CARD_W - 16} height={40} rx={4} fill={C.panel} />
      <Animal kind={kind} x={x + CARD_W / 2} y={y + 26} />
      <rect x={x + 14} y={y + 50} width={CARD_W - 28} height={16} rx={8} fill={C.amberSoft} stroke={C.amber} />
      <Label x={x + CARD_W / 2} y={y + 62} size={11} weight={700}>
        正解：{NAME[kind]}
      </Label>
    </g>
  )
}

/** 右の列の箱 */
function OutBox({ y, h, tone, active, dim = false, children }: { y: number; h: number; tone: 'accent' | 'info' | 'warn' | 'ok' | 'amber'; active: boolean; dim?: boolean; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: dim ? 0.6 : 1 }} transition={{ duration: 0.3 }}>
      <rect x={OUT_X} y={y} width={OUT_W} height={h} rx={8} fill={active ? C[`${tone}Soft` as const] : C.panel} stroke={active ? C[tone] : C.line} strokeWidth={active ? 2.5 : 1.5} />
      {children}
    </motion.g>
  )
}

/** 上の段：データの列 */
function DataColumn({ step }: { step: number }) {
  if (step === 3) {
    return (
      <Fade key="new">
        <Label x={14} y={20} size={12} anchor="start" weight={700}>
          新しい入力（正解ラベルなし）
        </Label>
        <rect x={NEW.x} y={NEW.y} width={NEW.w} height={NEW.h} rx={8} fill={C.bg} stroke={C.info} strokeWidth={3} />
        <rect x={NEW.x + 10} y={NEW.y + 8} width={NEW.w - 20} height={64} rx={4} fill={C.panel} />
        <Animal kind="cat" x={NEW.x + NEW.w / 2} y={NEW.y + 40} s={1.6} />
        <rect x={NEW.x + 20} y={NEW.y + 80} width={NEW.w - 40} height={20} rx={10} fill={C.panel} stroke={C.line} strokeDasharray="4 3" />
        <Label x={NEW.x + NEW.w / 2} y={NEW.y + 94} size={11.5} weight={700} color={C.muted}>
          正解：？（わからない）
        </Label>
        <Label x={14} y={214} size={11} anchor="start" color={C.muted}>
          初めて見る画像を判定させる
        </Label>
      </Fade>
    )
  }
  return (
    <Fade key="train">
      <Label x={14} y={20} size={12} anchor="start" weight={700}>
        {step === 4 ? '学習データ（学習に使う）' : '学習データ（入力＋正解ラベル）'}
      </Label>
      {step === 4 && (
        <Label x={14} y={116} size={12} anchor="start" weight={700} color={C.warn}>
          検証データ（学習に使わない）
        </Label>
      )}
      {CARDS.map((c, i) => (
        <Card key={i} x={c.x} y={c.y} kind={c.kind} highlight={(step === 1 || step === 2) && i === 0} />
      ))}
      <Label x={14} y={214} size={11} anchor="start" color={C.muted}>
        {step === 4 ? '検証データで正答率を確かめる（下のグラフ）' : '…このような組を数千〜数万個'}
      </Label>
    </Fade>
  )
}

/** 上の段：モデル（パラメータのつまみ付き） */
function Model({ step }: { step: number }) {
  const reduced = useReducedMotionConfig() ?? false
  const knobs = step >= 2 ? KNOBS_AFTER : KNOBS_BEFORE
  const active = step >= 1
  const tone = step === 3 ? C.info : step === 4 ? C.warn : C.accent
  const title = step === 3 ? '学習済みモデル' : 'モデル'
  const sub = step === 3 ? 'パラメータは固定' : step === 4 ? '学習データに合わせすぎ' : 'パラメータ（重み）'
  return (
    <motion.g initial={false} animate={{ opacity: step === 0 ? 0.6 : 1 }} transition={{ duration: 0.3 }}>
      <rect x={MODEL.x} y={MODEL.y} width={MODEL.w} height={MODEL.h} rx={10} fill={C.panel} stroke={active ? tone : C.line} strokeWidth={active ? 3 : 1.5} />
      <Label x={MODEL_CX} y={MODEL.y + 24} size={14} weight={700}>
        {title}
      </Label>
      <Label x={MODEL_CX} y={MODEL.y + 42} size={11} color={step === 4 ? C.warn : C.muted} weight={step === 4 ? 700 : 400}>
        {sub}
      </Label>
      {knobs.map((k, i) => {
        const y = MODEL.y + 66 + i * 24
        return (
          <g key={i}>
            <Label x={MODEL.x + 16} y={y + 4} size={11} anchor="start" mono>
              w{i + 1}
            </Label>
            <line x1={TRACK_X1} y1={y} x2={TRACK_X2} y2={y} stroke={C.line} strokeWidth={3} strokeLinecap="round" />
            <motion.circle
              cy={y}
              r={6.5}
              initial={false}
              animate={{ cx: TRACK_X1 + k * (TRACK_X2 - TRACK_X1) }}
              transition={reduced ? { duration: 0 } : { duration: 0.8, ease: 'easeInOut' }}
              fill={step === 2 ? C.accent : C.bg}
              stroke={step === 2 ? C.accent : C.fg}
              strokeWidth={1.5}
            />
          </g>
        )
      })}
    </motion.g>
  )
}

/** 上の段：予測・正解・比較の列 */
function OutColumn({ step }: { step: number }) {
  if (step === 4) {
    return (
      <Fade key="acc">
        <OutBox y={PRED.y} h={PRED.h} tone="ok" active>
          <Label x={OUT_CX} y={PRED.y + 18} size={11} color={C.muted}>
            学習データでの正答率
          </Label>
          <Label x={OUT_CX} y={PRED.y + 44} size={15} weight={700} color={C.ok}>
            99%（ほぼ満点）
          </Label>
        </OutBox>
        <OutBox y={ANS.y} h={ANS.h} tone="warn" active>
          <Label x={OUT_CX} y={ANS.y + 25} size={13} weight={700} color={C.warn}>
            検証データでの正答率 70%
          </Label>
        </OutBox>
        <OutBox y={RES.y} h={RES.h} tone="warn" active>
          <Label x={OUT_CX} y={RES.y + 18} size={11} color={C.muted}>
            新しいデータで外れる
          </Label>
          <Label x={OUT_CX} y={RES.y + 39} size={13} weight={700} color={C.warn}>
            ✕ 過学習（合わせすぎ）
          </Label>
        </OutBox>
      </Fade>
    )
  }
  const pred = step === 1 ? 'いぬ（70%）' : step === 2 ? 'ねこ（90%）' : step === 3 ? 'ねこ（95%）' : '（まだ予測していない）'
  return (
    <Fade key="pred">
      <OutBox y={PRED.y} h={PRED.h} tone="info" active={step >= 1} dim={step === 0}>
        <Label x={OUT_CX} y={PRED.y + 18} size={11} color={C.muted}>
          モデルの予測
        </Label>
        <Label x={OUT_CX} y={PRED.y + 44} size={step === 0 ? 12 : 15} weight={700} color={step === 0 ? C.muted : C.info}>
          {pred}
        </Label>
      </OutBox>
      <OutBox y={ANS.y} h={ANS.h} tone="amber" active={step === 1 || step === 2} dim={step === 0 || step === 3}>
        <Label x={OUT_CX} y={ANS.y + 25} size={13} weight={700} color={step === 3 ? C.muted : C.fg}>
          {step === 3 ? '正解ラベル：なし' : '正解ラベル：ねこ'}
        </Label>
      </OutBox>
      <OutBox y={RES.y} h={RES.h} tone={step === 1 ? 'warn' : step === 2 ? 'ok' : 'info'} active={step >= 1} dim={step === 0}>
        <Label x={OUT_CX} y={RES.y + 18} size={11} color={C.muted}>
          {step === 3 ? '推論の結果' : '予測と正解を比べる'}
        </Label>
        <Label x={OUT_CX} y={RES.y + 39} size={13} weight={700} color={step === 1 ? C.warn : step === 2 ? C.ok : step === 3 ? C.info : C.muted}>
          {step === 1 ? '✕ 不一致 → 誤差 0.7（大）' : step === 2 ? '○ 一致 → 誤差 0.1（小）' : step === 3 ? '「ねこ」と判定する' : '（予測のあとで比べる）'}
        </Label>
      </OutBox>
    </Fade>
  )
}

/** 下の段：コマ0 学習データ1組 */
function PanelPair() {
  return (
    <Fade key="p0">
      <Label x={30} y={296} size={12.5} anchor="start" weight={700}>
        教師あり学習：入力（問題）と正解ラベル（答え）をセットにして学ばせる
      </Label>
      <rect x={40} y={316} width={110} height={80} rx={6} fill={C.bg} stroke={C.line} />
      <Animal kind="cat" x={95} y={346} s={1.4} />
      <Label x={95} y={388} size={11}>
        入力（画像）
      </Label>
      <Label x={180} y={364} size={20} weight={700}>
        ＋
      </Label>
      <rect x={210} y={338} width={140} height={34} rx={17} fill={C.amberSoft} stroke={C.amber} strokeWidth={2} />
      <Label x={280} y={360} size={12.5} weight={700}>
        正解ラベル「ねこ」
      </Label>
      <Label x={380} y={364} size={20} weight={700}>
        ＝
      </Label>
      <rect x={410} y={326} width={150} height={58} rx={8} fill={C.bg} stroke={C.accent} strokeWidth={2} />
      <Label x={485} y={351} size={13} weight={700}>
        学習データ 1組
      </Label>
      <Label x={485} y={371} size={11} color={C.muted}>
        （教師データ）
      </Label>
      <Label x={635} y={351} size={13} weight={700} color={C.accent}>
        × 大量に
      </Label>
      <Label x={635} y={371} size={11} color={C.muted}>
        用意する
      </Label>
      <Label x={30} y={420} size={11} anchor="start" color={C.muted}>
        正解ラベルを付ける作業をアノテーションという。データが多く、偏りが少ないほど精度が上がりやすい
      </Label>
    </Fade>
  )
}

/** 下の段：コマ1 誤差の求め方 */
function PanelError() {
  const BX = 120
  const BW = 300
  return (
    <Fade key="p1">
      <Label x={30} y={296} size={12.5} anchor="start" weight={700}>
        誤差＝予測と正解のずれ（この画像の場合）
      </Label>
      <Label x={BX - 10} y={334} size={12} anchor="end" weight={700}>
        予測
      </Label>
      <rect x={BX} y={314} width={BW * 0.3} height={28} fill={C.infoSoft} stroke={C.info} />
      <Label x={BX + BW * 0.15} y={333} size={11.5} weight={700}>
        ねこ 30%
      </Label>
      <rect x={BX + BW * 0.3} y={314} width={BW * 0.7} height={28} fill={C.bg} stroke={C.line} />
      <Label x={BX + BW * 0.65} y={333} size={11.5}>
        いぬ 70%
      </Label>
      <Label x={BX - 10} y={376} size={12} anchor="end" weight={700}>
        正解
      </Label>
      <rect x={BX} y={356} width={BW} height={28} fill={C.amberSoft} stroke={C.amber} />
      <Label x={BX + BW / 2} y={375} size={11.5} weight={700}>
        ねこ 100%
      </Label>
      <Label x={452} y={330} size={12} anchor="start">
        「ねこ」の確率のずれ
      </Label>
      <Label x={452} y={354} size={13} anchor="start" mono>
        1.0 − 0.3 ＝ 0.7
      </Label>
      <Label x={452} y={380} size={13} anchor="start" weight={700} color={C.warn}>
        ✕ 誤差 0.7 → 大きい
      </Label>
      <Label x={30} y={420} size={11} anchor="start" color={C.muted}>
        実際には大量の組で誤差を計算し、その合計や平均（損失）を小さくすることをめざす
      </Label>
    </Fade>
  )
}

/** 下の段：コマ2 誤差の減り方 */
function PanelLearn() {
  const reduced = useReducedMotionConfig() ?? false
  const BX = 120
  const SCALE = 400
  return (
    <Fade key="p2">
      <Label x={30} y={296} size={12.5} anchor="start" weight={700}>
        調整をくり返すほど誤差が小さくなる（これが「学習」）
      </Label>
      {ERRORS.map((e, i) => {
        const y = 308 + i * 28
        return (
          <g key={e.label}>
            <Label x={BX - 10} y={y + 15} size={11.5} anchor="end">
              {e.label}
            </Label>
            <motion.rect
              x={BX}
              y={y}
              height={20}
              rx={3}
              fill={i === ERRORS.length - 1 ? C.okSoft : C.warnSoft}
              stroke={i === ERRORS.length - 1 ? C.ok : C.warn}
              initial={{ width: 0 }}
              animate={{ width: e.value * SCALE }}
              transition={reduced ? { duration: 0 } : { duration: 0.6, delay: i * 0.25 }}
            />
            <Label x={BX + e.value * SCALE + 8} y={y + 15} size={11.5} anchor="start" weight={700} color={i === ERRORS.length - 1 ? C.ok : C.warn}>
              誤差 {e.value.toFixed(1)}
            </Label>
          </g>
        )
      })}
      <Label x={490} y={334} size={12} anchor="start">
        毎回、誤差が減る向きに
      </Label>
      <Label x={490} y={354} size={12} anchor="start">
        パラメータを少しだけ動かす
      </Label>
      <Label x={490} y={382} size={12} anchor="start" weight={700} color={C.accent}>
        → 予測が正解に近づく
      </Label>
    </Fade>
  )
}

/** 下の段：コマ3 学習と推論の違い */
function PanelInfer() {
  const COL = [30, 150, 420, 700]
  const rows = [
    ['使うデータ', '正解ラベル付きのデータ', '正解のない新しいデータ'],
    ['パラメータ', '少しずつ調整する', '固定（変えない）'],
    ['目的', '予測のしかたを身につける', '実際に予測・判断する'],
  ]
  return (
    <Fade key="p3">
      <Label x={30} y={294} size={12.5} anchor="start" weight={700}>
        学習（訓練）と推論のちがい
      </Label>
      <rect x={COL[2]} y={304} width={COL[3] - COL[2]} height={112} rx={6} fill={C.infoSoft} stroke={C.info} />
      <Label x={(COL[1] + COL[2]) / 2} y={322} size={12} weight={700}>
        学習（訓練）
      </Label>
      <Label x={(COL[2] + COL[3]) / 2} y={322} size={12} weight={700} color={C.info}>
        推論
      </Label>
      <line x1={COL[0]} y1={330} x2={COL[3]} y2={330} stroke={C.line} />
      {rows.map((r, i) => {
        const y = 352 + i * 28
        return (
          <g key={r[0]}>
            {i > 0 && <line x1={COL[0]} y1={y - 20} x2={COL[3]} y2={y - 20} stroke={C.line} strokeDasharray="3 3" />}
            <Label x={COL[0] + 6} y={y} size={12} anchor="start" weight={700}>
              {r[0]}
            </Label>
            <Label x={(COL[1] + COL[2]) / 2} y={y} size={12}>
              {r[1]}
            </Label>
            <Label x={(COL[2] + COL[3]) / 2} y={y} size={12} weight={700}>
              {r[2]}
            </Label>
          </g>
        )
      })}
    </Fade>
  )
}

/** 下の段：コマ4 正答率のグラフ（過学習） */
function PanelOverfit() {
  const reduced = useReducedMotionConfig() ?? false
  const peakX = gx(PEAK)
  return (
    <Fade key="p4">
      {/* 過学習の範囲 */}
      <rect x={peakX} y={G.top} width={G.x1 - peakX} height={G.bottom - G.top} fill={C.warnSoft} opacity={0.7} />
      <Label x={(peakX + G.x1) / 2} y={G.bottom - 8} size={12} weight={700} color={C.warn}>
        過学習（検証データで下がる）
      </Label>
      <Label x={(G.x0 + peakX) / 2} y={G.bottom - 8} size={11} color={C.muted}>
        学習不足
      </Label>
      <line x1={peakX} y1={G.top} x2={peakX} y2={G.bottom} stroke={C.fg} strokeWidth={1.5} strokeDasharray="4 3" />
      <Label x={peakX} y={G.top - 6} size={11} weight={700}>
        ↓ ここで止めるのがよい
      </Label>

      {/* 軸 */}
      <Label x={G.x0 - 8} y={288} size={11} anchor="end" weight={700}>
        正答率
      </Label>
      {[100, 75, 50].map((t) => (
        <g key={t}>
          <line x1={G.x0 - 4} y1={gy(t)} x2={G.x0} y2={gy(t)} stroke={C.line} />
          <Label x={G.x0 - 8} y={gy(t) + 4} size={11} anchor="end" color={C.muted}>
            {t}%
          </Label>
        </g>
      ))}
      <line x1={G.x0} y1={G.top} x2={G.x0} y2={G.bottom} stroke={C.line} strokeWidth={1.5} />
      <line x1={G.x0} y1={G.bottom} x2={G.x1} y2={G.bottom} stroke={C.line} strokeWidth={1.5} />
      <Label x={G.x1 - 4} y={G.bottom + 18} size={11} anchor="end" color={C.muted}>
        学習の回数 →
      </Label>

      {/* 線 */}
      <motion.path d={pathOf(TRAIN_ACC)} fill="none" stroke={C.ok} strokeWidth={3} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : 1.2 }} />
      <motion.path
        d={pathOf(VALID_ACC)}
        fill="none"
        stroke={C.warn}
        strokeWidth={3}
        strokeDasharray="7 4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.6, delay: 0.4 }}
      />
      <circle cx={peakX} cy={gy(VALID_ACC[PEAK])} r={4.5} fill={C.warn} />

      {/* 線の名前（線の右端） */}
      <Label x={G.x1 + 8} y={gy(99) + 4} size={12} anchor="start" weight={700} color={C.ok}>
        学習データ 99%
      </Label>
      <Label x={G.x1 + 8} y={gy(70) + 4} size={12} anchor="start" weight={700} color={C.warn}>
        検証データ 70%
      </Label>
      <Label x={G.x1 + 8} y={392} size={12} anchor="start" weight={700} color={C.warn}>
        差が開く＝過学習のサイン
      </Label>
      <Label x={G.x1 + 8} y={412} size={11} anchor="start" color={C.muted}>
        検証データで確かめて気づく
      </Label>
    </Fade>
  )
}

export default function MlProcess({ step }: FigureProps) {
  const learning = step === 2
  /** 入力の矢印の始点（データの列の右端のすぐ横） */
  const inX = step === 3 ? NEW.x + NEW.w + 8 : CARDS[1].x + CARD_W + 8
  return (
    <Svg w={720} h={440} title="教師あり学習で、ラベル付きデータから誤差を小さくするようにモデルを学習させ、新しい入力で推論する流れと過学習">
      <DataColumn key={step === 3 ? 'new' : 'train'} step={step} />

      {/* データ → モデル → 予測 */}
      <Line x1={inX} y1={MODEL_CY} x2={MODEL.x - 4} y2={MODEL_CY} arrow active={step >= 1} />
      <Label x={(inX + MODEL.x) / 2} y={MODEL_CY - 14} size={11} color={step >= 1 ? C.accent : C.muted} weight={700}>
        入力
      </Label>
      <Line x1={MODEL.x + MODEL.w + 2} y1={PRED.y + PRED.h / 2} x2={OUT_X - 4} y2={PRED.y + PRED.h / 2} arrow active={step >= 1} />

      <Model step={step} />
      <OutColumn key={step === 4 ? 'acc' : 'pred'} step={step} />

      {/* 学習のループ：誤差をもとにパラメータを調整する */}
      {learning && (
        <Fade key="loop">
          <path
            d={`M${OUT_CX} ${RES.y + RES.h} L${OUT_CX} 240 L${MODEL_CX} 240 L${MODEL_CX} ${MODEL.y + MODEL.h + 4}`}
            fill="none"
            stroke={C.accent}
            strokeWidth={3}
            markerEnd="url(#arrow-accent)"
          />
          <Label x={(OUT_CX + MODEL_CX) / 2} y={232} size={11.5} weight={700} color={C.accent}>
            ↻ 誤差をもとにパラメータを調整
          </Label>
        </Fade>
      )}

      {/* 下の段 */}
      <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={10} fill={C.panel} stroke={C.line} />
      {step === 0 && <PanelPair key="p0" />}
      {step === 1 && <PanelError key="p1" />}
      {step === 2 && <PanelLearn key="p2" />}
      {step === 3 && <PanelInfer key="p3" />}
      {step === 4 && <PanelOverfit key="p4" />}
    </Svg>
  )
}
