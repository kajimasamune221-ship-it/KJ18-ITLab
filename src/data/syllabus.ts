import type { Level } from '../lib/types'

/**
 * 準拠するシラバス（いずれも IPA の「案」。改訂されたらここを更新し、
 * 各問題・レッスンの ref.syllabusVersion と照らして差分を確認する）
 * https://www.ipa.go.jp/shiken/syllabus/henkou/2026/20260630.html
 */
export const SYLLABUS_VERSIONS = {
  FE: { id: 'FE-0.1', name: '基本情報技術者試験 シラバス案 Ver.0.1', date: '2026-09-30' },
  IP: { id: 'IP-0.1', name: 'ITパスポート試験 シラバス案 Ver.0.1', date: '2026-08-31' },
  A1: { id: 'A1-0.1', name: 'PDS・支援士 科目A-1（共通知識）シラバス案 Ver.0.1', date: '2026-09-30' },
  PDS: { id: 'PDS-0.2', name: 'プロフェッショナルデジタルスキル（システム）試験 シラバス案 Ver.0.2', date: '2026-07-31' },
} as const

export const KNOWN_SYLLABUS_IDS: string[] = Object.values(SYLLABUS_VERSIONS).map((v) => v.id)

export interface Shobunrui {
  no: number
  name: string
}

export interface Chubunrui {
  no: number
  name: string
  daibunrui: number
  /** 対象レベル（ITパスポートは中分類20〜22・26が範囲外とされる） */
  levels: Level[]
  shobunrui: Shobunrui[]
  /**
   * 小分類の番号・名称をシラバス案で確かめられたか。
   * false は、開発環境から IPA の PDF を読めなかったため、改定案 Ver.1.0 の中分類の内容・現行シラバス（FE Ver.9・IP Ver.6）の構成・
   * 新体系の名称をもとに仮置きしたもの。PDF で確認して直すこと（中分類18 は小分類1〜3 が IP 案で確認済み、4 は改定案の内容から追加）
   */
  shobunruiVerified: boolean
}

export type Field = 'ビジネス' | 'テクノロジ' | 'セキュリティ・倫理'

export interface Daibunrui {
  no: number
  name: string
  field: Field
}

/*
 * 大分類・中分類の番号と名称は、IPA の「出題範囲等の改定案 Ver.1.0」「科目Aの出題範囲体系案 新旧対応表」、
 * 各試験のシラバス案 Ver.0.1 を紹介した複数の解説の記述が一致したもの（2026-10 調査。PDF 本文は未確認）
 */
export const DAIBUNRUI: Daibunrui[] = [
  { no: 1, name: 'ビジネス変革', field: 'ビジネス' },
  { no: 2, name: 'データ・AIの利活用', field: 'ビジネス' },
  { no: 3, name: '組織活動', field: 'ビジネス' },
  { no: 4, name: 'デジタル技術', field: 'テクノロジ' },
  { no: 5, name: 'システムの開発・運用', field: 'テクノロジ' },
  { no: 6, name: 'セキュリティ', field: 'セキュリティ・倫理' },
  { no: 7, name: '倫理・コンプライアンス', field: 'セキュリティ・倫理' },
]

const ALL: Level[] = ['IP', 'FE', 'AP']
const NO_IP: Level[] = ['FE', 'AP']

const s = (...names: string[]): Shobunrui[] => names.map((name, i) => ({ no: i + 1, name }))

