/**
 * データ検証（npm run validate）。CLAUDE.md 3章「品質ルール」を機械的に確かめる。
 *  - ID 重複、参照切れ（存在しない questionId・図のコンポーネント名）
 *  - choice4 の choices / choiceNotes の数、answer の範囲、正答と choiceNotes の「正しい／誤り」の一致
 *  - 正答位置（ア〜エ）の偏り
 *  - シラバス参照（中分類・小分類・バージョン）の妥当性
 *  - 中分類16 の問題数（各小分類で IP・FE・AP 各5問以上、章末テスト15問）
 *  - 新制度で追加された用語に new: true が付いていること
 *  - 中国語の字形（簡体字）が混じっていないこと
 */
import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Block, ChapterTest, Lesson, Question } from '../src/lib/types'
import { CHUBUNRUI, KNOWN_SYLLABUS_IDS } from '../src/data/syllabus'
import { FIGURE_NAMES } from '../src/figures/names'

const DATA = join(__dirname, '../src/data')

function loadDir<T>(dir: string): { file: string; data: T }[] {
  return readdirSync(join(DATA, dir))
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ file: `${dir}/${f}`, data: JSON.parse(readFileSync(join(DATA, dir, f), 'utf8')) as T }))
}

const lessonFiles = loadDir<Lesson>('lessons')
const questionFiles = loadDir<Question[]>('questions')
const testFiles = loadDir<ChapterTest>('tests')

const lessons = lessonFiles.map((f) => f.data)
const questions = questionFiles.flatMap((f) => f.data)
const tests = testFiles.map((f) => f.data)
const questionIds = new Set(questions.map((q) => q.id))
const figureNames = new Set<string>(FIGURE_NAMES)

const LEVELS = new Set(['IP', 'FE', 'AP'])
const FORMATS = new Set(['choice4', 'calc', 'trace', 'order', 'fill'])

/** 新制度で新しく追加された用語（CLAUDE.md 3章）。これを主題にする問題・用語カードには new: true を付ける */
const NEW_TERMS = ['AI駆動開発', 'MCP', 'QUIC', 'パスキー', 'プロンプトインジェクション']

/** 日本語では使わない簡体字（KJ17-SPI の validate と同じ一覧） */
const SIMPLIFIED = new Set([...'们这说对时间问题应该还过发现实际觉认为经济习书读听语话请让给东车门马鸟鱼长开关头买卖钱银铁错误选择确计处复杂单总结图样观边连运进远办动务师统层岁节约级线练组织细终绍续编缘罗聪职联肃脑药虽见规视览订讨训议讯记讲许论设访证评识诉试诗详诸谁调谈谢谱贝负贡财责贤败货质贩贪贫购贯贵贷费贺资赏赔赖赛赞赠趋跃轨轮软转轻较辅辆辈辉输达迁迈违迟适递逻遗邮郑释针钟钢铃铜链锁锅锻镇镜闪闭闲闷闹闻阀阅队阳阴阵阶陆陈险隐难雾韦页项顺须顾顿预领频额风飞饭饮饰饱饿馆驱驾验骑骗鲜鸡鸣鸭齐齿龙'])

function eachString(v: unknown, path: string, fn: (s: string, path: string) => void) {
  if (typeof v === 'string') fn(v, path)
  else if (Array.isArray(v)) v.forEach((x, i) => eachString(x, `${path}[${i}]`, fn))
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) eachString(x, path ? `${path}.${k}` : k, fn)
}

function refProblems(ref: Question['ref'] | undefined): string[] {
  if (!ref) return ['ref がない']
  const out: string[] = []
  const chu = CHUBUNRUI.find((c) => c.no === ref.chubunrui)
  if (!chu) out.push(`中分類 ${ref.chubunrui} がシラバス定義にない`)
  else {
    if (chu.daibunrui !== 0 && chu.daibunrui !== ref.daibunrui) out.push(`大分類 ${ref.daibunrui} が中分類 ${ref.chubunrui} の大分類 ${chu.daibunrui} と合わない`)
    if (!chu.shobunrui.some((s) => s.no === ref.shobunrui)) out.push(`小分類 ${ref.shobunrui} が中分類 ${ref.chubunrui} にない`)
  }
  if (!KNOWN_SYLLABUS_IDS.includes(ref.syllabusVersion)) out.push(`syllabusVersion ${ref.syllabusVersion} が未知`)
  return out
}

