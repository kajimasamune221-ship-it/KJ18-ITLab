import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * XSS（クロスサイトスクリプティング）の反射型（5コマ）。
 * 0 攻撃者がスクリプトを仕込んだリンクを用意する
 * 1 利用者がリンクを開くと、脆弱なサイトが入力をそのまま画面に出力する
 * 2 利用者のブラウザでスクリプトが実行され、Cookie などが攻撃者に送られる
 * 3 対策：出力時のエスケープ処理（< を &lt; に置き換える等）
 * 4 スクリプトはただの文字として表示され、実行されない
 *
 * 上段：攻撃者／利用者のブラウザ／脆弱なWebサイト の3者と、その間の矢印（①罠リンク→②要求→③応答→Cookie流出）
 * 中段：やり取りされるHTML・URL（入力した <script> をそのまま／エスケープして出力）
 * 下段：利用者のブラウザ画面（実行される／文字として表示されるだけ）
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const SCRIPT = '<script>send(document.cookie)</script>'
const ESC_SCRIPT = '&lt;script&gt;send(document.cookie)&lt;/script&gt;'
const URL_HEAD = 'https://search.ex.jp/?q='

// 3者
const AT = { x: 16, y: 22, w: 176, h: 78 }
const BR = { x: 272, y: 22, w: 176, h: 78 }
const SI = { x: 528, y: 22, w: 176, h: 78 }
const G1 = 232 // 攻撃者⇔ブラウザ の間
const G2 = 488 // ブラウザ⇔サイト の間

// 帯
const CODE = { x: 16, y: 118, w: 688, h: 104 }
const BB = { x: 16, y: 238, w: 688, h: 158 }
const CX0 = 32 // CODE 帯の左端（本文）

interface Seg {
  t: string
  c?: string
  w?: number
  hl?: boolean
  hlTone?: Tone
}

/**
 * 等幅フォント（--font-mono）の半角1文字の幅（em）。実際に使われるフォントで1回だけ測る。
 * BIZ UDGothic は 0.5em、BIZ UDGothic の無い端末で代わりに使われる等幅フォント（DejaVu Sans Mono・Menlo など）は約 0.6em。
 * 幅を決め打ちにすると、フォントによって強調の枠と文字がずれたり、後ろの文字との間が空きすぎたりする
 */
let monoEm: number | null = null
function monoWidthEm(): number {
  if (monoEm !== null) return monoEm
  let em = 0.6
  try {
    const family = getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim()
    // 字体の指定（CSS）がまだ読めないときは、覚えずに 0.6em で描き、次の描画で測り直す
    if (!family) return em
    const ctx = document.createElement('canvas').getContext('2d')
    if (ctx) {
      ctx.font = `100px ${family}`
      const w = ctx.measureText('0123456789').width / 1000
      if (w > 0.3 && w < 0.9) em = w
    }
  } catch {
    // 測れないときは 0.6em とみなす
  }
  monoEm = em
  return em
}

/** 等幅の文字列の幅 */
function monoW(text: string, size: number) {
  return text.length * size * monoWidthEm()
}

/**
 * 等幅の文字列（左寄せ）。hl を付けた区間は色付きの枠で強調する（枠が前後の文字にかからないよう、前後に少し間を空ける）。
 * 枠は文字の左右に3はみ出すので、間は7（枠と前後の文字の間が4あく。= のように幅いっぱいの字でも枠に触れない）
 */
const HL_PAD = 7

/** Mono で並べたときの全体の幅（強調の枠の右端まで） */
function monoSegsW(segs: Seg[], size = 13.5) {
  return segs.reduce((w, s, i) => w + monoW(s.t, size) + (s.hl ? (i > 0 ? HL_PAD : 0) + HL_PAD : 0), 0)
}

