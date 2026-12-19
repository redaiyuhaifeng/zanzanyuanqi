import { useEffect, useRef, useState } from 'react'
import FigureSpin from './FigureSpin'

// 放大看展品：卡面/徽章弹大图（跟鼠标倾斜 + 高光），手办换成可拖动旋转的伪 3D
export default function ArtLightbox({
  open,
  onClose,
  kind = 'card',
  name = '',
  src = '',
  fallbacks = [],
  views = [],
}) {
  const frameRef = useRef(null)
  const [srcIndex, setSrcIndex] = useState(0)

  useEffect(() => {
    setSrcIndex(0)
  }, [open, src])

  const sources = [src, ...fallbacks].filter(Boolean)
  const activeSrc = sources[Math.min(srcIndex, Math.max(0, sources.length - 1))] || ''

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

  const isFigure = kind === 'figure'
  if (!open) return null
  if (!isFigure && !activeSrc) return null

  const isBadge = kind === 'badge'
  // 徽章是个圆盘，转得明显一点才看得出立体；卡面还是收着，避免晃眼
  const limit = isBadge ? 16 : 9

  // 高光层整体套一层遮罩：遮罩尺寸跟图片框完全一致，光才只落在画面本身，
  // 不会因为反光条比画面更宽而在图外露出发白的方块
  const maskStyle = {
    maskImage: `url("${activeSrc}")`,
    maskRepeat: 'no-repeat',
    maskSize: '100% 100%',
    maskPosition: 'center',
    WebkitMaskImage: `url("${activeSrc}")`,
    WebkitMaskRepeat: 'no-repeat',
    WebkitMaskSize: '100% 100%',
    WebkitMaskPosition: 'center',
  }

  // 大图上倾斜幅度收小一点，避免晃眼；同时把鼠标偏离中心的像素量记下来，
  // 徽章的投影靠它朝反方向挪，看起来才像一块浮起来的圆牌
  function handleMove(event) {
    const el = frameRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--tilt-x', `${(-py * limit).toFixed(2)}deg`)
    el.style.setProperty('--tilt-y', `${(px * limit).toFixed(2)}deg`)
    el.style.setProperty('--shift-x', `${(px * 22).toFixed(1)}px`)
    el.style.setProperty('--shift-y', `${(py * 18).toFixed(1)}px`)
    el.style.setProperty('--shine-x', `${((px + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--shine-y', `${((py + 0.5) * 100).toFixed(1)}%`)
  }

  function handleLeave() {
    const el = frameRef.current
    if (!el) return
    el.style.setProperty('--tilt-x', '0deg')
    el.style.setProperty('--tilt-y', '0deg')
    el.style.setProperty('--shift-x', '0px')
    el.style.setProperty('--shift-y', '0px')
  }

  return (
    <div data-preview-allow className="fixed inset-0 z-[60] grid place-items-center overflow-hidden p-4">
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
        {isFigure ? (
          <FigureSpin views={views} name={name} />
        ) : (
        <div
          ref={frameRef}
          onMouseMove={handleMove}
          onMouseLeave={handleLeave}
          className={[
            'group relative rounded-[18px] will-change-transform',
            isBadge
              ? 'transition-[transform,filter] duration-100 ease-out'
              : 'drop-shadow-[0_28px_44px_rgba(38,26,18,0.55)] transition-transform duration-200 ease-out',
          ].join(' ')}
          style={{
            // 徽章额外抬到画面前方（translateZ），配合下面的动态投影，才不像一张平贴的纸
            transform: isBadge
              ? 'rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)) translateZ(26px)'
              : 'rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))',
            transformStyle: 'preserve-3d',
            filter: isBadge
              ? 'drop-shadow(calc(var(--shift-x, 0px) * -1.15) calc(26px + var(--shift-y, 0px) * -1) 34px rgba(38, 26, 18, 0.5))'
              : undefined,
          }}
        >
          <img
            src={activeSrc}
            alt={name}
            draggable={false}
            decoding="async"
            onError={() => setSrcIndex((i) => i + 1)}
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
            {/* 徽章先叠一层「圆盘感」：左上有一点点受光、靠边一圈压暗，
                转到斜角时边缘的明暗差会跟着动，看着才像有弧度的金属牌 */}
            {isBadge && (
              <span
                className="absolute inset-0"
                style={{
                  background: [
                    'radial-gradient(circle at 32% 26%, rgba(255,255,255,0.2), rgba(255,255,255,0) 44%)',
                    'radial-gradient(circle at 50% 50%, rgba(58,36,18,0) 62%, rgba(58,36,18,0.28) 100%)',
                  ].join(', '),
                }}
              />
            )}

            {/* 跟着鼠标走的高光 */}
            <span
              className="absolute inset-0 opacity-0 group-hover:opacity-100"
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
        )}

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
