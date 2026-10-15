/** 伝送時間の計算（TransferCalc 用）。試験の慣例どおり 1K=1000、1バイト=8ビット とする */

export const SIZE_UNITS = { Kバイト: 1e3, Mバイト: 1e6, Gバイト: 1e9 } as const
export const SPEED_UNITS = { 'kビット/秒': 1e3, 'Mビット/秒': 1e6, 'Gビット/秒': 1e9 } as const
export type SizeUnit = keyof typeof SIZE_UNITS
export type SpeedUnit = keyof typeof SPEED_UNITS

/** 伝送時間（秒）＝ データ量(bit) ÷ (回線速度(bit/秒) × 伝送効率) */
export function transferSeconds(size: number, sizeUnit: SizeUnit, speed: number, speedUnit: SpeedUnit, efficiency: number): number {
  const bits = size * SIZE_UNITS[sizeUnit] * 8
  const effective = speed * SPEED_UNITS[speedUnit] * efficiency
  return bits / effective
}

/** 表示用：有効数字をそろえ、浮動小数点の誤差（0.30000000000000004 など）を消す */
export function round(n: number, digits = 4): string {
  if (!Number.isFinite(n)) return '—'
  return String(Number(n.toPrecision(digits)))
}
