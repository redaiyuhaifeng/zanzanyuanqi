import { useCallback, useEffect, useRef, useState } from 'react'
import { FIGURE_BASELINE } from '../lib/assets'

// 转台帧序列：24 张图、每张 15°，所以每「档」就是 15°
const STEP = 15
// 快到下一帧前的最后几度做交叉淡入，转动看起来是连续的，停手时一定落在某一帧上
const FADE_FROM = 11
// 拖动 1px 转多少度
const DRAG_SPEED = 1.1
// 先加载这四帧就能转起来，其余帧在后台慢慢补
const KEY_FRAMES = [0, 6, 12, 18]
// 画布最多按 2 倍像素密度铺，再高就纯粹浪费性能了
const MAX_DPR = 2

export default function FigureSpin({ views = [], name = '' }) {
  const [ready, setReady] = useState(false)
  const canvasRef = useRef(null)
  const boxRef = useRef(null)
  const angleRef = useRef(0)
  const dragRef = useRef(null)
  const rafRef = useRef(0)
  const paintRafRef = useRef(0)
  const traceRef = useRef({ t: 0, a: 0, v: 0 })
  const imagesRef = useRef(new Map())
  const loadedRef = useRef(new Set())
  const sizesRef = useRef({ width: 0, height: 0 })

  const frameCount = views.length || 1
  const viewsKey = views.join('|')
  const viewsRef = useRef(views)
  viewsRef.current = views

  // 按当前角度把该显示的那一帧画到画布上；两帧之间用 globalAlpha 叠一下做过渡
  const paint = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const { width, height } = canvas
    if (!width || !height) return

    const rawIndex = Math.floor(angleRef.current / STEP)
    const rest = angleRef.current - rawIndex * STEP
    const blend = rest < FADE_FROM ? 0 : (rest - FADE_FROM) / (STEP - FADE_FROM)
    const index = ((rawIndex % frameCount) + frameCount) % frameCount
    const nextIndex = (index + 1) % frameCount

    // 还没加载好的帧先拿最近的一张已加载帧顶着，避免转的时候闪白
    const pick = (target) => {
      if (loadedRef.current.has(target)) return target
      for (let offset = 1; offset < frameCount; offset += 1) {
        const before = (target - offset + frameCount) % frameCount
        if (loadedRef.current.has(before)) return before
        const after = (target + offset) % frameCount
        if (loadedRef.current.has(after)) return after
      }
      return -1
    }

    const current = imagesRef.current.get(pick(index))
    const next = imagesRef.current.get(pick(nextIndex))

    ctx.clearRect(0, 0, width, height)
    // 帧图是正方形，人物只占中间一条：按高度铺满、水平居中，
    // 再把画面底边推到脚底对齐的位置，脚就正好落在展台面上
    const offsetY = height * FIGURE_BASELINE
    const drawSize = height
    const offsetX = (width - drawSize) / 2
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    if (current && current !== next) {
      ctx.globalAlpha = 1 - blend
      ctx.drawImage(current, offsetX, offsetY, drawSize, drawSize)
    }
    if (next) {
      ctx.globalAlpha = current === next ? 1 : blend
      ctx.drawImage(next, offsetX, offsetY, drawSize, drawSize)
    }
    ctx.globalAlpha = 1
  }, [frameCount])

  // 一次事件里可能连着好几个 pointermove，合并成每帧只画一次
  const schedulePaint = useCallback(() => {
    if (paintRafRef.current) return
    paintRafRef.current = requestAnimationFrame(() => {
      paintRafRef.current = 0
      paint()
    })
  }, [paint])

  // 画布尺寸跟着容器走（窗口缩放、开门动画都算）
  useEffect(() => {
    const box = boxRef.current
    const canvas = canvasRef.current
    if (!box || !canvas) return undefined
    const sync = () => {
      const rect = box.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      const width = Math.round(rect.width * dpr)
      const height = Math.round(rect.height * dpr)
      if (!width || !height) return
      if (sizesRef.current.width === width && sizesRef.current.height === height) return
      sizesRef.current = { width, height }
      canvas.width = width
      canvas.height = height
      paint()
    }
    sync()
    const observer = new ResizeObserver(sync)
    observer.observe(box)
    return () => observer.disconnect()
  }, [paint])

  // 四张关键帧先并行加载，加载完就能转；剩下的按顺序在后台补齐
  useEffect(() => {
    let alive = true
    const list = viewsRef.current
    if (!list.length) return undefined

    const loadOne = (index) =>
      new Promise((resolve) => {
        const img = new Image()
        img.decoding = 'async'
        const settle = () => {
          if (!alive) {
            resolve()
            return
          }
          imagesRef.current.set(index, img)
          loadedRef.current.add(index)
          if (index === 0) setReady(true)
          paint()
          resolve()
        }
        img.onload = settle
        img.onerror = settle
        img.src = list[index]
      })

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
  }, [viewsKey, paint])

  const stopAnim = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
  }, [])

  const animateTo = useCallback(
    (target, duration = 260) => {
      stopAnim()
      const from = angleRef.current
      if (Math.abs(target - from) < 0.05) {
        angleRef.current = target
        schedulePaint()
        return
      }
      const startedAt = performance.now()
      const tick = (now) => {
        const p = Math.min((now - startedAt) / duration, 1)
        const ease = 1 - (1 - p) ** 3
        angleRef.current = from + (target - from) * ease
        paint()
        rafRef.current = p < 1 ? requestAnimationFrame(tick) : 0
      }
      rafRef.current = requestAnimationFrame(tick)
    },
    [paint, schedulePaint, stopAnim],
  )

  // 停手后吸附到最近的一帧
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
        angleRef.current += v * dt
        paint()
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
    [paint, settle],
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
    angleRef.current = next
    schedulePaint()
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

  useEffect(() => {
    return () => {
      stopAnim()
      if (paintRafRef.current) cancelAnimationFrame(paintRafRef.current)
    }
  }, [stopAnim])

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={boxRef}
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
        <canvas ref={canvasRef} className="pointer-events-none block h-full w-full" />
      </div>

      <p className="text-[12px] text-white/75">按住左右拖动转一圈 · 双击回到正面</p>
    </div>
  )
}
