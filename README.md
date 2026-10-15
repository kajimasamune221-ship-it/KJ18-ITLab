# KJ18-ITLab（IT国家試験 学習ラボ）

ITパスポート・基本情報・応用情報レベルの試験問題を、図解・アニメーションで仕組みをつかみながら解けるようにする学習アプリ。仕様は [CLAUDE.md](CLAUDE.md)。

## コマンド

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバ |
| `npm run validate` | データ検証（ID重複・参照切れ・choiceNotes・answer範囲・正答位置の偏り・問題数・簡体字） |
| `npm test` | 全テスト（validate＋採点・サブネット・伝送時間の計算） |
| `npm run build` | 本番ビルド（PWA。初回表示後は機内モードでも動く） |

## 構成

```
src/
  data/
    syllabus.ts        シラバスのバージョン定数と大分類・中分類・小分類
    lessons/c16-sN.json   レッスン（小分類単位）
    questions/c16-sN.json 問題（c16-test.json は章末テスト用）
    tests/c16.json     章末テストの定義
  figures/             SVG＋Framer Motion の図解・アニメ（names.ts に名前、registry.tsx に実体）
  components/          StepPlayer（再生・一時停止・コマ送り・速度）、QuestionCard、Markdown ほか
  lib/                 型・データ読込・storage.ts（localStorage はすべてここ経由）・採点
  pages/               ホーム・章一覧・レッスン・小テスト／演習／章末テスト／復習
tests/                 Vitest
```

## Vercel 連携の手順

1. GitHub に `kajimasamune221-ship-it/KJ18-ITLab` を作成して push する
2. Vercel のダッシュボードで「Add New… → Project」→ 上のリポジトリを Import
3. Framework Preset は **Vite** が自動選択される（Build Command `npm run build`、Output Directory `dist` のままでよい）
4. 「Deploy」。以後 `main` への push で自動デプロイ、PR ごとにプレビュー URL が出る
5. `vercel.json` で全パスを `index.html` に書き換えているので、`/lesson/c16-s1` などを直接開いても表示される

## 要確認事項（フェーズ1時点）

- **シラバスの番号・名称**：開発環境から IPA のサイトに接続できず、シラバス案 PDF を読めなかった。
  中分類16 の小分類（1 ネットワーク方式／2 データ通信と制御／3 通信プロトコル／4 ネットワーク管理／5 ネットワーク応用）は
  CLAUDE.md の表と現行 FE シラバスの構成から仮置きしている。大分類は中分類16（大分類4）以外は「確認中」扱い。
  `src/data/syllabus.ts` を PDF と照合して直すこと
- 問題・解説は作成時に検算済みだが、次の点は判断が分かれうるので目を通すとよい
  - ゲートウェイの動作層を「トランスポート層以上」と説明（教材により「第4〜7層」「全層」とするものもある）
  - SNMP のポート番号（問合せ 161・トラップ 162）を用語カードに記載
  - DNS の問合せを「通常は UDP 53番」として正答に（TCP 53番を使う場合もある）
  - QUIC の暗号化を「TLS 1.3 を組み込み」と説明
  - IPsec のトンネルモード（ESP）の問題（q-c16-s5-017）は応用情報としてもやや深い
