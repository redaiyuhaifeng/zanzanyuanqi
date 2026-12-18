import { CHECKIN_ENERGY, MONTH_CARD_MILESTONES } from '../lib/constants'

// 月度打卡进度：满值是当月总天数，节点上标出天数，悬停看奖励；
// 达到节点时由打卡数据层自动把盲卡 / 盲袋放进「我的 · 待拆」。
export default function MonthlyMeter({ month = new Date().getMonth() + 1, monthCount = 0, monthDays = 31, totalEarned = 0, numberRef }) {
  const percent = Math.min(100, Math.round((monthCount / monthDays) * 100))
  // 2 月只有 28 天时，28 天既满勤又是盲卡节点，只留满勤，避免两个图标重叠
  const cardDays = MONTH_CARD_MILESTONES.filter((day) => day < monthDays)

  const nodeBase =
    'group absolute top-1/2 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[9px] font-medium tabular-nums ring-2 ring-[#fffdf7] transition'
  const tipBase =
    'pointer-events-none absolute bottom-full mb-2 w-max rounded-lg bg-ink px-2 py-1 text-[10px] font-normal text-white opacity-0 shadow-sm transition group-hover:opacity-100'

  return (
    <section className="rounded-2xl bg-[#fffdf7]/80 px-5 py-4 shadow-[0_14px_26px_-22px_rgba(122,106,96,0.85)] backdrop-blur-[2px]">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs text-ink-soft">累计获得</p>
          <p ref={numberRef} className="mt-1 text-2xl font-semibold tabular-nums">
            {totalEarned}
            <span className="ml-1 text-sm font-normal text-ink-soft">元气</span>
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs text-ink-soft">{month} 月打卡</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {monthCount}
            <span className="ml-1 text-sm font-normal text-ink-soft">/ {monthDays} 天</span>
          </p>
          <p className="mt-0.5 text-[11px] text-ink-soft">每天打卡 +{CHECKIN_ENERGY} 元气</p>
        </div>
      </div>

      <div className="relative mt-7 h-2.5 w-full rounded-full bg-line">
        <div
          className="h-full rounded-full bg-sun transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />

        {cardDays.map((day) => {
          const reached = monthCount >= day
          return (
            <span
              key={day}
              className={`${nodeBase} ${
                reached ? 'bg-sun text-white shadow-sm' : 'bg-white text-ink-soft/75'
              }`}
              style={{ left: `${(day / monthDays) * 100}%` }}
            >
              {day}
              <span className={`${tipBase} left-1/2 -translate-x-1/2`}>连续签到 {day} 天 · 随机盲卡</span>
            </span>
          )
        })}

        <span
          className={`${nodeBase} ${
            monthCount >= monthDays ? 'bg-sun text-white shadow-sm' : 'bg-white text-ink-soft/75'
          }`}
          style={{ left: '100%' }}
        >
          {monthDays}
          <span className={`${tipBase} right-0`}>当月满 {monthDays} 天 · 随机盲袋</span>
        </span>
      </div>
    </section>
  )
}
