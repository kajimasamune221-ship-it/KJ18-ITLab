import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * クラウドの提供形態（4コマ）。
 * 0 オンプレミス（すべて利用者）→ 1 IaaS（基盤だけ借りる）→ 2 PaaS（OS・ミドルウェアまで事業者）→ 3 SaaS（アプリまで事業者）
 * 縦の積み木を4列並べ、利用者が管理する部分と事業者が管理する部分を塗り分けて、右の括弧に「利用者」「事業者」と書く。
 * データ（中身・アクセス権限）は責任共有モデルではどの形態でも利用者に残るので、いちばん上に置き、SaaS でも利用者の色にする
 * （レッスン c15-s1 の表「SaaS：利用者が管理する範囲＝データ、利用者のアカウントや設定」と合わせる）
 */

/** 下から上への層（index 0 が一番下） */
const LAYERS = ['ネットワーク', 'ストレージ', 'サーバ', '仮想化', 'OS', 'ミドルウェア', '実行環境', 'アプリケーション', 'データ']

interface Model {
  name: string
  sub: string
  example: string
  /** 下から何層を事業者が管理するか */
  provider: number
}

const MODELS: Model[] = [
  { name: 'オンプレミス', sub: 'すべて自前で持つ', example: '例：自社のサーバ室', provider: 0 },
  { name: 'IaaS', sub: '基盤だけ借りる', example: '例：仮想サーバを借りる', provider: 4 },
  { name: 'PaaS', sub: 'OS・ミドルウェアまで借りる', example: '例：アプリの実行基盤', provider: 7 },
  { name: 'SaaS', sub: '完成したアプリを使う', example: '例：Webメール（使うだけ）', provider: 8 },
]

const COL_W = 168
const GAP = 8
const LEFT = 12
const HEAD_Y = 10
const HEAD_H = 46
const TOP = 66
const ROW_H = 28
const ROW_GAP = 4
const BLOCK_W = 112
const STACK_BOTTOM = TOP + LAYERS.length * (ROW_H + ROW_GAP) - ROW_GAP
const CAPTION_Y = STACK_BOTTOM + 22
const LEGEND_Y = CAPTION_Y + 34
const NOTE_Y = LEGEND_Y + 30

const colX = (i: number) => LEFT + i * (COL_W + GAP)
/** 下から li 番目の層の上端 */
const rowY = (li: number) => TOP + (LAYERS.length - 1 - li) * (ROW_H + ROW_GAP)

/** 縦書き風に1文字ずつ積んだ文字 */
function VText({ x, yMid, text, color }: { x: number; yMid: number; text: string; color: string }) {
  const chars = [...text]
  const lh = 15
  const y0 = yMid - ((chars.length - 1) * lh) / 2 + 4.5
  return (
    <>
      {chars.map((ch, i) => (
        <Label key={i} x={x} y={y0 + i * lh} size={12.5} weight={700} color={color}>
          {ch}
        </Label>
      ))}
    </>
  )
}

/** 層の範囲 [from, to)（下からの index）に付ける括弧と文字 */
function Bracket({ x, from, to, who, delay, k }: { x: number; from: number; to: number; who: 'user' | 'provider'; delay: number; k: number }) {
  if (to <= from) return null
  const yTop = rowY(to - 1)
  const yBot = rowY(from) + ROW_H
  const color = who === 'user' ? C.amber : C.info
  const bx = x + BLOCK_W + 8
  const text = who === 'user' ? '利用者' : '事業者'
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 * k, delay: delay * k }}>
      <path d={`M${bx} ${yTop + 2} h6 V${yBot - 2} h-6`} fill="none" stroke={color} strokeWidth={2} />
      {to - from >= 2 ? (
        <VText x={bx + 22} yMid={(yTop + yBot) / 2} text={text} color={C.fg} />
      ) : (
        // 1段だけのときは縦に3文字が入らないので横書きにする
        <Label x={bx + 10} y={(yTop + yBot) / 2 + 4.5} size={12} weight={700} anchor="start">
          {text}
        </Label>
      )}
    </motion.g>
  )
}

