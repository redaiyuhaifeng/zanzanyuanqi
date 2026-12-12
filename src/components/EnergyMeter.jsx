import { ENERGY_THRESHOLD } from '../lib/constants'

export default function EnergyMeter({ energy = 0, threshold = ENERGY_THRESHOLD, flat = false }) {
  const inCycle = energy % threshold
  const ready = Math.floor(energy / threshold)
  const percent = Math.round((inCycle / threshold) * 100)

  // flat：去掉卡片外框，只留一层纸片阴影，直接浮在米色背景上
  const shell = flat
    ? 'rounded-2xl bg-[#fffdf7]/75 px-5 py-4 shadow-[0_14px_26px_-22px_rgba(122,106,96,0.85)] backdrop-blur-[2px]'
    : 'rounded-3xl border border-line bg-white p-6 shadow-[0_2px_0_#f0e3d6]'

  return (
    <section className={shell}>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-ink-soft">当前元气</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            {energy}
            <span className="ml-1 text-base font-normal text-ink-soft">/ {threshold}</span>
          </p>
        </div>
        <span className="rounded-full bg-sun-soft px-3 py-1 text-xs text-ink-soft">
          {ready > 0 ? `已攒够 ${ready} 次普通开盒` : `满 ${threshold} 点兑换一次普通盲盒`}
        </span>
      </div>

      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full bg-sun transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>

      <p className="mt-3 text-xs text-ink-soft">
        断签不扣元气，明天回来照样能接上。
      </p>
    </section>
  )
}
