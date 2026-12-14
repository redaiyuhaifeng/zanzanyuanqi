// 徽章位：未获得是灰色线稿轮廓，已获得是金属质感的实心徽章，悬停有一道反光扫过
function MedalOutline({ className }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className} fill="none" stroke="currentColor">
      <circle cx="24" cy="19" r="12" strokeWidth="1.6" />
      <circle cx="24" cy="19" r="7" strokeWidth="1.2" strokeDasharray="2 3" />
      <path d="M17 30l-6 12 7-2 6-10" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M31 30l6 12-7-2-6-10" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

export default function BadgeSlot({ badge, owned }) {
  return (
    <figure className="group mx-auto flex w-full max-w-[136px] flex-col items-center gap-2 sm:max-w-[150px]">
      <div className="relative w-full [perspective:600px]">
        {owned ? (
          <div
            className={[
              'relative grid aspect-square w-full place-items-center overflow-hidden rounded-full',
              'bg-gradient-to-br from-[#ffe9cd] via-[#f3c795] to-[#dfa86f]',
              'ring-2 ring-[#e8bb87] shadow-[0_12px_22px_-16px_rgba(150,105,60,0.95)]',
            ].join(' ')}
          >
            <MedalOutline className="h-[52%] w-[52%] text-white/90" />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  'radial-gradient(circle at 32% 26%, rgba(255,255,255,0.55), rgba(255,255,255,0) 46%)',
              }}
            />
            {/* 金属反光：一道斜白光从左划到右 */}
            <span
              aria-hidden
              className={[
                'pointer-events-none absolute inset-y-[-20%] left-[-45%] w-[32%] rotate-[18deg]',
                'bg-gradient-to-r from-transparent via-white/70 to-transparent blur-[2px]',
                'opacity-0 transition-all duration-[600ms] ease-out',
                'group-hover:left-[115%] group-hover:opacity-100',
              ].join(' ')}
            />
          </div>
        ) : (
          <div className="grid aspect-square w-full place-items-center rounded-full border-2 border-dashed border-[#c9bcae] bg-[#eee5d9]/55">
            <MedalOutline className="h-[52%] w-[52%] text-[#b9ada0]" />
          </div>
        )}
        {/* 底座的一点投影，避免徽章像飘着 */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-[18%] bottom-[-6px] h-2 rounded-full bg-[#8a6b4d]/20 blur-[5px]"
        />
      </div>

      <figcaption
        className={`text-[12px] ${owned ? 'text-ink' : 'text-ink-soft/60'}`}
      >
        {badge.name}
      </figcaption>
    </figure>
  )
}
