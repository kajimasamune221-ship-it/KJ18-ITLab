import type { ComponentType } from 'react'
import type { FigureName } from './names'
import type { FigureProps } from './kit'
import Placeholder from './Placeholder'
import HomeRoute from './HomeRoute'
import PacketSplit from './PacketSplit'

function todo(name: string): ComponentType<FigureProps> {
  return function Todo() {
    return <Placeholder name={name} />
  }
}

/** 図解・アニメーションの実体。interactive は対話型ツール（StepPlayer を使わない） */
export const FIGURES: Record<FigureName, { component: ComponentType<FigureProps>; interactive?: boolean }> = {
  NetMapLanWan: { component: todo('NetMapLanWan') },
  HomeRoute: { component: HomeRoute },
  PacketSplit: { component: PacketSplit },
  TcpHandshake: { component: todo('TcpHandshake') },
  OsiLayers: { component: todo('OsiLayers') },
  DnsResolve: { component: todo('DnsResolve') },
  ArpMac: { component: todo('ArpMac') },
  NatNapt: { component: todo('NatNapt') },
  Routing: { component: todo('Routing') },
  HttpsFlow: { component: todo('HttpsFlow') },
  SubnetCalc: { component: todo('SubnetCalc'), interactive: true },
  TransferCalc: { component: todo('TransferCalc'), interactive: true },
}
