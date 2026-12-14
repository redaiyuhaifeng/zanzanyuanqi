import { useCallback, useEffect, useMemo, useState } from 'react'
import ArtLightbox from '../components/ArtLightbox'
import BadgeSlot from '../components/BadgeSlot'
import FigureStage from '../components/FigureStage'
import ShowroomCard from '../components/ShowroomCard'
import Toast from '../components/Toast'
import { CARDS, SERIES, cardsOfSeries } from '../data/cards'
import {
  BADGE_SERIES,
  BADGES,
  FIGURE_SERIES,
  LEVEL_STEP,
  LEVEL_TITLE,
  PREVIEW_ALL_OWNED,
  SHOWROOMS,
} from '../data/collection'
import { listGachaRecords } from '../lib/api'
import { backgroundUrl } from '../lib/assets'

const NONE = new Set()

export default function Showroom() {
  const [records, setRecords] = useState([])
  const [tab, setTab] = useState('card')
  const [view, setView] = useState(null)
  const [loading, setLoading] = useState(true)
  const [flash, setFlash] = useState('')

  const load = useCallback(async () => {
    const next = await listGachaRecords()
    setRecords(next)
  }, [])

  useEffect(() => {
    load()
      .catch((err) => setFlash(err.message))
      .finally(() => setLoading(false))
  }, [load])

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(''), 2600)
    return () => clearTimeout(timer)
  }, [flash])

  // 卡牌按开盒记录点亮；PREVIEW_ALL_OWNED 打开时先全部当作已获得，方便核对美术
  const ownedCards = useMemo(
    () =>
      PREVIEW_ALL_OWNED
        ? new Set(CARDS.map((card) => card.id))
        : new Set(records.map((record) => record.card_id)),
    [records],
  )

  // 徽章与手办还没有获得记录，同样先全部当作已获得
  const ownedBadges = PREVIEW_ALL_OWNED ? new Set(BADGES.map((badge) => badge.id)) : NONE
  const ownedFigures = PREVIEW_ALL_OWNED
    ? new Set(FIGURE_SERIES.items.map((figure) => figure.id))
    : NONE

  const total = ownedCards.size + ownedBadges.size + ownedFigures.size
  const level = Math.floor(total / LEVEL_STEP) + 1
  const inLevel = total % LEVEL_STEP
  const percent = Math.round((inLevel / LEVEL_STEP) * 100)
  const remaining = LEVEL_STEP - inLevel

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${backgroundUrl('收藏.jpg')})`,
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
          <div className="min-w-0">
            <h1 className="text-[28px] font-semibold tracking-tight">收藏</h1>
          </div>

          <div className="w-full max-w-[280px] rounded-[18px] border border-white/70 bg-white/55 px-4 py-3 shadow-[0_18px_30px_-28px_rgba(90,66,45,0.9)]">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[12px] text-ink-soft">收藏等级</p>
              <p className="text-[15px] font-semibold">
                Lv.{level} {LEVEL_TITLE}
              </p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e7d8c5]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sun to-[#f8b872] transition-[width] duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-ink-soft">
              已收 {total} 件 · 再收 {remaining} 件升到 Lv.{level + 1}
            </p>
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
          {tab === 'card' && (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[17px] font-medium">卡牌展室</h2>
                <p className="text-sm tabular-nums text-ink-soft">
                  已点亮 {ownedCards.size} / {CARDS.length}
                </p>
              </div>

              <div className="mt-4 space-y-5">
                {SERIES.map((series) => {
                  const cards = cardsOfSeries(series.key)
                  const ownedInSeries = cards.filter((card) => ownedCards.has(card.id)).length

                  return (
                    <div key={series.key}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[13px] text-ink-soft">{series.name}</p>
                        <p className="text-[13px] tabular-nums text-ink-soft">
                          {ownedInSeries} / {cards.length}
                        </p>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5">
                        {cards.map((card) => (
                          <ShowroomCard
                            key={card.id}
                            card={card}
                            owned={ownedCards.has(card.id)}
                            onOpen={setView}
                          />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {tab === 'badge' && (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[17px] font-medium">徽章展室</h2>
                <p className="text-sm tabular-nums text-ink-soft">
                  {BADGE_SERIES.name} {ownedBadges.size} / {BADGES.length}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-4 gap-3 sm:gap-6">
                {BADGES.map((badge) => (
                  <BadgeSlot
                    key={badge.id}
                    badge={badge}
                    folder={BADGE_SERIES.folder}
                    owned={ownedBadges.has(badge.id)}
                    onOpen={setView}
                  />
                ))}
              </div>
            </>
          )}

          {tab === 'figure' && (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-[17px] font-medium">手办展室</h2>
                <p className="text-sm tabular-nums text-ink-soft">
                  {FIGURE_SERIES.name} {ownedFigures.size} / {FIGURE_SERIES.items.length}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
                {FIGURE_SERIES.items.map((figure) => (
                  <FigureStage
                    key={figure.id}
                    figure={figure}
                    series={FIGURE_SERIES.folder}
                    owned={ownedFigures.has(figure.id)}
                    onOpen={setView}
                  />
                ))}
              </div>
            </>
          )}
        </section>

        {loading && <p className="text-sm text-ink-soft">正在读取…</p>}

        <Toast text={flash} />
      </div>

      <ArtLightbox
        open={Boolean(view)}
        kind={view?.kind}
        name={view?.name}
        src={view?.src}
        views={view?.views}
        onClose={() => setView(null)}
      />
    </>
  )
}
