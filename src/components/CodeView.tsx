import { Fragment, useEffect, useRef } from 'react'

/**
 * 擬似言語のコード表示（行番号つき）。current の行を強調し、【a】のような空欄を枠で示す。
 * 等幅フォントは CLAUDE.md の指定（BIZ UDGothic → Noto Sans Mono → monospace）
 */
export default function CodeView({ code, current, errorLine }: { code: string; current?: number; errorLine?: number }) {
  const lines = code.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n')
  const ref = useRef<HTMLOListElement>(null)

  // 実行中の行が見えるようにスクロールする（ページ全体ではなくコード枠の中だけ）
  useEffect(() => {
    const box = ref.current
    const el = box?.querySelector<HTMLElement>('[data-current="true"]')
    if (!box || !el) return
    const top = el.offsetTop - box.offsetTop
    if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 30) box.scrollTop = Math.max(0, top - 60)
  }, [current])

  return (
    <ol
      ref={ref}
      className="max-h-[28rem] overflow-auto rounded-xl border border-slate-200 bg-slate-50 py-2 font-mono text-[13px] leading-6 sm:text-sm lg:text-[0.95rem] lg:leading-7 dark:border-slate-700 dark:bg-slate-950"
      aria-label="プログラム"
    >
      {lines.map((text, i) => {
        const no = i + 1
        const isCur = no === current
        const isErr = no === errorLine
        return (
          <li
            key={i}
            data-current={isCur}
            className={`flex items-baseline whitespace-pre ${isErr ? 'bg-red-100 dark:bg-red-950' : isCur ? 'bg-amber-100 dark:bg-amber-900/60' : ''}`}
          >
            <span className="w-9 shrink-0 pr-2 text-right text-slate-500 dark:text-slate-400 select-none">{no}</span>
            <span className={`w-4 shrink-0 select-none ${isCur ? 'text-amber-700 dark:text-amber-300' : 'text-transparent'}`} aria-hidden>
              ▶
            </span>
            <span className="pr-3">{renderBlanks(text)}</span>
            {isCur && <span className="sr-only">（実行中の行）</span>}
          </li>
        )
      })}
    </ol>
  )
}

/**
 * 【a】を枠付きで表示する。枠の高さは leading-none（文字1つ分）＋上下の余白と枠線にして、
 * 行の高さ（leading-6・lg:leading-7）の中に収める（空欄のある行だけ高くならないように）
 */
function renderBlanks(text: string) {
  const parts = text.split(/(【[^】]+】)/)
  return parts.map((p, i) =>
    /^【[^】]+】$/.test(p) ? (
      <span key={i} className="mx-0.5 inline-block min-w-8 rounded border-2 border-teal-600 bg-white px-1 py-0.5 text-center leading-none font-bold text-teal-800 dark:bg-slate-900 dark:text-teal-300">
        {p.slice(1, -1)}
      </span>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  )
}
