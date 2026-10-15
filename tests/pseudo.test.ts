/**
 * IPA 擬似言語インタプリタの単体テスト（CLAUDE.md フェーズ3）
 */
import { describe, expect, it } from 'vitest'
import { PseudoError, displayValue, formatValue, parseProgram, runProgram, traceProgram } from '../src/pseudo'

const val = (src: string, call?: string) => formatValue(runProgram(src, call).value)
const out = (src: string, call?: string) => runProgram(src, call).output

describe('式と演算子', () => {
  const calc = (e: string) => val(`○整数型: f()\n  return ${e}`, 'f()')
  it('優先順位：単項 > 乗除 > 加減', () => {
    expect(calc('2 + 3 × 4')).toBe('14')
    expect(calc('(2 + 3) × 4')).toBe('20')
    expect(calc('-2 × 3 + 10')).toBe('4')
    expect(calc('10 − 4 − 3')).toBe('3')
  })
  it('整数どうしの ÷ は切り捨て、mod は剰余', () => {
    expect(calc('7 ÷ 2')).toBe('3')
    expect(calc('17 mod 5')).toBe('2')
    expect(calc('(1 + 10) ÷ 2')).toBe('5')
  })
  it('実数を含む ÷ は実数', () => {
    expect(val('○実数型: f()\n  return 7 ÷ 2.0', 'f()')).toBe('3.5')
    expect(val('○実数型: f()\n  return 1 ÷ 4', 'f()')).toBe('0.0') // 整数どうしは切り捨ててから実数型に変換
  })
  it('関係演算子・論理演算子（全角の ≧ ≦ ≠）', () => {
    const b = (e: string) => val(`○論理型: f()\n  return ${e}`, 'f()')
    expect(b('3 ≧ 3 and 2 ≦ 1')).toBe('false')
    expect(b('3 ≠ 4 or 1 = 2')).toBe('true')
    expect(b('not (1 > 2)')).toBe('true')
    expect(b('1 < 2 and 2 < 3')).toBe('true')
  })
  it('and は短絡評価（範囲外の添字を読まない）', () => {
    const src = `○論理型: f(整数型の配列: a, 整数型: i)
  return i ≦ aの要素数 and a[i] > 0`
    expect(val(src, 'f({5, 6}, 3)')).toBe('false')
  })
  it('全角数字・全角括弧も読める', () => {
    expect(val('○整数型: f（整数型: x）\n  return x × １０', 'f(3)')).toBe('30')
  })
})

describe('変数と配列', () => {
  it('配列の添字は1始まり・要素数', () => {
    const src = `○整数型: f()
  整数型の配列: a ← {10, 20, 30}
  return a[1] + a[3] + aの要素数`
    expect(val(src, 'f()')).toBe('43')
  })
  it('範囲外の添字はエラー', () => {
    expect(() => runProgram('○整数型: f()\n  整数型の配列: a ← {1}\n  return a[0]', 'f()')).toThrow(/範囲/)
  })
  it('末尾に追加する', () => {
    const src = `○整数型の配列: f(整数型: n)
  整数型の配列: a ← {}
  整数型: i
  for (i を 1 から n まで 1 ずつ増やす)
    a の末尾に i × i を追加する
  endfor
  return a`
    expect(val(src, 'f(4)')).toBe('{1, 4, 9, 16}')
  })
  it('二次元配列 a[i, j] と 行数・列数', () => {
    const src = `○整数型: f()
  整数型の二次元配列: m ← {{1, 2, 3}, {4, 5, 6}}
  m[2, 3] ← 60
  return m[1, 2] + m[2, 3] + mの行数 × 100 + mの列数 × 1000`
    expect(val(src, 'f()')).toBe('3262')
  })
  it('配列は参照渡し', () => {
    const src = `○inc(整数型の配列: a)
  a[1] ← a[1] + 1
○整数型: f()
  整数型の配列: x ← {1}
  inc(x)
  inc(x)
  return x[1]`
    expect(val(src, 'f()')).toBe('3')
  })
  it('未定義の値', () => {
    const src = `○論理型: f()
  整数型: x
  return x = 未定義`
    expect(val(src, 'f()')).toBe('true')
  })
  it('宣言していない変数はエラー', () => {
    expect(() => runProgram('○整数型: f()\n  return y', 'f()')).toThrow(/宣言されていません/)
  })
  it('大域変数', () => {
    const src = `大域: 整数型: count ← 0
○add()
  count ← count + 1
○整数型: f()
  add()
  add()
  add()
  return count`
    expect(val(src, 'f()')).toBe('3')
  })
})

