import { motion, useReducedMotionConfig } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * RAG（検索拡張生成）の流れ（5コマ）。
 * 0 利用者が質問する → 1 社内文書を検索して取り出す（検索） → 2 文書を質問と一緒にプロンプトに入れる（拡張）
 * → 3 大規模言語モデルが文書をもとに回答を作る（生成） → 4 RAGなし／ありの比較
 *
 * 上の帯：Retrieval／Augmented／Generation の3段
 * 中段：利用者 → アプリ →（検索）文書データベース → 関連文書 → プロンプト（質問＋文書） → 大規模言語モデル → 回答
 * 下の段：そのコマの説明（最後のコマは RAG なし／ありの比較）
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 720
const H = 456

const USER = { x: 12, y: 74, w: 120, h: 56 }
const APP = { x: 180, y: 74, w: 150, h: 56 }
const LLM = { x: 560, y: 74, w: 148, h: 56 }
const DB = { x: 146, y: 176, w: 220, h: 150 }
const PROMPT = { x: 440, y: 176, w: 268, h: 150 }
const QB = { x: 12, y: 144, w: 120, h: 50 }
const AB = { x: 12, y: 208, w: 120, h: 118 }
const NOTE = { x: 12, y: 342, w: 696, h: 104 }

/** 上下の段をつなぐ線の位置 */
const ROW_Y = USER.y + USER.h / 2 + 4 // 利用者 → アプリ
const LANE_Y = 56 // 回答が利用者へ戻る道
const USER_X = USER.x + USER.w / 2
const LLM_X = LLM.x + LLM.w / 2
const SEARCH_X = 230 // アプリ → 文書データベース
const DROP_X = 470 // 質問がプロンプトに入る位置

/** 文書データベースの中身 */
const DB_CX = DB.x + DB.w / 2
const DB_RY = 10
const DOC_ROWS = [
  { name: '就業規則（2026年版）', hit: true },
  { name: '経費精算の手引き', hit: false },
  { name: '製品のFAQ', hit: false },
]
const ROW0_Y = 226
const ROW_GAP = 28
const DOC_OUT_Y = ROW0_Y + 11 // 取り出した文書がプロンプトへ向かう線の高さ

/**
 * そのコマで流れるデータが届くまでの時間（ミリ秒）。前のコマから進んできたときは、届いてから中身を出す
 * （1：検索の結果、2：プロンプトの中身、3：回答）。動きを減らす設定・戻ったときはすぐ出す
 */
const ARRIVE_MS = [0, 700, 1300, 2000, 0]

/** k コマ目で現れる中身を、いま出してよいか */
function useReveal(step: number) {
  const reduced = useReducedMotionConfig() ?? false
  const [prev, setPrev] = useState(step)
  const [arrived, setArrived] = useState(true)
  if (prev !== step) {
    setPrev(step)
    setArrived(reduced || step < prev || ARRIVE_MS[step] === 0)
  }
  useEffect(() => {
    if (arrived) return
    const t = setTimeout(() => setArrived(true), ARRIVE_MS[step])
    return () => clearTimeout(t)
  }, [arrived, step])
  return (k: number) => step > k || (step === k && (arrived || reduced))
}

const STAGES = [
  { n: '①', ja: '検索', en: 'Retrieval', x: 150, w: 172 },
  { n: '②', ja: '拡張', en: 'Augmented', x: 346, w: 172 },
  { n: '③', ja: '生成', en: 'Generation', x: 542, w: 166 },
]

const NOTES: { title: string; lines: string[] }[] = [
  {
    title: '質問はまずアプリが受け取る',
    lines: ['生成AIが知っているのは、学習した時点までの一般的な知識だけ。', '社内の規則や最新の情報は知らないので、AIに聞く前に文書を調べる。'],
  },
  {
    title: '① 検索（Retrieval）',
    lines: ['質問と内容が近い文書を、文書データベースから探す。', '見つけた「就業規則」の夏季休暇の部分だけを取り出す（関係ない文書は使わない）。'],
  },
  {
    title: '② 拡張（Augmented）',
    lines: ['取り出した文書を、質問と一緒にプロンプトへ書き足す。', 'AIに渡す情報が「質問だけ」から「質問＋参考文書」に増える。'],
  },
  {
    title: '③ 生成（Generation）',
    lines: ['大規模言語モデルが、プロンプトの中の参考文書を読んで回答の文を作る。', '回答が利用者に返る（どの文書をもとにしたか＝出典も示せる）。'],
  },
]

