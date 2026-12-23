import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ArtLightbox from '../components/ArtLightbox'
import BadgeSlot from '../components/BadgeSlot'
import FigureStage from '../components/FigureStage'
import ShowroomCard from '../components/ShowroomCard'
import ShopModal from '../components/ShopModal'
import Toast from '../components/Toast'
import { CARDS, SERIES, cardsOfSeries } from '../data/cards'
import {
  BADGE_SERIES,
  BADGES,
  FIGURE_SERIES,
  LEVEL_POINTS,
  LEVEL_TITLE,
  SHOWROOMS,
} from '../data/collection'
import { listCollectionRecords } from '../lib/api'
import { INNER_BACKGROUND_URL } from '../lib/assets'
import { CACHE_KEYS, hasCache, peekCache, refreshCache } from '../lib/cache'
import { preloadCollectionAssets } from '../lib/preload'

function EmptyRoom() {
  return (
    <p className="py-12 text-center text-sm text-ink-soft">
      元气激励获得后会出现在收藏室，去完成规划积攒元气吧。
    </p>
  )
}

const SERIES_PER_PAGE = 4
const CARD_SERIES_BY_ID = new Map(CARDS.map((card) => [card.id, card.series]))
const BADGE_SERIES_BY_ID = new Map(BADGES.map((badge) => [badge.id, badge.series]))

// 系列分页：每页最多 4 个系列；所有页叠在同一个网格单元里，
// 隐藏页仍占布局，内容区高度固定为最高的一页，翻页时外框和翻页按钮不跳动
function SeriesPager({ groups, page, onPageChange, renderGroup }) {
  if (groups.length === 0) return <EmptyRoom />

  const pageCount = Math.ceil(groups.length / SERIES_PER_PAGE)
  const current = Math.min(Math.max(page, 0), pageCount - 1)

  return (
    <>
      <div className="mt-4 grid grid-cols-1">
        {Array.from({ length: pageCount }, (_, pageIndex) => {
          const slice = groups.slice(
            pageIndex * SERIES_PER_PAGE,
            pageIndex * SERIES_PER_PAGE + SERIES_PER_PAGE,
          )
          const active = pageIndex === current
          return (
            <div
              key={pageIndex}
              aria-hidden={!active}
              style={{ gridColumn: 1, gridRow: 1 }}
              className={[
                'space-y-5',
                active ? '' : 'invisible pointer-events-none select-none',
              ].join(' ')}
            >
              {slice.map(renderGroup)}
            </div>
          )
        })}
      </div>

      {pageCount > 1 && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[13px] text-ink">
          <button
            type="button"
            data-preview-allow
            disabled={current === 0}
            onClick={() => onPageChange(current - 1)}
            className="rounded-full border border-white/70 bg-white/55 px-4 py-1.5 text-[13px] text-ink shadow-[0_10px_20px_-18px_rgba(90,66,45,0.8)] transition-colors hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-40"
          >
            上一页
          </button>
          <span className="min-w-[52px] text-center tabular-nums text-ink-soft">
            {current + 1} / {pageCount}
          </span>
          <button
            type="button"
            data-preview-allow
            disabled={current === pageCount - 1}
            onClick={() => onPageChange(current + 1)}
            className="rounded-full border border-white/70 bg-white/55 px-4 py-1.5 text-[13px] text-ink shadow-[0_10px_20px_-18px_rgba(90,66,45,0.8)] transition-colors hover:bg-white/80 disabled:cursor-not-allowed disabled:opacity-40"
          >
            下一页
          </button>
        </div>
      )}
    </>
  )
}