describe('ID', () => {
  it('問題IDが重複しない', () => {
    const seen = new Set<string>()
    const dup = questions.map((q) => q.id).filter((id) => (seen.has(id) ? true : (seen.add(id), false)))
    expect(dup).toEqual([])
  })
  it('レッスンIDが重複せず、ファイル名と一致する', () => {
    const ids = lessons.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const f of lessonFiles) expect(f.file, f.file).toBe(`lessons/${f.data.id}.json`)
  })
  it('問題IDが ref と整合する（q-c{中分類}-s{小分類}-NNN または章末 q-c{中分類}-t-NNN）', () => {
    const bad = questions.filter((q) => {
      const m = q.id.match(/^q-c(\d+)-(?:s(\d+)|t)-\d{3}$/)
      if (!m) return true
      if (Number(m[1]) !== q.ref?.chubunrui) return true
      return m[2] !== undefined && Number(m[2]) !== q.ref?.shobunrui
    })
    expect(bad.map((q) => q.id)).toEqual([])
  })
})

describe('問題', () => {
  for (const q of questions) {
    it(q.id, () => {
      const errs: string[] = []
      if (!Array.isArray(q.levels) || q.levels.length === 0 || q.levels.some((l) => !LEVELS.has(l))) errs.push('levels が不正')
      if (!FORMATS.has(q.format)) errs.push(`format ${q.format} が不正`)
      if (!q.stem?.trim()) errs.push('stem が空')
      if (!q.explanation?.trim()) errs.push('explanation が空')
      if (![1, 2, 3].includes(q.difficulty)) errs.push('difficulty が不正')
      if (!(q.source === 'original' || (typeof q.source === 'object' && q.source.ipa?.trim()))) errs.push('source が不正（過去問は出典必須）')
      if (q.figure && !figureNames.has(q.figure)) errs.push(`figure ${q.figure} が存在しない`)
      errs.push(...refProblems(q.ref))

      if (q.format === 'choice4') {
        if (q.choices?.length !== 4) errs.push('choices が4つでない')
        else if (new Set(q.choices).size !== 4) errs.push('choices に重複がある')
        if (!Number.isInteger(q.answer) || (q.answer as number) < 0 || (q.answer as number) > 3) errs.push(`answer ${JSON.stringify(q.answer)} が範囲外`)
        if (q.choiceNotes?.length !== 4 || q.choiceNotes.some((n) => !n?.trim())) errs.push('choiceNotes が全選択肢にない')
        else
          q.choiceNotes.forEach((n, i) => {
            const shouldBeCorrect = i === q.answer
            if (shouldBeCorrect && !n.startsWith('正しい')) errs.push(`choiceNotes[${i}] は正答なのに「正しい」で始まらない`)
            if (!shouldBeCorrect && !n.startsWith('誤り')) errs.push(`choiceNotes[${i}] は誤答なのに「誤り」で始まらない`)
          })
      } else if (q.format === 'calc' || q.format === 'fill') {
        if (!(typeof q.answer === 'string' || typeof q.answer === 'number') || String(q.answer).trim() === '') errs.push('answer は空でない文字列か数値')
      } else if (q.format === 'order') {
        const a = q.answer
        const n = q.choices?.length ?? 0
        if (!Array.isArray(a) || a.length !== n || [...a].sort((x, y) => x - y).some((v, i) => v !== i)) errs.push('order の answer は choices の添字の並べ替え')
      }
      expect(errs).toEqual([])
    })
  }
})

