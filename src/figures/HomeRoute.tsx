import { Box, C, Label, Line, Svg, Token, type FigureProps } from './kit'

/**
 * 家庭からインターネットへのデータの道すじ（7コマ）。
 * 0 スマホ → 1 無線LANアクセスポイント → 2 スイッチングハブ → 3 ルータ → 4 ONU → 5 ISP → 6 サーバ
 */
const NODES = [
  { x: 20, y: 40, label: 'スマホ', sub: '送信元', note: 'データを電波で送る' },
  { x: 200, y: 40, label: '無線LAN', sub: 'アクセスポイント', note: '電波 ⇔ 有線LAN' },
  { x: 380, y: 40, label: 'スイッチング', sub: 'ハブ', note: 'MACアドレスを見て転送' },
  { x: 560, y: 40, label: 'ルータ', sub: '家の出入口', note: 'IPアドレスを見て転送' },
  { x: 560, y: 210, label: 'ONU', sub: '光回線終端装置', note: '電気信号 ⇔ 光信号' },
  { x: 330, y: 210, label: 'ISP', sub: '接続事業者', note: 'インターネットへ中継' },
  { x: 40, y: 210, label: 'Webサーバ', sub: 'インターネット上', note: 'データが届く' },
] as const

const W = 124
const H = 54

function center(i: number) {
  return { x: NODES[i].x + W / 2, y: NODES[i].y + H / 2 }
}

const LINKS = [
  { from: 0, to: 1, medium: '電波' },
  { from: 1, to: 2, medium: 'ケーブル' },
  { from: 2, to: 3, medium: 'ケーブル' },
  { from: 3, to: 4, medium: 'ケーブル' },
  { from: 4, to: 5, medium: '光ファイバ' },
  { from: 5, to: 6, medium: 'インターネット' },
]

export default function HomeRoute({ step }: FigureProps) {
  const pos = center(Math.min(step, NODES.length - 1))
  return (
    <Svg w={720} h={320} title="スマホからインターネット上のサーバまでデータが届く道すじ">
      {/* 家の中 */}
      {/* 見出しは「データ」の札（箱の上に乗る）と重ならないよう、枠の上端に寄せる */}
      <rect x={8} y={4} width={704} height={116} rx={12} fill="none" stroke={C.line} strokeDasharray="5 5" />
      <Label x={20} y={19} size={12} anchor="start" color={C.muted}>
        家庭内LAN
      </Label>

      {LINKS.map((l) => {
        const a = center(l.from)
        const b = center(l.to)
        const passed = step > l.from
        const horizontal = a.y === b.y
        const ax = horizontal ? (a.x < b.x ? a.x + W / 2 : a.x - W / 2) : a.x
        const bx = horizontal ? (a.x < b.x ? b.x - W / 2 : b.x + W / 2) : b.x
        const ay = horizontal ? a.y : a.y + H / 2
        const by = horizontal ? b.y : b.y - H / 2
        return (
          <g key={l.from}>
            <Line x1={ax} y1={ay} x2={bx} y2={by} arrow active={passed} dashed={l.medium === '電波'} />
            {/* 横の線の名前は、強調時に大きくなる矢印の先と重ならない高さに置く */}
            <Label x={(ax + bx) / 2 + (horizontal ? 0 : 52)} y={(ay + by) / 2 + (horizontal ? -15 : 4)} size={11} color={C.muted}>
              {l.medium}
            </Label>
          </g>
        )
      })}

      {NODES.map((n, i) => (
        <g key={i}>
          <Box x={n.x} y={n.y} w={W} h={H} label={n.label} sub={n.sub} active={i === step} />
          {i === step && (
            <Label x={n.x + W / 2} y={n.y + H + 18} size={12} weight={700} color={C.accent}>
              {n.note}
            </Label>
          )}
        </g>
      ))}

      <Token x={pos.x} y={pos.y - H / 2 - 4} label="データ" w={52} />
    </Svg>
  )
}
