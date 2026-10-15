/**
 * 図解・アニメーションのコンポーネント名の一覧。
 * データ（Block.component / Question.figure）はこの名前で参照し、validate で存在を確かめる。
 * 実体は src/figures/registry.tsx（Record<FigureName, ...> なので抜けがあれば型エラーになる）
 */
export const FIGURE_NAMES = [
  'NetMapLanWan',
  'HomeRoute',
  'PacketSplit',
  'TcpHandshake',
  'OsiLayers',
  'DnsResolve',
  'ArpMac',
  'NatNapt',
  'Routing',
  'HttpsFlow',
  'SubnetCalc',
  'TransferCalc',
] as const

export type FigureName = (typeof FIGURE_NAMES)[number]

export function isFigureName(name: string): name is FigureName {
  return (FIGURE_NAMES as readonly string[]).includes(name)
}
