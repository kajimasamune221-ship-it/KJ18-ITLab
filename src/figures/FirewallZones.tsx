import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * ファイアウォール・DMZ・IDS・IPS・WAF の配置（5コマ）。
 * 0 FWが通信を許可・拒否 → 1 公開サーバはDMZへ → 2 IDS：検知・通知
 * → 3 IPS：検知・遮断 → 4 WAF：HTTPの中身を見て SQLインジェクションを防ぐ
 *
 * 左：インターネット／中央：ファイアウォール／右上：DMZ（Webサーバ・メールサーバ）／右下：社内LAN
 * 左下の枠：そのコマのルール・役割の説明
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'
interface Pt {
  x: number
  y: number
}

const INET = { x: 12, y: 160, w: 104, h: 100 }
const FW = { x: 176, y: 80, w: 110, h: 228 }
const FW_CX = FW.x + FW.w / 2

// 広い画面では図が画面の高さで縮むので、縦の間隔を詰めて横長に近づける（その分だけ大きく表示される）
const DMZ = { x: 432, y: 20, w: 280, h: 200 }
const LAN = { x: 432, y: 232, w: 280, h: 146 }

const WEB = { x: 606, y: 86, w: 100, h: 48 }
const MAIL = { x: 606, y: 156, w: 100, h: 48 }
const PC = { x: 606, y: 264, w: 100, h: 44 }
const FILE = { x: 606, y: 322, w: 100, h: 44 }

const IDS = { x: 330, y: 14, w: 84, h: 48 }
const ADMIN = { x: 150, y: 14, w: 100, h: 48 }
const IPS = { x: 344, y: 86, w: 76, h: 48 }
const WAF = { x: 512, y: 86, w: 76, h: 48 }

const PANEL = { x: 12, y: 320, w: 412, h: 132 }
const H = PANEL.y + PANEL.h + 10 // 図の高さ

/** 線の高さ */
const Y_INET = 210
const Y_DMZ = WEB.y + WEB.h / 2 // 110
const Y_MAIL = MAIL.y + MAIL.h / 2 // 180
const Y_LAN = PC.y + PC.h / 2 // 286
const Y_FILE = FILE.y + FILE.h / 2 // 344
/** DMZ・社内LAN の中の分かれ目 */
const JX = 450

/** パケットの止まる場所・着く場所 */
const STOP_FW: Pt = { x: 146, y: Y_INET }
const AT_WEB: Pt = { x: 560, y: Y_DMZ }
const STOP_IPS: Pt = { x: 315, y: Y_DMZ }
const STOP_WAF: Pt = { x: 482, y: Y_DMZ }
const IN_INET: Pt = { x: 40, y: 236 }

/** 外から入ってくる通信の通り道（FW の中を通って DMZ 側へ） */
const FROM_NET: Pt[] = [
  { x: 70, y: Y_INET },
  { x: FW_CX, y: Y_INET },
  { x: FW_CX, y: Y_DMZ },
]
const PATH_DENY: Pt[] = [{ x: 70, y: Y_INET }, STOP_FW]
const PATH_WEB: Pt[] = [...FROM_NET, AT_WEB]
const PATH_IPS: Pt[] = [...FROM_NET, STOP_IPS]
const PATH_WAF: Pt[] = [...FROM_NET, STOP_WAF]
/** IDS が見張っている地点（監視の点線と通り道の交わるところ）まで */
const PATH_TO_IDS: Pt[] = [...FROM_NET, { x: IDS.x + IDS.w / 2, y: Y_DMZ }]
/** WAF を通り抜けて Webサーバの中へ（着いたら消える） */
const PATH_INTO_WEB: Pt[] = [...FROM_NET, { x: WEB.x + 4, y: Y_DMZ }]
/** 社員のPC → インターネット */
const PATH_OUT: Pt[] = [
  { x: PC.x - 20, y: Y_LAN },
  { x: FW_CX, y: Y_LAN },
  { x: FW_CX, y: Y_INET },
  { x: INET.x + INET.w, y: Y_INET },
  IN_INET,
]

const SPEED = 450 // px/秒
const TOKEN_W = 38
const TOKEN_H = 22

