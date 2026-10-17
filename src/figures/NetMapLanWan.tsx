import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Box, C, Label, Line, Svg, type FigureProps } from './kit'

type Part = 'home' | 'school' | 'wan' | 'internet' | 'isp'

/** コマごとに強調する部分（5コマ） */
const STEP_PART: Part[] = ['home', 'school', 'wan', 'internet', 'isp']

const PART_NOTE: Record<Part, string> = {
  home: '家庭のLAN：家の中の機器どうしをつなぐ',
  school: '学校のLAN：校舎の中の機器どうしをつなぐ',
  wan: 'WAN：離れたLANどうしを通信事業者の回線で結ぶ',
  internet: 'インターネット：世界中のネットワークを相互につないだもの',
  isp: 'ISP：インターネットへの接続サービスを提供する事業者',
}

/**
 * LAN・WAN・インターネットの全体図（5コマ）。各部分をクリック（タップ）すると強調できる
 */
export default function NetMapLanWan({ step }: FigureProps) {
  const [picked, setPicked] = useState<Part | null>(null)
  useEffect(() => setPicked(null), [step])
  const focus = picked ?? STEP_PART[step] ?? 'home'
  const on = (p: Part) => focus === p
  const click = (p: Part) => ({
    onClick: () => setPicked(p),
    style: { cursor: 'pointer' },
    role: 'button',
    'aria-label': PART_NOTE[p],
  })

  return (
    <div>
      <Svg w={720} h={340} title="家庭LAN・学校LANがISPを経由してインターネットにつながり、離れた学校どうしはWANで結ばれる">
        {/* インターネット */}
        <g {...click('internet')}>
          <motion.ellipse cx={600} cy={120} rx={108} ry={80} fill={on('internet') ? C.accentSoft : C.panel} stroke={on('internet') ? C.accent : C.line} animate={{ strokeWidth: on('internet') ? 3 : 1.5 }} />
          <Label x={600} y={112} size={16} weight={700}>
            インターネット
          </Label>
          <Label x={600} y={134} size={11} color={C.muted}>
            世界中のネットワーク
          </Label>
        </g>

        {/* 接続線 */}
        <Line x1={225} y1={80} x2={330} y2={120} active={on('isp') || on('home')} />
        <Line x1={225} y1={225} x2={330} y2={140} active={on('isp') || on('school')} />
        <Line x1={450} y1={130} x2={492} y2={125} active={on('isp') || on('internet')} />

        <g {...click('isp')}>
          <Box x={330} y={105} w={120} h={52} label="ISP" sub="接続事業者" active={on('isp')} />
        </g>

        {/* 家庭LAN */}
        <g {...click('home')}>
          <rect x={14} y={20} width={212} height={120} rx={12} fill={on('home') ? C.accentSoft : 'transparent'} stroke={on('home') ? C.accent : C.line} strokeWidth={on('home') ? 3 : 1.5} strokeDasharray="6 4" />
          <Label x={26} y={40} size={13} anchor="start" weight={700}>
            家庭のLAN
          </Label>
          <Box x={26} y={56} w={56} h={34} label="PC" fontSize={12} />
          <Box x={90} y={56} w={56} h={34} label="スマホ" fontSize={12} />
          <Box x={26} y={98} w={56} h={30} label="ゲーム機" fontSize={10} />
          <Box x={156} y={64} w={60} h={34} label="ルータ" fontSize={12} />
        </g>

        {/* 学校LAN */}
        <g {...click('school')}>
          <rect x={14} y={170} width={212} height={110} rx={12} fill={on('school') ? C.accentSoft : 'transparent'} stroke={on('school') || on('wan') ? C.accent : C.line} strokeWidth={on('school') || on('wan') ? 3 : 1.5} strokeDasharray="6 4" />
          <Label x={26} y={190} size={13} anchor="start" weight={700}>
            学校（本校）のLAN
          </Label>
          <Box x={26} y={204} w={56} h={34} label="PC" fontSize={12} />
          <Box x={90} y={204} w={56} h={34} label="PC" fontSize={12} />
          <Box x={26} y={244} w={70} h={28} label="サーバ" fontSize={11} />
          <Box x={156} y={208} w={60} h={34} label="ルータ" fontSize={12} />
        </g>

        {/* WAN：本校と分校 */}
        <g {...click('wan')}>
          <Line x1={186} y1={282} x2={186} y2={322} active={on('wan')} />
          <Line x1={186} y1={322} x2={470} y2={322} active={on('wan')} dashed />
          <Line x1={470} y1={322} x2={470} y2={302} active={on('wan')} />
          <Label x={330} y={314} size={11} weight={on('wan') ? 700 : 400} color={on('wan') ? C.accent : C.muted}>
            通信事業者の回線（WAN）
          </Label>
          <rect x={400} y={232} width={300} height={70} rx={12} fill={on('wan') ? C.accentSoft : 'transparent'} stroke={on('wan') ? C.accent : C.line} strokeWidth={on('wan') ? 3 : 1.5} strokeDasharray="6 4" />
          <Label x={412} y={252} size={13} anchor="start" weight={700}>
            離れた分校のLAN
          </Label>
          <Box x={412} y={262} w={56} h={30} label="PC" fontSize={12} />
          <Box x={476} y={262} w={56} h={30} label="PC" fontSize={12} />
          <Box x={630} y={262} w={60} h={30} label="ルータ" fontSize={12} />
        </g>
      </Svg>
      {/* 図の文字は広い画面で拡大されるので、図の下の説明も lg 以上で一回り大きくする */}
      <p className="mt-1 text-center text-sm font-bold text-teal-800 lg:mt-2 lg:text-base dark:text-teal-300">
        {PART_NOTE[focus]}
        <span className="block text-xs font-normal text-slate-500 sm:ml-2 sm:inline lg:text-sm dark:text-slate-400">（図の各部分をタップすると強調できます）</span>
      </p>
    </div>
  )
}
