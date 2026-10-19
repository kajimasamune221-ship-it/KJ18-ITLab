/**
 * 公開中のサイト（Vercel）の配信の決まり。E2E_BASE_URL を渡したときだけ確かめる：
 *   E2E_BASE_URL=https://kj-18-it-lab.vercel.app npx playwright test e2e/vercel.spec.ts
 */
import { expect, test } from './fixtures'

test.skip(!process.env.E2E_BASE_URL, '公開中のサイトに対してだけ確かめる（vercel.json の配信規則）')

test('sw.js などは毎回確かめ、名前にハッシュの付いたファイルは長くキャッシュし、無いファイルは 404 にする', async ({ request }) => {
  for (const path of ['sw.js', 'manifest.webmanifest']) {
    const res = await request.get(path)
    expect(res.status(), path).toBe(200)
    expect(res.headers()['cache-control'], path).toContain('no-cache')
  }
  const html = await (await request.get('./')).text()
  const asset = html.match(/\/assets\/[^"']+\.js/)?.[0]
  expect(asset, 'index.html から読む JS').toBeTruthy()
  const res = await request.get(asset!.slice(1))
  expect(res.headers()['cache-control']).toContain('immutable')
  // 無い /assets/ のファイルは index.html に書き換えず 404（古いファイルの代わりに HTML が長くキャッシュされないように）
  expect((await request.get('assets/__missing__.js')).status()).toBe(404)
  // 画面の URL は index.html を返す（直接開いても表示できる）
  expect((await request.get('lesson/c16-s1')).status()).toBe(200)
})
