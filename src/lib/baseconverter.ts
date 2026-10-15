/** 基数変換と8ビットの2の補数（BaseConverter 用） */

/** 8ビットの各桁の重み（先頭が 2^7） */
export const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1] as const
/** 10進数の入力で受け付ける範囲（2の補数の最小 −128 〜 符号なしの最大 255） */
export const DEC_MIN = -128
export const DEC_MAX = 255

/** 全角の数字・マイナス・空白を半角にそろえ、空白を取り除く（日本語入力のままでも読めるように） */
export function normalize(s: string): string {
  return s
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[−－‐ー―]/g, '-')
    .replace(/＋/g, '+')
    .replace(/[\s_]/g, '')
}

/** 10進数の整数（−128〜255）を読む。読めなければ null */
export function parseDecimal(s: string): number | null {
  const t = normalize(s)
  if (!/^[+-]?\d{1,4}$/.test(t)) return null
  const n = Number(t)
  if (n < DEC_MIN || n > DEC_MAX) return null
  return n || 0 // −0 を 0 にする
}

/** 2進数（0と1を1〜8桁）を読み、符号なしの値（0〜255）を返す。読めなければ null */
export function parseBinary(s: string): number | null {
  const t = normalize(s)
  if (!/^[01]{1,8}$/.test(t)) return null
  return parseInt(t, 2)
}

/** 整数を8ビットのビット列（0〜255）にする。負の数は2の補数になる */
export function toByte(v: number): number {
  return ((v % 256) + 256) % 256
}

/** 8ビットのビット列を2の補数として読んだ値（−128〜127） */
export function signedOf(b: number): number {
  return b >= 128 ? b - 256 : b
}

/** ビット列の読み方に合わせた10進数の値 */
export function valueOf(b: number, signed: boolean): number {
  return signed ? signedOf(b) : b
}

/** 8桁の2進数の文字列 */
export function bin8(b: number): string {
  return toByte(b).toString(2).padStart(8, '0')
}

/** 8ビットの各桁（先頭から） */
export function bitsOf(b: number): (0 | 1)[] {
  return bin8(b)
    .split('')
    .map((c) => (c === '1' ? 1 : 0))
}

/** 0以上の整数を2・8・16進数の文字列にする（英字は大文字） */
export function toBase(n: number, base: 2 | 8 | 16): string {
  return n.toString(base).toUpperCase()
}

export interface BitGroup {
  /** 区切った桁（左に0を補ったもの） */
  bits: string
  /** その組の値（0〜15） */
  value: number
  /** 1桁の数字（10〜15 は A〜F） */
  digit: string
}

/** ビット列を右から size 桁ずつに区切り、各組を1桁に直す（8進数は3桁ずつ、16進数は4桁ずつ） */
export function groupBits(bits: string, size: 3 | 4): BitGroup[] {
  const len = Math.max(size, Math.ceil(bits.length / size) * size)
  const padded = bits.padStart(len, '0')
  const out: BitGroup[] = []
  for (let i = 0; i < len; i += size) {
    const g = padded.slice(i, i + size)
    const value = parseInt(g, 2)
    out.push({ bits: g, value, digit: value.toString(16).toUpperCase() })
  }
  return out
}

/** 1になっている桁の重み。2の補数として読むときは先頭の桁の重みを −128 にする */
export function weightTerms(b: number, signed: boolean): number[] {
  return bitsOf(b).flatMap((bit, i) => (bit ? [i === 0 && signed ? -WEIGHTS[0] : WEIGHTS[i]] : []))
}

export interface TwosSteps {
  /** 絶対値 */
  abs: number
  /** ① 絶対値の8ビット表現 */
  absBits: string
  /** ② 0と1を反転したもの */
  inverted: string
  /** ③ 1を足したもの（＝2の補数） */
  result: string
}

/** 負の数 n（−128〜−1）を8ビットの2の補数にする手順：絶対値を2進数に → 反転 → 1を足す。範囲外は null */
export function twosComplementSteps(n: number): TwosSteps | null {
  if (!Number.isInteger(n) || n >= 0 || n < -128) return null
  const abs = -n
  return { abs, absBits: bin8(abs), inverted: bin8(~abs & 255), result: bin8(toByte(n)) }
}

export interface DivStep {
  dividend: number
  quotient: number
  remainder: number
}

/** 基数で割っていく変換の筆算（余りを下から読むと base 進数になる） */
export function divisionSteps(n: number, base: number): DivStep[] {
  if (n === 0) return [{ dividend: 0, quotient: 0, remainder: 0 }]
  const out: DivStep[] = []
  for (let x = n; x > 0; x = Math.floor(x / base)) out.push({ dividend: x, quotient: Math.floor(x / base), remainder: x % base })
  return out
}

/** 1増やす・減らす。読み方の範囲（符号なし 0〜255／2の補数 −128〜127）を超えたら反対側に回る（オーバーフロー） */
export function stepValue(v: number, delta: number, signed: boolean): { value: number; overflow: boolean } {
  const raw = v + delta
  const value = valueOf(toByte(raw), signed)
  return { value, overflow: value !== raw }
}

/** 表示用：負の数のマイナスを「−」で書く */
export function fmt(n: number): string {
  return n < 0 ? `−${-n}` : String(n)
}
