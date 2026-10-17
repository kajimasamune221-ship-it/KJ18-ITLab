import { motion } from 'framer-motion'
import { Box, C, Label, Line, Svg, Token, type FigureProps } from './kit'

/**
 * NAPT（5コマ）。0 2台がアクセス → 1 PC-Aを変換 → 2 PC-Bを変換 → 3 応答が届く → 4 変換表で振り分け
 */
const PCA = { x: 14, y: 20, w: 150, h: 54 }
const PCB = { x: 14, y: 150, w: 150, h: 54 }
const ROUTER = { x: 280, y: 78, w: 160, h: 64 }
const SERVER = { x: 556, y: 78, w: 150, h: 64 }
const GLOBAL = '203.0.113.5'

const ROWS = [
  { inner: '192.168.1.10:50001', outer: `${GLOBAL}:60001`, pc: 'PC-A', from: 1 },
  { inner: '192.168.1.11:50001', outer: `${GLOBAL}:60002`, pc: 'PC-B', from: 2 },
]

const mid = (b: typeof PCA) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

export default function NatNapt({ step }: FigureProps) {
  const a = mid(PCA)
  const b = mid(PCB)
  const r = mid(ROUTER)
  const s = mid(SERVER)

  // パケット A・B の位置
  const posA = step === 0 ? { x: a.x + 60, y: a.y + 38 } : step === 1 || step === 2 ? { x: s.x - 110, y: s.y - 30 } : step === 3 ? { x: r.x + 120, y: r.y - 30 } : { x: a.x + 60, y: a.y + 38 }
  const posB = step <= 1 ? { x: b.x + 60, y: b.y + 38 } : step === 2 ? { x: s.x - 110, y: s.y + 30 } : step === 3 ? { x: r.x + 120, y: r.y + 30 } : { x: b.x + 60, y: b.y + 38 }

  return (
    <Svg w={720} h={340} title="NAPTでプライベートIPアドレスとポート番号をグローバルIPアドレスと別のポート番号に変換する">
      {/* 家庭内の枠は、PC-B の下のパケット B まで囲む高さにする */}
      <rect x={6} y={8} width={260} height={224} rx={12} fill="none" stroke={C.line} strokeDasharray="5 5" />
      <Label x={18} y={248} size={11} anchor="start" color={C.muted}>
        家庭内（プライベートIPアドレス）
      </Label>
      {/* インターネット側の見出しは変換表に隠れないよう、Webサーバの下に置く */}
      <Label x={SERVER.x + SERVER.w / 2} y={SERVER.y + SERVER.h + 20} size={11} color={C.muted}>
        インターネット側
      </Label>
      <Label x={SERVER.x + SERVER.w / 2} y={SERVER.y + SERVER.h + 35} size={11} color={C.muted}>
        （グローバルIPアドレス）
      </Label>

      <Line x1={PCA.x + PCA.w} y1={a.y} x2={ROUTER.x} y2={r.y - 14} active={step === 1 || step === 4} />
      <Line x1={PCB.x + PCB.w} y1={b.y} x2={ROUTER.x} y2={r.y + 14} active={step === 2 || step === 4} />
      <Line x1={ROUTER.x + ROUTER.w} y1={r.y} x2={SERVER.x} y2={s.y} active={step >= 1 && step <= 3} />

      <Box x={PCA.x} y={PCA.y} w={PCA.w} h={PCA.h} label="PC-A" sub="192.168.1.10" active={step === 0 || step === 1 || step === 4} />
      <Box x={PCB.x} y={PCB.y} w={PCB.w} h={PCB.h} label="PC-B" sub="192.168.1.11" active={step === 0 || step === 2 || step === 4} />
      <Box x={ROUTER.x} y={ROUTER.y} w={ROUTER.w} h={ROUTER.h} label="ルータ（NAPT）" sub={`外側 ${GLOBAL}`} active={step >= 1} fontSize={13} />
      <Box x={SERVER.x} y={SERVER.y} w={SERVER.w} h={SERVER.h} label="Webサーバ" sub="198.51.100.20:443" active={step === 3} />

      <Token x={posA.x} y={posA.y} label="A" w={26} />
      <Token x={posB.x} y={posB.y} label="B" w={26} tone="info" />

      {/* 書き換えの説明 */}
      {step >= 1 && step <= 2 && (
        <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={286} y={20} width={420} height={40} rx={8} fill={C.bg} stroke={C.accent} />
          <Label x={496} y={36} size={11} mono>
            送信元 {ROWS[step - 1].inner}
          </Label>
          <Label x={496} y={53} size={11} mono weight={700} color={C.accent}>
            ↓ 書き換え {ROWS[step - 1].outer}
          </Label>
        </motion.g>
      )}
      {step === 3 && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={286} y={20} width={420} height={40} rx={8} fill={C.bg} stroke={C.info} />
          <Label x={496} y={36} size={11} mono>
            応答の宛先 {GLOBAL}:60001 と :60002
          </Label>
          <Label x={496} y={53} size={11} color={C.muted}>
            サーバからは家の中のPCは見えない（グローバルIPしか分からない）
          </Label>
        </motion.g>
      )}

      {/* 変換表 */}
      <g>
        <rect x={286} y={196} width={420} height={128} rx={8} fill={C.panel} stroke={step >= 1 ? C.accent : C.line} strokeWidth={step >= 1 ? 2 : 1} />
        <Label x={496} y={216} size={12} weight={700}>
          ルータの変換表
        </Label>
        <Label x={396} y={240} size={11} color={C.muted}>
          内側（プライベートIP:ポート）
        </Label>
        <Label x={606} y={240} size={11} color={C.muted}>
          外側（グローバルIP:ポート）
        </Label>
        <line x1={296} y1={248} x2={696} y2={248} stroke={C.line} />
        {ROWS.map((row, i) => (
          <motion.g key={row.pc} initial={false} animate={{ opacity: step >= row.from ? 1 : 0 }}>
            {step === 4 && <rect x={292} y={254 + i * 30} width={408} height={26} rx={4} fill={C.accentSoft} />}
            <Label x={396} y={272 + i * 30} size={11.5} mono>
              {row.inner}（{row.pc}）
            </Label>
            <Label x={496} y={272 + i * 30} size={12}>
              ⇔
            </Label>
            <Label x={606} y={272 + i * 30} size={11.5} mono weight={700}>
              {row.outer}
            </Label>
          </motion.g>
        ))}
      </g>
      {/* 振り分けの説明は、ルータの真下（変換表との間）に置く */}
      {step === 4 && (
        <Label x={r.x} y={ROUTER.y + ROUTER.h + 32} size={12} weight={700} color={C.accent}>
          ポート番号で振り分ける
        </Label>
      )}
    </Svg>
  )
}