function travel(path: Pt[]) {
  const lens = path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y))
  const total = lens.reduce((a, b) => a + b, 0)
  let acc = 0
  const times = [0, ...lens.map((l) => (acc += l) / total)]
  return { times, duration: Math.max(0.6, total / SPEED) }
}

/** 攻撃のパケットを、通常のパケットより遅らせて出す秒数（IPS・WAF のコマ） */
const ATTACK_DELAY = 0.6
/** コマ0：「閲覧」がインターネットに着いてから「侵入」を出す（FW とインターネットの間の線を両方が通るため） */
const DENY_DELAY_0 = travel(PATH_OUT).duration
/** コマ1：「閲覧」が FW に入ったあとで「侵入」を出す */
const DENY_DELAY_1 = 0.35

/**
 * 道順に沿って動くパケット（番号の代わりに「攻撃」「通常」などの文字を付ける）。
 * vanish：着いたらサーバの中に入って消える（サーバ名の文字を隠さないため。動きを減らす設定では描かない）
 */
function Packet({ path, label, tone, delay = 0, reduced, vanish = false }: { path: Pt[]; label: string; tone: Tone; delay?: number; reduced: boolean; vanish?: boolean }) {
  const end = path[path.length - 1]
  const body = (
    <>
      <rect width={TOKEN_W} height={TOKEN_H} rx={5} fill={C[tone]} />
      <text x={TOKEN_W / 2} y={TOKEN_H / 2 + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.bg}>
        {label}
      </text>
    </>
  )
  if (reduced) return vanish ? null : <g transform={`translate(${end.x - TOKEN_W / 2} ${end.y - TOKEN_H / 2})`}>{body}</g>
  const { times, duration } = travel(path)
  const move = { duration, times, delay, ease: 'linear' as const }
  const fade = vanish
    ? { opacity: [0, 1, 1, 0], opacityT: { duration, delay, times: [0, Math.min(0.2 / duration, 0.3), 0.85, 1] } }
    : { opacity: 1, opacityT: { duration: 0.2, delay } }
  return (
    <motion.g
      initial={{ x: path[0].x - TOKEN_W / 2, y: path[0].y - TOKEN_H / 2, opacity: 0 }}
      animate={{ x: path.map((p) => p.x - TOKEN_W / 2), y: path.map((p) => p.y - TOKEN_H / 2), opacity: fade.opacity }}
      transition={{ x: move, y: move, opacity: fade.opacityT }}
    >
      {body}
    </motion.g>
  )
}

/** パケットが着いたあとに出す文字など */
function Appear({ at = 0, reduced, children }: { at?: number; reduced: boolean; children: ReactNode }) {
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={reduced ? { duration: 0 } : { duration: 0.3, delay: at }}>
      {children}
    </motion.g>
  )
}

/** 区域（DMZ・社内LAN）の点線の枠 */
function Zone({ z, title, note, active }: { z: typeof DMZ; title: string; note: string; active: boolean }) {
  return (
    <g>
      <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={12} fill="none" stroke={active ? C.accent : C.line} strokeWidth={active ? 2.5 : 1.5} strokeDasharray="6 5" />
      <Label x={z.x + 12} y={z.y + 22} size={13} anchor="start" weight={700} color={active ? C.accent : C.fg}>
        {title}
      </Label>
      <Label x={z.x + 12} y={z.y + 39} size={11} anchor="start" color={C.muted}>
        {note}
      </Label>
    </g>
  )
}

/** 線（強調あり） */
function Wire({ d, active = false }: { d: string; active?: boolean }) {
  return <path d={d} fill="none" stroke={active ? C.accent : C.line} strokeWidth={active ? 3 : 1.8} />
}

/** 結果の文字（✓ 許可・✕ 拒否 など） */
function Verdict({ p, text, tone }: { p: Pt; text: string; tone: Tone }) {
  return (
    <Label x={p.x} y={p.y - 18} size={12} weight={700} color={C[tone]}>
      {text}
    </Label>
  )
}

/** 新しく置く機器（上から降りてくる） */
function Drop({ k, reduced, children }: { k: string; reduced: boolean; children: ReactNode }) {
  return (
    <motion.g key={k} initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={reduced ? { duration: 0 } : { duration: 0.4 }}>
      {children}
    </motion.g>
  )
}