function Mono({ x, y, segs, size = 13.5 }: { x: number; y: number; segs: Seg[]; size?: number }) {
  let cx = x
  const rects: ReactNode[] = []
  const texts: ReactNode[] = []
  segs.forEach((s, i) => {
    const w = monoW(s.t, size)
    if (s.hl) {
      cx += i > 0 ? HL_PAD : 0
      const tone = s.hlTone ?? 'warn'
      rects.push(
        <rect
          key={`r${i}`}
          x={cx - 3}
          y={y - size - 1}
          width={w + 6}
          height={size + 8}
          rx={4}
          fill={C[`${tone}Soft` as keyof typeof C]}
          stroke={C[tone]}
          strokeWidth={1.6}
        />,
      )
    }
    texts.push(
      <text key={`t${i}`} x={cx} y={y} textAnchor="start" fontSize={size} fill={s.c ?? C.fg} fontWeight={s.w ?? 400} style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'pre' }}>
        {s.t}
      </text>,
    )
    cx += w + (s.hl ? HL_PAD : 0)
  })
  return (
    <g>
      {rects}
      {texts}
    </g>
  )
}

/** 向き付きの矢印（active で強調色・太線） */
function Flow({ x1, y1, x2, y2, active, tone = 'accent', dashed = false }: { x1: number; y1: number; x2: number; y2: number; active: boolean; tone?: Tone; dashed?: boolean }) {
  const marker = active ? `url(#arrow-${tone})` : 'url(#arrow)'
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={active ? C[tone] : C.line} strokeWidth={active ? 3 : 1.8} strokeDasharray={dashed ? '6 4' : undefined} markerEnd={marker} />
}

function Fade({ k, children }: { k: string; children: ReactNode }) {
  return (
    <motion.g key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      {children}
    </motion.g>
  )
}

