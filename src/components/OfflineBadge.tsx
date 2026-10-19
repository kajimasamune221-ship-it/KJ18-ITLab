import { Loader2, Plane, WifiOff } from 'lucide-react'
import { useOfflineStatus, useOnline } from '../pwa'

/**
 * ヘッダー右上の小さな表示。飛行機など電波の無い場所へ行く前に、準備が済んだかどうかを確かめられるようにする（KJ17-SPI と同じ）。
 *  - 機内モードOK：全レッスン・全問題・図解をこのブラウザ（またはホーム画面のアプリ）に保存済み（Service Worker 有効）
 *  - 準備中…：保存している途中（このまま通信できる場所で開いておく）
 *  - オフライン中：いま通信できない（保存済みのデータで動いている）
 */
export default function OfflineBadge() {
  const status = useOfflineStatus()
  const online = useOnline()
  if (status === 'unsupported') return null

  const base = 'flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap lg:text-xs'
  if (!online) {
    return (
      <span role="status" className={`${base} bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900`}>
        <WifiOff className="h-3.5 w-3.5" aria-hidden />
        オフライン中
      </span>
    )
  }
  if (status === 'ready') {
    return (
      <span
        role="status"
        title="全レッスン・全問題をこのブラウザに保存済みです。機内でも、いまと同じ方法（同じブラウザ・同じホーム画面のアイコン）で開けば使えます"
        className={`${base} bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300`}
      >
        <Plane className="h-3.5 w-3.5" aria-hidden />
        機内モードOK
      </span>
    )
  }
  return (
    <span
      role="status"
      title="レッスンと問題をこのブラウザに保存しています。通信できる場所でこのまま開いておいてください"
      className={`${base} bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300`}
    >
      <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
      オフライン準備中…
    </span>
  )
}