const RULES: Record<0 | 1, { route: string; ok: boolean }[]> = {
  0: [
    { route: '社内LAN → インターネット', ok: true },
    { route: 'インターネット → 社内LAN', ok: false },
  ],
  1: [
    { route: 'インターネット → DMZ（Web・メール）', ok: true },
    { route: 'インターネット → 社内LAN', ok: false },
    { route: 'DMZ → 社内LAN', ok: false },
  ],
}

function Panel({ step }: { step: number }) {
  const px = PANEL.x + 16
  const title = (text: string, color: string = C.fg) => (
    <Label x={px} y={PANEL.y + 24} size={13} anchor="start" weight={700} color={color}>
      {text}
    </Label>
  )
  const rowY = (i: number) => PANEL.y + 50 + i * 23
  const line = (i: number, text: ReactNode, color: string = C.fg, dy = 0) => (
    <Label x={px} y={rowY(i) + dy} size={12} anchor="start" color={color}>
      {text}
    </Label>
  )
  let body: ReactNode
  if (step === 0 || step === 1) {
    const rules = RULES[step]
    body = (
      <>
        {title('ファイアウォールのルール（例）')}
        {rules.map((r, i) => (
          <g key={r.route}>
            {line(i, r.route)}
            <Label x={PANEL.x + PANEL.w - 16} y={rowY(i)} size={12} anchor="end" weight={700} color={r.ok ? C.ok : C.warn}>
              {r.ok ? '✓ 許可' : '✕ 拒否'}
            </Label>
          </g>
        ))}
        <Label x={px} y={PANEL.y + PANEL.h - 12} size={11} anchor="start" color={C.muted}>
          {step === 0 ? 'IPアドレスやポート番号を見て、通す・止めるを決める' : '公開サーバが乗っ取られても、社内LANには入らせない'}
        </Label>
      </>
    )
  } else if (step === 2) {
    body = (
      <>
        {title('IDS（侵入検知システム）＝ 検知・通知', C.amber)}
        {line(0, '・流れる通信を監視し、不正な通信を見つける')}
        {line(1, '・見つけたら管理者に知らせる（アラート）')}
        {line(2, '・通信は止めない → 攻撃はサーバまで届く', C.warn)}
      </>
    )
  } else if (step === 3) {
    body = (
      <>
        {title('IPS（侵入防止システム）＝ 検知・遮断', C.accent)}
        {line(0, '・通信の通り道（経路の上）に置く')}
        {line(1, '・不正な通信を見つけたら、その場で遮断する')}
        {line(2, '・正常な通信はそのまま通す')}
      </>
    )
  } else {
    body = (
      <>
        {title('WAF（Webアプリケーションファイアウォール）', C.accent)}
        <Label x={px} y={PANEL.y + 50} size={12} anchor="start">
          HTTPの中身：
        </Label>
        <rect x={px + 84} y={PANEL.y + 36} width={120} height={20} rx={4} fill={C.warnSoft} stroke={C.warn} />
        <Label x={px + 144} y={PANEL.y + 50} size={12} mono weight={700}>
          {"pw=' OR '1'='1"}
        </Label>
        <Label x={px + 212} y={PANEL.y + 50} size={12} anchor="start" weight={700} color={C.warn}>
          ← SQLインジェクション
        </Label>
        {line(1, '・FWは宛先（443番ポート）だけを見て通してしまう', C.fg, 3)}
        {line(2, '・WAFはHTTPの中身を検査し、攻撃なら遮断する', C.fg, 3)}
        {line(3, '・正常なリクエストはWebサーバへ通す', C.fg, 3)}
      </>
    )
  }
  return (
    <g>
      <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={10} fill={C.panel} stroke={C.line} />
      <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {body}
      </motion.g>
    </g>
  )
}

