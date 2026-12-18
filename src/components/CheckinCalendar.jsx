import { checkinName, monthGrid, startOfDay, tiltOf, toKey, typeOf, WEEK_LABELS } from '../lib/checkin'

export default function CheckinCalendar({
  checkins = {},
  selectedKey = '',
  onSelect,
  monthDate = new Date(),
  taskDays = [],
}) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const weeks = monthGrid(year, month)
  const today = startOfDay()
  const todayKey = toKey(today)
  const taskDaySet = new Set(taskDays)

  return (
    <section className="w-full">
      <div className="rounded-[26px] bg-[#fffdf7]/92 px-3.5 pb-5 pt-5 shadow-[0_22px_48px_-32px_rgba(122,106,96,0.5),0_2px_0_rgba(240,227,214,0.8)] backdrop-blur-[2px] sm:px-5">
        <header className="flex items-end justify-between gap-3 px-1">
          <div>
            <p className="text-xs tracking-[0.2em] text-ink-soft">元气手账</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
              {year} 年 {month + 1} 月
            </h2>
          </div>
          <p className="pb-1 text-right text-[11px] leading-tight text-ink-soft">
            点任意一天看那天的记录
            <br />
            只有今天能打卡
          </p>
        </header>

        <div className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2">
          {WEEK_LABELS.map((label) => (
            <span
              key={label}
              className="pb-1 text-center text-[11px] tracking-[0.12em] text-ink-soft"
            >
              {label}
            </span>
          ))}

          {weeks.map((week, weekIndex) =>
            week.map((date, colIndex) => {
              if (!date) return <span key={`empty-${weekIndex}-${colIndex}`} aria-hidden />

              const key = toKey(date)
              const info = checkins[key]
              const type = info ? typeOf(info.type) : null
              const isToday = key === todayKey
              const isSelected = key === selectedKey
              // 今天之前只能看不能改；今天之后还没到，点了也没意义
              const isPast = date < today
              const isFuture = date > today
              const clickable = !isFuture

              const frame = isToday
                ? 'border-2 border-dashed border-sun animate-glow bg-white'
                : isSelected
                  ? 'border-2 border-sun/55 bg-white'
                  : isPast
                    ? 'border border-line/80 bg-[#fbf6ed]'
                    : 'border border-line/70 bg-[#fffefb]/85'

              const glowRing =
                isSelected && !isToday ? 'shadow-[0_0_0_3px_rgba(245,158,66,0.14)]' : ''

              const numberTone = isToday
                ? 'font-semibold text-sun'
                : isPast
                  ? 'text-ink-soft/60'
                  : 'text-ink-soft/85'

              // 最后两列的工具提示往左靠，避免贴着屏幕边缘被裁掉
              const alignRight = colIndex >= 4
              const flipUp = weekIndex >= weeks.length - 2

              return (
                <div key={key} className="group relative aspect-[1/0.88] min-w-0">
                  <button
                    type="button"
                    data-preview-allow
                    disabled={!clickable}
                    onClick={clickable ? () => onSelect?.(key) : undefined}
                    aria-label={`${month + 1} 月 ${date.getDate()} 日${info ? `已打卡：${checkinName(info)}` : ''}${taskDaySet.has(key) ? '，有日常完成记录' : ''}`}
                    aria-current={isSelected ? 'true' : undefined}
                    data-day={key}
                    style={{ transform: `rotate(${tiltOf(date.getDate())}deg)` }}
                    className={`flex h-full w-full flex-col rounded-[14px] px-1.5 py-1 text-left shadow-[0_1px_1px_rgba(122,106,96,0.08),0_8px_14px_-11px_rgba(122,106,96,0.45)] transition duration-200 ${frame} ${glowRing} ${
                      clickable
                        ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_10px_18px_-10px_rgba(122,106,96,0.5)]'
                        : 'cursor-default'
                    }`}
                  >
                    <span
                      className={`flex items-center gap-1 text-[11px] tabular-nums leading-none ${numberTone}`}
                    >
                      {date.getDate()}
                      {taskDaySet.has(key) && (
                        <span
                          aria-hidden
                          className="h-1.5 w-1.5 rounded-full bg-berry/75"
                        />
                      )}
                    </span>

                    {type && (
                      <span
                        className={`ml-auto mt-auto grid h-5 w-5 animate-sticker place-items-center rounded-full text-[11px] shadow-sm sm:h-6 sm:w-6 sm:text-[13px] ${type.chip}`}
                      >
                        {type.icon}
                      </span>
                    )}
                  </button>

                  {type && (
                    <span
                      role="tooltip"
                      className={`pointer-events-none absolute z-30 w-40 opacity-0 transition duration-150 group-hover:opacity-100 ${
                        flipUp ? 'bottom-full mb-2' : 'top-full mt-2'
                      } ${alignRight ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}
                    >
                      <span className="relative block rounded-xl border border-line bg-white/95 p-2.5 shadow-[0_10px_22px_-14px_rgba(58,46,40,0.5)]">
                        <span
                          className={`absolute h-2 w-2 rotate-45 border-line bg-white/95 ${
                            flipUp ? '-bottom-1 border-b border-r' : '-top-1 border-l border-t'
                          } ${alignRight ? 'right-4' : 'left-1/2 -translate-x-1/2'}`}
                        />
                        <span className="block text-[11px] font-medium">
                          {type.icon} {checkinName(info)}
                        </span>
                        <span className="mt-1 block line-clamp-3 text-[11px] leading-snug text-ink-soft">
                          {info.note || '这天没写备注'}
                        </span>
                      </span>
                    </span>
                  )}
                </div>
              )
            }),
          )}
        </div>
      </div>
    </section>
  )
}