describe('制御構造', () => {
  it('if / elseif / else', () => {
    const src = `○文字列型: grade(整数型: s)
  if (s ≧ 80)
    return "A"
  elseif (s ≧ 60)
    return "B"
  else
    return "C"
  endif`
    expect(val(src, 'grade(85)')).toBe('"A"')
    expect(val(src, 'grade(60)')).toBe('"B"')
    expect(val(src, 'grade(10)')).toBe('"C"')
  })
  it('while', () => {
    const src = `○整数型: gcd(整数型: a, 整数型: b)
  整数型: r
  while (b ≠ 0)
    r ← a mod b
    a ← b
    b ← r
  endwhile
  return a`
    expect(val(src, 'gcd(48, 18)')).toBe('6')
  })
  it('do-while は少なくとも1回実行する', () => {
    const src = `○整数型: f(整数型: n)
  整数型: c ← 0
  do
    c ← c + 1
    n ← n ÷ 10
  while (n > 0)
  return c`
    expect(val(src, 'f(0)')).toBe('1')
    expect(val(src, 'f(12345)')).toBe('5')
  })
  it('do-while の中に while があっても字下げで区別する', () => {
    const src = `○整数型: f()
  整数型: i ← 0
  整数型: s ← 0
  do
    整数型: j ← 0
    while (j < 2)
      s ← s + 1
      j ← j + 1
    endwhile
    i ← i + 1
  while (i < 3)
  return s`
    // 宣言は do の中で毎回行うと二重宣言になるので、外で宣言する形に書き換えて確かめる
    expect(() => runProgram(src, 'f()')).toThrow(/すでに宣言/)
    const ok = src.replace('    整数型: j ← 0', '    j ← 0').replace('  整数型: s ← 0', '  整数型: s ← 0\n  整数型: j')
    expect(val(ok, 'f()')).toBe('6')
  })
  it('for（増やす・減らす）', () => {
    const src = `○整数型の配列: f()
  整数型の配列: a ← {}
  整数型: i
  for (i を 10 から 1 まで 3 ずつ減らす)
    a の末尾に i を追加する
  endfor
  return a`
    expect(val(src, 'f()')).toBe('{10, 7, 4, 1}')
  })
  it('for の終値に式（要素数 − 1）', () => {
    const src = `○整数型: f(整数型の配列: a)
  整数型: i, s ← 0
  for (i を 1 から aの要素数 − 1 まで 1 ずつ増やす)
    s ← s + a[i] × a[i + 1]
  endfor
  return s`
    expect(val(src, 'f({1, 2, 3, 4})')).toBe('20')
  })
  it('注釈（/* */ と //）は無視する', () => {
    const src = `/* 合計を求める */
○整数型: f() // 関数
  整数型: s ← 0 /* 初期化 */
  return s + 1`
    expect(val(src, 'f()')).toBe('1')
  })
})

