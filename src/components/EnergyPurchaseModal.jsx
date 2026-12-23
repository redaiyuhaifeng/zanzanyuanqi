import { useEffect } from 'react'
import { ENERGY_PACKAGES } from '../data/collection'

// 元气购买价位表弹窗：纯展示（不做线上支付），仅标题、5 张价位卡与关闭按钮
export default function EnergyPurchaseModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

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
    <div data-preview-allow className="fixed inset-0 z-[75] grid place-items-center overflow-y-auto p-3 sm:p-4">
      <div
        onClick={onClose}
        aria-hidden
        className="fixed inset-0 bg-[#3a2e28]/45 backdrop-blur-[3px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="元气购买"
        className="animate-pop relative max-h-[92vh] w-[min(95vw,940px)] overflow-y-auto rounded-[30px] border border-white/80 bg-[#fffdf7] p-5 shadow-[0_36px_72px_-32px_rgba(58,46,40,0.6),0_2px_0_#f0e3d6] sm:p-7"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[420px] -translate-x-1/2 rounded-full bg-[#ffd98e]/30 blur-3xl"
        />

        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-[#ffd98e] to-[#f5a53f] text-xl text-white shadow-[0_10px_20px_-10px_rgba(240,160,50,0.85)]">
              ☀
            </span>
            <h2 className="text-xl font-semibold tracking-tight text-ink">元气购买</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="grid h-9 w-9 place-items-center rounded-full bg-cream text-lg leading-none text-ink-soft transition-colors hover:bg-[#f6e9da] hover:text-ink"
          >
            ×
          </button>
        </div>

        <div className="relative mt-4 grid grid-cols-2 gap-3 sm:mt-6 sm:grid-cols-3 sm:gap-4 md:grid-cols-5 md:gap-3.5">
          {ENERGY_PACKAGES.map((item) => {
            const total = item.base + item.bonus
            const featured = item.yuan === 60
            return (
              <div
                key={item.yuan}
                className={[
                  'group relative flex flex-col items-center overflow-hidden rounded-[24px] border px-3 pb-3.5 pt-3 text-center transition-all duration-200 hover:-translate-y-1 sm:pb-5 sm:pt-4',
                  featured
                    ? 'border-[#f0c175] bg-gradient-to-b from-[#fff2d5] via-[#ffe6ba] to-[#ffd89e] shadow-[0_22px_40px_-22px_rgba(230,145,40,0.75)] ring-2 ring-[#f6d293]'
                    : 'border-[#f1dec0] bg-gradient-to-b from-[#fffbf3] to-[#ffefda] shadow-[0_16px_30px_-22px_rgba(150,105,50,0.45)] hover:border-[#eec78e] hover:shadow-[0_20px_34px_-20px_rgba(200,135,45,0.5)]',
                ].join(' ')}
              >
                <div
                  aria-hidden
                  className="pointer-events-none absolute -top-10 left-1/2 h-28 w-32 -translate-x-1/2 rounded-full bg-white/55 blur-2xl"
                />

                <div className="relative flex h-5 items-center justify-center sm:h-6">
                  {item.tag && (
                    <span className="rounded-full bg-gradient-to-r from-[#f28c38] to-[#e15b47] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white shadow-[0_4px_10px_-4px_rgba(225,91,71,0.7)]">
                      {item.tag}
                    </span>
                  )}
                </div>

                <p className="relative mt-1.5 flex items-baseline justify-center text-[#a85b1e] sm:mt-2">
                  <span className="mr-0.5 text-sm font-semibold sm:text-base">¥</span>
                  <span className="text-[28px] font-bold leading-none tabular-nums tracking-tight sm:text-[34px]">
                    {item.yuan}
                  </span>
                </p>

                <div className="relative mt-2.5 grid h-10 w-10 place-items-center rounded-full bg-white/85 text-xl text-sun shadow-[0_8px_18px_-8px_rgba(240,160,50,0.8)] ring-4 ring-white/50 sm:mt-4 sm:h-12 sm:w-12 sm:text-2xl">
                  ☀
                </div>

                <p className="relative mt-2 flex items-baseline justify-center gap-1 sm:mt-3">
                  <span className="bg-gradient-to-r from-[#e2832f] via-[#f0a83e] to-[#d95c5c] bg-clip-text text-[28px] font-bold leading-none tabular-nums text-transparent sm:text-[32px]">
                    {total}
                  </span>
                  <span className="text-xs font-medium text-[#b0682c]">元气</span>
                </p>

                <div className="relative mt-2 min-h-[14px] text-[11px] tabular-nums text-ink-soft sm:mt-2.5 sm:min-h-[16px]">
                  {item.bonus > 0 && (
                    <>
                      {item.base} +{' '}
                      <span className="font-semibold text-[#d95c5c]">赠 {item.bonus}</span>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
