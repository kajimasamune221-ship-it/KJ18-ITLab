import { isFigureName } from '../figures/names'
import { FIGURES } from '../figures/registry'
import Placeholder from '../figures/Placeholder'
import StepPlayer from './StepPlayer'

/**
 * 図解・アニメーションの表示。steps があれば StepPlayer で再生・コマ送りする。
 * 対話型ツール（SubnetCalc など）や静的な図はそのまま表示する。
 */
export default function FigureView({ name, steps, caption }: { name: string; steps?: string[]; caption?: string }) {
  const entry = isFigureName(name) ? FIGURES[name] : null
  const Comp = entry?.component
  const body = !Comp ? (
    <Placeholder name={name} />
  ) : steps && steps.length > 0 && !entry.interactive ? (
    <StepPlayer steps={steps}>{(step) => <Comp step={step} />}</StepPlayer>
  ) : (
    <Comp step={0} />
  )
  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 dark:border-slate-700 dark:bg-slate-900">
      {caption && <figcaption className="mb-2 text-sm font-bold text-slate-600 dark:text-slate-300">{caption}</figcaption>}
      {body}
    </figure>
  )
}
