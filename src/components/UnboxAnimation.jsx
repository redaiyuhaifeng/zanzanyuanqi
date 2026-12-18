import { iconUrl } from '../lib/assets'

// 拆开动画至少展示的时长（毫秒）：接口更快时也等动画撕开/打开完
export const UNBOX_MIN_MS = 540
export const UNBOX_LEAVE_MS = 150

const ICONS = {
  card: '盲卡.png',
  bag: '盲袋.png',
  box: '盲盒.png',
}

// 每个图标沿撕开线切成上下两块：上块飞走，下块轻微后仰
const PIECES = {
  card: {
    topClip: 'inset(0 0 80% 0)',
    bodyClip: 'inset(20% 0 0 0)',
    topStyle: { '--unbox-tx': '44px', '--unbox-ty': '-68px', '--unbox-rot': '24deg' },
    bodyStyle: { '--unbox-body-rot': '3.5deg' },
  },
  bag: {
    topClip: 'inset(0 0 80% 0)',
    bodyClip: 'inset(20% 0 0 0)',
    topStyle: { '--unbox-tx': '-38px', '--unbox-ty': '-66px', '--unbox-rot': '-20deg' },
    bodyStyle: { '--unbox-body-rot': '-3deg' },
  },
  box: {
    topClip: 'inset(0 0 74% 0)',
    bodyClip: 'inset(26% 0 0 0)',
    topStyle: {
      '--unbox-tx': '-16px',
      '--unbox-ty': '-62px',
      '--unbox-rot': '-22deg',
      transformOrigin: 'left bottom',
    },
    bodyStyle: { '--unbox-body-rot': '1.5deg' },
  },
}

const SPARKS = [
  { dx: -62, dy: -58, delay: 0.26 },
  { dx: 58, dy: -66, delay: 0.28 },
  { dx: -74, dy: 8, delay: 0.3 },
  { dx: 72, dy: -6, delay: 0.32 },
  { dx: -28, dy: -84, delay: 0.34 },
  { dx: 32, dy: -88, delay: 0.36 },
]

export default function UnboxAnimation({ kind = 'card', count = 1, label = '', leaving = false }) {
  const icon = ICONS[kind] || ICONS.card
  const config = PIECES[kind] || PIECES.card
  const src = `${iconUrl(icon)}?v=2`

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-0 z-[75] grid place-items-center bg-[#fffaf3]/70 backdrop-blur-[1.5px] transition-all duration-150 ${
        leaving ? 'scale-[1.03] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      <div className="unbox-stage relative flex flex-col items-center">
        <div className="relative h-[230px] w-[230px]">
          <span className="unbox-glow absolute left-1/2 top-[46%] h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,214,140,0.9),rgba(255,236,200,0)_68%)]" />

          <div className="unbox-shake absolute inset-0">
            {count > 1 && (
              <>
                <img
                  src={src}
                  alt=""
                  className="absolute inset-0 h-full w-full -rotate-[7deg] scale-[0.93] object-contain opacity-35"
                />
                <img
                  src={src}
                  alt=""
                  className="absolute inset-0 h-full w-full rotate-[6deg] scale-[0.95] object-contain opacity-50"
                />
              </>
            )}

            <div
              className="unbox-piece-top absolute inset-0"
              style={{ clipPath: config.topClip, ...config.topStyle }}
            >
              <img
                src={src}
                alt=""
                className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(122,94,60,0.22)]"
              />
            </div>
            <div
              className="unbox-piece-body absolute inset-0"
              style={{ clipPath: config.bodyClip, ...config.bodyStyle }}
            >
              <img
                src={src}
                alt=""
                className="h-full w-full object-contain drop-shadow-[0_10px_14px_rgba(122,94,60,0.22)]"
              />
            </div>
          </div>

          {SPARKS.map((spark, index) => (
            <span
              key={index}
              className="unbox-spark absolute left-1/2 top-1/2 text-[13px] text-[#f0a03c]"
              style={{
                '--dx': `${spark.dx}px`,
                '--dy': `${spark.dy}px`,
                '--delay': `${spark.delay}s`,
              }}
            >
              ✦
            </span>
          ))}
        </div>

        <p className="mt-2 text-[13px] font-medium text-[#7a5a3a]">
          {label ? `正在拆开 ${count} 个${label}` : '正在拆开…'}
        </p>
      </div>
    </div>
  )
}
