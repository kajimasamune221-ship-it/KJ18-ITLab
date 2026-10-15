import { describe, expect, it } from 'vitest'
import { formatIPv4, maskOf, parseIPv4, subnetInfo, toBits } from '../src/lib/subnet'
import { round, transferSeconds } from '../src/lib/transfer'

describe('サブネット計算', () => {
  it('IPv4 の読み書き', () => {
    expect(formatIPv4(parseIPv4('192.168.10.37')!)).toBe('192.168.10.37')
    expect(parseIPv4('256.1.1.1')).toBeNull()
    expect(parseIPv4('1.2.3')).toBeNull()
    expect(toBits(parseIPv4('255.0.0.1')!)).toBe('11111111000000000000000000000001')
  })
  it('マスク', () => {
    expect(formatIPv4(maskOf(24))).toBe('255.255.255.0')
    expect(formatIPv4(maskOf(26))).toBe('255.255.255.192')
    expect(formatIPv4(maskOf(8))).toBe('255.0.0.0')
  })
  it('/24 は254ホスト（CLAUDE.md の見本 q-c16-s3-007）', () => {
    const s = subnetInfo(parseIPv4('192.168.10.0')!, 24)
    expect(s.hosts).toBe(254)
    expect(formatIPv4(s.broadcast)).toBe('192.168.10.255')
  })
  it('172.16.5.70/26', () => {
    const s = subnetInfo(parseIPv4('172.16.5.70')!, 26)
    expect(formatIPv4(s.network)).toBe('172.16.5.64')
    expect(formatIPv4(s.broadcast)).toBe('172.16.5.127')
    expect(formatIPv4(s.firstHost)).toBe('172.16.5.65')
    expect(formatIPv4(s.lastHost)).toBe('172.16.5.126')
    expect(s.hosts).toBe(62)
  })
  it('/30 は2ホスト、上位ビットが1のアドレスでも符号が崩れない', () => {
    const s = subnetInfo(parseIPv4('200.1.2.5')!, 30)
    expect(formatIPv4(s.network)).toBe('200.1.2.4')
    expect(s.hosts).toBe(2)
  })
})

describe('伝送時間', () => {
  it('10Mバイト・100Mビット/秒・80％ → 1秒（CLAUDE.md の見本 q-c16-s1-004）', () => {
    expect(transferSeconds(10, 'Mバイト', 100, 'Mビット/秒', 0.8)).toBeCloseTo(1)
  })
  it('120Mバイト・1Gビット/秒・60％ → 1.6秒', () => {
    expect(round(transferSeconds(120, 'Mバイト', 1, 'Gビット/秒', 0.6))).toBe('1.6')
  })
})
