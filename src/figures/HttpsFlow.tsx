import { motion } from 'framer-motion'
import { Box, C, Label, Svg, Token, type FigureProps } from './kit'

/**
 * HTTP と HTTPS の比較（4コマ）。0 平文で送信 → 1 盗聴で読まれる → 2 TLSで暗号化して送信 → 3 盗聴されても読めない
 */
function Row({
  y,
  title,
  secure,
  active,
  tokenAt,
  tokenLabel,
  spyText,
  serverText,
}: {
  y: number
  title: string
  secure: boolean
  active: boolean
  tokenAt: number // 0 = ブラウザ側, 1 = 途中, 2 = サーバ
  tokenLabel: string
  spyText?: string
  serverText?: string
}) {
  // 0 はブラウザの箱のすぐ右（箱の文字に重ねない）
  const xs = [200, 360, 512]
  return (
    <motion.g animate={{ opacity: active ? 1 : 0.35 }}>
      <Label x={14} y={y - 10} size={14} anchor="start" weight={700}>
        {title}
      </Label>
      <Box x={14} y={y} w={120} h={50} label="ブラウザ" />
      <Box x={586} y={y} w={120} h={50} label="Webサーバ" />
      <line x1={134} y1={y + 25} x2={586} y2={y + 25} stroke={secure ? C.ok : C.line} strokeWidth={secure ? 6 : 2} strokeOpacity={secure ? 0.35 : 1} />
      {/* 線の上を動く札（y+14〜36）と重ならないよう、線より上に置く */}
      {secure && (
        <Label x={360} y={y + 6} size={11} weight={700} color={C.ok}>
          TLSで暗号化された通信路
        </Label>
      )}
      {/* 盗聴者 */}
      <line x1={360} y1={y + 25} x2={360} y2={y + 70} stroke={C.warn} strokeWidth={1.5} strokeDasharray="4 3" />
      <rect x={300} y={y + 70} width={120} height={28} rx={6} fill={C.warnSoft} stroke={C.warn} />
      <Label x={360} y={y + 89} size={12} weight={700} color={C.warn}>
        盗聴者
      </Label>
      {spyText && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Label x={430} y={y + 89} size={12} anchor="start" weight={700} color={C.warn}>
            {spyText}
          </Label>
        </motion.g>
      )}
      {serverText && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Label x={646} y={y + 70} size={11} weight={700} color={C.ok}>
            {serverText}
          </Label>
        </motion.g>
      )}
      <Token x={xs[tokenAt]} y={y + 25} label={tokenLabel} w={118} tone={secure ? 'ok' : 'warn'} />
    </motion.g>
  )
}

export default function HttpsFlow({ step }: FigureProps) {
  return (
    <Svg w={720} h={330} title="HTTPは平文のため盗聴で読まれるが、HTTPSはTLSで暗号化されるため読まれない">
      <Row
        y={36}
        title="HTTP（暗号化なし）"
        secure={false}
        active={step <= 1}
        tokenAt={step === 0 ? 0 : 1}
        tokenLabel="pass=abc123"
        spyText={step >= 1 ? '「pass=abc123」丸見え！' : undefined}
      />
      <Row
        y={196}
        title="HTTPS（HTTP over TLS）"
        secure
        active={step >= 2}
        tokenAt={step <= 2 ? 1 : 2}
        tokenLabel="x9#Fq!2@Lm…"
        spyText={step === 3 ? '意味の分からない文字列' : undefined}
        serverText={step === 3 ? '復号→ pass=abc123' : undefined}
      />
    </Svg>
  )
}
