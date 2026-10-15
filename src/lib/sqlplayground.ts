/**
 * SQL 練習場（SqlPlayground）の中身：最初に用意する表・例文・入力の整形・実行・エラーの日本語化。
 * sql.js（ブラウザ内の SQLite）の Database を受け取って動く。sql.js 本体はここでは読み込まない（型だけ使う）
 */
import type { Database, SqlValue } from 'sql.js'

/** 最初に作る表（部署・社員・商品・受注）。外部キーの制約も有効にする */
export const SETUP_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE 部署 (
  部署コード TEXT PRIMARY KEY,
  部署名 TEXT NOT NULL,
  所在地 TEXT NOT NULL
);
INSERT INTO 部署 VALUES
  ('D1', '営業部', '東京'),
  ('D2', '開発部', '大阪'),
  ('D3', '総務部', '東京'),
  ('D4', '企画部', '福岡');

CREATE TABLE 社員 (
  社員番号 INTEGER PRIMARY KEY,
  氏名 TEXT NOT NULL,
  部署コード TEXT REFERENCES 部署(部署コード),
  年齢 INTEGER NOT NULL,
  給与 INTEGER NOT NULL,
  入社年 INTEGER NOT NULL
);
INSERT INTO 社員 VALUES
  (101, '青木 翔', 'D1', 28, 280000, 2019),
  (102, '石田 真央', 'D1', 35, 350000, 2012),
  (103, '上野 蓮', 'D2', 24, 240000, 2022),
  (104, '江口 美咲', 'D2', 41, 420000, 2008),
  (105, '大西 健', 'D2', 30, 300000, 2017),
  (106, '加藤 由美', 'D3', 46, 380000, 2004),
  (107, '木村 葵', NULL, 22, 220000, 2024),
  (108, '小林 拓也', 'D1', 31, 300000, 2016);

CREATE TABLE 商品 (
  商品コード TEXT PRIMARY KEY,
  商品名 TEXT NOT NULL,
  単価 INTEGER NOT NULL
);
INSERT INTO 商品 VALUES
  ('P1', 'ノートPC', 120000),
  ('P2', 'モニタ', 30000),
  ('P3', 'キーボード', 5000),
  ('P4', 'マウス', 2000),
  ('P5', 'プリンタ', 25000);

CREATE TABLE 受注 (
  受注番号 INTEGER PRIMARY KEY,
  受注日 TEXT NOT NULL,
  顧客名 TEXT NOT NULL,
  担当者 INTEGER NOT NULL REFERENCES 社員(社員番号),
  商品コード TEXT NOT NULL REFERENCES 商品(商品コード),
  数量 INTEGER NOT NULL
);
INSERT INTO 受注 VALUES
  (1, '2026-04-02', 'A商事', 101, 'P1', 3),
  (2, '2026-04-05', 'B電機', 102, 'P2', 5),
  (3, '2026-04-11', 'A商事', 108, 'P3', 20),
  (4, '2026-04-18', 'C物産', 101, 'P4', 30),
  (5, '2026-05-01', 'B電機', 102, 'P1', 2),
  (6, '2026-05-09', 'D工業', 108, 'P2', 4),
  (7, '2026-05-20', 'A商事', 101, 'P2', 2),
  (8, '2026-06-03', 'C物産', 102, 'P3', 10);
