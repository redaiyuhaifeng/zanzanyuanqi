import { useEffect, useRef, useState } from 'react'
import { getSeries, RARITY_META } from '../data/cards'
import { cardArtCandidates, cardThumbUrl, cardZoomUrl } from '../lib/assets'

// 展柜里的一张卡：未获得是灰暗卡背，已获得跟着鼠标做伪 3D 倾斜 + 高光扫过
export default function ShowroomCard({ card, owned, onOpen }) {
  const meta = RARITY_META[card.rarity]
  const fullCandidates = card.imageUrl
    ? [card.imageUrl]
    : cardArtCandidates(getSeries(card.series).folder, card.name)
  // 列表先加载小缩略图，缩略图缺失时再回退到原图
  const candidates = card.imageUrl
    ? [card.imageUrl]
    : [
        cardThumbUrl(getSeries(card.series).folder, card.name),
        ...fullCandidates,
      ]
  // 放大先加载轻量放大图，缺失时再回退到原图
  const zoomCandidates = card.imageUrl
    ? [card.imageUrl]
    : [cardZoomUrl(getSeries(card.series).folder, card.name), ...fullCandidates]
  const [tryIndex, setTryIndex] = useState(0)
  const cardRef = useRef(null)

  useEffect(() => {
    setTryIndex(0)
  }, [card.id, card.imageUrl])

  const showArt = owned && tryIndex < candidates.length

  // 鼠标位置换算成倾角和高光坐标，直接写进 CSS 变量，避免每次移动都触发重渲染
  function handleMove(event) {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--tilt-x', `${(-py * 14).toFixed(2)}deg`)
    el.style.setProperty('--tilt-y', `${(px * 18).toFixed(2)}deg`)
    el.style.setProperty('--shine-x', `${((px + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--shine-y', `${((py + 0.5) * 100).toFixed(1)}%`)
  }

  function handleLeave() {
    const el = cardRef.current
    if (!el) return
    el.style.setProperty('--tilt-x', '0deg')
    el.style.setProperty('--tilt-y', '0deg')
  }

  return (
    <figure className="group flex flex-col items-center gap-2">
      <div className="w-full [perspective:820px]">
        {owned ? (
          <button
            type="button"
            data-preview-allow
            ref={cardRef}
            onClick={() =>
              onOpen?.({
                kind: 'card',
                name: card.name,
                src: zoomCandidates[0],
                fallbacks: zoomCandidates.slice(1),
              })
            }
            aria-label={`查看 ${card.name}`}
            onMouseMove={handleMove}
            onMouseLeave={handleLeave}
            className={[
              'relative block aspect-[3/4] w-full cursor-zoom-in overflow-hidden p-0 rounded-[14px] bg-gradient-to-b ring-1',
              'transition-transform duration-150 ease-out will-change-transform',
              'shadow-[0_14px_26px_-18px_rgba(122,106,96,0.85)]',
              meta.card,
              meta.ring,
            ].join(' ')}
            style={{
              transform: 'rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg))',
              transformStyle: 'preserve-3d',
            }}
          >
            {showArt ? (
              <img
                src={candidates[tryIndex]}
                alt={card.name}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain"
                onError={() => setTryIndex((i) => i + 1)}
              />
            ) : (
              <span className="absolute inset-0 grid place-items-center px-2 text-center text-[13px] text-ink-soft">
                {card.name}
              </span>
            )}

            {/* 高光跟着鼠标走，指针停在哪里亮到哪里 */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              style={{
                background:
                  'radial-gradient(circle at var(--shine-x, 50%) var(--shine-y, 50%), rgba(255,255,255,0.62), rgba(255,255,255,0) 56%)',
              }}
            />

            {/* 斜向的一道反光，悬停时从左上扫到右下 */}
            <span
              aria-hidden
              className={[
                'pointer-events-none absolute inset-y-[-30%] left-[-40%] w-[34%] rotate-[16deg]',
                'bg-gradient-to-r from-transparent via-white/55 to-transparent blur-[2px]',
                'opacity-0 transition-all duration-[650ms] ease-out',
                'group-hover:left-[112%] group-hover:opacity-100',
              ].join(' ')}
            />
          </button>
        ) : (
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[14px] bg-gradient-to-b from-[#cec3b7] to-[#b7aa9c] ring-1 ring-[#b0a293]">
            {/* 卡背的细斜纹，让灰色看起来像纸而不是色块 */}
            <span
              aria-hidden
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, rgba(255,255,255,0.28) 0 1px, transparent 1px 6px)',
              }}
            />
            <span className="absolute inset-2 rounded-[10px] border border-white/35" />

            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/35 text-base text-white/90">
                ☀
              </span>
              <span className="text-[11px] tracking-[0.28em] text-white/85">攒攒元气</span>
            </span>
          </div>
        )}
      </div>

      <figcaption
        className={[
          'max-w-full truncate',
          owned
            ? card.quality === 'energy'
              ? 'bg-gradient-to-r from-[#e2832f] via-[#f0a83e] to-[#d95c5c] bg-clip-text font-energy text-[14px] font-semibold tracking-[0.04em] text-transparent'
              : 'text-[12px] text-ink'
            : 'text-[12px] text-ink-soft/60',
        ].join(' ')}
      >
        {owned ? card.name : '未获得'}
      </figcaption>
    </figure>
  )
}
