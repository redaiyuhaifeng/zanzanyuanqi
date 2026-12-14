import { useEffect } from 'react'

// 店铺弹窗：先做空壳，具体商品后续再接
export default function ShopModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // 锁滚动，并把滚动条宽度写进 --lock-gutter，页面背景层不会跟着缩放
  useEffect(() => {
    if (!open) return undefined

    const gap = window.innerWidth - document.documentElement.clientWidth
    const previousOverflow = document.body.style.overflow
    const previousPadding = document.body.style.paddingRight
    const previousGutter = document.documentElement.style.getPropertyValue('--lock-gutter')

    document.body.style.overflow = 'hidden'
    if (gap > 0) {
      document.body.style.paddingRight = `${gap}px`
      document.documentElement.style.setProperty('--lock-gutter', `${gap}px`)
    }

    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPadding
      document.documentElement.style.setProperty('--lock-gutter', previousGutter)
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center overflow-hidden p-4">
      <div
        onClick={onClose}
        aria-hidden
        className="absolute inset-0 bg-[#3a2e28]/45 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="店铺"
        className="relative w-[min(92vw,400px)] animate-pop rounded-[26px] border border-white/70 bg-[#fffdf7] p-6 shadow-[0_28px_54px_-30px_rgba(58,46,40,0.6),0_2px_0_#f0e3d6]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭"
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-cream text-lg leading-none text-ink-soft transition-colors hover:bg-[#f6e9da] hover:text-ink"
        >
          ×
        </button>

        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-sun-soft text-sun">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-[19px] w-[19px]"
              aria-hidden
            >
              <path d="M4 10V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9" />
              <path d="M3.5 10 5 5.5h14L20.5 10" />
              <path d="M3.5 10a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0" />
              <path d="M10 20v-5h4v5" />
            </svg>
          </span>
          <h2 className="text-[17px] font-medium">店铺</h2>
        </div>

        <div className="mt-5 grid min-h-[150px] place-items-center rounded-[18px] border border-dashed border-line bg-cream/60 px-4 text-center">
          <p className="text-sm text-ink-soft">店铺正在准备中，敬请期待。</p>
        </div>
      </div>
    </div>
  )
}
