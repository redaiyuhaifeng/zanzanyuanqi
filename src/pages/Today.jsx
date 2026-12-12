import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { backgroundCandidates } from '../lib/assets'

function greetingOf(hour) {
  if (hour < 5) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  if (hour < 23) return '晚上好'
  return '夜深了'
}

export default function Today() {
  const { profile } = useAuth()
  const [now, setNow] = useState(() => new Date())
  const candidates = useMemo(() => backgroundCandidates('今日'), [])
  const [tryIndex, setTryIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000)
    return () => clearInterval(timer)
  }, [])

  const artSrc = tryIndex < candidates.length ? candidates[tryIndex] : ''
  const name = profile?.nickname || '同学'

  const dateText = now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
  const timeText = now.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  return (
    <section
      className="animate-rise relative flex min-h-[74vh] items-center justify-center overflow-hidden rounded-[32px] bg-gradient-to-br from-sun-soft via-cream to-[#ffdfb8] px-6 py-16 text-center shadow-[0_2px_0_#f0e3d6]"
    >
      {artSrc && (
        <img
          src={artSrc}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setTryIndex((i) => i + 1)}
        />
      )}
      {artSrc && (
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/25 to-black/55" />
      )}

      <div className="relative max-w-2xl">
        <p
          className={`text-sm tracking-[0.22em] ${artSrc ? 'text-white/80' : 'text-ink-soft'}`}
        >
          {dateText}
        </p>

        <h1
          className={`mt-6 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl ${
            artSrc ? 'text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]' : 'text-ink'
          }`}
        >
          {greetingOf(now.getHours())}，{name}
        </h1>

        <p className={`mt-4 text-lg sm:text-2xl ${artSrc ? 'text-white/85' : 'text-ink-soft'}`}>
          今天也攒一点点元气
        </p>

        <p
          className={`mt-10 text-5xl font-semibold tabular-nums sm:text-7xl ${
            artSrc ? 'text-white' : 'text-ink'
          }`}
        >
          {timeText}
        </p>
      </div>
    </section>
  )
}