/** フェードで出す */
function Fade({ k, children }: { k: string; children: ReactNode }) {
  return (
    <motion.g key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      {children}
    </motion.g>
  )
}

/** 矢印（折れ線）。active で強調色 */
function Arrow({ d, active, tone = 'accent', dashed = false }: { d: string; active: boolean; tone?: 'accent' | 'warn' | 'ok' | 'info'; dashed?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={active ? C[tone] : C.line}
      strokeWidth={active ? 3 : 1.8}
      strokeDasharray={dashed ? '6 5' : undefined}
      markerEnd={active ? `url(#arrow-${tone})` : 'url(#arrow)'}
    />
  )
}

/** 小さな札（「✓ 関連」「② 拡張」など） */
function Tag({ x, y, w, text, tone, anchor = 'start' }: { x: number; y: number; w: number; text: string; tone: Tone; anchor?: 'start' | 'end' }) {
  const left = anchor === 'end' ? x - w : x
  return (
    <g>
      <rect x={left} y={y} width={w} height={22} rx={11} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.5} />
      <Label x={left + w / 2} y={y + 15.5} size={12} weight={700} color={tone === 'ok' || tone === 'amber' ? C.fg : C[tone]}>
        {text}
      </Label>
    </g>
  )
}

/** 経路に沿って流れるデータ（動きを減らす設定のときは出さない。最後は消えるので絵には残らない） */
function Flow({ pts, label, tone, delay = 0, duration = 1.2, w = 42 }: { pts: { x: number; y: number }[]; label: string; tone: Tone; delay?: number; duration?: number; w?: number }) {
  const reduced = useReducedMotionConfig() ?? false
  if (reduced) return null
  const h = 22
  const seg = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y))
  const total = seg.reduce((a, b) => a + b, 0)
  const times = [0]
  seg.forEach((s) => times.push(times[times.length - 1] + s / total))
  const xs = pts.map((p) => p.x - w / 2)
  const ys = pts.map((p) => p.y - h / 2)
  return (
    <motion.g
      initial={{ x: xs[0], y: ys[0], opacity: 0 }}
      animate={{ x: xs, y: ys, opacity: [0, 1, 1, 0] }}
      transition={{
        x: { duration, delay, times, ease: 'linear' },
        y: { duration, delay, times, ease: 'linear' },
        opacity: { duration, delay, times: [0, 0.1, 0.85, 1] },
      }}
    >
      <rect width={w} height={h} rx={5} fill={C[tone]} />
      <text x={w / 2} y={h / 2 + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.bg}>
        {label}
      </text>
    </motion.g>
  )
}

/* ---------------- 上の帯：RAG の3段 ---------------- */
function Stages({ step }: { step: number }) {
  const done = step === 4
  return (
    <g>
      <Label x={12} y={28} size={12} anchor="start" weight={700}>
        RAG（検索拡張生成）
      </Label>
      {STAGES.map((s, i) => {
        const active = step === i + 1
        const tone: Tone = done ? 'ok' : 'accent'
        const on = active || done
        return (
          <g key={s.en}>
            {i > 0 && (
              <line x1={STAGES[i - 1].x + STAGES[i - 1].w + 3} y1={23} x2={s.x - 4} y2={23} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
            )}
            <rect x={s.x} y={10} width={s.w} height={26} rx={13} fill={on ? C[`${tone}Soft` as const] : C.panel} stroke={on ? C[tone] : C.line} strokeWidth={active ? 2.5 : 1.4} />
            <Label x={s.x + s.w / 2} y={28} size={12} weight={on ? 700 : 400} color={on && !done ? C[tone] : C.fg}>
              {`${s.n} ${s.ja}（${s.en}）`}
            </Label>
          </g>
        )
      })}
    </g>
  )
}

