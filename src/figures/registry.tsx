import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { FIGURE_SPECS, type FigureName } from './specs'
import type { FigureProps } from './kit'

/**
 * 図の実体を src/figures/<名前>.tsx から自動で読み込む（図ごとに別チャンク。PWA で全部プリキャッシュされる）。
 * ファイルが無い図は null（FigureView が「準備中」を出す）
 */
const modules = import.meta.glob<{ default: ComponentType<FigureProps> }>(['./[A-Z]*.tsx', '!./Placeholder.tsx'])

export interface FigureEntry {
  component: LazyExoticComponent<ComponentType<FigureProps>>
  interactive: boolean
}

const cache = new Map<string, FigureEntry>()

export function getFigure(name: FigureName): FigureEntry | null {
  const hit = cache.get(name)
  if (hit) return hit
  const loader = modules[`./${name}.tsx`]
  if (!loader) return null
  const entry = { component: lazy(loader), interactive: FIGURE_SPECS[name].kind !== 'animation' }
  cache.set(name, entry)
  return entry
}

/** 実装済みの図の名前（ファイルがあるもの） */
export function implementedFigures(): string[] {
  return Object.keys(modules).map((p) => p.replace(/^\.\/(.+)\.tsx$/, '$1'))
}
