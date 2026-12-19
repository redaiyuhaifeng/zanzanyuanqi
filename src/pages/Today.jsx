import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { backgroundCandidates } from '../lib/assets'

// 封面文字配色：按背景图明暗切换。
// 当前背景是浅色水彩，用暖褐色文字压进画面；将来换成深色图时把 LIGHT_ART 改成 false。
const LIGHT_ART = true

const PALETTE = LIGHT_ART
  ? {
      main: 'text-[#3e2b23]',
      sub: 'text-[#5b4438]',
      weak: 'text-[#7a6152]',
      shadow: '[text-shadow:0_4px_12px_rgba(80,50,20,0.15)]',
      softShadow: '[text-shadow:0_2px_8px_rgba(80,50,20,0.18)]',
    }
  : {
      main: 'text-white',
      sub: 'text-white/85',
      weak: 'text-white/70',
      shadow: '[text-shadow:0_4px_16px_rgba(0,0,0,0.45)]',
      softShadow: '[text-shadow:0_2px_10px_rgba(0,0,0,0.4)]',
    }

// 时间用衬线体，贴近手账质感；Cambria / Times 的数字是等高的 lining figures，
// 不会像 Georgia 的旧式数字那样高低不齐
const SERIF = {
  fontFamily: "'Cambria','Times New Roman','Songti SC','STSong',serif",
  fontVariantNumeric: 'lining-nums tabular-nums',
}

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
  const { profile, profileLoading } = useAuth()
  const [now, setNow] = useState(() => new Date())
  const candidates = useMemo(() => backgroundCandidates('今日', ['jpg']), [])
  const [tryIndex, setTryIndex] = useState(0)
  const [retries, setRetries] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10000)
    return () => clearInterval(timer)
  }, [])

  // 几种格式都取不到时别就此放弃：等一会儿重来，避免一次网络抖动整页没背景
  useEffect(() => {
    if (tryIndex < candidates.length) return
    if (retries >= 3) return

    const timer = setTimeout(() => {
      setRetries((n) => n + 1)
      setTryIndex(0)
    }, 2500)

    return () => clearTimeout(timer)
  }, [tryIndex, retries, candidates.length])

  const artSrc = tryIndex < candidates.length ? candidates[tryIndex] : ''
  const hasArt = Boolean(artSrc)
  const name = profile?.nickname || '同学'
  const greetingText = `${greetingOf(now.getHours())}，${name}`

  const dateText = now.toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
  const timeText = now.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  // 招呼语打字机：匀速逐字出现，每次进入页面重播一次；
  // 个人资料还没回来时先不启动，避免先打出“同学”再重播昵称
  const [typed, setTyped] = useState('')

  useEffect(() => {
    if (profileLoading) {
      setTyped('')
      return undefined
    }
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (reduceMotion) {
      setTyped(greetingText)
      return undefined
    }

    setTyped('')
    let cursor = 0
    const timer = setInterval(() => {
      cursor += 1
      setTyped(greetingText.slice(0, cursor))
      if (cursor >= greetingText.length) clearInterval(timer)
    }, 130)

    return () => clearInterval(timer)
  }, [greetingText, profileLoading])

  return (
    <section className="relative -mt-[3.75rem] flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-sun-soft via-cream to-[#ffdfb8] px-6 pb-16 pt-24 text-center">
      {hasArt && (
        <img
          key={artSrc}
          src={artSrc}
          alt=""
          aria-hidden
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full animate-breathe object-cover motion-reduce:animate-none"
          onError={() => setTryIndex((i) => i + 1)}
        />
      )}

      <div className="relative isolate mx-auto max-w-2xl">
        {/* 文字背后的白色径向晕染，把文字从画面里轻轻“托”起来 */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[150%] w-[145%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,255,255,0.62),rgba(255,255,255,0.24)_55%,rgba(255,255,255,0)_78%)] blur-2xl"
        />

        <p className={`relative text-sm tracking-[0.22em] ${PALETTE.weak} ${PALETTE.softShadow}`}>
          {dateText}
        </p>

        <h1
          aria-label={greetingText}
          className={`relative mt-6 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl lg:text-7xl ${PALETTE.main} ${PALETTE.shadow}`}
        >
          <span aria-hidden>{typed}</span>
          <span aria-hidden className="invisible">
            {greetingText.slice(typed.length)}
          </span>
        </h1>

        <p className={`relative mt-4 text-lg sm:text-2xl ${PALETTE.sub} ${PALETTE.softShadow}`}>
          今天也攒一点点元气
        </p>

        <p
          style={SERIF}
          className={`relative mt-10 text-6xl font-medium tracking-[0.01em] tabular-nums sm:text-7xl lg:text-8xl ${PALETTE.main} ${PALETTE.shadow}`}
        >
          {timeText}
        </p>
      </div>
    </section>
  )
}
