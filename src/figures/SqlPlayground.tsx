import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { MotionConfig, motion } from 'framer-motion'
import { Play, RotateCcw, Eraser } from 'lucide-react'
import type { Database } from '../lib/sqlite'
import {
  ALL_EXAMPLES,
  EVAL_ORDER,
  EXAMPLE_GROUPS,
  MAX_ROWS,
  SETUP_SQL,
  describeSchema,
  formatCell,
  normalizeSql,
  runSql,
  selectAllSql,
  summarizeOutcome,
  type RunOutcome,
  type StatementResult,
  type TableInfo,
} from '../lib/sqlplayground'

type Status = 'loading' | 'ready' | 'failed'

interface Shown extends RunOutcome {
  /** 実行のたびに増やす（結果の表示を切り替えるアニメーション用） */
  id: number
  /** 全角を半角に直したか */
  normalized: boolean
  /** 実行以外の知らせ（初期化したときなど） */
  notice?: string
}

const FIRST_EXAMPLE = ALL_EXAMPLES[0]

/**
 * SQL 練習場：ブラウザ内の SQLite（sql.js）で、社員・部署・商品・受注の表に SQL を実行して結果を表で見る。
 * 例文ボタンで SELECT・WHERE・GROUP BY・JOIN・副問合せ・更新を試せる。通信は使わない（オフラインで動く）
 */
