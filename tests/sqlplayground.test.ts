import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import {
  ALL_EXAMPLES,
  EXAMPLE_GROUPS,
  SETUP_SQL,
  describeSchema,
  firstKeyword,
  formatCell,
  normalizeSql,
  runSql,
  selectAllSql,
  summarizeOutcome,
  translateError,
  type StatementResult,
} from '../src/lib/sqlplayground'

let SQL: SqlJsStatic
let db: Database

beforeAll(async () => {
  SQL = await initSqlJs()
})

beforeEach(() => {
  db = new SQL.Database()
  db.run(SETUP_SQL)
})

const example = (id: string) => {
  const e = ALL_EXAMPLES.find((x) => x.id === id)
  if (!e) throw new Error(`例文 ${id} が無い`)
  return e.sql
}

/** 最後の行つき結果 */
function lastRows(results: StatementResult[]) {
  const r = [...results].reverse().find((x) => x.kind === 'rows')
  if (!r || r.kind !== 'rows') throw new Error('行の結果が無い')
  return r
}

describe('SQL 練習場：入力の整形', () => {
  it('全角の記号・空白・英数字を半角にする', () => {
    const r = normalizeSql('SELECT　氏名，年齢　FROM　社員　WHERE　年齢＞＝３０；')
    expect(r.sql).toBe('SELECT 氏名,年齢 FROM 社員 WHERE 年齢>=30;')
    expect(r.changed).toBe(true)
  })
  it('引用符の中とコメントは変えない', () => {
    const r = normalizeSql("SELECT * FROM 受注 WHERE 顧客名 = 'Ａ　商事'; -- 全角（コメント）")
    expect(r.sql).toBe("SELECT * FROM 受注 WHERE 顧客名 = 'Ａ　商事'; -- 全角（コメント）")
    expect(r.changed).toBe(false)
  })
  it('読点はカンマ、スマート引用符は半角の引用符にする', () => {
    expect(normalizeSql("SELECT 氏名、年齢 FROM 社員 WHERE 部署コード = ‘D1’").sql).toBe("SELECT 氏名,年齢 FROM 社員 WHERE 部署コード = 'D1'")
  })
  it('半角だけの SQL は変わらない', () => {
    const sql = example('join3')
    expect(normalizeSql(sql)).toEqual({ sql, changed: false })
  })
  it('文の最初のキーワード', () => {
    expect(firstKeyword('  -- コメント\n update 社員 SET 給与 = 1')).toBe('UPDATE')
    expect(firstKeyword('/* x */ INSERT INTO t VALUES (1)')).toBe('INSERT')
  })
})

describe('SQL 練習場：エラーの日本語化', () => {
  it('よくあるエラー', () => {
    expect(translateError('no such table: 社員表')).toContain('表「社員表」がありません')
    expect(translateError('no such column: 名前')).toContain('列「名前」がありません')
    expect(translateError('near "FORM": syntax error')).toContain('「FORM」のあたり')
    expect(translateError('misuse of aggregate: COUNT()')).toContain('HAVING')
    expect(translateError('UNIQUE constraint failed: 社員.社員番号')).toContain('一意性制約違反')
    expect(translateError('FOREIGN KEY constraint failed')).toContain('参照制約違反')
    expect(translateError('something else')).toBe('')
  })
  it('値の表示', () => {
    expect(formatCell(null)).toBe('NULL')
    expect(formatCell(311250)).toBe('311250')
    expect(formatCell(0.1 + 0.2)).toBe('0.3')
    expect(formatCell('青木 翔')).toBe('青木 翔')
  })
})

