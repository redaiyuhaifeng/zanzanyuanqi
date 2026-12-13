import { useEffect } from 'react'

export default function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = '确定',
  cancelLabel = '再想想',
  tone = 'sun',
  onConfirm,
  onClose,
}) {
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

  const confirmClass =
    tone === 'berry'
      ? 'bg-berry shadow-[0_10px_20px_-12px_rgba(232,101,127,0.9)]'
      : 'bg-sun shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)]'

  return (
    <div
      className={`fixed inset-0 z-[80] grid place-items-center overflow-hidden p-4 ${
        open ? '' : 'pointer-events-none'
      }`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-[#3e2b23]/10 transition-opacity duration-200 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        inert={!open}
        className={`relative w-[min(92vw,380px)] rounded-[24px] border border-line/70 bg-[#fffdf7] p-6 shadow-[0_26px_50px_-26px_rgba(58,46,40,0.45),0_2px_0_#f0e3d6] transition-all duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-[0.96] opacity-0'
        }`}
      >
        <h2 className="text-base font-semibold leading-snug">{title}</h2>
        {body && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{body}</p>}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-line px-4 py-2.5 text-sm text-ink-soft transition hover:bg-cream"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 rounded-2xl py-2.5 text-sm font-medium text-white transition hover:brightness-[1.03] ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