/** CODE 帯（やり取りされる URL・HTML） */
function CodeBand({ step }: { step: number }) {
  const y0 = CODE.y
  const titleY = y0 + 26
  const lineY = y0 + 60
  const subY = y0 + 88

  if (step === 3) {
    // 変換：<script> ⇒ &lt;script&gt; → … の各部分の左端（強調の枠は文字の左右に3ずつはみ出す）
    const conv0 = CX0 + 56
    const conv1 = conv0 + monoW('<script>', 13.5) + 3 + 18
    const conv2 = conv1 + 14 + 18 + 3
    const convX = [conv0, conv1, conv2, conv2 + monoW('&lt;script&gt;', 13.5) + 3 + 18]
    const convY = y0 + 94 // 上の4つの枠との間をあける
    const maps: [string, string][] = [
      ['<', '&lt;'],
      ['>', '&gt;'],
      ['"', '&quot;'],
      ['&', '&amp;'],
    ]
    return (
      <Fade k="esc">
        <Label x={CX0} y={titleY} size={13} anchor="start" weight={700} color={C.ok}>
          対策：出力時にエスケープ（特殊文字を実体参照へ置き換える）
        </Label>
        {maps.map(([from, to], i) => {
          const cx = CX0 + i * 165
          return (
            <g key={from}>
              <rect x={cx} y={y0 + 42} width={150} height={28} rx={6} fill={C.okSoft} stroke={C.ok} strokeWidth={1.4} />
              <Mono x={cx + 12} y={y0 + 61} size={13} segs={[{ t: from, c: C.warn, w: 700 }, { t: '  →  ', c: C.muted }, { t: to, c: C.ok, w: 700 }]} />
            </g>
          )
        })}
        <Label x={CX0} y={convY} size={12.5} anchor="start" weight={700}>
          変換：
        </Label>
        <Mono x={convX[0]} y={convY} size={13.5} segs={[{ t: '<script>', c: C.warn, w: 700, hl: true, hlTone: 'warn' }]} />
        <Label x={convX[1]} y={convY} size={14} anchor="start" weight={700} color={C.fg}>
          ⇒
        </Label>
        <Mono x={convX[2]} y={convY} size={13.5} segs={[{ t: '&lt;script&gt;', c: C.ok, w: 700, hl: true, hlTone: 'ok' }]} />
        <Label x={convX[3]} y={convY} size={12.5} anchor="start" weight={700} color={C.ok}>
          → タグとして解釈されない
        </Label>
      </Fade>
    )
  }

  if (step === 4) {
    return (
      <Fade k="safe-html">
        <Label x={CX0} y={titleY} size={13} anchor="start" weight={700} color={C.ok}>
          ③ 応答：エスケープ後のHTML（対策したサイトが返すもの）
        </Label>
        <Mono x={CX0} y={lineY} segs={[{ t: '...<p>result: ', c: C.muted }, { t: ESC_SCRIPT, c: C.ok, w: 700, hl: true, hlTone: 'ok' }, { t: ' </p>...', c: C.muted }]} />
        <Label x={CX0} y={subY} size={12.5} anchor="start" weight={700} color={C.ok}>
          {'✓ ブラウザは &lt; &gt; を「<」「>」という文字として表示するだけで、タグにしない'}
        </Label>
      </Fade>
    )
  }

  // step 0: 罠リンク / step 1,2: 反射された HTML
  const isLink = step === 0
  const reflectSegs: Seg[] = [{ t: '...<p>result: ', c: C.muted }, { t: SCRIPT, c: C.warn, w: 700, hl: true, hlTone: 'warn' }, { t: ' </p>...', c: C.muted }]
  // 「実行される」は HTML の行の右へ置く
  const badgeX = CX0 + monoSegsW(reflectSegs) + 16
  return (
    <Fade k={isLink ? 'link' : 'reflect'}>
      <Label x={CX0} y={titleY} size={13} anchor="start" weight={700} color={C.warn}>
        {isLink ? '① 攻撃者が用意した罠のリンク（URL）' : step === 1 ? '③ 応答：脆弱なサイトが返す検索結果ページのHTML' : 'ブラウザがHTMLを解釈し <script> を実行してしまう'}
      </Label>
      {isLink ? (
        <Mono x={CX0} y={lineY} segs={[{ t: URL_HEAD, c: C.muted }, { t: SCRIPT, c: C.warn, w: 700, hl: true, hlTone: 'warn' }]} />
      ) : (
        <>
          <Mono x={CX0} y={lineY} segs={reflectSegs} />
          {step === 2 && (
            <g>
              <rect x={badgeX} y={lineY - 15} width={94} height={22} rx={11} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.6} />
              <Label x={badgeX + 47} y={lineY} size={11.5} weight={700} color={C.warn}>
                実行される
              </Label>
            </g>
          )}
        </>
      )}
      <Label x={CX0} y={subY} size={12.5} anchor="start" weight={700} color={isLink ? C.muted : C.warn}>
        {isLink ? '検索語 q の値に <script> を仕込んだURL。メール等で利用者に開かせる' : step === 1 ? '✕ 入力をエスケープせず、そのまま <script> として出力している' : '埋め込まれたスクリプトが利用者の画面上で動いてしまう'}
      </Label>
    </Fade>
  )
}

