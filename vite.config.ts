/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // アイコンは globPatterns（svg・png）で入るので、二重に登録しない
      includeManifestIcons: false,
      manifest: {
        name: 'KJ18-ITLab IT国家試験 学習ラボ',
        short_name: 'ITLab',
        description: 'ITパスポート・基本情報・応用情報レベルの試験対策をオフラインで',
        lang: 'ja',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#0f766e',
        // ホーム画面に追加したときのアイコン（Android は PNG の 192・512 が要る。maskable は円などに切り抜かれる端末向け）
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        // 問題データ・図解（SVG はコンポーネント内）を含め、すべてプリキャッシュして機内モードでも動かす
        globPatterns: ['**/*.{js,css,html,svg,png,ico,json,wasm}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  build: {
    // データのファイル（最大 1.5MB 前後）は意図して大きいので、警告の目安をそれに合わせる
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // 問題・レッスンの JSON は本体から切り離し、1.5MB 前後のファイル数個にまとめる（プリキャッシュの上限 4MB に収める）
          groups: [{ name: 'data', test: /src[\\/]data[\\/](lessons|questions|tests)[\\/]/, maxSize: 1_500_000 }],
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
})