export default function FirewallZones({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const t = (path: Pt[], delay = 0) => (reduced ? 0 : delay + travel(path).duration)

  const showDmz = step >= 1
  const passFw = step >= 2 // 攻撃が FW を通ってしまうコマ

  return (
    <Svg w={720} h={H} title="インターネット・ファイアウォール・DMZ・社内LANの配置と、IDS・IPS・WAFの役割">
      <defs>
        {/* 矢印の先は kit.tsx の共通の矢印と同じく、線の太さによらず 12 単位にそろえる */}
        <marker id="fw-arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill={C.amber} />
        </marker>
      </defs>

      {/* 区域 */}
      <motion.g initial={false} animate={{ opacity: showDmz ? 1 : 0 }} transition={reduced ? { duration: 0 } : { duration: 0.4 }}>
        <Zone z={DMZ} title="DMZ（非武装地帯）" note="外部に公開するサーバを置く区域" active={step === 1} />
      </motion.g>
      <Zone z={LAN} title="社内LAN" note="外部から直接は入れない" active={step === 0} />

      {/* 線 */}
      <Wire d={`M${INET.x + INET.w} ${Y_INET}H${FW.x}`} active={step <= 1 || passFw} />
      <Wire d={`M${FW.x + FW.w} ${Y_LAN}H${PC.x}M${JX} ${Y_LAN}V${Y_FILE}H${FILE.x}`} active={step === 0} />
      <motion.g initial={false} animate={{ opacity: showDmz ? 1 : 0 }} transition={reduced ? { duration: 0 } : { duration: 0.4 }}>
        <Wire d={`M${JX} ${Y_DMZ}V${Y_MAIL}H${MAIL.x}`} />
        <Wire d={`M${FW.x + FW.w} ${Y_DMZ}H${WEB.x}`} active={step >= 1} />
      </motion.g>

      {/* 機器 */}
      <rect x={INET.x} y={INET.y} width={INET.w} height={INET.h} rx={14} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <Label x={INET.x + INET.w / 2} y={INET.y + 26} size={13} weight={700}>
        インターネット
      </Label>

      <rect x={FW.x} y={FW.y} width={FW.w} height={FW.h} rx={10} fill={step <= 1 ? C.accentSoft : C.panel} stroke={step <= 1 ? C.accent : C.line} strokeWidth={step <= 1 ? 3 : 1.5} />
      <Label x={FW_CX} y={FW.y + 182} size={12.5} weight={700}>
        ファイアウォール
      </Label>
      <Label x={FW_CX} y={FW.y + 200} size={11} color={C.muted}>
        （FW）
      </Label>

      <motion.g initial={false} animate={{ opacity: showDmz ? 1 : 0 }} transition={reduced ? { duration: 0 } : { duration: 0.4 }}>
        <Box {...WEB} label="Webサーバ" active={step === 1 || step === 2} tone={step === 2 ? 'warn' : 'accent'} />
        <Box {...MAIL} label="メールサーバ" active={step === 1} />
      </motion.g>
      <Box {...PC} label="社員のPC" active={step === 0} />
      <Box {...FILE} label="ファイルサーバ" fontSize={12.5} />

      {/* 2 IDS：経路の外で監視し、管理者に通知 */}
      {step === 2 && (
        <Drop k="ids" reduced={reduced}>
          <line x1={IDS.x + IDS.w / 2} y1={IDS.y + IDS.h} x2={IDS.x + IDS.w / 2} y2={Y_DMZ} stroke={C.amber} strokeWidth={2} strokeDasharray="4 4" />
          <Label x={IDS.x + IDS.w / 2 - 8} y={92} size={11} anchor="end" color={C.amber}>
            通信を監視
          </Label>
          <Box {...IDS} label="IDS" sub="検知・通知" fontSize={14} active tone="amber" />
          <Box {...ADMIN} label="管理者" sub="アラート受信" fontSize={14} active tone="amber" />
          <Appear at={t(PATH_TO_IDS)} reduced={reduced}>
            <line x1={IDS.x} y1={IDS.y + IDS.h / 2} x2={ADMIN.x + ADMIN.w + 2} y2={ADMIN.y + ADMIN.h / 2} stroke={C.amber} strokeWidth={2.5} markerEnd="url(#fw-arrow-amber)" />
            <Label x={(IDS.x + ADMIN.x + ADMIN.w) / 2} y={IDS.y + IDS.h / 2 - 8} size={11} weight={700} color={C.amber}>
              ⚠ 通知
            </Label>
          </Appear>
        </Drop>
      )}

      {/* 3 IPS：経路の上に置き、不正な通信を遮断 */}
      {step === 3 && (
        <Drop k="ips" reduced={reduced}>
          <Box {...IPS} label="IPS" sub="検知・遮断" fontSize={14} active tone="accent" />
        </Drop>
      )}

      {/* 4 WAF：Webサーバの手前で HTTP の中身を検査 */}
      {step === 4 && (
        <Drop k="waf" reduced={reduced}>
          <Box {...WAF} label="WAF" sub="中身を検査" fontSize={14} active tone="accent" />
        </Drop>
      )}

      {/* FW を通ってしまう（宛先が Web なので許可）。攻撃のパケットが FW を出たあとに出す */}
      {passFw && (
        <Appear key={`pass-${step}`} at={t(FROM_NET, step >= 3 ? ATTACK_DELAY : 0)} reduced={reduced}>
          <Label x={FW_CX} y={FW.y + 64} size={12} weight={700} color={C.ok}>
            ✓ 通過
          </Label>
          <Label x={FW_CX} y={FW.y + 82} size={11} color={C.muted}>
            （Web宛て）
          </Label>
        </Appear>
      )}

      {/* パケットと結果 */}
      {/* 許可される通信を先に流し、拒否される通信はそのあとに出す（同じ線の上で2つのパケットが重ならないように） */}
      {step === 0 && (
        <g key="s0">
          <Packet path={PATH_OUT} label="閲覧" tone="info" reduced={reduced} />
          <Packet path={PATH_DENY} label="侵入" tone="warn" delay={DENY_DELAY_0} reduced={reduced} />
          <Appear at={t(PATH_OUT)} reduced={reduced}>
            <Label x={IN_INET.x + 48} y={IN_INET.y + 5} size={12} weight={700} color={C.ok}>
              ✓ 許可
            </Label>
          </Appear>
          <Appear at={t(PATH_DENY, DENY_DELAY_0)} reduced={reduced}>
            <Verdict p={STOP_FW} text="✕ 拒否" tone="warn" />
          </Appear>
        </g>
      )}
      {step === 1 && (
        <g key="s1">
          <Packet path={PATH_WEB} label="閲覧" tone="info" reduced={reduced} />
          <Packet path={PATH_DENY} label="侵入" tone="warn" delay={DENY_DELAY_1} reduced={reduced} />
          <Appear at={t(PATH_WEB)} reduced={reduced}>
            <Verdict p={AT_WEB} text="✓ 許可" tone="ok" />
          </Appear>
          <Appear at={t(PATH_DENY, DENY_DELAY_1)} reduced={reduced}>
            <Verdict p={STOP_FW} text="✕ 拒否" tone="warn" />
          </Appear>
        </g>
      )}
      {step === 2 && (
        <g key="s2">
          <Packet path={PATH_WEB} label="攻撃" tone="warn" reduced={reduced} />
          <Appear at={t(PATH_WEB)} reduced={reduced}>
            <Verdict p={AT_WEB} text="⚠ 届いてしまう" tone="warn" />
          </Appear>
        </g>
      )}
      {step === 3 && (
        <g key="s3">
          <Packet path={PATH_WEB} label="通常" tone="info" reduced={reduced} />
          <Packet path={PATH_IPS} label="攻撃" tone="warn" delay={ATTACK_DELAY} reduced={reduced} />
          <Appear at={t(PATH_WEB)} reduced={reduced}>
            <Verdict p={AT_WEB} text="✓ 通す" tone="ok" />
          </Appear>
          <Appear at={t(PATH_IPS, ATTACK_DELAY)} reduced={reduced}>
            <Verdict p={STOP_IPS} text="✕ 遮断" tone="warn" />
          </Appear>
        </g>
      )}
      {step === 4 && (
        <g key="s4">
          {/* 正常なリクエストは WAF を通って Webサーバへ（サーバに入って消える） */}
          <Packet path={PATH_INTO_WEB} label="通常" tone="info" vanish reduced={reduced} />
          <Packet path={PATH_WAF} label="攻撃" tone="warn" delay={ATTACK_DELAY} reduced={reduced} />
          <Appear at={t(PATH_INTO_WEB)} reduced={reduced}>
            <Label x={WEB.x + WEB.w / 2} y={WEB.y - 8} size={12} weight={700} color={C.ok}>
              ✓ 正常は通す
            </Label>
          </Appear>
          <Appear at={t(PATH_WAF, ATTACK_DELAY)} reduced={reduced}>
            <Verdict p={STOP_WAF} text="✕ 遮断" tone="warn" />
          </Appear>
        </g>
      )}

      <Panel step={step} />
    </Svg>
  )
}
