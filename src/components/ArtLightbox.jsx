import { useEffect, useRef } from 'react'

// 放大看展品：点卡面或徽章后弹出一张大图，图本身仍然跟鼠标做倾斜 + 高光
export default function ArtLightbox({ open, onClose, kind = 'card', name = '', src = '' }) {
  const frameRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }

    // 锁滚动会让滚动条消失、视口变宽；除了给 body 补内边距，
    // 还要把这个宽度告诉 fixed 背景层，否则背景会跟着重新缩放
    const gap = window.innerWidth - document.documentElement.clientWidth
    const previousOverflow = document.body.style.overflow
    const previousPadding = document.body.style.paddingRight
    const previousGutter = document.documentElement.style.getPropertyValue('--lock-gutter')

    document.body.style.overflow = 'hidden'
    if (gap > 0) {
      document.body.style.paddingRight = `${gap}px`
      document.documentElement.style.setProperty('--lock-gutter', `${gap}px`)
    }
    window.addEventListener('keydown', onKey)

    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPadding
      document.documentElement.style.setProperty('--lock-gutter', previousGutter)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open || !src) return null

  const limit = kind === 'badge' ? 7 : 9

  // 高光层整体套一层遮罩：遮罩尺寸跟图片框完全一致，光才只落在画面本身，
  // 不会因为反光条比画面更宽而在图外露出发白的方块
  const maskStyle = {
    maskImage: `url("${src}")`,
    maskRepeat: 'no-repeat',
    maskSize: '100% 100%',
    maskPosition: 'center',
    WebkitMaskImage: `url("${src}")`,
    WebkitMaskRepeat: 'no-repeat',
    WebkitMaskSize: '100% 100%',
    WebkitMaskPosition: 'center',
  }

  // 大图上倾斜幅度收小一点，避免晃眼
  function handleMove(event) {
    const el = frameRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--tilt-x', `${(-py * limit).toFixed(2)}deg`)
    el.style.setProperty('--tilt-y', `${(px * limit).toFixed(2)}deg`)
    el.style.setProperty('--shine-x', `${((px + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--shine-y', `${((py + 0.5) * 100).toFixed(1)}%`)
  }

  function handleLeave() {
    const el = frameRef.current
    if (!el) return
    el.style.setProperty('--tilt-x', '0deg')
    el.style.setProperty('--tilt-y', '0deg')
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-hidden p-4">
      <div
        onClick={onClose}
        aria-hidden
        className="absolute inset-0 bg-[#3a2e28]/45 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={name ? `查看 ${name}` : '查看展品'}
        className="relative animate-pop [perspective:1400px]"
      >
        <div
          ref={frameRef}
          onMouseMove={handleMove}
          onMouseLeave={handleLeave}
          className={[
            'group relative rounded-[18px]',
            'drop-shadow-[0_28px_44px_rgba(38,26,18,0.55)]',
            'transition-transform duration-200 ease-out will-change-transform',
          ].join(' ')}
          style={{
            transform: 'rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))',
            transformStyle: 'preserve-3d',
          }}
        >
          <img
            src={src}
            alt={name}
            draggable={false}
            className={[
              'block h-auto w-auto select-none object-contain',
              kind === 'badge'
                ? 'max-h-[70vh] max-w-[76vw] sm:max-h-[74vh] sm:max-w-[420px]'
                : 'max-h-[78vh] max-w-[86vw] sm:max-w-[520px]',
            ].join(' ')}
          />

          {/* 高光只落在画面本身：两层光都装在这个带遮罩的框里 */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={maskStyle}
          >
            {/* 跟着鼠标走的高光 */}
            <span
              className="absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              style={{
                background:
                  'radial-gradient(circle at var(--shine-x, 50%) var(--shine-y, 50%), rgba(255,255,255,0.42), rgba(255,255,255,0) 52%)',
              }}
            />

            {/* 斜向反光，鼠标进图后缓慢扫过 */}
            <span
              className={[
                'absolute inset-y-[-30%] left-[-40%] w-[32%] rotate-[15deg]',
                'bg-gradient-to-r from-transparent via-white/45 to-transparent blur-[2px]',
                'opacity-0 transition-all duration-[900ms] ease-out',
                'group-hover:left-[112%] group-hover:opacity-100',
              ].join(' ')}
            />
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="absolute -top-11 right-0 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-lg leading-none text-ink shadow-md transition-colors hover:bg-white"
        >
          ×
        </button>
      </div>
    </div>
  )
}