/* ---------------- 利用者の質問と、返ってきた回答 ---------------- */
function UserSide({ step, answered }: { step: number; answered: boolean }) {
  return (
    <g>
      {/* 質問の吹き出し */}
      <path
        d={`M${QB.x + 8} ${QB.y}H${USER_X - 8}L${USER_X} ${QB.y - 8}L${USER_X + 8} ${QB.y}H${QB.x + QB.w - 8}Q${QB.x + QB.w} ${QB.y} ${QB.x + QB.w} ${QB.y + 8}V${QB.y + QB.h - 8}Q${QB.x + QB.w} ${QB.y + QB.h} ${QB.x + QB.w - 8} ${QB.y + QB.h}H${QB.x + 8}Q${QB.x} ${QB.y + QB.h} ${QB.x} ${QB.y + QB.h - 8}V${QB.y + 8}Q${QB.x} ${QB.y} ${QB.x + 8} ${QB.y}Z`}
        fill={C.infoSoft}
        stroke={C.info}
        strokeWidth={step === 0 ? 2.5 : 1.4}
      />
      <Label x={QB.x + QB.w / 2} y={QB.y + 20} size={12} weight={step === 0 ? 700 : 400}>
        社内の夏季休暇は
      </Label>
      <Label x={QB.x + QB.w / 2} y={QB.y + 38} size={12} weight={step === 0 ? 700 : 400}>
        何日？
      </Label>

      {/* 回答の吹き出し */}
      <rect x={AB.x} y={AB.y} width={AB.w} height={AB.h} rx={8} fill={answered ? C.bg : C.panel} stroke={answered ? (step === 4 ? C.ok : C.accent) : C.line} strokeWidth={step === 3 ? 2.5 : 1.4} strokeDasharray={answered ? undefined : '5 4'} />
      <Label x={AB.x + 7} y={AB.y + 20} size={11} anchor="start" weight={700} color={C.muted}>
        AIの回答
      </Label>
      {answered ? (
        <Fade k="answer">
          <Label x={AB.x + 7} y={AB.y + 42} size={11.5} anchor="start">
            就業規則によると、
          </Label>
          <Label x={AB.x + 7} y={AB.y + 60} size={11.5} anchor="start">
            夏季休暇は
          </Label>
          <Label x={AB.x + 7} y={AB.y + 78} size={11.5} anchor="start" weight={700}>
            連続5日間です。
          </Label>
        </Fade>
      ) : (
        <Label x={AB.x + AB.w / 2} y={AB.y + 62} size={11} color={C.muted}>
          （まだ届いていない）
        </Label>
      )}
      {step === 3 && answered && (
        <Fade k="src">
          <Tag x={AB.x + 6} y={AB.y + 88} w={AB.w - 12} text="出典：就業規則" tone="accent" />
        </Fade>
      )}
      {step === 4 && (
        <Fade k="ok">
          <Tag x={AB.x + 6} y={AB.y + 88} w={AB.w - 12} text="✓ 文書にもとづく" tone="ok" />
        </Fade>
      )}
    </g>
  )
}

/* ---------------- 文書データベース ---------------- */
function Database({ step, found }: { step: number; found: boolean }) {
  const active = step === 1
  const stroke = active ? C.amber : C.line
  const fill = active ? C.amberSoft : C.panel
  const top = DB.y + DB_RY
  const bottom = DB.y + DB.h - DB_RY
  const rx = DB.w / 2
  return (
    <g>
      <path
        d={`M${DB.x} ${top}V${bottom}A${rx} ${DB_RY} 0 0 0 ${DB.x + DB.w} ${bottom}V${top}`}
        fill={fill}
        stroke={stroke}
        strokeWidth={active ? 2.5 : 1.5}
      />
      <ellipse cx={DB_CX} cy={top} rx={rx} ry={DB_RY} fill={fill} stroke={stroke} strokeWidth={active ? 2.5 : 1.5} />
      <Label x={DB_CX} y={DB.y + 38} size={12} weight={700}>
        文書データベース（社内文書）
      </Label>
      {DOC_ROWS.map((d, i) => {
        const y = ROW0_Y + i * ROW_GAP
        const shown = found
        const hit = shown && d.hit
        return (
          <g key={d.name}>
            <rect x={DB.x + 10} y={y} width={DB.w - 20} height={22} rx={4} fill={C.bg} stroke={hit ? C.amber : C.line} strokeWidth={hit ? 2 : 1} />
            {/* 文書のアイコン（角を折った紙） */}
            <path d={`M${DB.x + 18} ${y + 4}h7l3 3v11h-10z`} fill="none" stroke={hit ? C.amber : C.muted} strokeWidth={1.3} />
            <motion.g initial={false} animate={{ opacity: shown && !d.hit ? 0.55 : 1 }} transition={{ duration: 0.3 }}>
              <Label x={DB.x + 34} y={y + 15.5} size={11.5} anchor="start" weight={hit ? 700 : 400}>
                {d.name}
              </Label>
            </motion.g>
            {shown && (
              <Fade k={`tag-${i}`}>
                <Label x={DB.x + DB.w - 16} y={y + 15.5} size={11} anchor="end" weight={hit ? 700 : 400} color={hit ? C.fg : C.muted}>
                  {d.hit ? '✓ 関連' : '関連なし'}
                </Label>
              </Fade>
            )}
          </g>
        )
      })}
    </g>
  )
}

