import { motion } from 'framer-motion'
import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * DNS の名前解決（7コマ）。
 * 0 入力 → 1 PCのキャッシュ → 2 キャッシュDNSサーバへ → 3 ルート → 4 .jp → 5 example.jp → 6 応答・キャッシュ保存
 */
const PC = { x: 16, y: 120, w: 150, h: 76 }
const CACHE = { x: 250, y: 125, w: 150, h: 66 }
const ROOT = { x: 540, y: 16, w: 168, h: 56 }
const JP = { x: 540, y: 130, w: 168, h: 56 }
const EX = { x: 540, y: 244, w: 168, h: 56 }

const IP = '192.0.2.10'

interface Arrow {
  from: { x: number; y: number }
  to: { x: number; y: number }
  q: string
  a: string
}

const right = (b: typeof PC) => ({ x: b.x + b.w, y: b.y + b.h / 2 })
const left = (b: typeof PC) => ({ x: b.x, y: b.y + b.h / 2 })

const HOPS: Record<number, Arrow> = {
  3: { from: right(CACHE), to: left(ROOT), q: 'www.example.jp は？', a: '.jp のサーバに聞いて' },
  4: { from: right(CACHE), to: left(JP), q: 'www.example.jp は？', a: 'example.jp のサーバに聞いて' },
  5: { from: right(CACHE), to: left(EX), q: 'www.example.jp は？', a: `${IP} です` },
}

/** 問合せ（実線）と応答（破線）の、線に垂直な方向の間隔の半分 */
const GAP = 8

function Exchange({ arrow }: { arrow: Arrow }) {
  const { from, to } = arrow
  // 両端は箱の左右の辺に付けたまま上下にずらす。斜めの線でも線どうしの間隔が 2×GAP になるよう、傾きの分だけ多くずらす
  const len = Math.hypot(to.x - from.x, to.y - from.y)
  const dy = (GAP * len) / Math.abs(to.x - from.x)
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <line x1={from.x} y1={from.y - dy} x2={to.x} y2={to.y - dy} stroke={C.accent} strokeWidth={2.5} markerEnd="url(#arrow-accent)" />
      <line x1={to.x} y1={to.y + dy} x2={from.x} y2={from.y + dy} stroke={C.info} strokeWidth={2.5} strokeDasharray="6 4" markerEnd="url(#arrow-info)" />
      {/* 問合せと応答の中身は下のパネルに出す（矢印の上に置くと箱と重なるため） */}
      {/* 幅は文字に合わせて控えめにする（右端を広げると example.jp への矢印と重なる） */}
      <rect x={182} y={252} width={290} height={56} rx={8} fill={C.bg} stroke={C.line} />
      <Label x={196} y={274} size={12} anchor="start" weight={700} color={C.accent}>
        → 問合せ：{arrow.q}
      </Label>
      <Label x={196} y={296} size={12} anchor="start" weight={700} color={C.info}>
        ⇠ 応答：{arrow.a}
      </Label>
    </motion.g>
  )
}

export default function DnsResolve({ step }: FigureProps) {
  const hop = HOPS[step]
  return (
    <Svg w={720} h={320} title="www.example.jp のIPアドレスを、DNSサーバに順に問い合わせて調べる流れ">
      <Box x={PC.x} y={PC.y} w={PC.w} h={PC.h} label="PC（ブラウザ）" active={step <= 2 || step === 6} />
      <rect x={PC.x + 10} y={PC.y + 46} width={PC.w - 20} height={22} rx={4} fill={C.bg} stroke={C.line} />
      <Label x={PC.x + PC.w / 2} y={PC.y + 62} size={11} mono>
        www.example.jp
      </Label>

      {/* PC のキャッシュ */}
      <rect x={PC.x} y={PC.y + PC.h + 14} width={PC.w} height={44} rx={6} fill={step === 1 || step === 6 ? C.amberSoft : C.panel} stroke={step === 1 || step === 6 ? C.amber : C.line} />
      <Label x={PC.x + PC.w / 2} y={PC.y + PC.h + 32} size={11} weight={700}>
        PCのキャッシュ
      </Label>
      <Label x={PC.x + PC.w / 2} y={PC.y + PC.h + 50} size={11} color={step === 6 ? C.ok : step >= 1 ? C.warn : C.muted}>
        {step === 6 ? `保存：${IP}` : step >= 1 ? '✕ 見つからない' : '（未確認）'}
      </Label>

      <Box x={CACHE.x} y={CACHE.y} w={CACHE.w} h={CACHE.h} label="キャッシュDNSサーバ" sub="（プロバイダや社内）" active={step >= 2} fontSize={12} />
      <Box x={ROOT.x} y={ROOT.y} w={ROOT.w} h={ROOT.h} label="ルートサーバ" sub="すべての出発点" active={step === 3} />
      <Box x={JP.x} y={JP.y} w={JP.w} h={JP.h} label=".jp のDNSサーバ" active={step === 4} />
      <Box x={EX.x} y={EX.y} w={EX.w} h={EX.h} label="example.jp の" sub="DNSサーバ（権威）" active={step === 5} />

      {step >= 2 && (
        <g>
          <line x1={right(PC).x} y1={PC.y + 20} x2={CACHE.x} y2={CACHE.y + 20} stroke={step === 2 ? C.accent : C.line} strokeWidth={2.5} markerEnd={step === 2 ? 'url(#arrow-accent)' : 'url(#arrow)'} />
          {step === 2 && (
            <Label x={208} y={112} size={11.5} weight={700} color={C.accent}>
              IPアドレスは？
            </Label>
          )}
        </g>
      )}
      {hop && <Exchange key={step} arrow={hop} />}
      {step === 6 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <line x1={CACHE.x} y1={CACHE.y + 48} x2={right(PC).x} y2={PC.y + 56} stroke={C.info} strokeWidth={3} strokeDasharray="6 4" markerEnd="url(#arrow-info)" />
          <rect x={172} y={210} width={150} height={24} rx={12} fill={C.infoSoft} stroke={C.info} />
          <Label x={247} y={226} size={12} weight={700} color={C.info}>
            答え：{IP}
          </Label>
          <Label x={325} y={262} size={11} color={C.muted}>
            キャッシュDNSサーバも結果を保存（次回は即答）
          </Label>
        </motion.g>
      )}
    </Svg>
  )
}
