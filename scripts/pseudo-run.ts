/**
 * 擬似言語のプログラムを実行して結果を表示する（教材づくり・検算用）
 *   npx tsx scripts/pseudo-run.ts <プログラムのファイル> ["呼出し 例 fact(4)"]
 *   npx tsx scripts/pseudo-run.ts - "fact(4)"   … 標準入力から読む
 */
import { readFileSync } from 'node:fs'
import { formatValue, runProgram } from '../src/pseudo'

const [file, call] = process.argv.slice(2)
if (!file) {
  console.error('使い方: npx tsx scripts/pseudo-run.ts <ファイル|-> ["呼出し"]')
  process.exit(1)
}
const code = readFileSync(file === '-' ? 0 : file, 'utf8')
try {
  const r = runProgram(code, call)
  console.log(JSON.stringify({ returns: formatValue(r.value), output: r.output, steps: r.steps }, null, 1))
} catch (e) {
  console.error('エラー:', (e as Error).message)
  process.exit(2)
}
