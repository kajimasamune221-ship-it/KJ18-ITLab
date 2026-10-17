import { useState } from 'react'
import { SIZE_UNITS, SPEED_UNITS, round, transferSeconds, type SizeUnit, type SpeedUnit } from '../lib/transfer'

/**
 * 伝送時間＝データ量(bit)÷（回線速度×伝送効率）を、値を変えて試すツール。
 * 入力欄は読みやすい幅に抑え、伝送効率の帯（回線のうちデータを運べる割合）は横幅いっぱいに伸ばす
 */
export default function TransferCalc() {
  const [size, setSize] = useState(10)
  const [sizeUnit, setSizeUnit] = useState<SizeUnit>('Mバイト')
  const [speed, setSpeed] = useState(100)
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>('Mビット/秒')
  const [eff, setEff] = useState(80)

  const sizeBitsLabel = `${round(size * 8)} ${sizeUnit.replace('バイト', 'ビット')}`
  const effSpeed = `${round(speed * (eff / 100))} ${speedUnit}`
  const lostSpeed = `${round(speed * ((100 - eff) / 100))} ${speedUnit}`
  const sec = transferSeconds(size, sizeUnit, speed, speedUnit, eff / 100)

  const field = 'w-24 rounded-lg border-2 border-slate-300 bg-white px-2 py-1.5 font-mono lg:w-32 lg:text-lg dark:border-slate-600 dark:bg-slate-800'
  const select = 'rounded-lg border-2 border-slate-300 bg-white px-1 py-1.5 lg:px-2 lg:text-lg dark:border-slate-600 dark:bg-slate-800'

  return (
    <div className="space-y-4 text-[15px] sm:text-base lg:space-y-5">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <label className="flex flex-col gap-1 text-sm lg:text-base">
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
        <label className="flex flex-col gap-1 text-sm lg:text-base">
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
        <label className="flex w-full flex-col gap-1 text-sm sm:w-64 lg:w-80 lg:text-base">
          <span>
            伝送効率 <span className="font-mono font-bold lg:text-lg">{eff}%</span>
          </span>
          <input type="range" min={10} max={100} step={5} value={eff} onChange={(e) => setEff(Number(e.target.value))} className="accent-teal-700" aria-label="伝送効率" />
        </label>
      </div>

      <ol className="space-y-2 rounded-xl bg-slate-100 p-3 text-sm sm:p-4 sm:text-base lg:space-y-3 lg:px-5 lg:text-lg dark:bg-slate-800">
        <li>
          <span className="font-bold">① ビットに直す：</span>
          {round(size)} {sizeUnit} × 8 = <span className="font-mono font-bold">{sizeBitsLabel}</span>
        </li>
        <li>
          <span className="font-bold">② 実際に使える速度：</span>
          {round(speed)} {speedUnit} × {eff / 100} = <span className="font-mono font-bold">{effSpeed}</span>
          <EfficiencyBar eff={eff} usable={effSpeed} lost={lostSpeed} />
        </li>
        <li>
          <span className="font-bold">③ 伝送時間：</span>① ÷ ② ={' '}
          <span className="font-mono text-xl font-bold whitespace-nowrap text-teal-800 lg:text-3xl dark:text-teal-300">{round(sec)} 秒</span>
        </li>
      </ol>
      <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
        試験の慣例どおり 1Kバイト＝1,000バイト、1バイト＝8ビットとして計算する。単位（バイトとビット、MとG）がそろっているかを必ず確かめる。
      </p>
    </div>
  )
}

/**
 * 回線速度を1本の帯で表し、データを運べる割合（伝送効率）を塗る。
 * 残りは制御用の情報（ヘッダ）や混雑で使えない分なので斜線にする（色だけに頼らず、下に文字でも書く）
 */
function EfficiencyBar({ eff, usable, lost }: { eff: number; usable: string; lost: string }) {
  return (
    <div className="mt-2 mb-1 lg:mt-3">
      <div
        role="img"
        aria-label={`回線速度のうち ${eff}% がデータを運べる。残り ${100 - eff}% は制御用の情報や混雑で使えない`}
        className="flex h-7 overflow-hidden rounded-md border-2 border-slate-300 bg-white font-mono text-xs font-bold sm:h-8 sm:text-sm lg:h-10 lg:text-base dark:border-slate-600 dark:bg-slate-900"
      >
        <span className="flex items-center justify-center bg-teal-600 text-white transition-[width] dark:bg-teal-500 dark:text-slate-950" style={{ width: `${eff}%` }}>
          {eff >= 15 && `${eff}%`}
        </span>
        <span className="flex flex-1 items-center justify-center bg-[repeating-linear-gradient(135deg,var(--color-slate-300)_0_5px,transparent_5px_10px)] text-slate-700 dark:bg-[repeating-linear-gradient(135deg,var(--color-slate-600)_0_5px,transparent_5px_10px)] dark:text-slate-200">
          {100 - eff >= 15 && <span className="rounded bg-white/90 px-1 dark:bg-slate-900/90">{100 - eff}%</span>}
        </span>
      </div>
      <p className="mt-1 flex flex-wrap gap-x-4 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
        <span>
          <span aria-hidden className="mr-1 inline-block h-3 w-3 rounded-sm bg-teal-600 align-[-1px] dark:bg-teal-500" />
          データを運べる：<span className="font-mono">{usable}</span>
        </span>
        <span>
          <span
            aria-hidden
            className="mr-1 inline-block h-3 w-3 rounded-sm border border-slate-400 bg-[repeating-linear-gradient(135deg,var(--color-slate-400)_0_2px,transparent_2px_4px)] align-[-1px]"
          />
          制御用の情報や混雑で使えない：<span className="font-mono">{lost}</span>
        </span>
      </p>
    </div>
  )
}
