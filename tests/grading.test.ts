import { describe, expect, it } from 'vitest'
import { isCorrect, normalizeAnswer } from '../src/lib/grading'
import type { Question } from '../src/lib/types'

const base: Omit<Question, 'format' | 'answer'> = {
  id: 'q-test',
  levels: ['FE'],
  ref: { daibunrui: 4, chubunrui: 16, shobunrui: 1, syllabusVersion: 'FE-0.1' },
  stem: '',
  explanation: '',
  difficulty: 1,
  source: 'original',
}

describe('採点', () => {
  it('全角・カンマ・空白を正規化する', () => {
    expect(normalizeAnswer(' １，０２４ ')).toBe('1024')
  })
  it('4択', () => {
    const q = { ...base, format: 'choice4', answer: 2 } as Question
    expect(isCorrect(q, 2)).toBe(true)
    expect(isCorrect(q, 1)).toBe(false)
  })
  it('計算：数値として比べる', () => {
    const q = { ...base, format: 'calc', answer: '1.5' } as Question
    expect(isCorrect(q, '1.50')).toBe(true)
    expect(isCorrect(q, '１．５')).toBe(true)
    expect(isCorrect(q, '15')).toBe(false)
    expect(isCorrect(q, '')).toBe(false)
  })
  it('並べ替え', () => {
    const q = { ...base, format: 'order', answer: [2, 0, 1] } as Question
    expect(isCorrect(q, [2, 0, 1])).toBe(true)
    expect(isCorrect(q, [0, 1, 2])).toBe(false)
  })
})