describe('SQL 練習場：表と例文', () => {
  it('4つの表（主キー・外部キーつき）', () => {
    const s = describeSchema(db)
    expect(s.map((t) => [t.name, t.rowCount])).toEqual([
      ['部署', 4],
      ['社員', 8],
      ['商品', 5],
      ['受注', 8],
    ])
    const emp = s.find((t) => t.name === '社員')!
    expect(emp.columns.find((c) => c.name === '社員番号')?.pk).toBe(true)
    expect(emp.columns.find((c) => c.name === '部署コード')?.ref).toBe('部署')
  })

  it('例文の id は重複せず、各グループに例文がある', () => {
    expect(new Set(ALL_EXAMPLES.map((e) => e.id)).size).toBe(ALL_EXAMPLES.length)
    for (const g of EXAMPLE_GROUPS) expect(g.examples.length).toBeGreaterThan(0)
  })

  it('エラー例以外の例文は、すべてエラー無しで動く', () => {
    const errorExamples = new Set(['where-aggregate', 'delete-fk'])
    for (const e of ALL_EXAMPLES) {
      db = new SQL.Database()
      db.run(SETUP_SQL)
      const out = runSql(db, e.sql)
      if (errorExamples.has(e.id)) expect(out.error, e.id).not.toBeNull()
      else expect(out.error, e.id).toBeNull()
    }
  })

  it('WHERE：30歳以上は5人', () => {
    expect(lastRows(runSql(db, example('where')).results).rows).toHaveLength(5)
  })
  it('BETWEEN は両端を含む（4人）', () => {
    expect(lastRows(runSql(db, example('between')).results).rows.map((r) => r[1])).toEqual([2019, 2012, 2017, 2016])
  })
  it('LIKE：「ー」を含むのはノートPCとキーボード', () => {
    expect(lastRows(runSql(db, example('like')).results).rows.map((r) => r[0])).toEqual(['ノートPC', 'キーボード'])
  })
  it('IS NULL は木村さん、= NULL は0行', () => {
    expect(lastRows(runSql(db, example('null')).results).rows).toEqual([[107, '木村 葵']])
    expect(lastRows(runSql(db, 'SELECT 氏名 FROM 社員 WHERE 部署コード = NULL;').results).rows).toHaveLength(0)
  })
  it('DISTINCT で4社', () => {
    expect(lastRows(runSql(db, example('distinct')).results).rows).toHaveLength(4)
  })
  it('集計：8人・平均 311,250', () => {
    expect(lastRows(runSql(db, example('aggregate')).results).rows).toEqual([[8, 2490000, 311250, 46]])
  })
  it('GROUP BY：NULL も1グループ', () => {
    expect(lastRows(runSql(db, example('groupby')).results).rows).toEqual([
      [null, 1, 220000],
      ['D1', 3, 310000],
      ['D2', 3, 320000],
      ['D3', 1, 380000],
    ])
  })
  it('HAVING：2人以上は D1・D2', () => {
    expect(lastRows(runSql(db, example('having')).results).rows).toEqual([
      ['D1', 3],
      ['D2', 3],
    ])
  })
  it('WHERE に集計関数はエラー（日本語の説明つき）', () => {
    const out = runSql(db, example('where-aggregate'))
    expect(out.error?.message).toContain('HAVING')
  })
  it('内部結合は7行、外部結合は8行（木村さんの部署名は NULL）', () => {
    expect(lastRows(runSql(db, example('inner')).results).rows).toHaveLength(7)
    const left = lastRows(runSql(db, example('left')).results).rows
    expect(left).toHaveLength(8)
    expect(left).toContainEqual(['木村 葵', null])
  })
  it('カンマ区切りの FROM ＋ WHERE でも内部結合と同じ', () => {
    const a = lastRows(runSql(db, example('inner')).results).rows
    const b = lastRows(runSql(db, 'SELECT 社員.氏名, 部署.部署名 FROM 社員, 部署 WHERE 社員.部署コード = 部署.部署コード;').results).rows
    expect(new Set(b.map((r) => r.join()))).toEqual(new Set(a.map((r) => r.join())))
  })
  it('顧客ごとの売上金額', () => {
    expect(lastRows(runSql(db, example('join-sum')).results).rows).toEqual([
      ['A商事', 520000],
      ['B電機', 390000],
      ['D工業', 120000],
      ['C物産', 110000],
    ])
  })
  it('担当者ごとの売上（4つの表の結合）', () => {
    expect(lastRows(runSql(db, example('join3')).results).rows).toEqual([
      ['青木 翔', '営業部', 480000],
      ['石田 真央', '営業部', 440000],
      ['小林 拓也', '営業部', 220000],
    ])
  })
  it('副問合せ', () => {
    expect(lastRows(runSql(db, example('in')).results).rows.map((r) => r[0])).toEqual(['青木 翔', '石田 真央', '加藤 由美', '小林 拓也'])
    expect(lastRows(runSql(db, example('avg')).results).rows.map((r) => r[0])).toEqual(['石田 真央', '江口 美咲', '加藤 由美'])
    expect(lastRows(runSql(db, example('not-exists')).results).rows).toEqual([['プリンタ']])
  })
  it('UPDATE は3行を変えて、続く SELECT の結果も返す', () => {
    const out = runSql(db, example('update'))
    expect(out.results[0]).toMatchObject({ kind: 'done', message: '3 行を変更しました（UPDATE）' })
    expect(lastRows(out.results).rows).toEqual([
      ['上野 蓮', 250000],
      ['江口 美咲', 430000],
      ['大西 健', 310000],
    ])
  })
  it('INSERT を2回すると主キーの重複でエラー', () => {
    const first = runSql(db, example('insert'))
    expect(first.error).toBeNull()
    expect(lastRows(first.results).rows.map((r) => r[1])).toEqual(['加藤 由美', '佐藤 結衣'])
    const again = runSql(db, example('insert'))
    expect(again.error?.message).toContain('一意性制約違反')
    expect(again.error?.statement).toBe(1)
  })
  it('社員のいる部署は消せない（外部キー）、いない部署は消せる', () => {
    expect(runSql(db, example('delete-fk')).error?.message).toContain('参照制約違反')
    const out = runSql(db, example('delete'))
    expect(out.results[0]).toMatchObject({ kind: 'done', message: '1 行を削除しました（DELETE）' })
    expect(lastRows(out.results).rows).toHaveLength(3)
  })
  it('更新の例文を上から順に押しても、エラー例以外はエラーにならない', () => {
    const group = EXAMPLE_GROUPS.find((g) => g.id === 'update')!
    for (const e of group.examples) {
      const out = runSql(db, e.sql)
      if (e.id === 'delete-fk') expect(out.error, e.id).not.toBeNull()
      else expect(out.error, e.id).toBeNull()
    }
  })
  it('例文の結合の数とタイトルが合う', () => {
    const e = ALL_EXAMPLES.find((x) => x.id === 'join3')!
    const tables = new Set([...e.sql.matchAll(/(?:FROM|JOIN)\s+(\S+)/g)].map((m) => m[1]))
    expect(e.title).toContain(`${tables.size}つの表`)
  })
  it('表の中身を出す SQL（記号を含む名前は囲む）', () => {
    expect(selectAllSql('社員')).toBe('SELECT * FROM 社員;')
    expect(selectAllSql('my table')).toBe('SELECT * FROM "my table";')
    db.run('CREATE TABLE "my table" (a INTEGER); INSERT INTO "my table" VALUES (1);')
    expect(lastRows(runSql(db, selectAllSql('my table')).results).rows).toEqual([[1]])
  })
  it('結果の要約', () => {
    expect(summarizeOutcome(runSql(db, example('where')))).toBe('結果は 5 行です。')
    expect(summarizeOutcome(runSql(db, '-- コメントだけ'))).toBe('実行する文がありませんでした。')
    expect(summarizeOutcome(runSql(db, "DELETE FROM 部署 WHERE 部署コード = 'D4';"))).toBe('1 行を削除しました（DELETE）')
  })
  it('途中の文でエラーになると、それまでの結果とエラーの位置を返す', () => {
    const out = runSql(db, 'SELECT 1; SELECT * FROM 無い表; SELECT 2;')
    expect(out.results).toHaveLength(1)
    expect(out.error).toMatchObject({ statement: 2, detail: 'no such table: 無い表' })
  })
  it('行が多いときは上限で打ち切る', () => {
    const out = runSql(db, 'SELECT * FROM 社員, 受注;', 10)
    const r = lastRows(out.results)
    expect(r.rows).toHaveLength(10)
    expect(r.truncated).toBe(true)
  })
  it('空の入力は何もしない', () => {
    expect(runSql(db, '  ')).toEqual({ results: [], error: null })
  })
})
