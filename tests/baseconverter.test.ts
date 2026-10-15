import { describe, expect, it } from 'vitest'
import {
  bin8,
  bitsOf,
  divisionSteps,
  fmt,
  groupBits,
  parseBinary,
  parseDecimal,
  signedOf,
  stepValue,
  toBase,
  toByte,
  twosComplementSteps,
  valueOf,
  weightTerms,
} from '../src/lib/baseconverter'

describe('入力の読み取り', () => {
  it('10進数は −128〜255 の整数だけ', () => {
    expect(parseDecimal('42')).toBe(42)
    expect(parseDecimal('-128')).toBe(-128)
    expect(parseDecimal('255')).toBe(255)
    expect(parseDecimal('256')).toBeNull()
    expect(parseDecimal('-129')).toBeNull()
    expect(parseDecimal('')).toBeNull()
    expect(parseDecimal('-')).toBeNull()
    expect(parseDecimal('1.5')).toBeNull()
    expect(Object.is(parseDecimal('-0'), 0)).toBe(true)
  })
  it('全角の数字・マイナスも読める', () => {
    expect(parseDecimal('４２')).toBe(42)
    expect(parseDecimal('−４２')).toBe(-42)
    expect(parseDecimal('ー5')).toBe(-5)
    expect(parseDecimal(' 7 ')).toBe(7)
  })
  it('2進数は0と1の1〜8桁', () => {
    expect(parseBinary('11010110')).toBe(214)
    expect(parseBinary('1101 0110')).toBe(214)
    expect(parseBinary('101')).toBe(5)
    expect(parseBinary('１０１')).toBe(5)
    expect(parseBinary('102')).toBeNull()
    expect(parseBinary('111111111')).toBeNull()
    expect(parseBinary('')).toBeNull()
  })
})

describe('8ビットと2の補数', () => {
  it('負の数は2の補数のビット列になる', () => {
    expect(bin8(toByte(-42))).toBe('11010110')
    expect(bin8(toByte(-1))).toBe('11111111')
    expect(bin8(toByte(-128))).toBe('10000000')
    expect(bin8(toByte(127))).toBe('01111111')
    expect(bitsOf(5)).toEqual([0, 0, 0, 0, 0, 1, 0, 1])
  })
  it('同じビット列でも読み方で値が変わる', () => {
    expect(signedOf(0b11010110)).toBe(-42)
    expect(valueOf(0b11010110, false)).toBe(214)
    expect(valueOf(0b11111111, true)).toBe(-1)
    expect(signedOf(0b01111111)).toBe(127)
  })
  it('反転して1を足す手順', () => {
    expect(twosComplementSteps(-42)).toEqual({ abs: 42, absBits: '00101010', inverted: '11010101', result: '11010110' })
    expect(twosComplementSteps(-1)).toEqual({ abs: 1, absBits: '00000001', inverted: '11111110', result: '11111111' })
    expect(twosComplementSteps(-128)).toEqual({ abs: 128, absBits: '10000000', inverted: '01111111', result: '10000000' })
    expect(twosComplementSteps(0)).toBeNull()
    expect(twosComplementSteps(-129)).toBeNull()
  })
  it('各桁の重みの和が値になる（2の補数では先頭が −128）', () => {
    for (let b = 0; b < 256; b++) {
      expect(weightTerms(b, false).reduce((s, x) => s + x, 0)).toBe(b)
      expect(weightTerms(b, true).reduce((s, x) => s + x, 0)).toBe(signedOf(b))
    }
    expect(weightTerms(0b11010110, true)).toEqual([-128, 64, 16, 4, 2])
  })
  it('1増やす・減らすと範囲の端で反対側に回る', () => {
    expect(stepValue(127, 1, true)).toEqual({ value: -128, overflow: true })
    expect(stepValue(-128, -1, true)).toEqual({ value: 127, overflow: true })
    expect(stepValue(255, 1, false)).toEqual({ value: 0, overflow: true })
    expect(stepValue(0, -1, false)).toEqual({ value: 255, overflow: true })
    expect(stepValue(41, 1, false)).toEqual({ value: 42, overflow: false })
  })
})

describe('基数変換', () => {
  it('2・8・16進数', () => {
    expect(toBase(42, 2)).toBe('101010')
    expect(toBase(42, 8)).toBe('52')
    expect(toBase(42, 16)).toBe('2A')
    expect(toBase(214, 16)).toBe('D6')
    expect(toBase(255, 8)).toBe('377')
  })
  it('3桁・4桁ずつ区切ると8進数・16進数の各桁になる', () => {
    expect(groupBits('11010110', 3).map((g) => g.bits)).toEqual(['011', '010', '110'])
    expect(groupBits('11010110', 3).map((g) => g.digit).join('')).toBe('326')
    expect(groupBits('11010110', 4).map((g) => g.digit).join('')).toBe('D6')
    expect(groupBits('101', 4)).toEqual([{ bits: '0101', value: 5, digit: '5' }])
    expect(groupBits('0', 3)).toEqual([{ bits: '000', value: 0, digit: '0' }])
    for (let n = 1; n < 256; n++) {
      const b = n.toString(2)
      expect(groupBits(b, 3).map((g) => g.digit).join('')).toBe(toBase(n, 8))
      expect(groupBits(b, 4).map((g) => g.digit).join('')).toBe(toBase(n, 16))
    }
  })
  it('割り算の余りを下から読む', () => {
    const d = divisionSteps(42, 2)
    expect(d.map((s) => s.remainder).reverse().join('')).toBe('101010')
    expect(d[0]).toEqual({ dividend: 42, quotient: 21, remainder: 0 })
    expect(divisionSteps(214, 16)).toEqual([
      { dividend: 214, quotient: 13, remainder: 6 },
      { dividend: 13, quotient: 0, remainder: 13 },
    ])
    expect(divisionSteps(0, 2)).toEqual([{ dividend: 0, quotient: 0, remainder: 0 }])
  })
  it('表示のマイナスは記号 −（U+2212）', () => {
    expect(fmt(-42)).toBe('−42')
    expect(fmt(7)).toBe('7')
  })
})