/* ---------------- プロンプト（質問＋文書） ---------------- */
function Prompt({ step, filled }: { step: number; filled: boolean }) {
  const active = step === 2
  const x = PROMPT.x + 14
  return (
    <g>
      <rect x={PROMPT.x} y={PROMPT.y} width={PROMPT.w} height={PROMPT.h} rx={10} fill={C.panel} stroke={active ? C.accent : C.line} strokeWidth={active ? 2.5 : 1.4} />
      <Label x={x} y={PROMPT.y + 23} size={12} anchor="start" weight={700}>
        プロンプト（AIへの依頼文）
      </Label>
      {active && (
        <Fade k="aug">
          <Tag x={PROMPT.x + PROMPT.w - 10} y={PROMPT.y + 8} w={70} text="② 拡張" tone="accent" anchor="end" />
        </Fade>
      )}
      {filled ? (
        <Fade k="filled">
          <rect x={PROMPT.x + 8} y={PROMPT.y + 34} width={PROMPT.w - 16} height={26} rx={5} fill={C.infoSoft} stroke={C.info} strokeWidth={1.2} />
          <Label x={x} y={PROMPT.y + 52} size={12} anchor="start">
            【質問】社内の夏季休暇は何日？
          </Label>
          <rect x={PROMPT.x + 8} y={PROMPT.y + 66} width={PROMPT.w - 16} height={46} rx={5} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.2} />
          <Label x={x} y={PROMPT.y + 84} size={12} anchor="start">
            【参考文書】就業規則（2026年版）
          </Label>
          <Label x={x + 12} y={PROMPT.y + 103} size={12} anchor="start" weight={700}>
            夏季休暇は連続5日間とする。
          </Label>
          <Label x={x} y={PROMPT.y + 134} size={12} anchor="start" color={C.muted}>
            【指示】参考文書にもとづいて答える
          </Label>
        </Fade>
      ) : (
        <g>
          <rect x={PROMPT.x + 8} y={PROMPT.y + 34} width={PROMPT.w - 16} height={PROMPT.h - 44} rx={5} fill="none" stroke={C.line} strokeDasharray="5 4" />
          <Label x={PROMPT.x + PROMPT.w / 2} y={PROMPT.y + 82} size={11.5} color={C.muted}>
            まだ空
          </Label>
          <Label x={PROMPT.x + PROMPT.w / 2} y={PROMPT.y + 102} size={11.5} color={C.muted}>
            （質問と参考文書をここに入れる）
          </Label>
        </g>
      )}
    </g>
  )
}