`

export interface SqlExample {
  id: string
  /** ボタンに出す短い名前 */
  title: string
  sql: string
  /** 結果のどこを見るか（例文を選んだときに出す） */
  note: string
}

export interface ExampleGroup {
  id: string
  label: string
  examples: SqlExample[]
}

export const EXAMPLE_GROUPS: ExampleGroup[] = [
  {
    id: 'basic',
    label: '基本',
    examples: [
      {
        id: 'all',
        title: '全部の行と列',
        sql: 'SELECT * FROM 社員;',
        note: '「*」はすべての列。WHERE が無いので全部の行が出る。',
      },
      {
        id: 'where',
        title: '列を選ぶ・条件（WHERE）',
        sql: 'SELECT 氏名, 年齢\nFROM 社員\nWHERE 年齢 >= 30;',
        note: 'SELECT の後に出したい列、WHERE の後に行の条件を書く（射影と選択）。30歳以上の5人だけが残る。',
      },
      {
        id: 'order',
        title: '並べ替え（ORDER BY）',
        sql: 'SELECT 氏名, 給与\nFROM 社員\nORDER BY 給与 DESC;',
        note: 'DESC は大きい順（降順）、ASC または省略で小さい順（昇順）。同じ給与の大西さんと小林さんの順番は決まらない。',
      },
      {
        id: 'between',
        title: '範囲（BETWEEN）',
        sql: 'SELECT 氏名, 入社年\nFROM 社員\nWHERE 入社年 BETWEEN 2010 AND 2019;',
        note: 'BETWEEN a AND b は「a 以上 b 以下」で、両端の値も含む（2019年入社の青木さんも出る）。',
      },
      {
        id: 'like',
        title: 'あいまい検索（LIKE）',
        sql: "SELECT 商品名, 単価\nFROM 商品\nWHERE 商品名 LIKE '%ー%';",
        note: '% は「0文字以上の任意の文字列」、_ は「任意の1文字」。「ー」を含むノートPCとキーボードが出る。',
      },
      {
        id: 'null',
        title: 'NULL の判定（IS NULL）',
        sql: 'SELECT 社員番号, 氏名\nFROM 社員\nWHERE 部署コード IS NULL;',
        note: '部署が決まっていない（NULL＝値が無い）木村さんが出る。「= NULL」と書くと1行も出ない（NULL との比較は真にならない）。',
      },
      {
        id: 'distinct',
        title: '重複を除く（DISTINCT）',
        sql: 'SELECT DISTINCT 顧客名\nFROM 受注;',
        note: '受注は8行あるが、同じ顧客名は1行にまとまり、4社だけが出る。',
      },
    ],
  },
  {
    id: 'group',
    label: '集計',
    examples: [
      {
        id: 'aggregate',
        title: '表全体を集計',
        sql: 'SELECT COUNT(*) AS 人数,\n       SUM(給与) AS 給与合計,\n       AVG(給与) AS 平均給与,\n       MAX(年齢) AS 最年長\nFROM 社員;',
        note: 'COUNT（行数）・SUM（合計）・AVG（平均）・MAX（最大）・MIN（最小）を集計関数という。AS で結果の列に名前を付けられる。',
      },
      {
        id: 'groupby',
        title: 'グループごと（GROUP BY）',
        sql: 'SELECT 部署コード, COUNT(*) AS 人数, AVG(給与) AS 平均給与\nFROM 社員\nGROUP BY 部署コード;',
        note: '部署コードが同じ行を1つのグループにまとめて集計する。NULL の行も1つのグループになる。SELECT に書けるのは GROUP BY の列と集計関数だけ（この練習場の SQLite はほかの列も受け付けてしまうが、試験の SQL では誤り）。',
      },
      {
        id: 'having',
        title: 'グループを絞る（HAVING）',
        sql: 'SELECT 部署コード, COUNT(*) AS 人数\nFROM 社員\nGROUP BY 部署コード\nHAVING COUNT(*) >= 2;',
        note: 'WHERE は集計する前の「行」を、HAVING は集計した後の「グループ」を絞る。2人以上の部署（D1・D2）だけが残る。',
      },
      {
        id: 'where-aggregate',
        title: 'WHERE に集計関数（エラー例）',
        sql: 'SELECT 部署コード, COUNT(*) AS 人数\nFROM 社員\nWHERE COUNT(*) >= 2\nGROUP BY 部署コード;',
        note: 'WHERE の時点ではまだ集計していないので、COUNT などの集計関数は使えずエラーになる。グループの条件は HAVING に書く。',
      },
    ],
  },
  {
    id: 'join',
    label: '結合',
    examples: [
      {
        id: 'inner',
        title: '内部結合（INNER JOIN）',
        sql: 'SELECT 社員.氏名, 部署.部署名\nFROM 社員 INNER JOIN 部署\n  ON 社員.部署コード = 部署.部署コード;',
        note: '部署コードが一致する行どうしをつなぐ。部署が NULL の木村さんは相手が無いので出ない（7行）。「FROM 社員, 部署 WHERE 社員.部署コード = 部署.部署コード」と書いても同じ結果になる。',
      },
      {
        id: 'left',
        title: '外部結合（LEFT OUTER JOIN）',
        sql: 'SELECT 社員.氏名, 部署.部署名\nFROM 社員 LEFT OUTER JOIN 部署\n  ON 社員.部署コード = 部署.部署コード;',
        note: '左の表（社員）の行はすべて残す。相手の無い木村さんは、部署名が NULL になって出る（8行）。',
      },
      {
        id: 'join-sum',
        title: '結合して集計',
        sql: 'SELECT 受注.顧客名, SUM(受注.数量 * 商品.単価) AS 売上金額\nFROM 受注 INNER JOIN 商品\n  ON 受注.商品コード = 商品.商品コード\nGROUP BY 受注.顧客名\nORDER BY 売上金額 DESC;',
        note: '受注には数量しか無いので、商品の単価と結合して「数量 × 単価」を求め、顧客ごとに合計する。',
      },
      {
        id: 'join3',
        title: '4つの表を結合',
        sql: 'SELECT 社員.氏名, 部署.部署名, SUM(受注.数量 * 商品.単価) AS 売上金額\nFROM 受注\n  INNER JOIN 社員 ON 受注.担当者 = 社員.社員番号\n  INNER JOIN 部署 ON 社員.部署コード = 部署.部署コード\n  INNER JOIN 商品 ON 受注.商品コード = 商品.商品コード\nGROUP BY 社員.社員番号, 社員.氏名, 部署.部署名\nORDER BY 売上金額 DESC;',
        note: 'JOIN を続けて書けば、いくつでも表をつなげる。受注の担当者（社員番号）→社員→部署、商品コード→商品とたどって、担当者ごとの売上を出す。SELECT に書く氏名・部署名も GROUP BY に並べる。',
      },
    ],
  },
  {
    id: 'sub',
    label: '副問合せ',
    examples: [
      {
        id: 'in',
        title: 'IN と副問合せ',
        sql: "SELECT 氏名\nFROM 社員\nWHERE 部署コード IN (\n  SELECT 部署コード FROM 部署 WHERE 所在地 = '東京'\n);",
        note: 'かっこの中（副問合せ）が先に D1・D3 を返し、部署コードがそのどれかの社員が出る。',
      },
      {
        id: 'avg',
        title: '平均より高い人',
        sql: 'SELECT 氏名, 給与\nFROM 社員\nWHERE 給与 > (SELECT AVG(給与) FROM 社員);',
        note: '副問合せで全員の平均給与（311,250）を求め、それより高い3人を出す。WHERE に AVG を直接書くことはできない。',
      },
      {
        id: 'not-exists',
        title: 'NOT EXISTS（相関副問合せ）',
        sql: 'SELECT 商品名\nFROM 商品\nWHERE NOT EXISTS (\n  SELECT * FROM 受注\n  WHERE 受注.商品コード = 商品.商品コード\n);',
        note: '外側の商品1行ごとに、その商品の受注があるかを調べる（相関副問合せ）。1件も受注の無いプリンタだけが出る。',
      },
    ],
  },
  {
    id: 'update',
    label: '更新',
    examples: [
      {
        id: 'update',
        title: 'UPDATE（値を変える）',
        sql: "UPDATE 社員 SET 給与 = 給与 + 10000\nWHERE 部署コード = 'D2';\n\nSELECT 氏名, 給与 FROM 社員\nWHERE 部署コード = 'D2';",
        note: 'WHERE に合う3行だけが変わる。WHERE を忘れると全員が変わる。実行するたびに増えるので、戻すときは「表を最初の状態に戻す」を押す。',
      },
      {
        id: 'insert',
        title: 'INSERT（行を追加）',
        sql: "INSERT INTO 社員 VALUES\n  (109, '佐藤 結衣', 'D3', 26, 250000, 2025);\n\nSELECT * FROM 社員 WHERE 部署コード = 'D3';",
        note: '列の順に値を並べて1行追加する。総務部（D3）が加藤さんと佐藤さんの2人になる。もう一度実行すると、主キー（社員番号 109）が重複してエラーになる。戻すときは「表を最初の状態に戻す」を押す。',
      },
      {
        id: 'delete-fk',
        title: 'DELETE と外部キー（エラー例）',
        sql: "DELETE FROM 部署\nWHERE 部署コード = 'D1';",
        note: '社員の部署コードは部署を参照する外部キー。D1 の社員がいるので部署を消すと参照先が無くなり、参照制約違反でエラーになる。',
      },
      {
        id: 'delete',
        title: 'DELETE（行を消す）',
        sql: "DELETE FROM 部署\nWHERE 部署コード = 'D4';\n\nSELECT * FROM 部署;",
        note: '企画部（D4）を参照する社員はいないので、参照制約に反せず消せる。部署の表は3行になる。戻すときは「表を最初の状態に戻す」を押す。',
      },
    ],
  },
]

export const ALL_EXAMPLES: SqlExample[] = EXAMPLE_GROUPS.flatMap((g) => g.examples)

/** SQL の処理の順番（試験でよく問われる） */
export const EVAL_ORDER = ['FROM（結合）', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'ORDER BY']

/**
 * 全角の記号・英数字・空白（スマホの日本語入力で入りやすい）を半角に直す。
 * '…' と "…" の中と、コメント（-- と \/* *\/）の中は変えない。読点「、」はカンマにする。
 * iPhone の「スマート句読点」で入る ‘ ’ “ ” も ' " として扱う
 */
export function normalizeSql(input: string): { sql: string; changed: boolean } {
  let out = ''
  let quote: "'" | '"' | null = null
  let i = 0
  while (i < input.length) {
    const ch = input[i]
    if (quote) {
      const closes = quote === "'" ? ch === "'" || ch === '‘' || ch === '’' : ch === '"' || ch === '“' || ch === '”'
      if (closes) {
        out += quote
        quote = null
      } else out += ch
      i++
      continue
    }
    // コメントはそのまま写す
    if (ch === '-' && input[i + 1] === '-') {
      const end = input.indexOf('\n', i)
      const stop = end === -1 ? input.length : end
      out += input.slice(i, stop)
      i = stop
      continue
    }
    if (ch === '/' && input[i + 1] === '*') {
      const end = input.indexOf('*/', i + 2)
      const stop = end === -1 ? input.length : end + 2
      out += input.slice(i, stop)
      i = stop
      continue
    }
    let c = ch
    const code = ch.charCodeAt(0)
    if (code >= 0xff01 && code <= 0xff5e) c = String.fromCharCode(code - 0xfee0)
    else if (ch === '　') c = ' '
    else if (ch === '、') c = ','
    else if (ch === '‘' || ch === '’') c = "'"
    else if (ch === '“' || ch === '”') c = '"'
    if (c === "'" || c === '"') quote = c
    out += c
    i++
  }
  return { sql: out, changed: out !== input }
}

export type CellValue = SqlValue

export type StatementResult =
  | { kind: 'rows'; sql: string; columns: string[]; rows: CellValue[][]; truncated: boolean }
  | { kind: 'done'; sql: string; message: string }

export interface RunOutcome {
  results: StatementResult[]
  error: { message: string; detail: string; statement: number } | null
}

/** 1つの結果に出す行の上限（大きな結合で画面が固まらないように） */
export const MAX_ROWS = 300

const CHANGE_VERB: Record<string, string> = { INSERT: '追加', REPLACE: '追加', UPDATE: '変更', DELETE: '削除' }

/** 文の最初のキーワード（コメント・空白を飛ばす） */
export function firstKeyword(sql: string): string {
  const s = sql.replace(/^(\s|--[^\n]*(\n|$)|\/\*[\s\S]*?\*\/)*/, '')
  return (s.match(/^[A-Za-z]+/)?.[0] ?? '').toUpperCase()
}

/** ; で区切った文を順に実行し、文ごとの結果を返す。途中でエラーになったら、そこまでの結果とエラーを返す */
export function runSql(db: Database, input: string, maxRows = MAX_ROWS): RunOutcome {
  const results: StatementResult[] = []
  try {
    for (const stmt of db.iterateStatements(input)) {
      const sql = stmt.getSQL().trim()
      const columns = stmt.getColumnNames()
      if (columns.length > 0) {
        const rows: CellValue[][] = []
        let truncated = false
        while (stmt.step()) {
          if (rows.length >= maxRows) {
            truncated = true
            break
          }
          rows.push(stmt.get())
        }
        results.push({ kind: 'rows', sql, columns, rows, truncated })
      } else {
        while (stmt.step()) {
          /* 行を返さない文（INSERT など）を最後まで進める */
        }
        const kw = firstKeyword(sql)
        const verb = CHANGE_VERB[kw]
        const message = verb ? `${db.getRowsModified()} 行を${verb}しました（${kw}）` : `実行しました${kw ? `（${kw}）` : ''}`
        results.push({ kind: 'done', sql, message })
      }
    }
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e)
    return { results, error: { message: translateError(detail), detail, statement: results.length + 1 } }
  }
  return { results, error: null }
}

const ERROR_RULES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/no such table: (.+)/, (m) => `表「${m[1]}」がありません。表の名前を確かめてください。`],
  [/no such column: (.+)/, (m) => `列「${m[1]}」がありません。列の名前や「表名.列名」の書き方を確かめてください。`],
  [/ambiguous column name: (.+)/, (m) => `列「${m[1]}」が複数の表にあり、どちらか決められません。「表名.列名」の形で書いてください。`],
  [/misuse of aggregate/, () => '集計関数（COUNT・SUM・AVG など）は WHERE の中では使えません。グループの条件は HAVING に書きます。'],
  [/near "(.+)": syntax error/, (m) => `「${m[1]}」のあたりで SQL の書き方が誤っています。`],
  [/incomplete input/, () => 'SQL が途中で終わっています。かっこや引用符（\'）の閉じ忘れを確かめてください。'],
  [/unrecognized token: (.+)/, (m) => `読み取れない文字があります：${m[1]}（閉じていない引用符などを確かめてください）。`],
  [/UNIQUE constraint failed: (.+)/, (m) => `主キー（または重複できない列）「${m[1]}」に、すでにある値を入れようとしました（一意性制約違反）。`],
  [/NOT NULL constraint failed: (.+)/, (m) => `「${m[1]}」は NULL（空）にできません（NOT NULL 制約違反）。`],
  [/FOREIGN KEY constraint failed/, () => '外部キーの参照先が無くなる（または無い値を参照する）ため実行できません（参照制約違反）。'],
  [/table (.+) has (\d+) columns but (\d+) values were supplied/, (m) => `表「${m[1]}」の列は ${m[2]} 個ですが、値が ${m[3]} 個です。数をそろえてください。`],
  [/(\d+) values for (\d+) columns/, (m) => `列が ${m[2]} 個なのに値が ${m[1]} 個です。数をそろえてください。`],
  [/(?:table|view) (.+) already exists/, (m) => `「${m[1]}」という名前はすでにあります。`],
  [/no such function: (.+)/, (m) => `関数「${m[1]}」はありません。`],
  [/sub-select returns (\d+) columns - expected 1/, (m) => `副問合せが列を ${m[1]} 個返しています。ここでは1列だけにしてください。`],
  [/do not have the same number of result columns/, () => 'UNION などの左右で、列の数が違います。'],
  [/a GROUP BY clause is required before HAVING/, () => 'HAVING の前に GROUP BY が必要です。'],
]

/** SQLite のエラーメッセージを日本語の説明にする（当てはまらなければ空文字） */
export function translateError(message: string): string {
  for (const [re, f] of ERROR_RULES) {
    const m = message.match(re)
    if (m) return f(m)
  }
  return ''
}

/** 結果の表に出す文字 */
export function formatCell(v: CellValue): string {
  if (v === null) return 'NULL'
  if (v instanceof Uint8Array) return `（${v.length}バイトのデータ）`
  if (typeof v === 'number' && !Number.isInteger(v)) return String(Math.round(v * 10000) / 10000)
  return String(v)
}

export interface ColumnInfo {
  name: string
  type: string
  pk: boolean
  /** 外部キーの参照先の表 */
  ref: string | null
}

export interface TableInfo {
  name: string
  kind: 'table' | 'view'
  columns: ColumnInfo[]
  rowCount: number
}

const quoteId = (name: string) => `"${name.replace(/"/g, '""')}"`

