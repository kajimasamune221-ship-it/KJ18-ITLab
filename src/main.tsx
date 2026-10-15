import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import { routes } from './App'
import './index.css'

// Service Worker を登録（初回表示後に全ファイルをプリキャッシュし、機内モードでも動くようにする）
registerSW({ immediate: true })

const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
