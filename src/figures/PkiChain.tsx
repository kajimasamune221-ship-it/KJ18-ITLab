import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * 証明書チェーン（PKI、5コマ）。
 * 0 Webサーバがサーバ証明書を送る → 1 サーバ証明書には中間CAの署名 → 2 中間CA証明書にはルートCAの署名
 * → 3 ルートCA証明書はブラウザ・OSに最初から入っている（信頼の起点）→ 4 署名を下から上へたどって検証できれば、サーバの公開鍵は本物
 *
 * 縦に3枚の証明書（上からルートCA／中間CA／サーバ）。各証明書に「持ち主」「署名した認証局」「公開鍵」を書く。
 * 検証の矢印は、下の証明書の「署名した認証局」の行から、上の証明書の「公開鍵」の行へ（下から上へ）たどる
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const CX = 210 // 証明書の左端
const CW = 270 // 証明書の幅
const CH = 92 // 証明書の高さ
// 広い画面では図が画面の高さで縮むので、縦の間隔を詰めて横長に近づける（その分だけ大きく表示される）
const ROOT_Y = 48
const INTER_Y = 176
const SERVER_Y = 296
const RX = 518 // 右側の説明の左端
const H = 470 // 図の高さ

/** 行の中心の y（持ち主・署名した認証局・公開鍵） */
const ROW = { owner: 41, issuer: 60, pk: 79 } as const
const ROW_H = 19 // 強調した行の帯の高さ
type RowKey = keyof typeof ROW

interface CertData {
  title: string
  owner: string
  ownerMono?: boolean
  issuer: string
  pk: string
}

const SERVER: CertData = { title: 'サーバ証明書', owner: 'www.example.jp', ownerMono: true, issuer: '中間CA', pk: 'サーバの公開鍵' }
const INTER: CertData = { title: '中間CA証明書', owner: '中間CA', issuer: 'ルートCA', pk: '中間CAの公開鍵' }
const ROOT: CertData = { title: 'ルートCA証明書', owner: 'ルートCA', issuer: 'ルートCA（自分自身）', pk: 'ルートCAの公開鍵' }

const ROW_LABEL: Record<RowKey, string> = { owner: '持ち主', issuer: '署名した認証局', pk: '公開鍵' }

/** 鍵のマーク（横に必ず「〜の公開鍵」の文字を置く） */
function KeyIcon({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={2} fill="none" strokeLinecap="round">
      <circle cx={x} cy={y} r={4.5} />
      <line x1={x + 4.5} y1={y} x2={x + 13} y2={y} />
      <line x1={x + 9} y1={y} x2={x + 9} y2={y + 4} />
      <line x1={x + 13} y1={y} x2={x + 13} y2={y + 5} />
    </g>
  )
}

function Cert({
  y,
  data,
  active = false,
  tone = 'accent',
  dim = false,
  hl = {},
  tag = {},
}: {
  y: number
  data: CertData
  active?: boolean
  tone?: Tone
  dim?: boolean
  hl?: Partial<Record<RowKey, Tone>>
  /** 強調した行の右端に添える短い文字（色だけで意味を伝えないため） */
  tag?: Partial<Record<RowKey, string>>
}) {
  const stroke = active ? C[tone] : C.line
  const fill = active ? C[`${tone}Soft` as const] : C.panel
  const rows: RowKey[] = ['owner', 'issuer', 'pk']
  return (
    <motion.g initial={false} animate={{ opacity: dim ? 0.35 : 1 }} transition={{ duration: 0.35 }}>
      <rect x={CX} y={y} width={CW} height={CH} rx={8} fill={fill} stroke={stroke} strokeWidth={active ? 3 : 1.5} />
      <Label x={CX + 14} y={y + 19} size={13} anchor="start" weight={700}>
        {data.title}
      </Label>
      <line x1={CX + 8} y1={y + 27} x2={CX + CW - 8} y2={y + 27} stroke={C.line} strokeWidth={1} />
      {rows.map((key) => {
        const cy = y + ROW[key]
        const t = hl[key]
        const value = key === 'owner' ? data.owner : key === 'issuer' ? data.issuer : data.pk
        return (
          <g key={key}>
            {t && <rect x={CX + 6} y={cy - ROW_H / 2} width={CW - 12} height={ROW_H} rx={4} fill={C[`${t}Soft` as const]} stroke={C[t]} strokeWidth={1.5} />}
            <Label x={CX + 14} y={cy + 4} size={11.5} anchor="start" color={C.muted}>
              {ROW_LABEL[key]}
            </Label>
            {key === 'pk' ? (
              <>
                <KeyIcon x={CX + 110} y={cy} color={t ? C[t] : C.muted} />
                <Label x={CX + 130} y={cy + 4} size={12} anchor="start" weight={700}>
                  {value}
                </Label>
              </>
            ) : (
              <Label x={CX + 104} y={cy + 4} size={12} anchor="start" weight={700} mono={key === 'owner' && data.ownerMono}>
                {value}
              </Label>
            )}
            {tag[key] && (
              <Label x={CX + CW - 14} y={cy + 4} size={11} anchor="end" weight={700} color={t ? C[t] : C.muted}>
                {tag[key]}
              </Label>
            )}
          </g>
        )
      })}
    </motion.g>
  )
}