export default function Showroom() {
  const [records, setRecords] = useState(() => peekCache(CACHE_KEYS.collectionRecords) ?? [])
  const [tab, setTab] = useState('card')
  const [cardPage, setCardPage] = useState(0)
  const [badgePage, setBadgePage] = useState(0)
  const [view, setView] = useState(null)
  const [shopOpen, setShopOpen] = useState(false)
  const [loading, setLoading] = useState(() => !hasCache(CACHE_KEYS.collectionRecords))
  const hydratedRef = useRef(hasCache(CACHE_KEYS.collectionRecords))
  const [flash, setFlash] = useState('')
  const [progressVisible, setProgressVisible] = useState(false)
  const progressTimerRef = useRef(null)

  const load = useCallback(async () => {
    const next = await refreshCache(CACHE_KEYS.collectionRecords, listCollectionRecords)
    setRecords(next)
  }, [])

  useEffect(() => {
    load()
      .catch((err) => {
        if (!hydratedRef.current) setFlash(err.message)
      })
      .finally(() => setLoading(false))
  }, [load])

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(''), 2600)
    return () => clearTimeout(timer)
  }, [flash])

  useEffect(() => () => clearTimeout(progressTimerRef.current), [])

  function revealProgress() {
    setProgressVisible(true)
    clearTimeout(progressTimerRef.current)
    progressTimerRef.current = setTimeout(() => setProgressVisible(false), 3000)
  }

  // 已获得 = collection_records 里出现过、且在展品清单里的 id
  const ownedCards = useMemo(() => {
    const known = new Set(CARDS.map((card) => card.id))
    return new Set(
      records
        .filter((record) => record.item_type === 'card' && known.has(record.item_id))
        .map((record) => record.item_id),
    )
  }, [records])

  const ownedBadges = useMemo(() => {
    const known = new Set(BADGES.map((badge) => badge.id))
    return new Set(
      records
        .filter((record) => record.item_type === 'badge' && known.has(record.item_id))
        .map((record) => record.item_id),
    )
  }, [records])

  const ownedFigures = useMemo(() => {
    const known = new Set(FIGURE_SERIES.items.map((figure) => figure.id))
    return new Set(
      records
        .filter((record) => record.item_type === 'figure' && known.has(record.item_id))
        .map((record) => record.item_id),
    )
  }, [records])

  const badgeGroups = useMemo(() => {
    const latest = new Map()
    records.forEach((record) => {
      if (record.item_type !== 'badge') return
      const seriesKey = BADGE_SERIES_BY_ID.get(record.item_id)
      if (!seriesKey) return
      const time = Date.parse(record.created_at) || 0
      latest.set(seriesKey, Math.max(latest.get(seriesKey) || 0, time))
    })
    return BADGE_SERIES.map((series, order) => {
      const allBadges = BADGES.filter((badge) => badge.series === series.key)
      const badges = allBadges.filter((badge) => ownedBadges.has(badge.id))
      return {
        series,
        badges,
        total: allBadges.length,
        order,
        latest: latest.get(series.key) || 0,
      }
    })
      .filter((group) => group.badges.length > 0)
      .sort((a, b) => b.latest - a.latest || a.order - b.order)
  }, [records, ownedBadges])

  const cardGroups = useMemo(() => {
    const latest = new Map()
    records.forEach((record) => {
      if (record.item_type !== 'card') return
      const seriesKey = CARD_SERIES_BY_ID.get(record.item_id)
      if (!seriesKey) return
      const time = Date.parse(record.created_at) || 0
      latest.set(seriesKey, Math.max(latest.get(seriesKey) || 0, time))
    })
    return SERIES.map((series, order) => {
      const allCards = cardsOfSeries(series.key)
      const cards = allCards.filter((card) => ownedCards.has(card.id))
      return {
        series,
        cards,
        total: allCards.length,
        order,
        latest: latest.get(series.key) || 0,
      }
    })
      .filter((group) => group.cards.length > 0)
      .sort((a, b) => b.latest - a.latest || a.order - b.order)
  }, [records, ownedCards])

  const figureList = useMemo(
    () => FIGURE_SERIES.items.filter((figure) => ownedFigures.has(figure.id)),
    [ownedFigures],
  )

  function renderCardGroup(group) {
    return (
      <div key={group.series.key}>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[13px] text-ink-soft">{group.series.name}</p>
          <p className="text-[13px] tabular-nums text-ink-soft">
            {group.cards.length} / {group.total}
          </p>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5">
          {group.cards.map((card) => (
            <ShowroomCard key={card.id} card={card} owned onOpen={setView} />
          ))}
        </div>
      </div>
    )
  }

  function renderBadgeGroup(group) {
    return (
      <div key={group.series.key}>
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[13px] text-ink-soft">{group.series.name}</p>
          <p className="text-[13px] tabular-nums text-ink-soft">
            {group.badges.length} / {group.total}
          </p>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-3 sm:gap-6">
          {group.badges.map((badge) => (
            <BadgeSlot
              key={badge.id}
              badge={badge}
              folder={group.series.folder}
              owned
              onOpen={setView}
            />
          ))}
        </div>
      </div>
    )
  }

  // 内容出来后立即按“列表图 → 放大资源 → 手办其余帧”的顺序在后台准备，
  // 点开放大 / 转台时资源已在缓存里，不用干等
  useEffect(() => {
    let cancelled = false
    const frame = requestAnimationFrame(() => {
      if (!cancelled) preloadCollectionAssets(records)
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [records])

  // 收藏积分：记录分数累加，每满 100 分升一级，Lv.1 起步
  const totalPoints = useMemo(
    () => records.reduce((sum, record) => sum + (record.points || 0), 0),
    [records],
  )
  const level = Math.floor(totalPoints / LEVEL_POINTS) + 1
  const inLevel = totalPoints % LEVEL_POINTS
  const percent = Math.round((inLevel / LEVEL_POINTS) * 100)

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${INNER_BACKGROUND_URL})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cream/45"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-[#3a2e28]/12"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <div className="animate-rise space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-6">
            <h1 className="text-[28px] font-semibold tracking-tight">收藏</h1>
            <button
              type="button"
              onClick={() => setShopOpen(true)}
              aria-label="打开店铺"
              className="group flex items-center gap-1.5 rounded-full border border-white/70 bg-white/55 px-3 py-1.5 text-[13px] font-medium text-ink shadow-[0_12px_22px_-18px_rgba(90,66,45,0.9)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/80 hover:shadow-[0_16px_24px_-16px_rgba(90,66,45,0.85)] active:translate-y-0"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[15px] w-[15px] text-sun transition-transform duration-200 group-hover:scale-105"
                aria-hidden
              >
                <path d="M4 10V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9" />
                <path d="M3.5 10 5 5.5h14L20.5 10" />
                <path d="M3.5 10a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0" />
                <path d="M10 20v-5h4v5" />
              </svg>
              店铺
            </button>
          </div>

          <div className="w-full max-w-[280px] rounded-[18px] border border-white/70 bg-white/55 px-4 py-3 shadow-[0_18px_30px_-28px_rgba(90,66,45,0.9)]">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[12px] text-ink-soft">收藏等级</p>
              <p className="text-[15px] font-semibold">
                Lv.{level} {LEVEL_TITLE}
              </p>
            </div>
            <button
              type="button"
              data-preview-allow
              onClick={revealProgress}
              aria-label="查看积分进度"
              className="relative mt-2.5 block h-5 w-full cursor-pointer overflow-hidden rounded-full bg-[#e7d8c5] text-left"
            >
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-sun to-[#f8b872] transition-[width] duration-500"
                style={{ width: `${percent}%` }}
              />
              <span
                className={`absolute inset-0 grid place-items-center text-[10px] font-medium tabular-nums text-[#5a4235] [text-shadow:0_1px_0_rgba(255,255,255,0.6)] transition-opacity duration-200 ${
                  progressVisible ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {inLevel}/{LEVEL_POINTS}
              </span>
            </button>
          </div>
        </header>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div role="tablist" aria-label="展室" className="relative z-10 mb-[-6px] flex items-end gap-1.5">
            {SHOWROOMS.map((room) => {
              const active = tab === room.key
              return (
                <button
                  key={room.key}
                  type="button"
                  data-preview-allow
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(room.key)}
                  className={[
                    'relative rounded-t-[16px] rounded-b-[8px] px-5 py-2.5 text-[14px] transition-all duration-200',
                    active
                      ? 'bg-[#fffdf7] font-medium text-ink shadow-[0_-6px_18px_-14px_rgba(90,66,45,0.75)]'
                      : 'bg-white/40 text-ink-soft hover:bg-white/60 hover:text-ink',
                  ].join(' ')}
                >
                  {active && (
                    <span
                      aria-hidden
                      className="absolute -top-1.5 left-1/2 h-3 w-9 -translate-x-1/2 -rotate-2 rounded-[2px] bg-[#e9d9a8]/75"
                    />
                  )}
                  {room.label}
                </button>
              )
            })}
          </div>
        </div>

        <section className="showcase-velvet rounded-[26px] p-4 sm:p-6">
          {tab === 'card' &&
            (ownedCards.size === 0 ? (
              <EmptyRoom />
            ) : (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[17px] font-medium">卡牌展室</h2>
                  <p className="text-sm tabular-nums text-ink-soft">
                    已点亮 {ownedCards.size} / {CARDS.length}
                  </p>
                </div>

                <SeriesPager
                  groups={cardGroups}
                  page={cardPage}
                  onPageChange={setCardPage}
                  renderGroup={renderCardGroup}
                />
              </>
            ))}

          {tab === 'badge' &&
            (badgeGroups.length === 0 ? (
              <EmptyRoom />
            ) : (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[17px] font-medium">徽章展室</h2>
                  <p className="text-sm tabular-nums text-ink-soft">
                    已点亮 {ownedBadges.size} / {BADGES.length}
                  </p>
                </div>

                <SeriesPager
                  groups={badgeGroups}
                  page={badgePage}
                  onPageChange={setBadgePage}
                  renderGroup={renderBadgeGroup}
                />
              </>
            ))}

          {tab === 'figure' &&
            (figureList.length === 0 ? (
              <EmptyRoom />
            ) : (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[17px] font-medium">手办展室</h2>
                  <p className="text-sm tabular-nums text-ink-soft">
                    {FIGURE_SERIES.name} {figureList.length} / {FIGURE_SERIES.items.length}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
                  {figureList.map((figure) => (
                    <FigureStage
                      key={figure.id}
                      figure={figure}
                      series={FIGURE_SERIES.folder}
                      owned
                      onOpen={setView}
                    />
                  ))}
                </div>
              </>
            ))}
        </section>

        {loading && <p className="text-sm text-ink-soft">正在读取…</p>}

        <Toast text={flash} />
      </div>

      <ArtLightbox
        open={Boolean(view)}
        kind={view?.kind}
        name={view?.name}
        src={view?.src}
        fallbacks={view?.fallbacks}
        views={view?.views}
        onClose={() => setView(null)}
      />

      <ShopModal open={shopOpen} onClose={() => setShopOpen(false)} />
    </>
  )
}
