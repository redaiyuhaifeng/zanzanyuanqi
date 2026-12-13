import { CHECKIN_ENERGY, ENERGY_THRESHOLD, MONTH_CARD_MILESTONES } from '../lib/constants'

// 月度打卡进度：满值是当月总天数，7/14/21/28 天与满勤各有一个奖励节点。
// 盲卡/盲袋只做视觉标识，实际发放留给后续迭代。
export default function MonthlyMeter({
  month = new Date().getMonth() + 1,
  monthCount = 0,
  monthDays = 31,
  totalEarned = 0,
  balance = 0,
}) {
  const percent = Math.min(100, Math.round((monthCount / monthDays) * 100))
  // 2 月只有 28 天时，28 天既满勤又是盲卡节点，这里只留满勤，避免两个图标重叠
  const cardDays = MONTH_CARD_MILESTONES.filter((day) => day < monthDays)
  const fullReached = monthCount >= monthDays

  const nodeBase =
    'absolute top-1/2 grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-[10px] ring-2 ring-[#fffdf7] transition'

  return (
    <section className="rounded-2xl bg-[#fffdf7]/80 px-5 py-4 shadow-[0_14px_26px_-22px_rgba(122,106,96,0.85)] backdrop-blur-[2px]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-ink-soft">累计获得</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {totalEarned}
            <span className="ml-1 text-sm font-normal text-ink-soft">元气</span>
          </p>
          <p className="mt-0.5 text-[11px] text-ink-soft">从第一天攒到现在，不是本月的</p>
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

      <div className="mt-6">
        <div className="relative h-2.5 w-full rounded-full bg-line">
          <div
            className="h-full rounded-full bg-sun transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />

          {cardDays.map((day) => {
            const reached = monthCount >= day
            return (
              <span
                key={day}
                title={`当月打卡满 ${day} 天 · 随机盲卡`}
                className={`${nodeBase} ${
                  reached ? 'scale-110 bg-sun-soft shadow-sm' : 'bg-white/85 opacity-45'
                }`}
                style={{ left: `${(day / monthDays) * 100}%` }}
              >
                🎴
              </span>
            )
          })}

          <span
            title={`当月满勤 ${monthDays} 天 · 随机盲袋`}
            className={`${nodeBase} ${
              fullReached ? 'scale-110 bg-sun-soft shadow-sm' : 'bg-white/85 opacity-45'
            }`}
            style={{ left: '100%' }}
          >
            🎁
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-ink-soft">
          <span>打卡满 7 / 14 / 21 / 28 天，各得一张随机盲卡</span>
          <span>当月满 {monthDays} 天，得一个随机盲袋</span>
        </div>
      </div>

      <p className="mt-2 text-[11px] text-ink-soft">
        当前可用 {balance} 点，满 {ENERGY_THRESHOLD} 点可在「盲盒」页兑换一次
      </p>
    </section>
  )
}