function Column({ model, i, step, k }: { model: Model; i: number; step: number; k: number }) {
  const x = colX(i)
  const revealed = i <= step
  const current = i === step
  return (
    <motion.g initial={false} animate={{ opacity: revealed ? 1 : 0.35 }} transition={{ duration: 0.3 * k }}>
      {/* いま説明している列の枠 */}
      {current && (
        <motion.rect
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          x={x - 3}
          y={HEAD_Y - 4}
          width={COL_W + 6}
          height={CAPTION_Y + 10 - (HEAD_Y - 4)}
          rx={10}
          fill="none"
          stroke={C.accent}
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      )}

      {/* 見出し */}
      <rect x={x} y={HEAD_Y} width={COL_W} height={HEAD_H} rx={8} fill={current ? C.accentSoft : C.panel} stroke={current ? C.accent : C.line} strokeWidth={current ? 2.5 : 1.5} />
      <Label x={x + COL_W / 2} y={HEAD_Y + 20} size={15} weight={700}>
        {model.name}
      </Label>
      <Label x={x + COL_W / 2} y={HEAD_Y + 37} size={11} color={C.muted}>
        {model.sub}
      </Label>

      {/* 積み木 */}
      {LAYERS.map((layer, li) => {
        const y = rowY(li)
        const byProvider = li < model.provider
        const fill = byProvider ? C.infoSoft : C.amberSoft
        const stroke = byProvider ? C.info : C.amber
        return (
          <g key={layer}>
            <rect x={x} y={y} width={BLOCK_W} height={ROW_H} rx={5} fill={C.panel} stroke={C.line} strokeWidth={1.2} />
            {revealed && (
              <motion.rect
                initial={{ opacity: current ? 0 : 1 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 * k, delay: current ? li * 0.06 * k : 0 }}
                x={x}
                y={y}
                width={BLOCK_W}
                height={ROW_H}
                rx={5}
                fill={fill}
                stroke={stroke}
                strokeWidth={1.6}
              />
            )}
            <Label x={x + BLOCK_W / 2} y={y + ROW_H / 2 + 4.5} size={12} weight={revealed ? 700 : 400} color={revealed ? C.fg : C.muted}>
              {layer}
            </Label>
          </g>
        )
      })}

      {/* 括弧：事業者（下）と利用者（上） */}
      {revealed && (
        <g>
          <Bracket x={x} from={0} to={model.provider} who="provider" delay={current ? 0.3 : 0} k={k} />
          <Bracket x={x} from={model.provider} to={LAYERS.length} who="user" delay={current ? 0.55 : 0} k={k} />
        </g>
      )}

      {/* 例 */}
      {revealed && (
        <Label x={x + COL_W / 2} y={CAPTION_Y} size={11.5} color={current ? C.fg : C.muted} weight={current ? 700 : 400}>
          {model.example}
        </Label>
      )}
    </motion.g>
  )
}

export default function CloudModels({ step }: FigureProps) {
  // 動きを減らす設定では、時間差の演出をやめてすぐに描く
  const k = useReducedMotionConfig() ? 0 : 1
  return (
    <Svg w={720} h={NOTE_Y + 10} title="オンプレミス・IaaS・PaaS・SaaS で、利用者が管理する部分と事業者が管理する部分を比べる図">
      {MODELS.map((m, i) => (
        <Column key={m.name} model={m} i={i} step={step} k={k} />
      ))}

      {/* 凡例 */}
      <rect x={LEFT} y={LEGEND_Y - 12} width={22} height={16} rx={3} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.6} />
      <Label x={LEFT + 30} y={LEGEND_Y + 1} size={12} anchor="start">
        利用者が管理
      </Label>
      <rect x={LEFT + 124} y={LEGEND_Y - 12} width={22} height={16} rx={3} fill={C.infoSoft} stroke={C.info} strokeWidth={1.6} />
      <Label x={LEFT + 154} y={LEGEND_Y + 1} size={12} anchor="start">
        事業者（クラウド事業者）が管理
      </Label>

      {/* まとめ（最後のコマ） */}
      {step === 3 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.8 * k }}>
          <line x1={430} y1={LEGEND_Y + 9} x2={704} y2={LEGEND_Y + 9} stroke={C.info} strokeWidth={2.5} markerEnd="url(#arrow-info)" />
          <Label x={567} y={LEGEND_Y - 1} size={12} weight={700} color={C.info}>
            右ほど事業者が管理する範囲が広い
          </Label>
          <Label x={LEFT} y={NOTE_Y} size={12} anchor="start">
            ※ データ（中身・アクセス権限）は、どの形態でも利用者が管理する（責任共有モデル）
          </Label>
        </motion.g>
      )}
    </Svg>
  )
}