/** 右側の札（丸角の帯に文字）。link のときは、証明書の行から札まで点線でつなぐ */
function Pill({ y, w, tone, children, delay = 0, link = false }: { y: number; w: number; tone: Tone; children: ReactNode; delay?: number; link?: boolean }) {
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, delay }}>
      {link && <line x1={CX + CW + 2} y1={y} x2={RX} y2={y} stroke={C[tone]} strokeWidth={2} strokeDasharray="4 3" />}
      <rect x={RX} y={y - 11} width={w} height={22} rx={11} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.5} />
      <Label x={RX + w / 2} y={y + 4.5} size={12} weight={700} color={C.fg}>
        {children}
      </Label>
    </motion.g>
  )
}

/** 縦の矢印（左の列の「署名の向き／検証の向き」）。矢じりは自前で描く */
function VArrow({ x, y1, y2, color, dashed = false }: { x: number; y1: number; y2: number; color: string; dashed?: boolean }) {
  const dir = y2 > y1 ? 1 : -1
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2 - dir * 10} stroke={color} strokeWidth={3} strokeDasharray={dashed ? '7 5' : undefined} />
      <path d={`M${x - 8} ${y2 - dir * 12}L${x} ${y2}L${x + 8} ${y2 - dir * 12}z`} fill={color} />
    </g>
  )
}

/** 検証の矢印：下の証明書の「署名した認証局」の行 → 上の証明書の「公開鍵」の行 */
function VerifyLink({ fromY, toY, delay, lines }: { fromY: number; toY: number; delay: number; lines: [string, string] }) {
  const right = CX + CW
  const vx = right + 26
  const midY = (fromY + toY) / 2
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay }}>
      <path d={`M${right + 2} ${fromY}H${vx}V${toY}H${right + 4}`} fill="none" stroke={C.ok} strokeWidth={3} strokeLinejoin="round" markerEnd="url(#arrow-ok)" />
      <Label x={RX} y={midY - 10} size={12} anchor="start" weight={700} color={C.ok}>
        {lines[0]}
      </Label>
      <Label x={RX} y={midY + 8} size={12} anchor="start" weight={700} color={C.fg}>
        {lines[1]}
      </Label>
      <Label x={RX} y={midY + 26} size={12} anchor="start" weight={700} color={C.ok}>
        → ✓ 正しい
      </Label>
    </motion.g>
  )
}

const NOTES: { lines: [string, string]; tone?: Tone }[] = [
  {
    lines: ['サーバ証明書には、持ち主（www.example.jp）とサーバの公開鍵が書かれている', 'ただし、この公開鍵が本物（なりすましでない）かは、サーバ証明書だけでは分からない'],
  },
  {
    lines: ['署名した認証局は中間CA。中間CAが自分の秘密鍵で、サーバ証明書にデジタル署名している', '→ 中間CAの公開鍵を使えば、この署名が正しいか（偽造・改ざんがないか）を検証できる'],
  },
  {
    lines: ['中間CA証明書には中間CAの公開鍵が入っていて、その中間CA証明書にはルートCAが署名している', '中間CA証明書も、ふつうはサーバ証明書と一緒にWebサーバから送られてくる'],
  },
  {
    lines: ['ルートCA証明書は、ルートCAが自分で自分に署名している（自己署名）', '信頼できる理由は、ブラウザ・OSに最初から入っている（信頼済みリストにある）こと'],
  },
  {
    lines: ['署名を下から順にたどってすべて検証でき、たどり着いたルートCAが信頼済みリストにある', '→ サーバ証明書の公開鍵は www.example.jp の本物だと信頼できる（有効期間・失効もあわせて確認する）'],
    tone: 'ok',
  },
]

