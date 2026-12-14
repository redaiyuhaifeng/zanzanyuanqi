import { useEffect, useState } from 'react'
import CardFace from './CardFace'
import { getSeries } from '../data/cards'
import { PITY_EVERY } from '../lib/constants'

export default function GachaModal({ open, result, onClose }) {
  const [stage, setStage] = useState('shaking')

  useEffect(() => {
    if (!open) return
    setStage('shaking')
    const timer = setTimeout(() => setStage('revealed'), 1200)
    return () => clearTimeout(timer)
  }, [open, result?.card?.id])

  useEffect(() => {
    if (!open) return
    function handleKey(event) {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open || !result) return null

  const { card, rarityMeta, pity } = result
  const series = getSeries(card.series)

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 grid place-items-center bg-ink/50 px-5 backdrop-blur-sm"
      onClick={stage === 'revealed' ? onClose : undefined}
    >
      <div className="w-full max-w-xs" onClick={(event) => event.stopPropagation()}>
        {stage === 'shaking' ? (
          <div className="flex flex-col items-center gap-5">
            <div className="animate-box-shake text-7xl">🎁</div>
            <p className="text-sm text-white/80">正在开盒…</p>
          </div>
        ) : (
          <div className="animate-pop space-y-3">
            <p className="text-center text-xs text-white/85">
              {pity ? `第 ${PITY_EVERY} 次开盒 · 保底触发` : '你开到了'}
            </p>

            <CardFace card={card} size="lg" />

            <div className="rounded-2xl bg-white p-4 text-center">
              <p className="text-xs text-ink-soft">
                {series.name} · {rarityMeta.label}
              </p>
              <p className="mt-1 text-base font-semibold">{card.name}</p>
              {card.message && (
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{card.message}</p>
              )}
              <button
                type="button"
                onClick={onClose}
                className="mt-4 w-full rounded-xl bg-sun py-2 text-sm font-medium text-white hover:opacity-90"
              >
                收下这张
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
