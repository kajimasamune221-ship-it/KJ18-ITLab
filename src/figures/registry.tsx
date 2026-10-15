import type { ComponentType } from 'react'
import type { FigureName } from './names'
import type { FigureProps } from './kit'
import HomeRoute from './HomeRoute'
import PacketSplit from './PacketSplit'
import NetMapLanWan from './NetMapLanWan'
import TcpHandshake from './TcpHandshake'
import OsiLayers from './OsiLayers'
import DnsResolve from './DnsResolve'
import ArpMac from './ArpMac'
import NatNapt from './NatNapt'
import Routing from './Routing'
import HttpsFlow from './HttpsFlow'
import SubnetCalc from './SubnetCalc'
import TransferCalc from './TransferCalc'

/** 図解・アニメーションの実体。interactive は対話型ツール（StepPlayer を使わない） */
export const FIGURES: Record<FigureName, { component: ComponentType<FigureProps>; interactive?: boolean }> = {
  NetMapLanWan: { component: NetMapLanWan },
  HomeRoute: { component: HomeRoute },
  PacketSplit: { component: PacketSplit },
  TcpHandshake: { component: TcpHandshake },
  OsiLayers: { component: OsiLayers },
  DnsResolve: { component: DnsResolve },
  ArpMac: { component: ArpMac },
  NatNapt: { component: NatNapt },
  Routing: { component: Routing },
  HttpsFlow: { component: HttpsFlow },
  SubnetCalc: { component: SubnetCalc, interactive: true },
  TransferCalc: { component: TransferCalc, interactive: true },
}
