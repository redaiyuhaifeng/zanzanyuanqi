import { useEffect, useState } from 'react'
import { getSeries, RARITY_META } from '../data/cards'
import { cardArtCandidates } from '../lib/assets'

export default function CardFace({ card, owned = true, size = 'md', showName = true }) {
  const meta = RARITY_META[card.rarity]
  const series = getSeries(card.series)

  const sizeClass =
    size === 'sm'
      ? 'text-2xl'
      : size === 'lg'
        ? 'text-5xl'
        : 'text-4xl'

  // 卡面图：先看 card.imageUrl，没填就按 public/美术/卡面/<系列文件夹>/<卡名>.<后缀> 自动找
  const candidates = card.imageUrl
    ? [card.imageUrl]
    : cardArtCandidates(getSeries(card.series).folder, card.name)
  const [tryIndex, setTryIndex] = useState(0)

  useEffect(() => {
    setTryIndex(0)
  }, [card.id, card.imageUrl])

  // 未获得的卡不显示原图，保留盲盒惊喜；取不到图也回退 emoji
  const showArt = owned && tryIndex < candidates.length
  const artFit = card.artFit === 'contain' ? 'object-contain' : 'object-cover'

  return (
    <div
      className={[
        'relative flex aspect-[3/4] flex-col items-center overflow-hidden rounded-2xl bg-gradient-to-b p-3 text-center ring-1',
        showArt ? 'justify-end' : 'justify-center gap-2',
        meta.card,
        meta.ring,
        owned ? meta.glow || '' : 'opacity-70 grayscale',
      ].join(' ')}
    >
      {showArt ? (
        <>
          <img
            src={candidates[tryIndex]}
            alt={card.name}
            className={`absolute inset-0 h-full w-full ${artFit}`}
            onError={() => setTryIndex((i) => i + 1)}
          />
          {showName && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-white/90 via-white/55 to-transparent" />
          )}
        </>
      ) : (
        <span className={sizeClass}>{owned ? card.emoji || card.name : '❔'}</span>
      )}

      {showName && (
        <div className="relative z-10 flex flex-col items-center gap-1">
          <p className="px-1 text-xs font-medium leading-tight text-ink">
            {owned ? card.name : '未获得'}
          </p>
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${meta.chip}`}>
            {meta.label}
          </span>
        </div>
      )}

      {!owned && (
        <span className="absolute right-1.5 top-1.5 z-10 text-[10px] text-ink-soft">
          {series.name}
        </span>
      )}
    </div>
  )
}
