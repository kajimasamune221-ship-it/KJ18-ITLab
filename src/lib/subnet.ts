/** IPv4 とサブネットの計算（SubnetCalc 用） */

export function parseIPv4(s: string): number | null {
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!m) return null
  const o = m.slice(1).map(Number)
  if (o.some((x) => x > 255)) return null
  return ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3]
}

export function formatIPv4(n: number): string {
  return [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.')
}

export function toBits(n: number): string {
  return (n >>> 0).toString(2).padStart(32, '0')
}

export function maskOf(prefix: number): number {
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
}

export interface SubnetInfo {
  mask: number
  network: number
  broadcast: number
  firstHost: number
  lastHost: number
  /** ホストに割り当てられる数（2^ホスト部 − 2） */
  hosts: number
}

/** /8〜/30 を想定（/31・/32 は扱わない） */
export function subnetInfo(ip: number, prefix: number): SubnetInfo {
  const mask = maskOf(prefix)
  const network = (ip & mask) >>> 0
  const broadcast = (network | (~mask >>> 0)) >>> 0
  return { mask, network, broadcast, firstHost: network + 1, lastHost: broadcast - 1, hosts: 2 ** (32 - prefix) - 2 }
}