export default function PkiChain({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const d = (s: number) => (reduced ? 0 : s)
  const done = step === 4
  const trusted = step >= 3
  const note = NOTES[Math.min(Math.max(step, 0), NOTES.length - 1)]
  const sy = (row: RowKey) => SERVER_Y + ROW[row]
  const iy = (row: RowKey) => INTER_Y + ROW[row]
  const ry = (row: RowKey) => ROOT_Y + ROW[row]

  return (
    <Svg
      w={720}
      h={H}
      title="証明書チェーン：サーバ証明書には中間CAが、中間CA証明書にはルートCAが署名し、ルートCA証明書はブラウザ・OSに最初から入っている。署名を下から上へたどって検証できれば、サーバの公開鍵を信頼できる"
    >
      {/* ===== 左の列：用語 ===== */}
      <rect x={14} y={38} width={158} height={114} rx={10} fill={C.panel} stroke={C.line} />
      <Label x={93} y={60} size={12} weight={700}>
        デジタル証明書とは
      </Label>
      <Label x={93} y={82} size={12}>
        公開鍵の持ち主を
      </Label>
      <Label x={93} y={100} size={12}>
        認証局（CA）が
      </Label>
      <Label x={93} y={118} size={12}>
        署名して保証する
      </Label>
      <Label x={93} y={140} size={11} color={C.muted}>
        （電子的な身分証明書）
      </Label>

      {/* 署名の向き（上→下）と、検証の向き（下→上） */}
      {step >= 1 && step <= 3 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
          <VArrow x={34} y1={172} y2={296} color={C.amber} dashed />
          <Label x={52} y={214} size={12} anchor="start" weight={700} color={C.amber}>
            署名の向き
          </Label>
          <Label x={52} y={236} size={12} anchor="start">
            上の認証局が
          </Label>
          <Label x={52} y={254} size={12} anchor="start">
            下の証明書に
          </Label>
          <Label x={52} y={272} size={12} anchor="start">
            署名する
          </Label>
        </motion.g>
      )}
      {done && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
          <VArrow x={34} y1={296} y2={172} color={C.ok} />
          <Label x={52} y={214} size={12} anchor="start" weight={700} color={C.ok}>
            検証の向き
          </Label>
          <Label x={52} y={236} size={12} anchor="start">
            下から上へ
          </Label>
          <Label x={52} y={254} size={12} anchor="start">
            署名をたどって
          </Label>
          <Label x={52} y={272} size={12} anchor="start">
            検証する
          </Label>
        </motion.g>
      )}

      {/* Webサーバ → サーバ証明書 */}
      <Box x={14} y={SERVER_Y + CH / 2 - 28} w={150} h={56} label="Webサーバ" sub="www.example.jp" active={step === 0} fontSize={14} />
      <line x1={164} y1={SERVER_Y + CH / 2} x2={CX - 4} y2={SERVER_Y + CH / 2} stroke={step === 0 ? C.accent : C.line} strokeWidth={step === 0 ? 3 : 1.8} markerEnd={step === 0 ? 'url(#arrow-accent)' : 'url(#arrow)'} />
      <Label x={89} y={SERVER_Y + CH / 2 + 48} size={12} weight={step === 0 ? 700 : 400} color={step === 0 ? C.accent : C.muted}>
        サーバ証明書を送る
      </Label>

      {/* ===== ブラウザ（受け取って検証する側） ===== */}
      <rect x={184} y={14} width={530} height={SERVER_Y + CH + 12 - 14} rx={12} fill="none" stroke={C.line} strokeDasharray="5 5" />
      <rect x={198} y={3} width={204} height={22} rx={11} fill={C.bg} stroke={C.line} />
      <Label x={300} y={18.5} size={12} weight={700}>
        ブラウザ（受け取って検証する）
      </Label>

      {/* 信頼済みリスト（ブラウザ・OSに最初から入っている） */}
      <motion.g initial={false} animate={{ opacity: trusted ? 1 : 0.35 }} transition={{ duration: 0.35 }}>
        <rect x={196} y={ROOT_Y - 10} width={506} height={CH + 22} rx={10} fill={trusted ? C.okSoft : 'none'} fillOpacity={trusted ? 0.45 : 1} stroke={trusted ? C.ok : C.line} strokeWidth={trusted ? 2.5 : 1.5} />
        <Label x={RX} y={64} size={13} anchor="start" weight={700}>
          信頼済みリスト
        </Label>
        <Label x={RX} y={84} size={12} anchor="start">
          ブラウザ・OSに最初から
        </Label>
        <Label x={RX} y={102} size={12} anchor="start">
          入っているルートCA証明書
        </Label>
      </motion.g>
      {step === 3 && (
        <Pill key="origin" y={128} w={150} tone="ok">
          ★ 信頼の起点
        </Pill>
      )}
      {done && (
        <Pill key="listed" y={128} w={170} tone="ok" delay={d(0.9)}>
          ③ リストにある ✓
        </Pill>
      )}

      {/* 証明書3枚（上からルートCA・中間CA・サーバ） */}
      <Cert
        y={ROOT_Y}
        data={ROOT}
        active={trusted}
        tone="ok"
        dim={step <= 1}
        hl={step === 2 ? { owner: 'amber' } : step === 3 ? { issuer: 'amber' } : done ? { pk: 'ok' } : {}}
        tag={step === 2 ? { owner: '署名した側' } : {}}
      />
      <Cert
        y={INTER_Y}
        data={INTER}
        active={step === 2 || done}
        tone={done ? 'ok' : 'accent'}
        dim={step === 0}
        hl={step === 1 ? { owner: 'amber' } : step === 2 ? { issuer: 'amber' } : done ? { pk: 'ok' } : {}}
        tag={step === 1 ? { owner: '署名した側' } : {}}
      />
      <Cert
        y={SERVER_Y}
        data={SERVER}
        active={step <= 1 || done}
        tone={done ? 'ok' : 'accent'}
        hl={step === 0 ? { pk: 'info' } : step === 1 ? { issuer: 'amber' } : done ? { pk: 'ok' } : {}}
      />

      {/* 右側：署名の札・検証の矢印・結果 */}
      {step === 0 && (
        <Pill key="q" y={sy('pk')} w={176} tone="info" link>
          この公開鍵は本物？
        </Pill>
      )}
      {step >= 1 && step <= 3 && (
        <Pill key="sig1" y={sy('issuer')} w={184} tone="amber" link>
          中間CAのデジタル署名
        </Pill>
      )}
      {step >= 2 && step <= 3 && (
        <Pill key="sig2" y={iy('issuer')} w={184} tone="amber" link>
          ルートCAのデジタル署名
        </Pill>
      )}
      {done && (
        <>
          <VerifyLink key="v1" fromY={sy('issuer')} toY={iy('pk')} delay={0} lines={['① 中間CAの公開鍵で', 'サーバ証明書の署名を検証']} />
          <VerifyLink key="v2" fromY={iy('issuer')} toY={ry('pk')} delay={d(0.45)} lines={['② ルートCAの公開鍵で', '中間CA証明書の署名を検証']} />
          <Pill key="ok" y={sy('pk')} w={176} tone="ok" delay={d(1.35)} link>
            ✓ 本物と信頼できる
          </Pill>
        </>
      )}

      {/* ===== ポイント ===== */}
      <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <rect x={6} y={H - 60} width={708} height={54} rx={10} fill={note.tone ? C[`${note.tone}Soft` as const] : C.panel} stroke={note.tone ? C[note.tone] : C.line} strokeWidth={note.tone ? 2 : 1} />
        <Label x={20} y={H - 38} size={12} anchor="start" weight={note.tone ? 700 : 400}>
          {note.lines[0]}
        </Label>
        <Label x={20} y={H - 17} size={12} anchor="start" weight={note.tone ? 700 : 400}>
          {note.lines[1]}
        </Label>
      </motion.g>
    </Svg>
  )
}