export const CHUBUNRUI: Chubunrui[] = [
  // ---------------- 大分類1 ビジネス変革 ----------------
  { no: 1, name: 'ビジネス変革の方法論', daibunrui: 1, levels: ALL, shobunrui: s('デジタルトランスフォーメーション', '問題解決の手法'), shobunruiVerified: false },
  { no: 2, name: '経営戦略・デジタル戦略', daibunrui: 1, levels: ALL, shobunrui: s('経営戦略手法', 'マーケティング', '目標設定・評価と技術戦略', 'デジタル戦略・情報システム戦略'), shobunruiVerified: false },
  { no: 3, name: 'ビジネスモデル・ビジネスプロセス', daibunrui: 1, levels: ALL, shobunrui: s('ビジネスモデル', 'ビジネスプロセス'), shobunruiVerified: false },
  { no: 4, name: 'サービスマネジメント', daibunrui: 1, levels: ALL, shobunrui: s('サービスマネジメントシステム', 'サービスの運用', 'ファシリティマネジメント'), shobunruiVerified: false },
  { no: 5, name: 'プロジェクトマネジメント', daibunrui: 1, levels: ALL, shobunrui: s('プロジェクトマネジメントの考え方', 'スコープ・スケジュール', 'コスト・品質・リスク'), shobunruiVerified: false },
  { no: 6, name: 'デザインのアプローチ', daibunrui: 1, levels: ALL, shobunrui: s('デザイン思考', 'サービスデザインとUX'), shobunruiVerified: false },
  { no: 7, name: 'マインド・スタンス', daibunrui: 1, levels: ['IP', 'FE'], shobunrui: s('デジタル時代のマインド・スタンス'), shobunruiVerified: false },
  // ---------------- 大分類2 データ・AIの利活用 ----------------
  { no: 8, name: 'データマネジメント', daibunrui: 2, levels: ALL, shobunrui: s('データマネジメントとデータガバナンス', 'データの収集・蓄積・統合'), shobunruiVerified: false },
  { no: 9, name: 'データ分析・データ利活用', daibunrui: 2, levels: ALL, shobunrui: s('統計の基礎と分析手法', 'データの可視化と利活用'), shobunruiVerified: false },
  { no: 10, name: 'AI利活用', daibunrui: 2, levels: ALL, shobunrui: s('AIの活用領域', '生成AIの利活用', 'AI利活用のリスクと対策', 'AIエージェント'), shobunruiVerified: false },
  // ---------------- 大分類3 組織活動 ----------------
  { no: 11, name: '経営・組織論', daibunrui: 3, levels: ALL, shobunrui: s('企業活動と組織', '会計・財務', '業務分析とOR・IE'), shobunruiVerified: false },
  { no: 12, name: 'ガバナンス・監査', daibunrui: 3, levels: ALL, shobunrui: s('ITガバナンスと内部統制', 'システム監査'), shobunruiVerified: false },
  // ---------------- 大分類4 デジタル技術 ----------------
  { no: 13, name: 'デジタルサービス・デジタルツール', daibunrui: 4, levels: ALL, shobunrui: s('ビジネスシステムとエンジニアリングシステム', 'e-ビジネス', 'オフィスツールと組織のデジタル環境'), shobunruiVerified: false },
  { no: 14, name: 'システムの種類・構成', daibunrui: 4, levels: ALL, shobunrui: s('システムの構成', 'システムの性能と信頼性', 'ハードウェアとOS', 'IoT・組込みシステム'), shobunruiVerified: false },
  { no: 15, name: 'クラウド', daibunrui: 4, levels: ALL, shobunrui: s('クラウドサービス', '基盤技術'), shobunruiVerified: true },
  { no: 16, name: 'ネットワーク', daibunrui: 4, levels: ALL, shobunrui: s('ネットワーク方式', 'データ通信と制御', '通信プロトコル', 'ネットワーク応用', 'ネットワーク管理'), shobunruiVerified: true },
  { no: 17, name: 'データベース', daibunrui: 4, levels: ALL, shobunrui: s('データベース方式', 'データベース設計', 'データ操作', 'トランザクション処理', 'データベース応用'), shobunruiVerified: true },
  { no: 18, name: 'AI技術', daibunrui: 4, levels: ALL, shobunrui: s('機械学習', 'ディープラーニング', '生成AI技術', 'AIエージェントの技術'), shobunruiVerified: false },
  { no: 19, name: '情報デザイン・情報メディア', daibunrui: 4, levels: ALL, shobunrui: s('情報デザイン', '情報メディア'), shobunruiVerified: false },
  // ---------------- 大分類5 システムの開発・運用 ----------------
  { no: 20, name: 'システムライフサイクルプロセス', daibunrui: 5, levels: NO_IP, shobunrui: s('企画・要件定義・調達', '設計・実装・テスト', '運用・保守'), shobunruiVerified: false },
  { no: 21, name: '開発・運用の方法論', daibunrui: 5, levels: NO_IP, shobunrui: s('開発プロセス・手法', '開発ツール・フレームワークとOSS', 'AI駆動開発'), shobunruiVerified: false },
  { no: 22, name: 'アルゴリズム・プログラミング', daibunrui: 5, levels: NO_IP, shobunrui: s('データの表現と論理演算', 'データ構造', 'アルゴリズム', 'プログラミング'), shobunruiVerified: false },
  // ---------------- 大分類6 セキュリティ ----------------
  { no: 23, name: '情報セキュリティの脅威', daibunrui: 6, levels: ALL, shobunrui: s('脅威と脆弱性', '攻撃手法'), shobunruiVerified: true },
  { no: 24, name: '情報セキュリティマネジメント', daibunrui: 6, levels: ALL, shobunrui: s('情報セキュリティの考え方と方針', 'リスクマネジメントとインシデント管理'), shobunruiVerified: false },
  { no: 25, name: '情報セキュリティ対策', daibunrui: 6, levels: ALL, shobunrui: s('技術的対策とセキュリティ製品', 'アクセス管理と認証の運用', '人的・組織的・物理的対策'), shobunruiVerified: false },
  { no: 26, name: 'セキュリティ実装技術・評価', daibunrui: 6, levels: NO_IP, shobunrui: s('暗号技術', '認証技術とセキュアプロトコル', 'アプリケーションセキュリティと評価'), shobunruiVerified: false },
  // ---------------- 大分類7 倫理・コンプライアンス ----------------
  { no: 27, name: '情報倫理・AI倫理', daibunrui: 7, levels: ALL, shobunrui: s('情報倫理', 'AI倫理'), shobunruiVerified: false },
  { no: 28, name: 'ビジネス関連法規', daibunrui: 7, levels: ALL, shobunrui: s('知的財産権', '労働・取引関連法規', 'その他の法規と標準化'), shobunruiVerified: false },
  { no: 29, name: 'プライバシー関連法規', daibunrui: 7, levels: ALL, shobunrui: s('個人情報保護法', 'プライバシー保護の制度'), shobunruiVerified: false },
  { no: 30, name: 'セキュリティ関連法規', daibunrui: 7, levels: ALL, shobunrui: s('サイバーセキュリティ基本法と不正アクセス禁止法', 'その他のセキュリティ関連法規'), shobunruiVerified: false },
]

export function findChubunrui(no: number): Chubunrui | undefined {
  return CHUBUNRUI.find((c) => c.no === no)
}

export function findDaibunrui(no: number): Daibunrui | undefined {
  return DAIBUNRUI.find((d) => d.no === no)
}
