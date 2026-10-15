import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import { routes } from './App'
import { QUESTIONS, loadData } from './lib/data'
import { pruneReviewQueue } from './lib/storage'
import './index.css'

// Service Worker を登録（初回表示後に全ファイルをプリキャッシュし、機内モードでも動くようにする）
registerSW({ immediate: true })

const root = document.getElementById('root')!

// 問題・レッスンのデータを読み込んでから描画する（画面からは同期的に使える）
loadData().then(
  () => {
    // 問題データの更新で消えた問題を復習キューから外す
    pruneReviewQueue(new Set(QUESTIONS.map((q) => q.id)))

    const router = createBrowserRouter(routes)
    createRoot(root).render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    )
  },
  (e: unknown) => {
    console.error(e)
    root.innerHTML =
      '<p style="padding:48px 16px;line-height:1.8;text-align:center">データを読み込めませんでした。通信できる場所でページを再読み込みしてください。</p>'
  },
)
