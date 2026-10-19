import { useEffect, useState, useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

/**
 * Service Worker の登録と自動更新（KJ17-SPI と同じ仕組み）。
 *
 * - 初回に全ファイル（問題・レッスンのデータ、図解、SQL 実行用の wasm を含む）を端末に保存する（プリキャッシュ）。
 *   保存が済めば、飛行機の中など電波の無い場所でも全機能が動く
 * - SPA は画面遷移でページを読み込み直さないので、更新の確認は自前で回す（30分ごと・画面を開いたとき・通信が戻ったとき）
 * - 解答中の状態はメモリ上にしか無いので、その最中に新しい版が届いても読み込み直さず、解き終わってから適用する
 */
const CHECK_INTERVAL_MS = 30 * 60 * 1000
const MIN_GAP_MS = 60 * 1000 // 立て続けの確認は抑える
const RETRY_INTERVAL_MS = 15 * 1000 // 初回の保存に失敗したときの再試行の間隔

/** 読み込み直しを待ってほしい画面の数。0 なら即時に適用してよい */
let holders = 0
let pending = false
const listeners = new Set<(pending: boolean) => void>()

function notify() {
  for (const fn of listeners) fn(pending)
}

function applyWhenIdle() {
  // 画面を閉じるときの後片付けがすべて済んでから読み込み直す
  if (pending && holders === 0)
    setTimeout(() => {
      if (pending && holders === 0) window.location.reload()
    }, 0)
}

// ---- オフライン（機内モード）で使えるかどうか ----
//
// Service Worker が有効になっている＝全ファイルのプリキャッシュが済んでいる。
// Workbox はプリキャッシュが1つでも失敗するとインストールを失敗させるので、有効化された時点で全部そろっている。
let offlineReady = false
const offlineListeners = new Set<() => void>()

function emitOffline() {
  for (const fn of offlineListeners) fn()
}

function isOfflineReady(): boolean {
  return offlineReady || (typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller)
}

/** 端末の空きが少ないときにブラウザが保存データ（キャッシュ・学習記録）を消しにくくなるよう、永続保存を申請する */
function requestPersistentStorage() {
  navigator.storage?.persist?.().catch(() => {
    /* 断られても動作には影響しない */
  })
}

function markOfflineReady() {
  if (!offlineReady) {
    offlineReady = true
    emitOffline()
  }
  requestPersistentStorage()
}

export type OfflineStatus = 'ready' | 'preparing' | 'unsupported'

/** 機内モードでも使える状態か。ready: 準備完了 / preparing: 保存中 / unsupported: このブラウザでは不可 */
export function useOfflineStatus(): OfflineStatus {
  const ready = useSyncExternalStore((fn) => {
    offlineListeners.add(fn)
    return () => {
      offlineListeners.delete(fn)
    }
  }, isOfflineReady)
  if (ready) return 'ready'
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator ? 'preparing' : 'unsupported'
}

/** いま通信できるか（ブラウザの online / offline） */
export function useOnline(): boolean {
  return useSyncExternalStore(
    (fn) => {
      window.addEventListener('online', fn)
      window.addEventListener('offline', fn)
      return () => {
        window.removeEventListener('online', fn)
        window.removeEventListener('offline', fn)
      }
    },
    () => navigator.onLine,
  )
}

let registering = false
let checksAttached = false

function register() {
  if (registering) return
  registering = true
  registerSW({
    immediate: true,
    // 初回のプリキャッシュが済んだ（これ以降は機内モードでも使える）
    onOfflineReady() {
      markOfflineReady()
    },
    // これを渡すと既定の即時 reload の代わりに呼ばれる
    onNeedReload() {
      pending = true
      notify()
      applyWhenIdle()
    },
    onRegisterError() {
      registering = false
    },
    onRegisteredSW(_swUrl, registration) {
      registering = false
      if (!registration) return
      if (registration.active) markOfflineReady()
      if (checksAttached) return
      checksAttached = true
      let last = 0
      const check = () => {
        if (!navigator.onLine || document.visibilityState !== 'visible') return
        const now = Date.now()
        if (now - last < MIN_GAP_MS) return
        last = now
        registration.update().catch(() => {
          /* オフライン等は無視してよい */
        })
      }
      setInterval(check, CHECK_INTERVAL_MS)
      document.addEventListener('visibilitychange', check)
      window.addEventListener('online', check)
    },
  })
}

/**
 * 初回の保存（プリキャッシュ）が途中で失敗すると、ブラウザは Service Worker の登録ごと消す。
 * そのままだとページを開いたまま待っても保存し直されないので、通信が戻ったら登録し直す。
 */
function retryIfNotInstalled() {
  if (isOfflineReady() || registering || !navigator.onLine) return
  navigator.serviceWorker
    .getRegistration(import.meta.env.BASE_URL)
    .then((reg) => {
      if (!reg || (!reg.installing && !reg.waiting && !reg.active)) register()
    })
    .catch(() => {
      /* 次の機会に再試行する */
    })
}

export function setupPWA() {
  if (!('serviceWorker' in navigator)) return
  navigator.serviceWorker.addEventListener('controllerchange', markOfflineReady)
  if (navigator.serviceWorker.controller) requestPersistentStorage()
  register()
  window.addEventListener('online', retryIfNotInstalled)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') retryIfNotInstalled()
  })
  setInterval(retryIfNotInstalled, RETRY_INTERVAL_MS)
}

/**
 * 解答が消えると困る画面で呼ぶ。active の間は更新の適用（読み込み直し）を保留する。
 * 例: `useHoldReload(questions.length > 0 && !finished)`
 */
export function useHoldReload(active: boolean) {
  useEffect(() => {
    if (!active) return
    holders += 1
    return () => {
      holders -= 1
      applyWhenIdle()
    }
  }, [active])
}

/** 更新を保留中かどうか。保留中であることを画面に出すために使う */
export function usePendingUpdate() {
  const [value, setValue] = useState(pending)
  useEffect(() => {
    listeners.add(setValue)
    setValue(pending)
    return () => {
      listeners.delete(setValue)
    }
  }, [])
  return value
}
