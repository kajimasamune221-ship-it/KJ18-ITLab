/**
 * IPA 擬似言語（試験で使用する擬似言語の記述形式）の構文木。
 * 行単位の言語なので、文はすべて元の行番号（1始まり）を持つ。
 */

export type BaseType = '整数型' | '実数型' | '文字型' | '文字列型' | '論理型'

export interface TypeSpec {
  base: BaseType
  /** 0 = スカラ、1 = 配列、2 = 二次元配列／配列の配列 */
  dims: 0 | 1 | 2
}

export type Expr =
  | { k: 'num'; value: number; real: boolean }
  | { k: 'str'; value: string; char: boolean }
  | { k: 'bool'; value: boolean }
  | { k: 'undef' }
  | { k: 'var'; name: string }
  | { k: 'array'; items: Expr[] }
  | { k: 'index'; target: Expr; indices: Expr[] }
  | { k: 'call'; name: string; args: Expr[] }
  | { k: 'unary'; op: '-' | '+' | 'not'; operand: Expr }
  | { k: 'binary'; op: BinaryOp; left: Expr; right: Expr }
  | { k: 'prop'; target: Expr; prop: '要素数' | '行数' | '列数' | '文字数' }

export type BinaryOp = '+' | '-' | '×' | '÷' | 'mod' | '=' | '≠' | '<' | '≦' | '>' | '≧' | 'and' | 'or'

export interface VarDecl {
  name: string
  type: TypeSpec
  init?: Expr
}

export type Stmt =
  | { k: 'decl'; line: number; decls: VarDecl[]; global: boolean }
  | { k: 'assign'; line: number; target: Expr; value: Expr }
  | { k: 'callStmt'; line: number; call: Expr }
  | { k: 'append'; line: number; target: Expr; value: Expr }
  | { k: 'output'; line: number; values: Expr[] }
  | { k: 'return'; line: number; value?: Expr }
  | { k: 'if'; line: number; branches: { line: number; cond: Expr | null; body: Stmt[] }[]; endLine: number }
  | { k: 'while'; line: number; cond: Expr; body: Stmt[]; endLine: number }
  | { k: 'doWhile'; line: number; body: Stmt[]; cond: Expr; condLine: number }
  | { k: 'for'; line: number; varName: string; from: Expr; to: Expr; step: Expr; down: boolean; body: Stmt[]; endLine: number }

export interface FuncDef {
  name: string
  line: number
  returnType: TypeSpec | null
  params: { name: string; type: TypeSpec }[]
  body: Stmt[]
}

export interface Program {
  /** 関数・手続の外にある文（大域変数の宣言・主処理） */
  main: Stmt[]
  funcs: Map<string, FuncDef>
  /** 表示用：元のソースの行 */
  lines: string[]
}

export class PseudoError extends Error {
  line: number
  constructor(line: number, message: string) {
    super(line > 0 ? `${line}行目：${message}` : message)
    this.line = line
  }
}
