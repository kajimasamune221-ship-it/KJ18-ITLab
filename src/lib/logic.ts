/** 論理演算（LogicCircuit 用）。値は 0 / 1 で扱う */

export type Bit = 0 | 1

export type GateKind = 'AND' | 'OR' | 'NOT' | 'XOR' | 'NAND' | 'NOR'

export const GATE_KINDS: GateKind[] = ['AND', 'OR', 'NOT', 'XOR', 'NAND', 'NOR']

export interface GateInfo {
  kind: GateKind
  /** 日本語の名前 */
  ja: string
  /** 試験で使う記号の式（NOT は上線を別に描くので本体だけ） */
  formula: string
  /** 入力の数 */
  inputs: 1 | 2
  /** ひとことで言うと */
  rule: string
}

export const GATES: Record<GateKind, GateInfo> = {
  AND: { kind: 'AND', ja: '論理積', formula: 'A・B', inputs: 2, rule: '両方が 1 のときだけ 1。どちらかが 0 なら 0' },
  OR: { kind: 'OR', ja: '論理和', formula: 'A＋B', inputs: 2, rule: 'どちらかが 1 なら 1。両方が 0 のときだけ 0' },
  NOT: { kind: 'NOT', ja: '否定', formula: 'A', inputs: 1, rule: '入力は1つ。0 と 1 を反転する（0→1、1→0）' },
  XOR: { kind: 'XOR', ja: '排他的論理和', formula: 'A⊕B', inputs: 2, rule: '2つが異なるとき 1、同じとき 0' },
  NAND: { kind: 'NAND', ja: '否定論理積', formula: 'A・B', inputs: 2, rule: 'AND の結果を反転。両方が 1 のときだけ 0' },
  NOR: { kind: 'NOR', ja: '否定論理和', formula: 'A＋B', inputs: 2, rule: 'OR の結果を反転。両方が 0 のときだけ 1' },
}

export const not = (a: Bit): Bit => (a === 1 ? 0 : 1)
export const and = (a: Bit, b: Bit): Bit => (a === 1 && b === 1 ? 1 : 0)
export const or = (a: Bit, b: Bit): Bit => (a === 1 || b === 1 ? 1 : 0)
export const xor = (a: Bit, b: Bit): Bit => (a !== b ? 1 : 0)

/** ゲートの出力。NOT は A だけを使う */
export function gate(kind: GateKind, a: Bit, b: Bit): Bit {
  switch (kind) {
    case 'AND':
      return and(a, b)
    case 'OR':
      return or(a, b)
    case 'NOT':
      return not(a)
    case 'XOR':
      return xor(a, b)
    case 'NAND':
      return not(and(a, b))
    case 'NOR':
      return not(or(a, b))
  }
}

/** 入力の全組合せ（真理値表の行の順：00, 01, 10, 11） */
export const ALL_INPUTS: [Bit, Bit][] = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
]

export interface TruthRow {
  a: Bit
  b: Bit
  out: Record<GateKind, Bit>
}

export function truthTable(): TruthRow[] {
  return ALL_INPUTS.map(([a, b]) => ({
    a,
    b,
    out: Object.fromEntries(GATE_KINDS.map((k) => [k, gate(k, a, b)])) as Record<GateKind, Bit>,
  }))
}

/**
 * ド・モルガンの法則
 * - 第1法則：not(A and B) = (not A) or (not B)
 * - 第2法則：not(A or B) = (not A) and (not B)
 * wrong = true のときは、右辺の and／or を入れ替え忘れた「よくある間違い」の式で比べる
 */
export type DeMorganLaw = 1 | 2

export interface DeMorganRow {
  a: Bit
  b: Bit
  /** かっこの中（第1法則は A and B、第2法則は A or B） */
  inner: Bit
  /** 左辺 not(…) */
  left: Bit
  notA: Bit
  notB: Bit
  /** 右辺 */
  right: Bit
  equal: boolean
}

export function deMorganRows(law: DeMorganLaw, wrong = false): DeMorganRow[] {
  return ALL_INPUTS.map(([a, b]) => {
    const inner = law === 1 ? and(a, b) : or(a, b)
    const left = not(inner)
    const notA = not(a)
    const notB = not(b)
    // 正しくは中の演算子を入れ替える（and → or、or → and）
    const useOr = law === 1 ? !wrong : wrong
    const right = useOr ? or(notA, notB) : and(notA, notB)
    return { a, b, inner, left, notA, notB, right, equal: left === right }
  })
}
