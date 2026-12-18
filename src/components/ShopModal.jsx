import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import BoxIcon from './BoxIcon'
import Toast from './Toast'
import { SHOP_GOODS } from '../data/collection'
import { buyShopItem } from '../lib/api'
import { CACHE_KEYS, peekCache, setCache } from '../lib/cache'

// 店铺：三个货架格，用元气购买后放进「我的 · 待拆」
const MAX_BUY_COUNT = 99

export default function ShopModal({ open, onClose }) {
  const { user, profile, patchProfile } = useAuth()
  const [counts, setCounts] = useState({ card: 1, bag: 1, box: 1 })
  const [flash, setFlash] = useState('')
  const queueRef = useRef(Promise.resolve())
  const tempSeqRef = useRef(0)

  useEffect(() => {
    if (!open) return
    setCounts({ card: 1, bag: 1, box: 1 })
    setFlash('')
  }, [open])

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

  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 2400)
    return () => clearTimeout(timer)
  }, [flash])

  if (!open) return null

  const energy = profile?.energy ?? 0

  function adjustCount(kind, delta) {
    setCounts((prev) => {
      const current = prev[kind] ?? 1
      const next = Math.min(MAX_BUY_COUNT, Math.max(1, current + delta))
      return next === current ? prev : { ...prev, [kind]: next }
    })
  }

  function handleBuy(goods) {
    if (!user) return
    const qty = counts[goods.kind] ?? 1
    const total = goods.price * qty
    if (energy < total) {
      setFlash(`元气不足，无法购买（还差 ${total - energy} 元气）`)
      return
    }

    const tempIds = Array.from({ length: qty }, () => {
      tempSeqRef.current += 1
      return `tmp-${goods.kind}-${tempSeqRef.current}`
    })
    const placeholders = tempIds.map((id) => ({
      id,
      user_id: user.id,
      kind: goods.kind,
      status: 'unopened',
      created_at: new Date().toISOString(),
    }))

    // 立刻扣元气、放进待拆缓存并提示，不等网络
    patchProfile((prev) => ({ energy: Math.max(0, (prev?.energy ?? 0) - total) }))
    const cachedItems = peekCache(CACHE_KEYS.shopItems)
    if (Array.isArray(cachedItems)) {
      setCache(CACHE_KEYS.shopItems, [...cachedItems, ...placeholders])
    }
    setFlash(
      qty > 1
        ? `已购买 ${qty} 个${goods.label}，已放入我的 · 待拆`
        : `已购买${goods.label}，已放入我的 · 待拆`,
    )
    setCounts((prev) => ({ ...prev, [goods.kind]: 1 }))

    const run = queueRef.current.then(async () => {
      try {
        const result = await buyShopItem(user.id, goods.kind, qty)
        const cached = peekCache(CACHE_KEYS.shopItems)
        if (Array.isArray(cached)) {
          const rest = cached.filter((item) => !tempIds.includes(item.id))
          const known = new Set(rest.map((item) => item.id))
          const real = (result.items || []).filter((item) => !known.has(item.id))
          setCache(CACHE_KEYS.shopItems, [...rest, ...real])
        }
      } catch (err) {
        // 回退元气、占位物品与提示
        patchProfile((prev) => ({ energy: (prev?.energy ?? 0) + total }))
        const cached = peekCache(CACHE_KEYS.shopItems)
        if (Array.isArray(cached)) {
          setCache(
            CACHE_KEYS.shopItems,
            cached.filter((item) => !tempIds.includes(item.id)),
          )
        }
        setFlash(err.message)
      }
    })
    queueRef.current = run.then(
      () => {},
      () => {},
    )
  }

  return (
    <>
      <div className="fixed inset-0 z-[70] grid place-items-center overflow-hidden p-3 sm:p-4">
        <div
          onClick={onClose}
          aria-hidden
          className="absolute inset-0 bg-[#3a2e28]/50 backdrop-blur-[2px]"
        />

        <div
          role="dialog"
          aria-modal="true"
          aria-label="店铺"
          className="relative max-h-[90vh] w-[min(95vw,860px)] animate-pop overflow-y-auto rounded-[28px] border border-white/70 bg-[#fffdf7] p-4 shadow-[0_30px_60px_-32px_rgba(58,46,40,0.65),0_2px_0_#f0e3d6] sm:p-6"
        >
          <div className="flex items-center justify-between gap-3">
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
              <h2 className="text-[19px] font-medium">店铺</h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full bg-sun-soft px-3.5 py-1.5 text-[14px] font-semibold tabular-nums text-[#a3611c]">
                <span aria-hidden>☀</span>
                {energy}
                <span className="text-[12px] font-normal">元气</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭"
                className="grid h-8 w-8 place-items-center rounded-full bg-cream text-lg leading-none text-ink-soft transition-colors hover:bg-[#f6e9da] hover:text-ink"
              >
                ×
              </button>
            </div>
          </div>

          <div className="mt-5 rounded-[24px] border border-[#e7d3b4] bg-gradient-to-b from-[#f6e8d2] to-[#efdcc2] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] sm:p-5">
            <div
              aria-hidden
              className="mx-1 h-2.5 rounded-full bg-gradient-to-b from-[#e0bf92] via-[#c69b67] to-[#a97e50] shadow-[0_5px_8px_-4px_rgba(90,66,45,0.55)]"
            />

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
              {SHOP_GOODS.map((goods) => {
                const qty = counts[goods.kind] ?? 1
                const total = goods.price * qty
                const affordable = energy >= total

                return (
                  <div
                    key={goods.kind}
                    className="flex flex-col overflow-hidden rounded-[18px] border border-[#e6d1b3] bg-white/50 shadow-[0_16px_26px_-22px_rgba(90,66,45,0.75)]"
                  >
                    <div className="relative flex h-[168px] items-end justify-center bg-gradient-to-b from-[#fffaf0] to-[#f7ead7] px-4 pb-2">
                      <span
                        aria-hidden
                        className="absolute inset-0 opacity-60"
                        style={{
                          backgroundImage:
                            'repeating-linear-gradient(90deg, rgba(190,152,112,0.16) 0 1px, transparent 1px 14px)',
                        }}
                      />
                      <span
                        aria-hidden
                        className="absolute bottom-1 left-1/2 h-4 w-[62%] -translate-x-1/2 rounded-[50%] bg-[#8a6a48]/25 blur-[4px]"
                      />
                      <BoxIcon
                        type={goods.kind}
                        size={122}
                        className="relative drop-shadow-[0_10px_12px_rgba(122,94,60,0.25)]"
                      />
                    </div>

                    <div
                      aria-hidden
                      className="h-3 bg-gradient-to-b from-[#e5c69b] via-[#caa06d] to-[#a98052] shadow-[0_7px_9px_-5px_rgba(90,66,45,0.65)]"
                    />

                    <div className="flex flex-1 flex-col items-center gap-1.5 px-4 pb-4 pt-3.5">
                      <p className="text-[15px] font-medium text-ink">{goods.label}</p>
                      <p className="text-[13px] tabular-nums text-ink-soft">
                        {goods.price} 元气 / 个
                      </p>
                      <div className="mt-1.5 flex w-full max-w-[168px] items-center justify-between rounded-full border border-[#e6d1b3] bg-white/80 px-1 py-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                        <button
                          type="button"
                          onClick={() => adjustCount(goods.kind, -1)}
                          disabled={qty <= 1}
                          aria-label={`减少${goods.label}数量`}
                          className="grid h-7 w-7 place-items-center rounded-full text-base leading-none text-ink transition-colors hover:bg-cream disabled:opacity-35"
                        >
                          −
                        </button>
                        <span
                          aria-live="polite"
                          className="min-w-[2ch] text-center text-[14px] font-semibold tabular-nums text-ink"
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustCount(goods.kind, 1)}
                          disabled={qty >= MAX_BUY_COUNT}
                          aria-label={`增加${goods.label}数量`}
                          className="grid h-7 w-7 place-items-center rounded-full text-base leading-none text-ink transition-colors hover:bg-cream disabled:opacity-35"
                        >
                          +
                        </button>
                      </div>
                      {qty > 1 && (
                        <p className="text-[11px] tabular-nums text-[#b08968]">合计 {total} 元气</p>
                      )}
                      <button
                        type="button"
                        onClick={() => handleBuy(goods)}
                        className={[
                          'mt-1.5 w-full max-w-[168px] rounded-2xl py-2 text-sm font-medium transition-all duration-200',
                          affordable
                            ? 'bg-sun text-white shadow-[0_10px_18px_-12px_rgba(245,158,66,0.95)] hover:brightness-[1.03] active:scale-[0.98]'
                            : 'bg-[#ece0d2] text-[#b3a292] active:scale-[0.98]',
                        ].join(' ')}
                      >
                        {affordable ? '购买' : '元气不足'}
                      </button>
                      {!affordable && (
                        <p className="text-[11px] text-[#b08968]">
                          还差 {total - energy} 元气
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <div
              aria-hidden
              className="mx-1 mt-5 h-2.5 rounded-full bg-gradient-to-b from-[#e0bf92] via-[#c69b67] to-[#a97e50] shadow-[0_5px_8px_-4px_rgba(90,66,45,0.55)]"
            />
          </div>
        </div>
      </div>

      <Toast text={flash} />
    </>
  )
}
