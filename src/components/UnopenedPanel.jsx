import { useEffect, useMemo, useState } from 'react'
import BoxIcon from './BoxIcon'
import UnboxAnimation, { UNBOX_LEAVE_MS, UNBOX_MIN_MS } from './UnboxAnimation'
import { CARDS, getSeries } from '../data/cards'
import { BADGE_SERIES, BADGES, FIGURE_SERIES, SHOP_GOODS } from '../data/collection'
import { openShopItems } from '../lib/api'
import {
  badgeArtCandidates,
  cardArtCandidates,
  figureFrameUrl,
  preloadImage,
} from '../lib/assets'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 弹窗里可能出现的缩略图：按「待拆里实际有的种类」按需提前加载，打开时不用等图片慢慢刷出来
const CARD_RESULT_URLS = CARDS.map(
  (card) => cardArtCandidates(getSeries(card.series).folder, card.name)[0],
)
const BADGE_RESULT_URLS = BADGES.map(
  (badge) => badgeArtCandidates(BADGE_SERIES.folder, badge.name)[0],
)
const FIGURE_RESULT_URLS = FIGURE_SERIES.items.map((figure) =>
  figureFrameUrl(FIGURE_SERIES.folder, figure.name, 0),
)

function preloadResultArt(items = []) {
  items.forEach((item) => {
    preloadImage(artOf(item))
  })
}

function nameOf(item) {
  if (item.itemType === 'card') return item.card.name
  if (item.itemType === 'badge') return item.badge.name
  return item.figure.name
}

function artOf(item) {
  if (item.itemType === 'card') {
    return cardArtCandidates(getSeries(item.card.series).folder, item.card.name)[0]
  }
  if (item.itemType === 'badge') {
    return badgeArtCandidates(BADGE_SERIES.folder, item.badge.name)[0]
  }
  return figureFrameUrl(FIGURE_SERIES.folder, item.figure.name, 0)
}