/** 利用者のブラウザ画面 */
function BrowserBand({ step }: { step: number }) {
  const badge: { t: string; tone: Tone } = step === 0 ? { t: '開く前', tone: 'info' } : step <= 2 ? { t: '危険', tone: 'warn' } : step === 3 ? { t: '対策中', tone: 'info' } : { t: '安全', tone: 'ok' }
  const bodyTop = BB.y + 66
  return (
    <g>
      <rect x={BB.x} y={BB.y} width={BB.w} height={BB.h} rx={10} fill={C.panel} stroke={step === 4 ? C.ok : step >= 1 && step <= 2 ? C.warn : C.line} strokeWidth={step === 4 || (step >= 1 && step <= 2) ? 2.2 : 1.2} />
      {/* タイトルバー */}
      <path d={`M${BB.x} ${BB.y + 28}V${BB.y + 10}a10 10 0 0 1 10 -10H${BB.x + BB.w - 10}a10 10 0 0 1 10 10V${BB.y + 28}Z`} fill={C.bg} stroke={C.line} strokeWidth={1} />
      <circle cx={BB.x + 18} cy={BB.y + 14} r={4} fill={C.line} />
      <circle cx={BB.x + 32} cy={BB.y + 14} r={4} fill={C.line} />
      <circle cx={BB.x + 46} cy={BB.y + 14} r={4} fill={C.line} />
      <Label x={BB.x + 62} y={BB.y + 19} size={12.5} anchor="start" weight={700}>
        利用者のブラウザ
      </Label>
      <rect x={BB.x + BB.w - 84} y={BB.y + 5} width={72} height={20} rx={10} fill={C[`${badge.tone}Soft` as keyof typeof C]} stroke={C[badge.tone]} strokeWidth={1.4} />
      <Label x={BB.x + BB.w - 48} y={BB.y + 19} size={11.5} weight={700} color={C[badge.tone]}>
        {badge.t}
      </Label>
      {/* アドレスバー */}
      <rect x={BB.x + 14} y={BB.y + 36} width={BB.w - 28} height={22} rx={11} fill={C.bg} stroke={C.line} />
      <Mono
        x={BB.x + 26}
        y={BB.y + 51}
        size={11.5}
        segs={step === 0 ? [{ t: 'about:blank', c: C.muted }] : [{ t: 'search.ex.jp/?q=', c: C.muted }, { t: SCRIPT, c: step >= 3 ? C.muted : C.warn }]}
      />
      {/* 対策後も開くURL（罠のリンク）は同じ。変わるのはサイトが返すHTML */}
      {step >= 3 && (
        <Label x={BB.x + BB.w - 26} y={BB.y + 51} size={11} anchor="end" color={C.muted}>
          ※ URLは同じ罠のリンクのまま
        </Label>
      )}

      {step === 0 && (
        <Label x={BB.x + BB.w / 2} y={bodyTop + 40} size={13} color={C.muted}>
          （まだページを開いていない）
        </Label>
      )}

      {step === 1 && (
        <Fade k="b1">
          <Label x={BB.x + 16} y={bodyTop + 14} size={13} anchor="start" weight={700}>
            検索結果ページ
          </Label>
          <rect x={BB.x + 16} y={bodyTop + 24} width={BB.w - 32} height={52} rx={8} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.8} />
          <Label x={BB.x + 30} y={bodyTop + 48} size={13} anchor="start" weight={700} color={C.warn}>
            ⚠ ページに &lt;script&gt; がそのまま埋め込まれて届く
          </Label>
          <Label x={BB.x + 30} y={bodyTop + 68} size={12} anchor="start" color={C.muted}>
            エスケープされていないため、この後ブラウザがHTMLとして解釈してしまう
          </Label>
        </Fade>
      )}

      {step === 2 && (
        <Fade k="b2">
          <rect x={BB.x + 16} y={bodyTop + 10} width={BB.w - 32} height={66} rx={8} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.8} />
          <Label x={BB.x + 30} y={bodyTop + 34} size={13} anchor="start" weight={700} color={C.warn}>
            document.cookie を読み取り、攻撃者のサーバへ送信する
          </Label>
          <Mono x={BB.x + 30} y={bodyTop + 58} size={12.5} segs={[{ t: 'SID=8f3a2b9c1d', c: C.warn, w: 700 }]} />
          <Label x={BB.x + 30 + monoW('SID=8f3a2b9c1d', 12.5) + 8} y={bodyTop + 58} size={12} anchor="start" color={C.muted}>
            （ログイン中のセッションIDが盗まれ、なりすまされる）
          </Label>
        </Fade>
      )}

      {step === 3 && (
        <Fade k="b3">
          <rect x={BB.x + 16} y={bodyTop + 10} width={BB.w - 32} height={60} rx={8} fill={C.infoSoft} stroke={C.info} strokeWidth={1.8} />
          <Label x={BB.x + 30} y={bodyTop + 34} size={13} anchor="start" weight={700} color={C.info}>
            {'サイトが < と > を実体参照（&lt; &gt;）に直したHTMLを返す'}
          </Label>
          <Label x={BB.x + 30} y={bodyTop + 56} size={12} anchor="start" color={C.muted}>
            {'ブラウザは &lt; &gt; を「<」「>」という文字として表示し、タグにしない'}
          </Label>
        </Fade>
      )}

      {step === 4 && (
        <Fade k="b4">
          <Label x={BB.x + 16} y={bodyTop + 14} size={13} anchor="start" weight={700}>
            検索結果ページ
          </Label>
          <rect x={BB.x + 16} y={bodyTop + 22} width={BB.w - 32} height={34} rx={8} fill={C.bg} stroke={C.line} />
          <Label x={BB.x + 28} y={bodyTop + 44} size={13} anchor="start">
            「
          </Label>
          <Mono x={BB.x + 42} y={bodyTop + 44} size={12.5} segs={[{ t: SCRIPT, c: C.fg }]} />
          <Label x={BB.x + 42 + monoW(SCRIPT, 12.5) + 4} y={bodyTop + 44} size={13} anchor="start">
            」の検索結果
          </Label>
          <Label x={BB.x + 16} y={bodyTop + 76} size={12.5} anchor="start" weight={700} color={C.ok}>
            ✓ 文字として表示されるだけ。スクリプトは実行されない
          </Label>
        </Fade>
      )}
    </g>
  )
}

