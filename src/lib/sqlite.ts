/**
 * ブラウザ内の SQLite（sql.js）。wasm はビルドに同梱し、PWA でプリキャッシュするのでオフラインでも動く。
 * 図（SqlPlayground）からだけ動的に読み込む（最初の画面の読み込みを重くしないため）
 */
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'

let sqlPromise: Promise<SqlJsStatic> | null = null

export function loadSql(): Promise<SqlJsStatic> {
  sqlPromise ??= initSqlJs({ locateFile: () => wasmUrl })
  return sqlPromise
}

/** 新しいデータベースを作り、初期化用の SQL（CREATE TABLE・INSERT）を流す */
export async function createDatabase(setupSql: string): Promise<Database> {
  const SQL = await loadSql()
  const db = new SQL.Database()
  db.run(setupSql)
  return db
}

export type { Database }