function OpenResultModal({ open, result, onClose }) {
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

  if (!open || !result) return null

  const items = result.items
  const single = items.length === 1
  const itemWidth = single
    ? 'w-[168px]'
    : items.length === 2
      ? 'w-[calc(50%-6px)]'
      : 'w-[calc(50%-5px)] sm:w-[calc(33.333%-7px)]'

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center overflow-hidden p-4">
      <div onClick={onClose} aria-hidden className="absolute inset-0" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="拆开结果"
        className="relative w-[min(93vw,460px)] animate-pop rounded-[26px] border border-white/70 bg-[#fffdf7] p-5 shadow-[0_28px_54px_-30px_rgba(58,46,40,0.6),0_2px_0_#f0e3d6] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-medium">
              拆开了 {items.length} 个{result.label}
            </h2>
            <p className="mt-1 text-[12px] text-ink-soft">本次共得 {result.pointsGained} 积分</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream text-lg leading-none text-ink-soft transition-colors hover:bg-[#f6e9da] hover:text-ink"
          >
            ×
          </button>
        </div>

        <ul className="mt-4 flex max-h-[48vh] flex-wrap justify-center gap-2.5 overflow-y-auto pr-0.5">
          {items.map((item, index) => (
            <li
              key={`${item.itemType}-${item.itemId}-${index}`}
              className={`flex flex-col items-center gap-1 rounded-2xl border border-line bg-cream/50 px-2 pb-2.5 pt-2 ${itemWidth}`}
            >
              <img
                src={artOf(item)}
                alt={nameOf(item)}
                draggable={false}
                className={`w-full object-contain drop-shadow-[0_8px_10px_rgba(122,94,60,0.22)] ${
                  single ? 'h-[118px]' : 'h-[78px]'
                }`}
              />
              <p className="max-w-full truncate text-[12px] font-medium text-ink">
                {nameOf(item)}
              </p>
              <p className="text-[11px] text-ink-soft">
                {item.isDuplicate ? `重复 · +${item.points} 积分` : `+${item.points} 积分`}
              </p>
            </li>
          ))}
        </ul>

        {result.energyReward > 0 && (
          <p className="mt-3 rounded-xl bg-sun-soft px-3 py-2 text-center text-[12px] text-[#a3611c]">
            收藏升到 Lv.{result.level}，元气 +{result.energyReward}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-2xl bg-sun py-2.5 text-sm font-medium text-white transition hover:brightness-[1.03]"
        >
          收下
        </button>
      </div>
    </div>
  )
}

// 我的 · 待拆：按种类选数量后一起拆
export default function UnopenedPanel({ items = [], loading = false, userId, onOpened }) {
  const [kind, setKind] = useState('card')
  const [count, setCount] = useState(1)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [resultOpen, setResultOpen] = useState(false)
  const [opening, setOpening] = useState(null)
  const [unboxLeaving, setUnboxLeaving] = useState(false)

  const stock = useMemo(() => {
    const next = { card: 0, bag: 0, box: 0 }
    items.forEach((item) => {
      if (next[item.kind] !== undefined) next[item.kind] += 1
    })
    return next
  }, [items])

  const hasCardStock = stock.card > 0
  const hasBagStock = stock.bag > 0
  const hasBoxStock = stock.box > 0

  // 后台只预加载「待拆里确实有」的种类缩略图；没有库存就不占带宽
  useEffect(() => {
    const urls = [
      ...(hasCardStock ? CARD_RESULT_URLS : []),
      ...(hasBagStock ? BADGE_RESULT_URLS : []),
      ...(hasBoxStock ? FIGURE_RESULT_URLS : []),
    ]
    if (urls.length === 0) return undefined

    let cancelled = false
    let idleId = null
    let timerId = null
    const run = () => {
      if (cancelled) return
      urls.forEach((url) => preloadImage(url))
    }
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(run, { timeout: 1500 })
    } else {
      timerId = setTimeout(run, 300)
    }
    return () => {
      cancelled = true
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId)
      }
      if (timerId !== null) clearTimeout(timerId)
    }
  }, [hasCardStock, hasBagStock, hasBoxStock])

  const total = stock.card + stock.bag + stock.box
  const activeStock = stock[kind] || 0
  const validCount = Math.min(Math.max(1, count), Math.max(1, activeStock))
  const activeGoods = SHOP_GOODS.find((goods) => goods.kind === kind)

  // 选中的种类没库存了，自动切到还有库存的种类
  useEffect(() => {
    if (stock[kind] > 0) return
    const next = SHOP_GOODS.find((goods) => stock[goods.kind] > 0)
    if (next) {
      setKind(next.kind)
      setCount(1)
    }
  }, [stock, kind])

  useEffect(() => {
    if (activeStock <= 0) return
    setCount((current) => Math.min(Math.max(1, current), activeStock))
  }, [activeStock])

  function selectKind(nextKind) {
    if ((stock[nextKind] || 0) <= 0) return
    setKind(nextKind)
    setCount(1)
    setError('')
  }

  async function handleOpen() {
    if (!userId || pending || activeStock <= 0) return
    setPending(true)
    setError('')
    const label = activeGoods?.label ?? ''
    setOpening({ kind, count: validCount, label })
    setUnboxLeaving(false)
    const startedAt = Date.now()
    try {
      const next = await openShopItems(userId, kind, validCount)
      // 拆开动画期间先把结果缩略图拉进缓存
      preloadResultArt(next.items)
      const elapsed = Date.now() - startedAt
      if (elapsed < UNBOX_MIN_MS) {
        await delay(UNBOX_MIN_MS - elapsed)
      }
      setUnboxLeaving(true)
      await delay(UNBOX_LEAVE_MS)
      setOpening(null)
      setResult({ ...next, label })
      setResultOpen(true)
      setCount(1)
      // 通知「我的」更新待拆列表与元气，不等它刷新完再解锁按钮
      onOpened?.({ kind, count: validCount, result: next })
    } catch (err) {
      setOpening(null)
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-medium">待拆</h2>
        <p className="text-xs text-ink-soft">共 {total} 个</p>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-ink-soft">正在读取…</p>
      ) : total === 0 ? (
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">
          还没有待拆的物品，去收藏页的店铺逛逛吧。
        </p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {SHOP_GOODS.map((goods) => {
              const n = stock[goods.kind]
              const active = kind === goods.kind && n > 0

              return (
                <button
                  key={goods.kind}
                  type="button"
                  onClick={() => selectKind(goods.kind)}
                  disabled={n === 0}
                  aria-pressed={active}
                  className={[
                    'flex flex-col items-center gap-1 rounded-2xl border px-2 py-3 transition-all duration-200',
                    active
                      ? 'border-sun bg-sun-soft/60 shadow-[0_12px_20px_-18px_rgba(245,158,66,0.9)]'
                      : 'border-line bg-cream/40',
                    n === 0
                      ? 'cursor-not-allowed opacity-40'
                      : 'hover:-translate-y-0.5 hover:border-sun/60',
                  ].join(' ')}
                >
                  <BoxIcon type={goods.kind} size={56} />
                  <span className="text-[13px] font-medium text-ink">{goods.label}</span>
                  <span className="text-[12px] tabular-nums text-ink-soft">待拆 {n}</span>
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCount(Math.max(1, validCount - 1))}
                disabled={validCount <= 1 || pending}
                aria-label="减少数量"
                className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-base leading-none text-ink transition-colors hover:bg-cream disabled:opacity-40"
              >
                −
              </button>
              <span className="w-8 text-center text-[15px] font-medium tabular-nums">
                {validCount}
              </span>
              <button
                type="button"
                onClick={() => setCount(Math.min(activeStock, validCount + 1))}
                disabled={validCount >= activeStock || pending}
                aria-label="增加数量"
                className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-base leading-none text-ink transition-colors hover:bg-cream disabled:opacity-40"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setCount(activeStock)}
                disabled={validCount >= activeStock || pending}
                className="ml-1 rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft transition-colors hover:bg-cream disabled:opacity-40"
              >
                全部
              </button>
            </div>

            <button
              type="button"
              onClick={handleOpen}
              disabled={pending || activeStock <= 0}
              className="ml-auto rounded-2xl bg-sun px-5 py-2.5 text-sm font-medium text-white shadow-[0_10px_18px_-12px_rgba(245,158,66,0.95)] transition-all duration-200 hover:brightness-[1.03] active:scale-[0.98] disabled:opacity-50"
            >
              {pending ? '拆开中…' : `拆开 ${validCount} 个${activeGoods?.label ?? ''}`}
            </button>
          </div>
        </>
      )}

      {error && <p className="mt-3 text-xs text-berry">{error}</p>}

      {opening && (
        <UnboxAnimation
          kind={opening.kind}
          count={opening.count}
          label={opening.label}
          leaving={unboxLeaving}
        />
      )}

      <OpenResultModal
        open={resultOpen}
        result={result}
        onClose={() => setResultOpen(false)}
      />
    </section>
  )
}