describe('手続・関数と再帰', () => {
  it('再帰（階乗）', () => {
    const src = `○整数型: fact(整数型: n)
  if (n ≦ 1)
    return 1
  endif
  return n × fact(n − 1)`
    expect(val(src, 'fact(5)')).toBe('120')
  })
  it('フィボナッチ数列（配列を返す）', () => {
    const src = `○整数型の配列: fibonacci(整数型: max)
  整数型の配列: fib ← {1, 1}
  整数型: i
  for (i を 3 から max まで 1 ずつ増やす)
    fib の末尾に fib[i − 1] + fib[i − 2] を追加する
  endfor
  return fib`
    expect(val(src, 'fibonacci(7)')).toBe('{1, 1, 2, 3, 5, 8, 13}')
  })
  it('バブルソート', () => {
    const src = `○整数型の配列: sort(整数型の配列: data)
  整数型: i, j, tmp
  for (i を dataの要素数 から 2 まで 1 ずつ減らす)
    for (j を 1 から i − 1 まで 1 ずつ増やす)
      if (data[j] > data[j + 1])
        tmp ← data[j]
        data[j] ← data[j + 1]
        data[j + 1] ← tmp
      endif
    endfor
  endfor
  return data`
    expect(val(src, 'sort({5, 3, 8, 1, 9, 2})')).toBe('{1, 2, 3, 5, 8, 9}')
  })
  it('2分探索', () => {
    const src = `○整数型: search(整数型の配列: a, 整数型: x)
  整数型: lo ← 1, hi ← aの要素数, mid
  while (lo ≦ hi)
    mid ← (lo + hi) ÷ 2
    if (a[mid] = x)
      return mid
    elseif (a[mid] < x)
      lo ← mid + 1
    else
      hi ← mid − 1
    endif
  endwhile
  return -1`
    const a = '{5, 9, 14, 23, 30, 37, 39, 41, 46, 52, 58, 63, 71, 77, 85}'
    expect(val(src, `search(${a}, 37)`)).toBe('6')
    expect(val(src, `search(${a}, 40)`)).toBe('-1')
  })
  it('素数の判定と出力（print と「を出力する」）', () => {
    const src = `○primes(整数型: n)
  整数型: i, j
  論理型: p
  for (i を 2 から n まで 1 ずつ増やす)
    p ← true
    j ← 2
    while (j × j ≦ i and p)
      if (i mod j = 0)
        p ← false
      endif
      j ← j + 1
    endwhile
    if (p)
      i を出力する
    endif
  endfor
  print("end")`
    expect(out(src, 'primes(20)')).toEqual(['2', '3', '5', '7', '11', '13', '17', '19', 'end'])
  })
  it('引数の数が違うとエラー', () => {
    expect(() => runProgram('○整数型: f(整数型: a)\n  return a', 'f(1, 2)')).toThrow(/引数の数/)
  })
  it('止まらない再帰はエラーになる', () => {
    expect(() => runProgram('○整数型: f(整数型: n)\n  return f(n + 1)', 'f(1)')).toThrow(/深すぎ/)
  })
  it('無限ループは手数の上限で止まる', () => {
    expect(() => runProgram('○f()\n  while (true)\n  endwhile', 'f()', 1000)).toThrow(/超えました/)
  })
  it('主処理だけのプログラム（関数なし）', () => {
    const src = `整数型: x ← 3
整数型: y ← x × x
print(y)`
    expect(out(src)).toEqual(['9'])
  })
})

describe('構文エラー', () => {
  it('行番号つきで報告する', () => {
    try {
      parseProgram('○整数型: f()\n  if (x > 1\n  endif')
      throw new Error('通ってしまった')
    } catch (e) {
      expect(e).toBeInstanceOf(PseudoError)
      expect((e as PseudoError).line).toBe(2)
    }
  })
  it('endif が無い', () => {
    expect(() => parseProgram('○f()\n  if (true)\n    print(1)')).toThrow(/endif/)
  })
  it('for の制御記述が不正', () => {
    expect(() => parseProgram('○f()\n  整数型: i\n  for (i = 1 to 10)\n  endfor')).toThrow(/for/)
  })
})

describe('トレース', () => {
  const src = `○整数型: sum(整数型: n)
  整数型: s ← 0
  整数型: i
  for (i を 1 から n まで 1 ずつ増やす)
    s ← s + i
  endfor
  return s`
  it('各手で行番号と変数の値が取れる', () => {
    const t = traceProgram(src, 'sum(3)')
    expect(t.error).toBeUndefined()
    expect(formatValue(t.result!.value)).toBe('6')
    const lines = t.steps.map((s) => s.line)
    expect(lines[0]).toBe(1) // 関数に入る
    expect(lines).toContain(5)
    const last = t.steps[t.steps.length - 1]
    expect(last.line).toBe(7)
    const vars = last.frames[last.frames.length - 1].vars
    expect(vars.find((v) => v.name === 's')?.value).toBe('6')
    expect(vars.find((v) => v.name === 'n')?.type).toBe('整数型')
  })
  it('再帰では呼出しごとに枠が積まれる', () => {
    const fact = `○整数型: fact(整数型: n)
  if (n ≦ 1)
    return 1
  endif
  return n × fact(n − 1)`
    const t = traceProgram(fact, 'fact(3)')
    const deepest = Math.max(...t.steps.map((s) => s.frames.length))
    expect(deepest).toBe(4) // 大域 + fact(3) + fact(2) + fact(1)
  })
  it('実行時エラーはそこまでの手と一緒に返す', () => {
    const t = traceProgram('○整数型: f()\n  整数型: x ← 1\n  return x ÷ 0', 'f()')
    expect(t.error?.message).toMatch(/0 で割/)
    expect(t.steps.length).toBeGreaterThan(0)
  })
  it('displayValue は文字列を引用符なしで出す', () => {
    expect(displayValue({ t: 'str', v: 'abc' })).toBe('abc')
  })
})

