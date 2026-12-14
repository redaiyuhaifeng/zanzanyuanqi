import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FIGURE_BASELINE } from '../lib/assets'

// 转台帧序列：24 张图、每张 15°，所以每「档」就是 15°
const STEP = 15
// 快到下一帧前的最后几度做交叉淡入，转动看起来是连续的，停手时一定落在某一帧上
const FADE_FROM = 11
// 拖动 1px 转多少度
const DRAG_SPEED = 1.1
// 先加载这四帧就能转起来，其余帧在后台慢慢补
const KEY_FRAMES = [0, 6, 12, 18]

export default function FigureSpin({ views = [], name = '' }) {
  const [angle, setAngle] = useState(0)
  const [ready, setReady] = useState(false)
  const [loaded, setLoaded] = useState(() => new Set())
  const angleRef = useRef(0)
  const dragRef = useRef(null)
  const rafRef = useRef(0)
  const traceRef = useRef({ t: 0, a: 0, v: 0 })

  const frameCount = views.length || 1
  const viewsKey = useMemo(() => views.join('|'), [views])
  // 帧列表只在打开某一款手办时变一次；用 ref 拿最新值，避免父组件重渲染换了数组就把预加载打断
  const viewsRef = useRef(views)
  viewsRef.current = views

  // 四张关键帧先并行加载，加载完就能转；剩下的按顺序在后台补齐
  useEffect(() => {
    let alive = true
    const done = new Set()
    const finish = (index) => {
      done.add(index)
      if (alive) setLoaded(new Set(done))
    }
    const loadOne = (index) =>
      new Promise((resolve) => {
        const img = new Image()
        const settle = () => {
          finish(index)
          resolve()
        }
        img.onload = settle
        img.onerror = settle
        img.src = viewsRef.current[index]
      })

    const list = viewsRef.current
    if (!list.length) return undefined

    const keys = KEY_FRAMES.filter((i) => i < list.length)
    const rest = list.map((_, i) => i).filter((i) => !keys.includes(i))

    Promise.all(keys.map(loadOne)).then(async () => {
      if (!alive) return
      setReady(true)
      for (const index of rest) {
        if (!alive) return
        await loadOne(index)
      }
    })

    return () => {
      alive = false
    }
  }, [viewsKey])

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

  const animateTo = useCallback(
    (target, duration = 260) => {
      stopAnim()
      const from = angleRef.current
      if (Math.abs(target - from) < 0.05) {
        apply(target)
        return
      }
      const startedAt = performance.now()
      const tick = (now) => {
        const p = Math.min((now - startedAt) / duration, 1)
        const ease = 1 - (1 - p) ** 3
        apply(from + (target - from) * ease)
        rafRef.current = p < 1 ? requestAnimationFrame(tick) : 0
      }
      rafRef.current = requestAnimationFrame(tick)
    },
    [apply, stopAnim],
  )

  // 停手后吸附到最近的一帧，保证最后只显示一张图
  const settle = useCallback(() => {
    animateTo(Math.round(angleRef.current / STEP) * STEP)
  }, [animateTo])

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
    const from = angleRef.current
    animateTo(next + Math.round((from - next) / 360) * 360, 320)
  }

  // ←/→ 走一档
  function step(delta) {
    animateTo(Math.round(angleRef.current / STEP) * STEP + delta * STEP, 220)
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    }
  }

  useEffect(() => stopAnim, [stopAnim])

  // 取当前角度对应的帧；那张图还没加载好就先顶最近的一张已加载帧，避免转的时候闪白
  const rawIndex = Math.floor(angle / STEP)
  const rest = angle - rawIndex * STEP
  const blend = rest < FADE_FROM ? 0 : (rest - FADE_FROM) / (STEP - FADE_FROM)
  const index = ((rawIndex % frameCount) + frameCount) % frameCount
  const nextIndex = (index + 1) % frameCount

  const pick = (target) => {
    if (loaded.has(target)) return target
    for (let offset = 1; offset < frameCount; offset += 1) {
      const before = (target - offset + frameCount) % frameCount
      if (loaded.has(before)) return before
      const after = (target + offset) % frameCount
      if (loaded.has(after)) return after
    }
    return target
  }

  const currentSrc = views[pick(index)]
  const nextSrc = views[pick(nextIndex)]
  const showNext = blend > 0 && nextSrc !== currentSrc

  // 帧图是 1024×1024 的正方形，人物只占中间一条；把图按高度铺满、水平居中，
  // 再往下推一个「画面底边到脚底」的距离，脚就正好落在展台面上
  const frameStyle = {
    height: '100%',
    width: 'auto',
    transform: `translate(-50%, ${FIGURE_BASELINE * 100}%)`,
  }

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
          src={currentSrc}
          alt=""
          draggable={false}
          className="pointer-events-none absolute bottom-0 left-1/2 max-w-none object-contain"
          style={{ ...frameStyle, opacity: 1 - blend }}
        />
        {showNext && (
          <img
            src={nextSrc}
            alt=""
            draggable={false}
            className="pointer-events-none absolute bottom-0 left-1/2 max-w-none object-contain"
            style={{ ...frameStyle, opacity: blend }}
          />
        )}
      </div>

      <p className="text-[12px] text-white/75">按住左右拖动转一圈 · 双击回到正面</p>
    </div>
  )
}
