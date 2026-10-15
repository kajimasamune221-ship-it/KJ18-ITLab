import { useState } from 'react'
import { SIZE_UNITS, SPEED_UNITS, round, transferSeconds, type SizeUnit, type SpeedUnit } from '../lib/transfer'

/** 伝送時間＝データ量(bit)÷（回線速度×伝送効率）を、値を変えて試すツール */
export default function TransferCalc() {
  const [size, setSize] = useState(10)
  const [sizeUnit, setSizeUnit] = useState<SizeUnit>('Mバイト')
  const [speed, setSpeed] = useState(100)
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>('Mビット/秒')
  const [eff, setEff] = useState(80)

  const sizeBitsLabel = `${round(size * 8)} ${sizeUnit.replace('バイト', 'ビット')}`
  const effSpeed = `${round(speed * (eff / 100))} ${speedUnit}`
  const sec = transferSeconds(size, sizeUnit, speed, speedUnit, eff / 100)

  const field = 'w-24 rounded-lg border-2 border-slate-300 bg-white px-2 py-1.5 font-mono dark:border-slate-600 dark:bg-slate-800'
  const select = 'rounded-lg border-2 border-slate-300 bg-white px-1 py-1.5 dark:border-slate-600 dark:bg-slate-800'

  return (
    <div className="space-y-4 text-[15px]">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          データ量
          <span className="flex gap-1">
            <input type="number" min={0} step="any" value={size} onChange={(e) => setSize(Number(e.target.value))} className={field} />
            <select value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value as SizeUnit)} className={select} aria-label="データ量の単位">
              {Object.keys(SIZE_UNITS).map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          回線速度
          <span className="flex gap-1">
            <input type="number" min={0} step="any" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className={field} />
            <select value={speedUnit} onChange={(e) => setSpeedUnit(e.target.value as SpeedUnit)} className={select} aria-label="回線速度の単位">
              {Object.keys(SPEED_UNITS).map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          伝送効率 <span className="font-mono font-bold">{eff}%</span>
          <input type="range" min={10} max={100} step={5} value={eff} onChange={(e) => setEff(Number(e.target.value))} className="accent-teal-700" aria-label="伝送効率" />
        </label>
      </div>

      <ol className="space-y-2 rounded-xl bg-slate-100 p-3 text-sm sm:text-[15px] dark:bg-slate-800">
        <li>
          <span className="font-bold">① ビットに直す：</span>
          {round(size)} {sizeUnit} × 8 = <span className="font-mono font-bold">{sizeBitsLabel}</span>
        </li>
        <li>
          <span className="font-bold">② 実際に使える速度：</span>
          {round(speed)} {speedUnit} × {eff / 100} = <span className="font-mono font-bold">{effSpeed}</span>
        </li>
        <li>
          <span className="font-bold">③ 伝送時間：</span>① ÷ ② ={' '}
          <span className="font-mono text-lg font-bold text-teal-800 dark:text-teal-300">{round(sec)} 秒</span>
        </li>
      </ol>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        試験の慣例どおり 1Kバイト＝1,000バイト、1バイト＝8ビットとして計算する。単位（バイトとビット、MとG）がそろっているかを必ず確かめる。
      </p>
    </div>
  )
}
