import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import { routes } from './App'
import { QUESTIONS } from './lib/data'
import { pruneReviewQueue } from './lib/storage'
import './index.css'

// Service Worker を登録（初回表示後に全ファイルをプリキャッシュし、機内モードでも動くようにする）
registerSW({ immediate: true })

// 問題データの更新で消えた問題を復習キューから外す
pruneReviewQueue(new Set(QUESTIONS.map((q) => q.id)))

const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