/* ---------------- 下の段：説明と比較 ---------------- */
function Note({ step }: { step: number }) {
  if (step === 4) {
    const half = (NOTE.w - 36) / 2
    const lx = NOTE.x + 12
    const rx = lx + half + 12
    return (
      <g>
        <rect x={NOTE.x} y={NOTE.y} width={NOTE.w} height={NOTE.h} rx={10} fill={C.panel} stroke={C.ok} strokeWidth={2} />
        <Fade k="cmp">
          <rect x={lx} y={NOTE.y + 10} width={half} height={66} rx={8} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.4} />
          <Label x={lx + 12} y={NOTE.y + 29} size={12} anchor="start" weight={700}>
            AIだけ（RAGなし）
          </Label>
          <Label x={lx + 12} y={NOTE.y + 48} size={12} anchor="start">
            「一般的には3〜5日程度です」
          </Label>
          <Label x={lx + 12} y={NOTE.y + 67} size={12} anchor="start" weight={700}>
            ✕ 社内の規則を知らず、推測で答える
          </Label>

          <rect x={rx} y={NOTE.y + 10} width={half} height={66} rx={8} fill={C.okSoft} stroke={C.ok} strokeWidth={1.4} />
          <Label x={rx + 12} y={NOTE.y + 29} size={12} anchor="start" weight={700}>
            RAGあり
          </Label>
          <Label x={rx + 12} y={NOTE.y + 48} size={12} anchor="start">
            「就業規則によると5日間です」
          </Label>
          <Label x={rx + 12} y={NOTE.y + 67} size={12} anchor="start" weight={700}>
            ✓ 文書にもとづき誤りが減る・出典も示せる
          </Label>

          <Label x={NOTE.x + NOTE.w / 2} y={NOTE.y + 96} size={12}>
            文書を新しくするだけで最新の情報に対応できる（AIを学習し直さなくてよい）
          </Label>
        </Fade>
      </g>
    )
  }
  const n = NOTES[step]
  const tone: Tone = step === 0 ? 'info' : 'accent'
  return (
    <g>
      <rect x={NOTE.x} y={NOTE.y} width={NOTE.w} height={NOTE.h} rx={10} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={2} />
      <Fade k={`note-${step}`}>
        <Label x={NOTE.x + 18} y={NOTE.y + 28} size={14} anchor="start" weight={700} color={C[tone]}>
          {n.title}
        </Label>
        {n.lines.map((t, i) => (
          <Label key={t} x={NOTE.x + 18} y={NOTE.y + 58 + i * 26} size={13} anchor="start">
            {t}
          </Label>
        ))}
      </Fade>
    </g>
  )
}