describe('トレーサの見本', async () => {
  const { TRACER_SAMPLES } = await import('../src/data/tracerSamples')
  const expected: Record<string, string> = {
    sum: '18',
    fact: '24',
    gcd: '12',
    bubble: '{1, 3, 4, 5, 8}',
    bsearch: '6',
    fib: '{1, 1, 2, 3, 5, 8, 13, 21}',
    digits: '5',
  }
  for (const s of TRACER_SAMPLES) {
    it(`${s.title} が動く`, () => {
      const r = runProgram(s.code, s.call)
      if (s.id === 'primes') expect(r.output).toEqual(['2', '3', '5', '7', '11', '13', '17', '19', '23', '29'])
      else expect(formatValue(r.value)).toBe(expected[s.id])
    })
  }
})

describe('レビューで見つかった不具合の再発防止', () => {
  it('実数型の配列の要素は実数として扱う（初期化・引数・末尾に追加・添字への代入）', () => {
    expect(val('○実数型: f()\n  実数型の配列: s ← {3, 4}\n  return s[1] ÷ s[2]', 'f()')).toBe('0.75')
    expect(val('○実数型: half(実数型の配列: a)\n  return a[1] ÷ 2', 'half({3})')).toBe('1.5')
    expect(val('○実数型: f()\n  実数型の配列: a ← {}\n  a の末尾に 7 を追加する\n  return a[1] ÷ 2', 'f()')).toBe('3.5')
    expect(val('○実数型: f()\n  実数型の配列: a ← {0.0}\n  a[1] ← 7\n  return a[1] ÷ 2', 'f()')).toBe('3.5')
    expect(val('○実数型の配列: f()\n  実数型の配列: a ← {3, 4}\n  return a', 'f()')).toBe('{3.0, 4.0}')
  })
  it('型の違う値は代入できない', () => {
    expect(() => runProgram('○f()\n  整数型の配列: a ← {3.5}', 'f()')).toThrow(/整数型/)
    expect(() => runProgram('○f()\n  整数型: x ← "abc"', 'f()')).toThrow(/代入できません/)
    expect(() => runProgram('○f()\n  論理型: b ← 1', 'f()')).toThrow(/代入できません/)
  })
  it('関数の後ろにある主処理・大域宣言は関数の本体に入らない', () => {
    const src = '○整数型: g(整数型: x)\n  return x × 2\n整数型: r ← g(4)\nprint(r)'
    expect(out(src)).toEqual(['8'])
    const src2 = '○f()\n  print(1)\n大域: 整数型: cnt ← 0\n○整数型: g()\n  cnt ← cnt + 1\n  return cnt'
    expect(val(src2, 'g()')).toBe('1')
  })
  it('else if・else や endif の後ろの文はエラーにする', () => {
    expect(() => parseProgram('○f()\n  if (true)\n  else if (false)\n  endif')).toThrow(/elseif/)
    expect(() => parseProgram('○f()\n  整数型: r\n  if (true)\n  else r ← 2\n  endif')).toThrow(/ほかの文/)
    expect(() => parseProgram('○f()\n  if (true)\n  endif x')).toThrow(/ほかの文/)
    expect(() => parseProgram('○f()\n  整数型: i ← 0\n  while (i < 1)\n    i ← i + 1\n  endwhile i ← 9')).toThrow(/ほかの文/)
  })
  it('文字列の中の全角文字・記号は変えない', () => {
    expect(val('○文字列型: f()\n  return "Ａ（１）−＝"', 'f()')).toBe('"Ａ（１）−＝"')
    expect(val('○文字列型: f()\n  return “x <- y”', 'f()')).toBe('"x <- y"')
  })
  it('a<−1 は「a < −1」と読む（<- を矢印にしない）', () => {
    expect(val('○論理型: f(整数型: a)\n  return a<−1', 'f(-5)')).toBe('true')
  })
  it('全角の小数点も読める', () => {
    expect(val('○実数型: f()\n  return １．５ × 2', 'f()')).toBe('3.0')
  })
  it('自分自身を要素に持つ配列でも表示で止まらない', () => {
    const t = traceProgram('○f()\n  整数型の配列の配列: a ← {{1}}\n  a[1] ← a\n  print(1)', 'f()')
    expect(t.steps.length).toBeGreaterThan(0)
  })
  it('ちょうど上限の手数で終わるプログラムは「打ち切り」にしない', () => {
    const src = '○整数型: f()\n  return 1'
    const n = traceProgram(src, 'f()').steps.length
    const t = traceProgram(src, 'f()', n)
    expect(t.truncated).toBe(false)
    expect(t.result).toBeDefined()
  })
})
