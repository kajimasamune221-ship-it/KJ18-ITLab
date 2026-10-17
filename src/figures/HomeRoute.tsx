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
/** 「データ」の札の高さ。中心を箱の上辺の 4 上にして乗せる */
const TOKEN_H = 22
/** 箱の上辺から「データ」の札の上端までの高さ */
const TOKEN_TOP = TOKEN_H / 2 + 4
/** 下へ縦の線が出る箱（ルータ） */
const DOWN_FROM = 3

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
        // 縦の線（ルータ → ONU）は、「データ」の札が ONU に乗っている間だけ札の上で止める（矢印の先が札に隠れないように）
        const tipY = !horizontal && step === l.to ? by - (TOKEN_TOP + 3) : by
        return (
          <g key={l.from}>
            <Line x1={ax} y1={ay} x2={bx} y2={tipY} arrow active={passed} dashed={l.medium === '電波'} />
            {/* 横の線の名前は、矢印の先と重ならない高さに置く */}
            <Label x={(ax + bx) / 2 + (horizontal ? 0 : 52)} y={(ay + by) / 2 + (horizontal ? -15 : 4)} size={11} color={C.muted}>
              {l.medium}
            </Label>
          </g>
        )
      })}

      {NODES.map((n, i) => (
        <g key={i}>
          <Box x={n.x} y={n.y} w={W} h={H} label={n.label} sub={n.sub} active={i === step} />
          {/* ルータの下からは ONU への縦の線が出るので、ルータの説明だけ線の左に寄せる */}
          {i === step && (
            <Label x={i === DOWN_FROM ? n.x + W / 2 - 10 : n.x + W / 2} y={n.y + H + 18} size={12} weight={700} color={C.accent} anchor={i === DOWN_FROM ? 'end' : 'middle'}>
              {n.note}
            </Label>
          )}
        </g>
      ))}

      <Token x={pos.x} y={pos.y - H / 2 - TOKEN_TOP + TOKEN_H / 2} label="データ" w={52} h={TOKEN_H} />
    </Svg>
  )
}
