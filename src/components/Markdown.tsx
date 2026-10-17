import { Fragment, type ReactNode } from 'react'

/**
 * 教材用の小さな Markdown 表示。対応するのは
 * **太字**・`コード`・段落（空行区切り）・箇条書き（"- "）・番号付き（"1. "）・表（| a | b |）・改行
 * のみ（外部ライブラリを使わず、オフラインで軽く動かすため）。
 */
export default function Markdown({ md, className = '' }: { md: string; className?: string }) {
  // ``` で囲んだコードは空行を含んでも1つのブロックにする
  const segments = md.replace(/\r\n/g, '\n').split(/^```[^\n]*\n([\s\S]*?)^```\s*$/m)
  const nodes: ReactNode[] = []
  segments.forEach((seg, si) => {
    if (si % 2 === 1) {
      nodes.push(
        <pre key={`c${si}`} className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[13px] leading-6 sm:text-sm dark:border-slate-700 dark:bg-slate-950">
          {seg.replace(/\n$/, '')}
        </pre>,
      )
      return
    }
    seg
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean)
      .forEach((b, i) => nodes.push(<Fragment key={`${si}-${i}`}>{renderBlock(b)}</Fragment>))
  })
  return <div className={`space-y-3 leading-relaxed ${className}`}>{nodes}</div>
}

function renderBlock(block: string): ReactNode {
  const lines = block.split('\n')
  if (lines.every((l) => /^\s*[-・]\s+/.test(l))) {
    return (
      <ul className="list-disc space-y-1 pl-6">
        {lines.map((l, i) => (
          <li key={i}>{inline(l.replace(/^\s*[-・]\s+/, ''))}</li>
        ))}
      </ul>
    )
  }
  if (lines.every((l) => /^\s*\d+[.．]\s+/.test(l))) {
    return (
      <ol className="list-decimal space-y-1 pl-6">
        {lines.map((l, i) => (
          <li key={i}>{inline(l.replace(/^\s*\d+[.．]\s+/, ''))}</li>
        ))}
      </ol>
    )
  }
  if (lines.length >= 2 && lines.every((l) => l.trim().startsWith('|'))) {
    const rows = lines.map((l) =>
      l
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((c) => c.trim()),
    )
    const hasHeader = rows.length >= 2 && rows[1].every((c) => /^:?-{2,}:?$/.test(c))
    const head = hasHeader ? rows[0] : null
    const body = hasHeader ? rows.slice(2) : rows
    // スマホでは幅いっぱい。広い画面では列が広がりすぎて値が離れないよう、中身に合わせた幅にする
    // （小さな表が小さくなりすぎないよう最小幅は持たせ、長い文の表は幅いっぱいまで広がって折り返す）
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm sm:w-auto sm:min-w-[min(100%,36rem)] lg:text-[0.95rem]">
          {head && (
            <thead>
              <tr>
                {head.map((c, i) => (
                  <th key={i} className="border border-slate-300 bg-slate-100 px-2 py-1 text-left font-semibold sm:px-3 sm:py-1.5 dark:border-slate-600 dark:bg-slate-800">
                    {inline(c)}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {body.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className="border border-slate-300 px-2 py-1 align-top sm:px-3 sm:py-1.5 dark:border-slate-600">
                    {inline(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  return (
    <p>
      {lines.map((l, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {inline(l)}
        </Fragment>
      ))}
    </p>
  )
}

/** **太字** と `コード` */
export function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*(.+?)\*\*|`([^`]+)`/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1] !== undefined)
      out.push(
        <strong key={k++} className="font-bold text-teal-800 dark:text-teal-300">
          {m[1]}
        </strong>,
      )
    else
      out.push(
        <code key={k++} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.92em] dark:bg-slate-800">
          {m[2]}
        </code>,
      )
    last = re.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