export default function RagFlow({ step }: FigureProps) {
  const s = Math.min(Math.max(step, 0), 4)
  const reveal = useReveal(s)

  const askPath = `M${USER.x + USER.w} ${ROW_Y}H${APP.x - 3}`
  const searchPath = `M${SEARCH_X} ${APP.y + APP.h}V${DB.y + 1}`
  const docPath = `M${DB.x + DB.w} ${DOC_OUT_Y}H${PROMPT.x - 3}`
  const qPath = `M${APP.x + APP.w} ${ROW_Y}H${DROP_X}V${PROMPT.y - 3}`
  const sendPath = `M${LLM_X} ${PROMPT.y}V${LLM.y + LLM.h + 3}`
  const answerPath = `M${LLM_X} ${LLM.y}V${LANE_Y}H${USER_X}V${USER.y - 3}`

  return (
    <Svg w={W} h={H} title="RAG（検索拡張生成）：質問に関係する社内文書を検索し、質問と一緒にプロンプトに入れて、大規模言語モデルが文書をもとに回答する流れ">
      <Stages step={s} />

      {/* 線（箱より先に描く） */}
      <Arrow d={answerPath} active={s === 3} tone="info" dashed />
      <Arrow d={askPath} active={s === 0} tone="info" />
      <Arrow d={searchPath} active={s === 1} />
      <Arrow d={docPath} active={s === 1 || s === 2} />
      <Arrow d={qPath} active={s === 2} tone="info" />
      <Arrow d={sendPath} active={s === 3} />

      {/* 線のラベル */}
      <rect x={(USER_X + LLM_X) / 2 - 24} y={LANE_Y - 10} width={48} height={20} rx={4} fill={C.bg} />
      <Label x={(USER_X + LLM_X) / 2} y={LANE_Y + 4.5} size={12} weight={s === 3 ? 700 : 400} color={s === 3 ? C.info : C.muted}>
        回答
      </Label>
      <Label x={(USER.x + USER.w + APP.x) / 2} y={ROW_Y - 14} size={11.5} weight={s === 0 ? 700 : 400} color={s === 0 ? C.info : C.muted}>
        質問
      </Label>
      <Label x={SEARCH_X + 26} y={APP.y + APP.h + 20} size={12} anchor="start" weight={700} color={s === 1 ? C.accent : C.muted}>
        ① 検索
      </Label>
      <Label x={SEARCH_X + 26} y={APP.y + APP.h + 38} size={11} anchor="start" color={s === 1 ? C.fg : C.muted}>
        「夏季休暇」で探す
      </Label>
      <Label x={(DB.x + DB.w + PROMPT.x) / 2} y={DOC_OUT_Y - 15} size={11} weight={s === 1 || s === 2 ? 700 : 400} color={s === 1 || s === 2 ? C.accent : C.muted}>
        関連文書
      </Label>
      <Label x={(APP.x + APP.w + DROP_X) / 2} y={ROW_Y - 14} size={11.5} weight={s === 2 ? 700 : 400} color={s === 2 ? C.info : C.muted}>
        質問を入れる
      </Label>
      <Label x={LLM_X - 26} y={PROMPT.y - 18} size={11.5} anchor="end" weight={s === 3 ? 700 : 400} color={s === 3 ? C.accent : C.muted}>
        依頼文を渡す
      </Label>

      {/* 箱 */}
      <Box x={USER.x} y={USER.y} w={USER.w} h={USER.h} label="利用者" sub="（社員）" active={s === 0 || s === 3 || s === 4} tone={s === 4 ? 'ok' : s === 0 ? 'info' : 'accent'} fontSize={14} />
      <Box x={APP.x} y={APP.y} w={APP.w} h={APP.h} label="アプリ" sub="（RAGの仕組み）" active={s <= 2} fontSize={14} />
      <Box x={LLM.x} y={LLM.y} w={LLM.w} h={LLM.h} label="大規模言語モデル" sub={s === 3 ? '③ 生成：回答を作る' : '（生成AI）'} active={s === 3} fontSize={14} />

      <UserSide step={s} answered={reveal(3)} />
      <Database step={s} found={reveal(1)} />
      <Prompt step={s} filled={reveal(2)} />
      <Note step={s} />

      {/* 流れるデータ（動きを減らす設定では出さない） */}
      <g key={`flow-${s}`}>
        {s === 0 && (
          <Flow
            pts={[
              { x: USER.x + USER.w + 4, y: ROW_Y },
              { x: APP.x - 4, y: ROW_Y },
            ]}
            label="質問"
            tone="info"
            duration={0.9}
          />
        )}
        {s === 1 && (
          <>
            <Flow
              pts={[
                { x: SEARCH_X, y: APP.y + APP.h + 4 },
                { x: SEARCH_X, y: DB.y + 6 },
              ]}
              label="検索"
              tone="accent"
              duration={0.8}
            />
            <Flow
              pts={[
                { x: DB.x + DB.w + 4, y: DOC_OUT_Y },
                { x: PROMPT.x - 26, y: DOC_OUT_Y },
              ]}
              label="文書"
              tone="amber"
              w={36}
              delay={0.8}
              duration={0.8}
            />
          </>
        )}
        {s === 2 && (
          <>
            <Flow
              pts={[
                { x: APP.x + APP.w + 4, y: ROW_Y },
                { x: DROP_X, y: ROW_Y },
                { x: DROP_X, y: PROMPT.y - 8 },
              ]}
              label="質問"
              tone="info"
              duration={1.2}
            />
            <Flow
              pts={[
                { x: DB.x + DB.w + 4, y: DOC_OUT_Y },
                { x: PROMPT.x + 6, y: DOC_OUT_Y },
              ]}
              label="文書"
              tone="amber"
              w={36}
              delay={0.3}
              duration={1}
            />
          </>
        )}
        {s === 3 && (
          <>
            <Flow
              pts={[
                { x: LLM_X, y: PROMPT.y + 10 },
                { x: LLM_X, y: LLM.y + LLM.h },
              ]}
              label="依頼"
              tone="accent"
              duration={0.7}
            />
            <Flow
              pts={[
                { x: LLM_X, y: LLM.y },
                { x: LLM_X, y: LANE_Y },
                { x: USER_X, y: LANE_Y },
                { x: USER_X, y: USER.y },
              ]}
              label="回答"
              tone="info"
              delay={0.8}
              duration={1.3}
            />
          </>
        )}
      </g>
    </Svg>
  )
}
