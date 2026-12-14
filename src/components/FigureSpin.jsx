import { useCallback, useEffect, useRef, useState } from 'react'

// 三帧伪 3D：正面 / 侧面 / 背面，每档 120°
const STEP = 120
// 快到下一档前的最后 30° 做交叉淡入，停手时一定落在某一档上，不会长期两张图叠着
const FADE_FROM = STEP - 30
// 拖动 1px 转多少度
const DRAG_SPEED = 1.1

export default function FigureSpin({ views = [], name = '' }) {
  const [angle, setAngle] = useState(0)
  const [ready, setReady] = useState(false)
  const angleRef = useRef(0)
  const dragRef = useRef(null)
  const rafRef = useRef(0)
  const traceRef = useRef({ t: 0, a: 0, v: 0 })

  const frameCount = views.length || 1

  // 三张图先预加载好，避免转的时候闪白
  useEffect(() => {
    let alive = true
    let left = views.length
    if (!left) return undefined
    views.forEach((src) => {
      const img = new Image()
      const done = () => {
        left -= 1
        if (alive && left <= 0) setReady(true)
      }
      img.onload = done
      img.onerror = done
      img.src = src
    })
    return () => {
      alive = false
    }
  }, [views])

  const stopAnim = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
  }, [])

  const apply = useCallback((next) => {
    angleRef.current = next
    setAngle(((next % 360) + 360) % 360)
  }, [])

  // 停手后吸附到最近的档位，保证最后只显示一张图
  const settle = useCallback(() => {
    const from = angleRef.current
    const target = Math.round(from / STEP) * STEP
    if (Math.abs(target - from) < 0.05) {
      apply(target)
      return
    }
    const startedAt = performance.now()
    const tick = (now) => {
      const p = Math.min((now - startedAt) / 260, 1)
      const ease = 1 - (1 - p) ** 3
      apply(from + (target - from) * ease)
      rafRef.current = p < 1 ? requestAnimationFrame(tick) : 0
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [apply])

  // 甩出去的惯性：速度按帧衰减，慢下来后吸附
  const spin = useCallback(
    (velocity) => {
      let v = velocity
      let last = performance.now()
      const tick = (now) => {
        const dt = Math.min(now - last, 32)
        last = now
        apply(angleRef.current + v * dt)
        v *= Math.pow(0.94, dt / 16)
        if (Math.abs(v) > 0.02) {
          rafRef.current = requestAnimationFrame(tick)
        } else {
          rafRef.current = 0
          settle()
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    },
    [apply, settle],
  )

  function onPointerDown(event) {
    stopAnim()
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // 指针已经释放时忽略
    }
    dragRef.current = { x: event.clientX, base: angleRef.current }
    traceRef.current = { t: performance.now(), a: angleRef.current, v: 0 }
  }

  function onPointerMove(event) {
    const drag = dragRef.current
    if (!drag) return
    const next = drag.base + (event.clientX - drag.x) * DRAG_SPEED
    const now = performance.now()
    const dt = now - traceRef.current.t
    if (dt > 0) {
      const instant = (next - traceRef.current.a) / dt
      traceRef.current.v = traceRef.current.v * 0.6 + instant * 0.4
      traceRef.current.t = now
      traceRef.current.a = next
    }
    apply(next)
  }

  function endDrag(event) {
    if (!dragRef.current) return
    dragRef.current = null
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId)
    } catch {
      // 同上
    }
    const v = traceRef.current.v
    if (Math.abs(v) > 0.05) spin(v)
    else settle()
  }

  function goTo(next) {
    stopAnim()
    const from = angleRef.current
    const target = next + Math.round((from - next) / 360) * 360
    const startedAt = performance.now()
    const tick = (now) => {
      const p = Math.min((now - startedAt) / 320, 1)
      const ease = 1 - (1 - p) ** 3
      apply(from + (target - from) * ease)
      rafRef.current = p < 1 ? requestAnimationFrame(tick) : 0
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      stopAnim()
      apply(Math.round(angleRef.current / STEP) * STEP + STEP)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      stopAnim()
      apply(Math.round(angleRef.current / STEP) * STEP - STEP)
    }
  }

  useEffect(() => stopAnim, [stopAnim])

  const index = Math.floor(angle / STEP) % frameCount
  const rest = angle - Math.floor(angle / STEP) * STEP
  const blend = rest < FADE_FROM ? 0 : (rest - FADE_FROM) / (STEP - FADE_FROM)
  const current = views[(index + frameCount) % frameCount]
  const nextSrc = views[(index + 1) % frameCount]

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        role="img"
        aria-label={name ? `旋转查看 ${name}` : '旋转查看手办'}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={() => goTo(0)}
        onKeyDown={onKeyDown}
        className={[
          'relative h-[min(72vh,520px)] w-[min(72vw,290px)] select-none outline-none',
          'cursor-grab touch-none active:cursor-grabbing',
          'transition-opacity duration-300',
          ready ? 'opacity-100' : 'opacity-0',
        ].join(' ')}
      >
        {/* 固定的落地投影，不跟着帧转，像站在展台上 */}
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-[2px] left-1/2 h-3 w-[64%] -translate-x-1/2 rounded-[50%] bg-[#2b1b10]/45 blur-[10px]"
        />

        <img
          src={current}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom"
          style={{ opacity: 1 - blend }}
        />
        {blend > 0 && (
          <img
            src={nextSrc}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom"
            style={{ opacity: blend }}
          />
        )}
      </div>

      <p className="text-[12px] text-white/75">按住左右拖动转一圈 · 双击回到正面</p>
    </div>
  )
}
