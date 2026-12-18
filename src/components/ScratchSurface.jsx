import { useCallback, useEffect, useRef, useState } from 'react'
import { SCRATCH_REVEAL_RATIO } from '../data/explore'

const FILM_STYLES = {
  silver: {
    base: ['#e6ded1', '#cdc1b0', '#ece5d9'],
    sheen: 'rgba(255, 252, 244, 0.45)',
    speck: ['rgba(255,255,255,0.35)', 'rgba(122,106,96,0.12)'],
    border: 'rgba(122, 106, 96, 0.22)',
    text: 'rgba(96, 78, 66, 0.52)',
  },
  gold: {
    base: ['#f3e3c2', '#d8bd8d', '#f6e9cf'],
    sheen: 'rgba(255, 251, 238, 0.55)',
    speck: ['rgba(255,255,255,0.42)', 'rgba(148, 108, 60, 0.14)'],
    border: 'rgba(148, 108, 60, 0.26)',
    text: 'rgba(120, 86, 48, 0.55)',
  },
}

export default function ScratchSurface({
  onReveal,
  disabled = false,
  threshold = SCRATCH_REVEAL_RATIO,
  variant = 'silver',
  hint = '刮开',
  brushRadius = 14,
  className = 'relative h-full w-full',
  children,
}) {
  const canvasRef = useRef(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef(null)
  const lockedRef = useRef(false)
  const [clearing, setClearing] = useState(false)

  const paintFilm = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.round(rect.width * dpr)
    const height = Math.round(rect.height * dpr)
    canvas.width = width
    canvas.height = height

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const style = FILM_STYLES[variant] || FILM_STYLES.silver
    const w = rect.width
    const h = rect.height

    const gradient = ctx.createLinearGradient(0, 0, w, h)
    gradient.addColorStop(0, style.base[0])
    gradient.addColorStop(0.48, style.base[1])
    gradient.addColorStop(1, style.base[2])
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)

    // 金属斜向反光条
    ctx.save()
    ctx.globalAlpha = 0.55
    ctx.fillStyle = style.sheen
    ctx.translate(w / 2, h / 2)
    ctx.rotate(-0.52)
    ctx.fillRect(-w, -h * 0.62, w * 2, Math.max(6, h * 0.12))
    ctx.fillRect(-w, h * 0.28, w * 2, Math.max(3, h * 0.045))
    ctx.restore()

    // 细腻颗粒，模拟覆膜压纹
    const seed = Math.max(18, Math.round((w * h) / 520))
    for (let i = 0; i < seed; i += 1) {
      const x = (i * 53 + 17) % Math.max(1, w)
      const y = (i * 97 + 31) % Math.max(1, h)
      const r = ((i * 13) % 4) * 0.35 + 0.5
      ctx.fillStyle = style.speck[i % 2]
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }

    // 内框虚线
    ctx.save()
    ctx.strokeStyle = style.border
    ctx.lineWidth = 1
    ctx.setLineDash([3, 4])
    const inset = Math.min(5, w * 0.06, h * 0.06)
    ctx.strokeRect(inset, inset, Math.max(0, w - inset * 2), Math.max(0, h - inset * 2))
    ctx.restore()

    // 提示文字
    ctx.save()
    ctx.fillStyle = style.text
    const fontSize = Math.max(9, Math.min(12, Math.min(w, h) * 0.12))
    ctx.font = `600 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(hint, w / 2, h / 2)
    ctx.restore()
  }, [variant, hint])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    let frame = requestAnimationFrame(() => paintFilm())
    const observer = new ResizeObserver(() => {
      if (drawingRef.current || lockedRef.current) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => paintFilm())
    })
    observer.observe(canvas)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [paintFilm])

  function pointOf(event) {
    const rect = canvasRef.current.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function eraseLine(from, to) {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.strokeStyle = 'rgba(0, 0, 0, 1)'
    ctx.fillStyle = 'rgba(0, 0, 0, 1)'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = brushRadius * 2
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()

    // 两侧的细擦痕，让边缘不那么规整
    const dx = to.x - from.x
    const dy = to.y - from.y
    const length = Math.hypot(dx, dy)
    if (length > 6) {
      const nx = -dy / length
      const ny = dx / length
      const offset = brushRadius * 0.55
      ctx.lineWidth = Math.max(4, brushRadius * 0.8)
      ctx.beginPath()
      ctx.moveTo(from.x + nx * offset, from.y + ny * offset)
      ctx.lineTo(to.x + nx * offset, to.y + ny * offset)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(from.x - nx * offset, from.y - ny * offset)
      ctx.lineTo(to.x - nx * offset, to.y - ny * offset)
      ctx.stroke()
    }
    ctx.restore()
  }

  function eraseDot(point) {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = 'rgba(0, 0, 0, 1)'
    ctx.beginPath()
    ctx.arc(point.x, point.y, brushRadius, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 刮到阈值后，快速把剩下的覆膜从中间向外清掉，再触发揭晓
  function clearRemaining() {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return Promise.resolve()
    const rect = canvas.getBoundingClientRect()
    const w = rect.width
    const h = rect.height
    if (w < 1 || h < 1) return Promise.resolve()

    const cx = w / 2
    const cy = h / 2
    const maxRadius = Math.hypot(w / 2, h / 2) + 8
    const duration = 120
    const start = performance.now()

    return new Promise((resolve) => {
      const step = (now) => {
        const t = Math.min(1, Math.max(0, (now - start) / duration))
        const eased = 1 - Math.pow(1 - t, 2)
        ctx.save()
        ctx.globalCompositeOperation = 'destination-out'
        ctx.fillStyle = 'rgba(0, 0, 0, 1)'
        ctx.beginPath()
        ctx.arc(cx, cy, maxRadius * eased, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
        if (t < 1) {
          requestAnimationFrame(step)
        } else {
          resolve()
        }
      }
      requestAnimationFrame(step)
    })
  }

  function checkProgress() {
    if (lockedRef.current) return
    const canvas = canvasRef.current
    if (!canvas || !canvas.width || !canvas.height) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { width, height } = canvas
    const pixels = ctx.getImageData(0, 0, width, height).data
    const step = width > 600 ? 10 : 6
    let cleared = 0
    let total = 0
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        total += 1
        if (pixels[(y * width + x) * 4 + 3] < 40) cleared += 1
      }
    }
    if (total === 0) return

    if (cleared / total >= threshold) {
      lockedRef.current = true
      // 不等清膜动画结束，达到阈值就立刻揭晓并把覆膜淡出
      setClearing(true)
      clearRemaining()
      Promise.resolve(onReveal?.()).catch(() => {
        lockedRef.current = false
        setClearing(false)
        paintFilm()
      })
    }
  }

  function handlePointerDown(event) {
    if (disabled || lockedRef.current) return
    const canvas = canvasRef.current
    if (!canvas) return
    event.preventDefault()
    try {
      canvas.setPointerCapture(event.pointerId)
    } catch {
      // 某些浏览器不支持捕获时忽略，仍可拖动擦除
    }
    drawingRef.current = true
    const point = pointOf(event)
    lastPointRef.current = point
    eraseDot(point)
  }

  function handlePointerMove(event) {
    if (!drawingRef.current || disabled || lockedRef.current) return
    event.preventDefault()
    const point = pointOf(event)
    const last = lastPointRef.current || point
    eraseLine(last, point)
    lastPointRef.current = point
  }

  function finishStroke(event) {
    if (!drawingRef.current) return
    drawingRef.current = false
    lastPointRef.current = null
    if (event?.pointerId !== undefined) {
      try {
        canvasRef.current?.releasePointerCapture(event.pointerId)
      } catch {
        // 忽略释放失败
      }
    }
    checkProgress()
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      {children}
      <canvas
        ref={canvasRef}
        aria-label={`${hint}刮膜`}
        role="img"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        style={{ touchAction: 'none' }}
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${
          clearing ? 'pointer-events-none opacity-0' : 'opacity-100'
        } ${disabled ? 'pointer-events-none cursor-not-allowed' : 'cursor-crosshair'}`}
      />
    </div>
  )
}