describe('レッスン', () => {
  for (const l of lessons) {
    it(l.id, () => {
      const errs: string[] = [...refProblems(l.ref)]
      if (l.id !== `c${l.ref.chubunrui}-s${l.ref.shobunrui}`) errs.push('id と ref が一致しない')
      if (!l.levels?.length || l.levels.some((x) => !LEVELS.has(x))) errs.push('levels が不正')
      if (l.quizIds?.length !== 5) errs.push(`小テストが5問でない（${l.quizIds?.length}問）`)
      for (const id of l.quizIds ?? []) if (!questionIds.has(id)) errs.push(`quizIds の ${id} が存在しない`)
      if (new Set(l.quizIds).size !== l.quizIds.length) errs.push('quizIds が重複')
      l.blocks.forEach((b: Block, i) => {
        if (b.type === 'check' && !questionIds.has(b.questionId)) errs.push(`blocks[${i}] の ${b.questionId} が存在しない`)
        if ((b.type === 'figure' || b.type === 'animation') && !figureNames.has(b.component)) errs.push(`blocks[${i}] の ${b.component} が存在しない`)
        if (b.type === 'animation' && b.component !== 'SubnetCalc' && b.component !== 'TransferCalc' && !b.steps?.length) errs.push(`blocks[${i}] のアニメに steps がない`)
        if (b.type === 'text' && !b.md.trim()) errs.push(`blocks[${i}] の本文が空`)
      })
      if (!l.blocks.some((b) => b.type === 'check')) errs.push('確認問題（check）がない')
      expect(errs).toEqual([])
    })
  }
})

describe('章末テスト', () => {
  for (const t of tests) {
    it(t.id, () => {
      const missing = t.questionIds.filter((id) => !questionIds.has(id))
      expect(missing).toEqual([])
      expect(new Set(t.questionIds).size).toBe(t.questionIds.length)
      expect(t.questionIds.length).toBeGreaterThanOrEqual(15)
      expect(CHUBUNRUI.some((c) => c.no === t.chubunrui)).toBe(true)
    })
  }
})

describe('出題数とバランス', () => {
  it('中分類16 の各小分類で IP・FE・AP 各5問以上', () => {
    const chu = CHUBUNRUI.find((c) => c.no === 16)!
    const lacks: string[] = []
    for (const s of chu.shobunrui) {
      const qs = questions.filter((q) => q.ref.chubunrui === 16 && q.ref.shobunrui === s.no && !q.id.includes('-t-'))
      for (const lv of ['IP', 'FE', 'AP'] as const) {
        const n = qs.filter((q) => q.levels.includes(lv)).length
        if (n < 5) lacks.push(`小分類${s.no} ${lv}: ${n}問`)
      }
    }
    expect(lacks).toEqual([])
  })

  it('中分類16 の章末テストが15問ある', () => {
    expect(tests.find((t) => t.chubunrui === 16)?.questionIds.length ?? 0).toBeGreaterThanOrEqual(15)
  })

  it('正答位置（ア〜エ）が偏らない（中分類ごとに各位置 15%〜35%）', () => {
    const byChapter = new Map<number, number[]>()
    for (const q of questions) {
      if (q.format !== 'choice4') continue
      const c = byChapter.get(q.ref.chubunrui) ?? [0, 0, 0, 0]
      c[q.answer as number]++
      byChapter.set(q.ref.chubunrui, c)
    }
    const bad: string[] = []
    for (const [chu, counts] of byChapter) {
      const total = counts.reduce((a, b) => a + b, 0)
      if (total < 20) continue
      counts.forEach((n, i) => {
        const r = n / total
        if (r < 0.15 || r > 0.35) bad.push(`中分類${chu} ${'アイウエ'[i]}: ${n}/${total}`)
      })
    }
    expect(bad).toEqual([])
  })
})

describe('表記', () => {
  it('新制度で追加された用語を主題にする問題・用語カードに new: true が付いている', () => {
    const bad: string[] = []
    for (const q of questions) if (NEW_TERMS.some((t) => q.stem.includes(t)) && !q.new) bad.push(q.id)
    for (const l of lessons)
      l.blocks.forEach((b, i) => {
        if (b.type === 'term' && NEW_TERMS.some((t) => b.term.includes(t)) && !b.new) bad.push(`${l.id} blocks[${i}]`)
      })
    expect(bad).toEqual([])
  })

  it('中国語の字形（簡体字）が混じっていない', () => {
    const bad: string[] = []
    const check = (file: string, data: unknown) =>
      eachString(data, '', (s, path) => {
        const hit = [...new Set([...s].filter((ch) => SIMPLIFIED.has(ch)))]
        if (hit.length) bad.push(`${file} ${path}: ${hit.join('')}`)
      })
    for (const f of [...lessonFiles, ...questionFiles, ...testFiles]) check(f.file, f.data)
    expect(bad).toEqual([])
  })
})