export default function XssFlow({ step }: FigureProps) {
  const atSub = step === 0 ? '罠リンクを用意' : step === 2 ? 'Cookieを受け取る' : '悪意のある第三者'
  const siSub = step >= 3 ? 'エスケープで対策' : '入力をそのまま出力'
  return (
    <Svg w={720} h={404} title="反射型XSS：入力の <script> をそのまま出力するとブラウザで実行されCookieが盗まれる。出力時のエスケープで防ぐ">
      {/* 3者 */}
      <Box x={AT.x} y={AT.y} w={AT.w} h={AT.h} label="攻撃者" sub={atSub} tone="warn" active={step <= 2} fontSize={14} />
      <Box x={BR.x} y={BR.y} w={BR.w} h={BR.h} label="利用者のブラウザ" sub="被害者" tone="info" active={step === 1 || step === 2 || step === 4} fontSize={14} />
      <Box x={SI.x} y={SI.y} w={SI.w} h={SI.h} label="脆弱なWebサイト" sub={siSub} tone={step >= 3 ? 'ok' : 'accent'} active={step === 1 || step >= 3} fontSize={14} />

      {/* ① 罠リンク 攻撃者→ブラウザ */}
      <Flow x1={AT.x + AT.w} y1={46} x2={BR.x - 2} y2={46} active={step === 1} tone="warn" />
      <Label x={G1} y={38} size={11} weight={step === 1 ? 700 : 400} color={step === 1 ? C.warn : C.muted}>
        ①罠リンク
      </Label>
      {/* Cookie流出 ブラウザ→攻撃者 */}
      <Flow x1={BR.x - 2} y1={82} x2={AT.x + AT.w} y2={82} active={step === 2} tone="warn" dashed />
      <Label x={G1} y={98} size={11} weight={step === 2 ? 700 : 400} color={step === 2 ? C.warn : C.muted}>
        Cookie流出
      </Label>

      {/* ② 要求 ブラウザ→サイト */}
      <Flow x1={BR.x + BR.w} y1={46} x2={SI.x - 2} y2={46} active={step === 1 || step === 4} tone="info" />
      <Label x={G2} y={38} size={11} weight={step === 1 || step === 4 ? 700 : 400} color={step === 1 || step === 4 ? C.info : C.muted}>
        ②要求
      </Label>
      {/* ③ 応答 サイト→ブラウザ */}
      <Flow x1={SI.x - 2} y1={82} x2={BR.x + BR.w} y2={82} active={step === 1 || step === 4} tone={step === 4 ? 'ok' : 'accent'} dashed />
      <Label x={G2} y={98} size={11} weight={step === 1 || step === 4 ? 700 : 400} color={step === 4 ? C.ok : step === 1 ? C.accent : C.muted}>
        ③応答
      </Label>

      <CodeBand step={step} />
      <BrowserBand step={step} />
    </Svg>
  )
}
