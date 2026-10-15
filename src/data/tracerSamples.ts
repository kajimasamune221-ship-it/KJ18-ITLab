/** トレーサ画面の見本プログラム（IPA の擬似言語の記述形式） */
export interface TracerSample {
  id: string
  title: string
  call: string
  code: string
}

export const TRACER_SAMPLES: TracerSample[] = [
  {
    id: 'sum',
    title: '配列の合計（for）',
    call: 'sum({3, 8, 5, 2})',
    code: `○整数型: sum(整数型の配列: data)
  整数型: total ← 0
  整数型: i
  for (i を 1 から dataの要素数 まで 1 ずつ増やす)
    total ← total + data[i]
  endfor
  return total`,
  },
  {
    id: 'fact',
    title: '階乗（再帰）',
    call: 'fact(4)',
    code: `○整数型: fact(整数型: n)
  if (n ≦ 1)
    return 1
  endif
  return n × fact(n − 1)`,
  },
  {
    id: 'gcd',
    title: '最大公約数（ユークリッドの互除法・while）',
    call: 'gcd(84, 36)',
    code: `○整数型: gcd(整数型: a, 整数型: b)
  整数型: r
  while (b ≠ 0)
    r ← a mod b
    a ← b
    b ← r
  endwhile
  return a`,
  },
  {
    id: 'bubble',
    title: 'バブルソート',
    call: 'sort({5, 3, 8, 1, 4})',
    code: `○整数型の配列: sort(整数型の配列: data)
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
  return data`,
  },
  {
    id: 'bsearch',
    title: '2分探索',
    call: 'search({5, 9, 14, 23, 30, 37, 39, 41, 46, 52, 58, 63, 71, 77, 85}, 37)',
    code: `○整数型: search(整数型の配列: a, 整数型: x)
  整数型: lo ← 1
  整数型: hi ← aの要素数
  整数型: mid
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
  return −1`,
  },
  {
    id: 'fib',
    title: 'フィボナッチ数列（配列の末尾に追加）',
    call: 'fibonacci(8)',
    code: `○整数型の配列: fibonacci(整数型: max)
  整数型の配列: fib ← {1, 1}
  整数型: i
  for (i を 3 から max まで 1 ずつ増やす)
    fib の末尾に fib[i − 1] + fib[i − 2] を追加する
  endfor
  return fib`,
  },
  {
    id: 'digits',
    title: '桁数を数える（do-while・整数の除算）',
    call: 'digits(40527)',
    code: `○整数型: digits(整数型: n)
  整数型: count ← 0
  do
    count ← count + 1
    n ← n ÷ 10
  while (n > 0)
  return count`,
  },
  {
    id: 'primes',
    title: '素数を出力する（出力・論理型）',
    call: 'primes(30)',
    code: `○primes(整数型: n)
  整数型: i, j
  論理型: isPrime
  for (i を 2 から n まで 1 ずつ増やす)
    isPrime ← true
    j ← 2
    while (j × j ≦ i and isPrime)
      if (i mod j = 0)
        isPrime ← false
      endif
      j ← j + 1
    endwhile
    if (isPrime)
      i を出力する
    endif
  endfor`,
  },
]
