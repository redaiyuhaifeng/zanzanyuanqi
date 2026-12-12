import { getSeries, RARITY_META } from '../data/cards'

export default function CardFace({ card, owned = true, size = 'md', showName = true }) {
  const meta = RARITY_META[card.rarity]
  const series = getSeries(card.series)

  const sizeClass =
    size === 'sm'
      ? 'text-2xl'
      : size === 'lg'
        ? 'text-5xl'
        : 'text-4xl'

  return (
    <div
      className={[
        'relative flex aspect-[3/4] flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-b p-3 text-center ring-1',
        meta.card,
        meta.ring,
        owned ? (meta.glow || '') : 'opacity-70 grayscale',
      ].join(' ')}
    >
      {card.imageUrl ? (
        <img
          src={card.imageUrl}
          alt={card.name}
          className={`h-1/2 w-auto object-contain ${owned ? '' : 'grayscale'}`}
        />
      ) : (
        <span className={sizeClass}>{owned ? card.emoji : '❔'}</span>
      )}

      {showName && (
        <>
          <p className="px-1 text-xs font-medium leading-tight text-ink">
            {owned ? card.name : '未获得'}
          </p>
          <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${meta.chip}`}>
            {meta.label}
          </span>
        </>
      )}

      {!owned && (
        <span className="absolute right-1.5 top-1.5 text-[10px] text-ink-soft">
          {series.name}
        </span>
      )}
    </div>
  )
}