/** 表の中身をすべて出す SQL。空白や記号を含む名前は "…" で囲む */
export function selectAllSql(name: string): string {
  const plain = /^[\p{L}_][\p{L}\p{N}_]*$/u.test(name)
  return `SELECT * FROM ${plain ? name : quoteId(name)};`
}

/** 結果を読み上げ用に短くまとめる（スクリーンリーダー向け） */
export function summarizeOutcome(out: RunOutcome): string {
  if (out.error) return ''
  const last = out.results[out.results.length - 1]
  if (!last) return '実行する文がありませんでした。'
  if (last.kind === 'done') return last.message
  return `結果は ${last.truncated ? `${last.rows.length} 行以上` : `${last.rows.length} 行`}です。`
}

/** いまのデータベースにある表・ビューと、その列・行数 */
export function describeSchema(db: Database): TableInfo[] {
  const list = db.exec("SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY rowid")
  const rows = list[0]?.values ?? []
  return rows.map(([name, type]) => {
    const t = String(name)
    const cols = db.exec(`PRAGMA table_info(${quoteId(t)})`)[0]?.values ?? []
    const fks = db.exec(`PRAGMA foreign_key_list(${quoteId(t)})`)[0]?.values ?? []
    // foreign_key_list の列：id, seq, table, from, to, ...
    const refOf = new Map(fks.map((f) => [String(f[3]), String(f[2])]))
    const count = db.exec(`SELECT COUNT(*) FROM ${quoteId(t)}`)[0]?.values[0]?.[0]
    return {
      name: t,
      kind: type === 'view' ? 'view' : 'table',
      // table_info の列：cid, name, type, notnull, dflt_value, pk
      columns: cols.map((c) => ({ name: String(c[1]), type: String(c[2]), pk: Number(c[5]) > 0, ref: refOf.get(String(c[1])) ?? null })),
      rowCount: Number(count ?? 0),
    }
  })
}
