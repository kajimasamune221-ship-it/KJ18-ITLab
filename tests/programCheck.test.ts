import { describe, expect, it } from 'vitest'
import { checkQuestionProgram } from '../src/lib/programCheck'
import type { Question } from '../src/lib/types'

const base = {
  id: 'q-c22-s1-001',
  levels: ['FE'],
  ref: { daibunrui: 3, chubunrui: 22, shobunrui: 1, syllabusVersion: 'FE-0.1' },
  stem: '',
  explanation: '',
  difficulty: 2,
  source: 'original',
  kamoku: 'B',
  format: 'choice4',
  choiceNotes: ['', '', '', ''],
} as const

const sumCode = `○整数型: sum(整数型の配列: a)
  整数型: s ← 0
  整数型: i
  for (i を 1 から 【a】 まで 1 ずつ増やす)
    s ← s + a[i]
  endfor
  return s`

describe('科目B 問題の検算', () => {
  it('空欄：正答だけが期待どおり → エラーなし', () => {
    const q = {
      ...base,
      choices: ['aの要素数 − 1', 'aの要素数', 'aの要素数 + 1', '1'],
      answer: 1,
      program: { code: sumCode, blanks: ['a'], fills: [['aの要素数 − 1'], ['aの要素数'], ['aの要素数 + 1'], ['1']], cases: [{ call: 'sum({3, 5, 7})', returns: '15' }] },
    } as unknown as Question
    expect(checkQuestionProgram(q)).toEqual([])
  })
  it('空欄：answer が違えば検出する', () => {
    const q = {
      ...base,
      choices: ['aの要素数 − 1', 'aの要素数', 'aの要素数 + 1', '1'],
      answer: 0,
      program: { code: sumCode, blanks: ['a'], fills: [['aの要素数 − 1'], ['aの要素数'], ['aの要素数 + 1'], ['1']], cases: [{ call: 'sum({3, 5, 7})', returns: '15' }] },
    } as unknown as Question
    const errs = checkQuestionProgram(q)
    expect(errs.some((e) => e.includes('正答（ア）'))).toBe(true)
    expect(errs.some((e) => e.includes('誤答のイ'))).toBe(true)
  })
  it('空欄：誤答でも通ってしまう（ケースが弱い）ことを検出する', () => {
    const q = {
      ...base,
      choices: ['aの要素数', '3', 'aの要素数 + 1', '1'],
      answer: 0,
      program: { code: sumCode, blanks: ['a'], fills: [['aの要素数'], ['3'], ['aの要素数 + 1'], ['1']], cases: [{ call: 'sum({3, 5, 7})', returns: '15' }] },
    } as unknown as Question
    expect(checkQuestionProgram(q).some((e) => e.includes('誤答のイでも'))).toBe(true)
  })
  it('空欄なし：正答の選択肢が実行結果と一致すること', () => {
    const code = sumCode.replace('【a】', 'aの要素数')
    const ok = { ...base, choices: ['12', '15', '10', '8'], answer: 1, program: { code, cases: [{ call: 'sum({3, 5, 7})', returns: '15' }] } } as unknown as Question
    expect(checkQuestionProgram(ok)).toEqual([])
    const ng = { ...ok, answer: 0 } as unknown as Question
    expect(checkQuestionProgram(ng).length).toBeGreaterThan(0)
  })
  it('出力の検算', () => {
    const code = `○f(整数型: n)\n  整数型: i\n  for (i を 1 から n まで 1 ずつ増やす)\n    print(i × 2)\n  endfor`
    const q = { ...base, format: 'calc', answer: '2 4 6', program: { code, cases: [{ call: 'f(3)', output: ['2', '4', '6'] }] } } as unknown as Question
    expect(checkQuestionProgram(q)).toEqual([])
  })
})

describe('検算の厳しさ（レビューの指摘）', () => {
  const code = `○整数型: f()\n  return 6`
  it('部分一致では正答としない（"16" の中の "6"）', () => {
    const q = { ...base, choices: ['16', '6', '26', '36'], answer: 0, program: { code, cases: [{ call: 'f()', returns: '6' }] } } as unknown as Question
    expect(checkQuestionProgram(q).some((e) => e.includes('値として含まれない'))).toBe(true)
  })
  it('「6 を返す」のような文は正答として認める', () => {
    const q = { ...base, choices: ['16 を返す', '6 を返す', '26 を返す', '36 を返す'], answer: 1, program: { code, cases: [{ call: 'f()', returns: '6' }] } } as unknown as Question
    expect(checkQuestionProgram(q)).toEqual([])
  })
  it('returns も output も無いケースは誤り', () => {
    const q = { ...base, choices: ['1', '2', '3', '6'], answer: 3, program: { code, cases: [{ call: 'f()' }] } } as unknown as Question
    expect(checkQuestionProgram(q).length).toBeGreaterThan(0)
  })
  it('選択肢の文と空欄の中身が対応していないものを検出する', () => {
    const q = {
      ...base,
      choices: ['aの要素数 − 1', 'aの要素数', 'aの要素数 + 1', '1'],
      answer: 1,
      program: { code: sumCode, blanks: ['a'], fills: [['aの要素数 − 1'], ['aの要素数'], ['1'], ['aの要素数 + 1']], cases: [{ call: 'sum({3, 5, 7})', returns: '15' }] },
    } as unknown as Question
    expect(checkQuestionProgram(q).some((e) => e.includes('書かれていない'))).toBe(true)
  })
  it('実数の戻り値は数として比べる', () => {
    const q = { ...base, choices: ['1', '2', '3', '4'], answer: 2, program: { code: '○実数型: f()\n  return 3', cases: [{ call: 'f()', returns: '3' }] } } as unknown as Question
    expect(checkQuestionProgram(q)).toEqual([])
  })
})
