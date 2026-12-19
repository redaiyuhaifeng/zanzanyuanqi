import { useEffect, useRef } from 'react'
import FigureSpin from './FigureSpin'

// 放大看展品：卡面/徽章弹大图（跟鼠标倾斜 + 高光），手办换成可拖动旋转的伪 3D
export default function ArtLightbox({
  open,
  onClose,
  kind = 'card',
  name = '',
  src = '',
  views = [],
}) {
  const frameRef = useRef(null)
  const stageRef = useRef(null)
  const rafRef = useRef(0)
  const pointRef = useRef(null)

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

  useEffect(() => {
    if (!open) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
      pointRef.current = null
    }
    return () => {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
  }, [open])

  const isFigure = kind === 'figure'
  if (!open) return null
  if (!isFigure && !src) return null

  const isBadge = kind === 'badge'
  // 徽章是个圆盘，转得明显一点才看得出立体；卡面还是收着，避免晃眼
  const limit = isBadge ? 16 : 9

  // 鼠标坐标合并到每帧更新一次，只改 CSS 变量，不触发 React 重渲染；
  // 测量未倾斜的外层容器，避免读倾斜后的包围盒产生抖动
  function applyPoint() {
    rafRef.current = 0
    const point = pointRef.current
    const el = frameRef.current
    const rect = stageRef.current?.getBoundingClientRect()
    if (!point || !el || !rect || !rect.width || !rect.height) return

    const px = Math.min(0.5, Math.max(-0.5, (point.x - rect.left) / rect.width - 0.5))
    const py = Math.min(0.5, Math.max(-0.5, (point.y - rect.top) / rect.height - 0.5))
    el.style.setProperty('--tilt-x', `${(-py * limit).toFixed(2)}deg`)
    el.style.setProperty('--tilt-y', `${(px * limit).toFixed(2)}deg`)
    el.style.setProperty('--shift-x', `${(px * 22).toFixed(1)}px`)
    el.style.setProperty('--shift-y', `${(py * 18).toFixed(1)}px`)
    el.style.setProperty('--shine-x', `${((px + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--shine-y', `${((py + 0.5) * 100).toFixed(1)}%`)
  }

  function handleEnter() {
    const el = frameRef.current
    if (!el) return
    // 鼠标移动期间关闭倾斜过渡，让高光和倾斜立即跟手；离开时再平滑回正
    el.style.transitionDuration = '0ms'
  }

  function handleMove(event) {
    const el = frameRef.current
    if (!el) return
    if (el.style.transitionDuration !== '0ms') el.style.transitionDuration = '0ms'
    pointRef.current = { x: event.clientX, y: event.clientY }
    if (rafRef.current) return
    rafRef.current = requestAnimationFrame(applyPoint)
  }

  function handleLeave() {
    const el = frameRef.current
    if (!el) return
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    pointRef.current = null
    el.style.transitionDuration = ''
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
        className="absolute inset-0 bg-[#3a2e28]/55"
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
          <div ref={stageRef} className="relative">
            {/* 徽章投影单独用一层柔和径向阴影，不跟着每帧重算 drop-shadow */}
            {isBadge && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-[7%] rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(38,26,18,0.52), rgba(38,26,18,0) 68%)',
                  transform:
                    'translate3d(calc(var(--shift-x, 0px) * -1.15), calc(var(--shift-y, 0px) * -1 + 18px), 0)',
                  willChange: 'transform',
                }}
              />
            )}

            <div
              ref={frameRef}
              onPointerEnter={handleEnter}
              onPointerMove={handleMove}
              onPointerLeave={handleLeave}
              className={[
                'group relative z-10 overflow-hidden will-change-transform',
                'transition-transform duration-200 ease-out',
                isBadge
                  ? 'rounded-full'
                  : 'rounded-[18px] shadow-[0_28px_44px_rgba(38,26,18,0.55)]',
              ].join(' ')}
              style={{
                // 徽章额外抬到画面前方（translateZ），配合下面的动态投影，才不像一张平贴的纸
                transform: isBadge
                  ? 'rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)) translateZ(26px)'
                  : 'rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))',
              }}
            >
              <img
                src={src}
                alt={name}
                draggable={false}
                className={[
                  'block h-auto w-auto select-none object-contain',
                  isBadge
                    ? 'max-h-[70vh] max-w-[76vw] sm:max-h-[74vh] sm:max-w-[420px]'
                    : 'max-h-[78vh] max-w-[86vw] sm:max-w-[520px]',
                ].join(' ')}
              />

              {/* 高光直接裁剪在圆角/圆形画面里，不再用整张图的 alpha 遮罩，
                  避免每帧重算大尺寸 mask-image 和额外加载遮罩图 */}
              <span
                aria-hidden
                className={`pointer-events-none absolute inset-0 overflow-hidden ${
                  isBadge ? 'rounded-full' : 'rounded-[18px]'
                }`}
              >
                {/* 徽章先叠一层「圆盘感」：左上有一点点受光、靠边一圈压暗 */}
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

                {/* 跟着鼠标走的高光：悬停立即出现，不再等透明度过渡 */}
                <span
                  className="absolute inset-0 opacity-0 group-hover:opacity-100"
                  style={{
                    background:
                      'radial-gradient(circle at var(--shine-x, 50%) var(--shine-y, 50%), rgba(255,255,255,0.42), rgba(255,255,255,0) 52%)',
                  }}
                />

                {/* 斜向反光：用 transform 扫过，避免动画 left 触发持续排版 */}
                <span
                  className={[
                    'absolute inset-y-[-30%] left-[-40%] w-[32%] rotate-[15deg]',
                    'bg-gradient-to-r from-transparent via-white/45 to-transparent',
                    'pointer-events-none opacity-0 transition-[transform,opacity] duration-[900ms] ease-out',
                    'group-hover:translate-x-[475%] group-hover:opacity-100',
                  ].join(' ')}
                />
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="absolute -top-11 right-0 z-20 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-lg leading-none text-ink shadow-md transition-colors hover:bg-white"
        >
          ×
        </button>
      </div>
    </div>
  )
}
