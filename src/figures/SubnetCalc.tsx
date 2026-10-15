import { useState } from 'react'
import { formatIPv4, parseIPv4, subnetInfo, toBits } from '../lib/subnet'

/**
 * サブネット計算ツール：IPアドレスとサブネットマスクを2進数で並べ、
 * ネットワーク部・ホスト部を色と文字で区別する。/8〜/30 をスライダーで変える。
 */
export default function SubnetCalc() {
  const [ipText, setIpText] = useState('192.168.10.37')
  const [prefix, setPrefix] = useState(24)
  const ip = parseIPv4(ipText)
  const info = ip === null ? null : subnetInfo(ip, prefix)

  const rows: { label: string; value: number | null }[] = [
    { label: 'IPアドレス', value: ip },
    { label: 'サブネットマスク', value: info?.mask ?? null },
    { label: 'ネットワークアドレス', value: info?.network ?? null },
    { label: 'ブロードキャスト', value: info?.broadcast ?? null },
  ]

  return (
    <div className="space-y-4 text-[15px]">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1 text-sm">
          IPアドレス
          <input
            value={ipText}
            onChange={(e) => setIpText(e.target.value)}
            inputMode="decimal"
            className={`w-44 rounded-lg border-2 bg-white px-2 py-1.5 font-mono text-base dark:bg-slate-800 ${ip === null ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'}`}
          />
        </label>
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm">
          <span>
            プレフィックス長 <span className="font-mono text-lg font-bold">/{prefix}</span>
          </span>
          <input type="range" min={8} max={30} value={prefix} onChange={(e) => setPrefix(Number(e.target.value))} className="accent-teal-700" aria-label="プレフィックス長" />
        </label>
      </div>
      {ip === null && <p className="text-sm text-red-600">IPアドレスは 0〜255 の数4つをピリオドで区切って入力してください。</p>}

      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="flex justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">{r.label}</span>
              <span className="font-mono font-bold">{r.value === null ? '—' : formatIPv4(r.value)}</span>
            </div>
            {r.value !== null && <Bits bits={toBits(r.value)} prefix={prefix} />}
          </div>
        ))}
        <p className="flex flex-wrap gap-1 text-[11px]">
          <span className="rounded bg-teal-600 px-1 text-white">■ ネットワーク部 {prefix}ビット</span>
          <span className="rounded border border-dashed border-amber-600 px-1 text-amber-800 dark:text-amber-300">□ ホスト部 {32 - prefix}ビット</span>
        </p>
      </div>

      {info && (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Item label="ホストに使える範囲" value={`${formatIPv4(info.firstHost)} 〜 ${formatIPv4(info.lastHost)}`} wide />
          <Item label="割り当てられるホスト数" value={`2^${32 - prefix} − 2 = ${info.hosts.toLocaleString()}`} />
        </dl>
      )}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        ホスト部が全部0のアドレスはネットワーク自体を表し、全部1のアドレスはブロードキャスト用なので、ホストには割り当てない（だから −2 する）。
      </p>
    </div>
  )
}

/** 32ビットを8ビットごとに区切り、ネットワーク部を塗り、ホスト部を点線で囲む */
function Bits({ bits, prefix }: { bits: string; prefix: number }) {
  return (
    <span className="flex gap-0.5 font-mono text-[11px] sm:gap-1 sm:text-sm">
      {[0, 1, 2, 3].map((o) => (
        <span key={o} className="inline-flex">
          {bits
            .slice(o * 8, o * 8 + 8)
            .split('')
            .map((b, i) => {
              const idx = o * 8 + i
              const net = idx < prefix
              return (
                <span
                  key={i}
                  className={`inline-block w-[0.85em] text-center sm:w-[1em] ${
                    net ? 'bg-teal-600 text-white' : 'border-y border-dashed border-amber-600 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  {b}
                </span>
              )
            })}
        </span>
      ))}
    </span>
  )
}

function Item({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800 ${wide ? 'col-span-2' : ''}`}>
      <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="font-mono font-bold">{value}</dd>
    </div>
  )
}