export default function SqlPlayground() {
  const dbRef = useRef<Database | null>(null)
  const alive = useRef(true)
  const runId = useRef(0)
  const [status, setStatus] = useState<Status>('loading')
  const [loadError, setLoadError] = useState('')
  const [schema, setSchema] = useState<TableInfo[]>([])
  const [sql, setSql] = useState(FIRST_EXAMPLE.sql)
  const [groupId, setGroupId] = useState(EXAMPLE_GROUPS[0].id)
  const [exampleId, setExampleId] = useState<string | null>(FIRST_EXAMPLE.id)
  const [shown, setShown] = useState<Shown | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const uid = useId()

  // 入力欄の高さを中身（折り返しを含む）に合わせる。長すぎるときは欄の中でスクロール
  const fitInput = useCallback(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    const border = el.offsetHeight - el.clientHeight
    el.style.height = `${Math.min(el.scrollHeight + border, 440)}px`
  }, [])
  useLayoutEffect(fitInput, [sql, fitInput])
  useEffect(() => {
    const el = inputRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    let width = el.clientWidth
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      fitInput()
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [fitInput])

  const execute = useCallback((text: string) => {
    const db = dbRef.current
    if (!db) return
    const { sql: normalized, changed } = normalizeSql(text)
    runId.current += 1
    if (!normalized.trim()) {
      setShown({ id: runId.current, results: [], error: null, normalized: false, notice: 'SQL を入力してから「実行」を押してください。' })
      return
    }
    const out = runSql(db, normalized)
    const empty = out.results.length === 0 && !out.error
    setShown({
      id: runId.current,
      ...out,
      normalized: changed,
      notice: empty ? '実行する文がありませんでした（コメントだけ、または「;」だけの入力）。' : undefined,
    })
    setSchema(describeSchema(db))
  }, [])

  // 最初に sql.js を読み込み、表を作って最初の例文を実行する
  useEffect(() => {
    let cancelled = false
    alive.current = true
    ;(async () => {
      try {
        const { createDatabase } = await import('../lib/sqlite')
        const db = await createDatabase(SETUP_SQL)
        if (cancelled) {
          db.close()
          return
        }
        dbRef.current = db
        setStatus('ready')
        execute(FIRST_EXAMPLE.sql)
      } catch (e) {
        if (cancelled) return
        setLoadError(e instanceof Error ? e.message : String(e))
        setStatus('failed')
      }
    })()
    return () => {
      cancelled = true
      alive.current = false
      dbRef.current?.close()
      dbRef.current = null
    }
  }, [execute])

  const resetDb = async () => {
    setStatus('loading')
    try {
      const { createDatabase } = await import('../lib/sqlite')
      const db = await createDatabase(SETUP_SQL)
      if (!alive.current) {
        db.close()
        return
      }
      dbRef.current?.close()
      dbRef.current = db
      setSchema(describeSchema(db))
      runId.current += 1
      setShown({ id: runId.current, results: [], error: null, normalized: false, notice: '表を最初の状態に戻しました（追加・変更・削除した行も元どおり）。' })
      setStatus('ready')
    } catch (e) {
      if (!alive.current) return
      setLoadError(e instanceof Error ? e.message : String(e))
      setStatus('failed')
    }
  }

  const chooseExample = (id: string) => {
    const ex = ALL_EXAMPLES.find((e) => e.id === id)
    if (!ex) return
    setExampleId(id)
    setSql(ex.sql)
    execute(ex.sql)
  }

  const showTable = (name: string) => {
    const text = selectAllSql(name)
    setExampleId(null)
    setSql(text)
    execute(text)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      execute(sql)
    }
  }

  const ready = status === 'ready'
  const group = EXAMPLE_GROUPS.find((g) => g.id === groupId) ?? EXAMPLE_GROUPS[0]
  // 例文を選んだ後に書き換えたら、その例文は「選択中」にしない
  const example = ALL_EXAMPLES.find((e) => e.id === exampleId && e.sql === sql)
  const activeId = example?.id ?? null

  const btn = 'inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 lg:px-4 lg:py-2 lg:text-base'

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-w-0 space-y-5 text-[15px] lg:space-y-6 lg:text-base">
        {status === 'failed' && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 lg:text-base dark:bg-red-950 dark:text-red-200">
            SQLite を読み込めませんでした。ページを再読み込みしてください。（{loadError}）
          </p>
        )}

        {/* 使える表 */}
        <section className="space-y-2" aria-labelledby={`${uid}-tables`}>
          <h3 id={`${uid}-tables`} className="font-bold">
            使える表{' '}
            <span className="text-xs font-normal text-slate-500 lg:text-sm dark:text-slate-400">押すと中身（SELECT *）を表示</span>
          </h3>
          {schema.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">{status === 'loading' ? 'SQLite を準備中…' : '表がありません'}</p>
          ) : (
            <ul className="space-y-1.5">
              {schema.map((t) => (
                <li key={t.name}>
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => showTable(t.name)}
                    aria-label={`${t.name}の中身を表示`}
                    className="block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left hover:border-teal-600 disabled:opacity-60 lg:flex lg:items-baseline lg:gap-6 lg:px-4 lg:py-2.5 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-teal-400"
                  >
                    <span className="flex items-baseline justify-between gap-2 sm:justify-start lg:w-44 lg:shrink-0">
                      <span className="font-bold">
                        {t.name}
                        {t.kind === 'view' && <span className="ml-1 text-xs font-normal">（ビュー）</span>}
                      </span>
                      <span className="shrink-0 text-xs text-slate-500 lg:text-sm dark:text-slate-400">{t.rowCount} 行</span>
                    </span>
                    <span className="mt-0.5 flex flex-wrap gap-x-2.5 gap-y-1.5 text-[13px] text-slate-700 lg:mt-0 lg:min-w-0 lg:gap-x-4 lg:text-[0.9375rem] dark:text-slate-300">
                      {t.columns.map((c) => (
                        <span
                          key={c.name}
                          title={c.pk ? '主キー' : c.ref ? `外部キー（${c.ref}を参照）` : undefined}
                          className={c.pk ? 'underline decoration-2 underline-offset-[3px]' : c.ref ? 'underline decoration-dashed decoration-2 underline-offset-[3px]' : ''}
                        >
                          {c.name}
                        </span>
                      ))}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs leading-6 text-slate-500 lg:text-sm lg:leading-7 dark:text-slate-400">
            試験の表記と同じく、<span className="underline decoration-2 underline-offset-[3px]">実線の下線</span>は主キー、
            <span className="underline decoration-dashed decoration-2 underline-offset-[3px]">破線の下線</span>
            は外部キー（社員.部署コード→部署、受注.担当者→社員、受注.商品コード→商品）。
          </p>
        </section>

        {/* 例文 */}
        <section className="space-y-2" aria-labelledby={`${uid}-examples`}>
          <h3 id={`${uid}-examples`} className="font-bold">
            例文 <span className="text-xs font-normal text-slate-500 lg:text-sm dark:text-slate-400">押すと入力されて実行される</span>
          </h3>
          <div className="flex flex-wrap gap-1 sm:gap-1.5" role="group" aria-label="例文の種類">
            {EXAMPLE_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={g.id === group.id}
                onClick={() => setGroupId(g.id)}
                className={`rounded-full border-2 px-2.5 py-1 text-sm font-bold sm:px-3 lg:px-4 lg:text-base ${
                  g.id === group.id
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-900'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-400'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${group.label}の例文`}>
            {group.examples.map((e) => (
              <button
                key={e.id}
                type="button"
                disabled={!ready}
                aria-pressed={e.id === activeId}
                onClick={() => chooseExample(e.id)}
                className={`rounded-lg border px-2.5 py-1 text-left text-sm disabled:opacity-60 lg:px-3 lg:py-1.5 lg:text-base ${
                  e.id === activeId
                    ? 'border-teal-700 bg-teal-50 font-bold text-teal-900 dark:border-teal-400 dark:bg-teal-950 dark:text-teal-100'
                    : 'border-slate-300 bg-white hover:border-teal-600 dark:border-slate-600 dark:bg-slate-800 dark:hover:border-teal-400'
                }`}
              >
                {e.id === activeId && <span aria-hidden>▶ </span>}
                {e.title}
              </button>
            ))}
          </div>
        </section>

        {/* SQL の入力 */}
        <section className="space-y-2">
          <label htmlFor={`${uid}-input`} className="block font-bold">
            SQL <span className="text-xs font-normal text-slate-500 lg:text-sm dark:text-slate-400">「;」で区切れば複数の文を続けて実行できる</span>
          </label>
          <textarea
            id={`${uid}-input`}
            ref={inputRef}
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            onKeyDown={onKeyDown}
            rows={4}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            className="block w-full resize-y rounded-lg border-2 border-slate-300 bg-white px-3 py-2 font-mono text-base leading-relaxed lg:px-4 lg:py-3 lg:text-lg focus:border-teal-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:focus:border-teal-400"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!ready}
              onClick={() => execute(sql)}
              className={`${btn} border-teal-700 bg-teal-700 text-white hover:bg-teal-800 dark:border-teal-400 dark:bg-teal-400 dark:text-slate-900 dark:hover:bg-teal-300`}
            >
              <Play size={16} aria-hidden />
              実行
            </button>
            <button
              type="button"
              onClick={() => {
                setSql('')
                setExampleId(null)
              }}
              className={`${btn} border-slate-300 bg-white text-slate-700 hover:border-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200`}
            >
              <Eraser size={16} aria-hidden />
              消す
            </button>
            <button
              type="button"
              disabled={!ready}
              onClick={resetDb}
              className={`${btn} border-slate-300 bg-white text-slate-700 hover:border-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200`}
            >
              <RotateCcw size={16} aria-hidden />
              表を最初の状態に戻す
            </button>
            <span className="hidden text-xs text-slate-500 sm:inline lg:text-sm dark:text-slate-400">Ctrl＋Enter でも実行</span>
          </div>
          {example && (
            <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-950 lg:px-4 lg:text-base dark:bg-sky-950 dark:text-sky-100">
              <span className="font-bold">ポイント：</span>
              {example.note}
            </p>
          )}
        </section>

        {/* 結果 */}
        <section className="space-y-2" aria-labelledby={`${uid}-result`}>
          <h3 id={`${uid}-result`} className="font-bold">
            結果
          </h3>
          <p className="sr-only" aria-live="polite">
            {shown ? (shown.notice ?? summarizeOutcome(shown)) : ''}
          </p>
          {!shown ? (
            <p className="text-sm text-slate-500 lg:text-base dark:text-slate-400">{status === 'loading' ? 'SQLite を準備中…' : '「実行」を押すと、ここに結果が出ます。'}</p>
          ) : (
            <motion.div key={shown.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-3">
              {shown.notice && <p className="rounded-lg bg-slate-100 px-3 py-2 text-sm lg:text-base dark:bg-slate-800">{shown.notice}</p>}
              {shown.normalized && (
                <p className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">全角の記号・空白を半角に直して実行しました。</p>
              )}
              {shown.results.map((r, i) => (
                <ResultView key={i} result={r} index={i} many={shown.results.length + (shown.error ? 1 : 0) > 1} />
              ))}
              {shown.error && (
                <div role="alert" className="rounded-lg border-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-900 lg:px-4 lg:text-base dark:border-red-400 dark:bg-red-950 dark:text-red-100">
                  <p className="font-bold">
                    ✕ エラー{shown.results.length > 0 || shown.error.statement > 1 ? `（${shown.error.statement}つ目の文）` : ''}
                  </p>
                  {shown.error.message && <p className="mt-1">{shown.error.message}</p>}
                  <p className="mt-1 break-all font-mono text-xs text-red-800 lg:text-sm dark:text-red-200">SQLite：{shown.error.detail}</p>
                  {shown.results.length > 0 && <p className="mt-1 text-xs lg:text-sm">エラーより前の文は実行済みです。</p>}
                </div>
              )}
            </motion.div>
          )}
        </section>

        {/* 処理の順番 */}
        <section className="space-y-1.5 rounded-xl bg-slate-100 px-3 py-2.5 lg:space-y-2 lg:px-4 lg:py-3 dark:bg-slate-800">
          <p className="text-sm font-bold lg:text-base">SELECT 文が処理される順番</p>
          <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm lg:gap-x-1.5">
            {EVAL_ORDER.map((s, i) => (
              <li key={s} className="flex items-center gap-1">
                <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[13px] lg:px-2 lg:text-[0.9375rem] dark:border-slate-600 dark:bg-slate-900">
                  {i + 1}. {s}
                </span>
                {i < EVAL_ORDER.length - 1 && <span aria-hidden className="text-slate-500 dark:text-slate-400">→</span>}
              </li>
            ))}
          </ol>
          <p className="text-xs text-slate-600 lg:text-sm dark:text-slate-300">
            WHERE は SELECT より先に処理されるので、WHERE の中では AS で付けた名前や集計関数を使えない（標準の SQL・試験での決まり。この練習場の SQLite は AS の名前だけは WHERE でも受け付けてしまう）。表への変更はこのページを開いている間だけ有効で、再読み込みすると元に戻る。
          </p>
        </section>
      </div>
    </MotionConfig>
  )
}

/** 1つの文の結果。行を返す文は表、返さない文（INSERT など）は件数 */
function ResultView({ result, index, many }: { result: StatementResult; index: number; many: boolean }) {
  // 表が枠より広いとき（列が多い・文字が長い）だけ「横にスクロールできる」と知らせる
  const boxRef = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(false)
  useLayoutEffect(() => {
    const el = boxRef.current
    if (!el) return
    const check = () => setWide(el.scrollWidth > el.clientWidth + 1)
    check()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [result])
  const head = many && (
    <p className="truncate font-mono text-xs text-slate-500 lg:text-sm dark:text-slate-400" title={result.sql}>
      {index + 1}つ目の文：{result.sql.replace(/\s+/g, ' ')}
    </p>
  )
  if (result.kind === 'done') {
    return (
      <div className="space-y-1">
        {head}
        <p className="rounded-lg border border-emerald-600 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 lg:text-base dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-100">
          ✓ {result.message}
        </p>
      </div>
    )
  }
  // 値がすべて数値（NULL を除く）の列は右に寄せる
  const numeric = result.columns.map((_, ci) => {
    const vals = result.rows.map((r) => r[ci]).filter((v) => v !== null)
    return vals.length > 0 && vals.every((v) => typeof v === 'number')
  })
  return (
    <div className="space-y-1">
      {head}
      <p className="text-sm lg:text-base">
        <span className="font-bold">{result.truncated ? `${MAX_ROWS} 行以上` : `${result.rows.length} 行`}</span>
        {result.truncated && <span className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">（先頭の {MAX_ROWS} 行だけ表示）</span>}
      </p>
      {/* スマホでは枠いっぱい。sm 以上は表の幅を中身に合わせる（列が画面いっぱいに広がって、同じ行の値が遠く離れないように） */}
      <div
        ref={boxRef}
        className="max-h-[28rem] max-w-full overflow-auto rounded-lg border border-slate-300 sm:w-fit sm:min-w-[20rem] lg:max-h-[min(36rem,calc(100dvh-12rem))] dark:border-slate-600"
      >
        <table className="min-w-full border-collapse text-sm tabular-nums lg:text-base">
          <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800">
            <tr>
              {result.columns.map((c, i) => (
                <th
                  key={i}
                  scope="col"
                  className={`whitespace-nowrap border-b border-slate-300 px-2.5 py-1.5 font-bold sm:px-4 lg:px-5 lg:py-2 dark:border-slate-600 ${numeric[i] ? 'text-right' : 'text-left'}`}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row, ri) => (
              <tr key={ri} className="odd:bg-white even:bg-slate-50 dark:odd:bg-slate-900 dark:even:bg-slate-800/60">
                {row.map((v, ci) => (
                  <td
                    key={ci}
                    className={`whitespace-nowrap border-t border-slate-200 px-2.5 py-1 sm:px-4 lg:px-5 lg:py-1.5 dark:border-slate-700 ${numeric[ci] ? 'text-right' : ''} ${
                      v === null ? 'italic text-slate-500 dark:text-slate-400' : ''
                    }`}
                  >
                    {formatCell(v)}
                  </td>
                ))}
              </tr>
            ))}
            {result.rows.length === 0 && (
              <tr>
                <td colSpan={result.columns.length} className="px-2.5 py-2 text-slate-500 sm:px-4 lg:px-5 dark:text-slate-400">
                  条件に合う行はありません（0 行）
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {wide && (
        <p className="text-center text-xs text-slate-500 lg:text-sm dark:text-slate-400" aria-hidden>
          ← 表は横にスクロールできます →
        </p>
      )}
    </div>
  )
}
