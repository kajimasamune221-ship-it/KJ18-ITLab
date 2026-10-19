import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect, useLayoutEffect } from 'react'
import { BarChart3, BookOpen, Home, RefreshCw, RotateCcw, Timer } from 'lucide-react'
import { useStudyTimer } from '../lib/useStudyTimer'
import { applyPendingUpdate, usePendingUpdate } from '../pwa'
import OfflineBadge from './OfflineBadge'

const navItems = [
  { to: '/', label: 'ホーム', icon: Home, end: true },
  { to: '/chapters', label: '章一覧', icon: BookOpen, end: false },
  { to: '/mock', label: '模試', icon: Timer, end: false },
  { to: '/review', label: '復習', icon: RotateCcw, end: false },
  { to: '/records', label: '記録', icon: BarChart3, end: false },
]

/**
 * ヘッダーとメインで共通の幅。スマホでは画面いっぱい（左右 16px）、広い画面では横幅をゆったり使う
 * （KJ17-SPI と同じ。図解が大きく見えるように、最大化したウィンドウでも左右が空きすぎないようにする）
 */
export const CONTAINER = 'mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 2xl:max-w-7xl'

export default function Layout() {
  const { pathname, hash } = useLocation()
  useStudyTimer()
  const updatePending = usePendingUpdate()

  // 新しい版が届いていれば、画面を移ったときに読み込み直す（同じ画面の中の #term- などの移動では読み込み直さない）
  useLayoutEffect(() => {
    applyPendingUpdate()
  }, [pathname])

  // 画面が変わったら先頭へ。#term-… などがあればその要素まで
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    const t = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' }), 50)
    return () => clearTimeout(t)
  }, [pathname, hash])

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors lg:px-4 ${
      isActive ? 'bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
    }`

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className={`${CONTAINER} flex h-14 items-center justify-between sm:h-16`}>
          <Link to="/" className="flex items-center gap-2">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-8 w-8 sm:h-9 sm:w-9" />
            <span className="font-bold tracking-tight sm:text-lg">
              ITLab <span className="hidden text-sm font-normal text-slate-500 dark:text-slate-400 md:inline">IT国家試験 学習ラボ</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {/* 機内モードで使えるか（保存済みか）を、どの画面でも右上で確かめられるようにする */}
            <OfflineBadge />
            <nav className="hidden gap-0.5 sm:flex">
              {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={navCls}>
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className={`${CONTAINER} flex-1 pt-5 pb-24 sm:pt-8 sm:pb-12 lg:pb-16`}>
        <div role="status">
          {updatePending && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-800 lg:text-sm dark:border-sky-900 dark:bg-sky-950 dark:text-sky-200">
              <RefreshCw className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span>新しい版があります。次の画面に移ると（演習・模試・長文の途中なら、その画面を離れたときに）自動で切り替わります。</span>
            </div>
          )}
        </div>
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden dark:border-slate-800 dark:bg-slate-900/95">
        <div className="grid grid-cols-5">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'text-teal-700 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400'}`
              }
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
