import { useSearchParams } from 'react-router-dom'
import PseudoTracer from '../components/PseudoTracer'
import { TRACER_SAMPLES } from '../data/tracerSamples'

/** 擬似言語トレーサ（科目B 対策）。見本を選ぶか、自分で書いて1行ずつ実行する */
export default function TracerPage() {
  const [params, setParams] = useSearchParams()
  const sample = TRACER_SAMPLES.find((s) => s.id === params.get('sample')) ?? TRACER_SAMPLES[0]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">擬似言語トレーサ</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          IPA の擬似言語を1行ずつ実行し、変数の値の変化を追えます（配列の添字は1から）。「編集」で自分のプログラムも試せます。
        </p>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        見本
        <select
          value={sample.id}
          onChange={(e) => setParams({ sample: e.target.value }, { replace: true })}
          className="rounded-lg border border-slate-300 bg-white px-2 py-2 dark:border-slate-600 dark:bg-slate-800"
        >
          {TRACER_SAMPLES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </label>
      <PseudoTracer key={sample.id} code={sample.code} call={sample.call} editable />
      <details className="rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900">
        <summary className="cursor-pointer font-bold">使える書き方</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <code>○整数型: f(整数型: n)</code>（関数）／<code>○p(整数型の配列: a)</code>（手続）
          </li>
          <li>
            <code>整数型: x ← 0</code>、<code>整数型の配列: a ← {'{1, 2, 3}'}</code>、<code>大域: 整数型: count ← 0</code>
          </li>
          <li>
            <code>if (条件)</code> … <code>elseif (条件)</code> … <code>else</code> … <code>endif</code>／<code>while (条件)</code> … <code>endwhile</code>／<code>do</code> … <code>while (条件)</code>
          </li>
          <li>
            <code>for (i を 1 から n まで 1 ずつ増やす)</code> … <code>endfor</code>（減らす も可）
          </li>
          <li>
            演算子 <code>+ − × ÷ mod</code>（整数どうしの ÷ は切り捨て）、<code>= ≠ &lt; ≦ &gt; ≧</code>、<code>and or not</code>
          </li>
          <li>
            <code>aの要素数</code>、<code>a の末尾に x を追加する</code>、<code>x を出力する</code>／<code>print(x)</code>、<code>未定義</code>
          </li>
        </ul>
      </details>
    </div>
  )
}
