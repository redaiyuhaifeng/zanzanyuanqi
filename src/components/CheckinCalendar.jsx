import { checkinName, monthGrid, startOfDay, tiltOf, toKey, typeOf, WEEK_LABELS } from '../lib/checkin'

// 手账胶带：斜贴的米色纸带 + 细白条纹
const tapeStyle = {
  backgroundImage:
    'repeating-linear-gradient(45deg, rgba(255,255,255,0.65) 0 4px, rgba(255,255,255,0) 4px 9px)',
}

export default function CheckinCalendar({ checkins = {}, onPickToday, monthDate = new Date() }) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const weeks = monthGrid(year, month)
  const todayKey = toKey(startOfDay())
  const today = startOfDay()

  const sameDay = (date) => date && toKey(date) === todayKey

  return (
    <section className="relative mx-auto w-full max-w-3xl">
      <div className="relative rounded-[26px] bg-[#fffdf7] px-3.5 pb-5 pt-7 shadow-[0_22px_48px_-32px_rgba(122,106,96,0.55),0_2px_0_#f0e3d6] sm:px-6">
        <span
          aria-hidden
          className="absolute -left-3 top-8 h-14 w-5 -rotate-[8deg] rounded-[3px] bg-[#f2dcbd]/90 shadow-sm"
          style={tapeStyle}
        />
        <span
          aria-hidden
          className="absolute -right-3 top-5 h-12 w-5 rotate-[7deg] rounded-[3px] bg-[#e9d7c4]/85 shadow-sm"
          style={tapeStyle}
        />

        <header className="flex items-end justify-between gap-3 px-1">
          <div>
            <p className="text-xs tracking-[0.2em] text-ink-soft">元气手账</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
              {year} 年 {month + 1} 月
            </h2>
          </div>
          <p className="pb-1 text-right text-[11px] leading-tight text-ink-soft">
            今天可以打卡
            <br />
            以前的日子补不了
          </p>
        </header>

        <div className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2">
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
              const isToday = sameDay(date)
              // 今天之前的补不了，之后的日子也不用急着打：两者都不可点
              const isPast = date < today

              const frame = isToday
                ? 'border-2 border-dashed border-sun animate-glow bg-white'
                : 'border border-line/80'
              // 褪色只做在格子底色和数字上，贴纸保持鲜亮，不然过去的打卡看不见
              const surface = isToday ? 'bg-white' : isPast ? 'bg-[#fbf6ed]' : 'bg-[#fffefb]'
              const numberTone = isToday
                ? 'font-semibold text-sun'
                : isPast
                  ? 'text-ink-soft/60'
                  : 'text-ink-soft/85'

              // 最后两列的工具提示往左靠，避免贴着屏幕边缘被裁掉
              const alignRight = colIndex >= 4
              const flipUp = weekIndex >= weeks.length - 2

              return (
                <div key={key} className="group relative aspect-[1/0.86] min-w-0">
                  <button
                    type="button"
                    disabled={!isToday}
                    onClick={isToday ? onPickToday : undefined}
                    aria-label={`${month + 1} 月 ${date.getDate()} 日${info ? `已打卡：${checkinName(info)}` : ''}`}
                    style={{ transform: `rotate(${tiltOf(date.getDate())}deg)` }}
                    className={`flex h-full w-full flex-col rounded-[14px] px-1.5 py-1 text-left shadow-[0_1px_1px_rgba(122,106,96,0.08),0_8px_14px_-11px_rgba(122,106,96,0.5)] transition duration-200 ${frame} ${surface} ${
                      isToday ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default'
                    }`}
                  >
                    <span className={`text-[11px] tabular-nums leading-none ${numberTone}`}>
                      {date.getDate()}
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
