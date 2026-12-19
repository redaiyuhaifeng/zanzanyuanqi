import { useEffect, useState } from 'react'
import { badgeArtCandidates, badgeThumbUrl, badgeZoomUrl } from '../lib/assets'

// 徽章位：有图时直接显示徽章图，未获得只做灰度压暗；没图时退回线稿占位
function MedalOutline({ className }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className} fill="none" stroke="currentColor">
      <circle cx="24" cy="19" r="12" strokeWidth="1.6" />
      <circle cx="24" cy="19" r="7" strokeWidth="1.2" strokeDasharray="2 3" />
      <path d="M17 30l-6 12 7-2 6-10" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M31 30l6 12-7-2-6-10" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

export default function BadgeSlot({ badge, folder, owned, onOpen }) {
  const fullCandidates = badgeArtCandidates(folder, badge.name)
  // 列表先加载小缩略图，缺失时再回退到原图
  const candidates = [badgeThumbUrl(folder, badge.name), ...fullCandidates]
  // 放大先加载轻量放大图，缺失时再回退到原图
  const zoomCandidates = [badgeZoomUrl(folder, badge.name), ...fullCandidates]
  const [tryIndex, setTryIndex] = useState(0)

  useEffect(() => {
    setTryIndex(0)
  }, [badge.id])

  const showArt = tryIndex < candidates.length

  const art = (
    <>
      <img
        src={candidates[tryIndex]}
        alt={badge.name}
        loading="lazy"
        decoding="async"
        className={[
          'absolute inset-0 h-full w-full object-contain',
          'transition-all duration-300 ease-out',
          owned ? 'group-hover:-translate-y-0.5' : 'opacity-30 grayscale',
        ].join(' ')}
        onError={() => setTryIndex((i) => i + 1)}
      />

      {/* 悬停时一道反光从左上扫到右下，做出金属牌的感觉 */}
      {owned && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        >
          <span
            className={[
              'absolute inset-y-[-20%] left-[-45%] w-[32%] rotate-[18deg]',
              'bg-gradient-to-r from-transparent via-white/70 to-transparent blur-[2px]',
              'opacity-0 transition-all duration-[600ms] ease-out',
              'group-hover:left-[115%] group-hover:opacity-100',
            ].join(' ')}
          />
        </span>
      )}
    </>
  )

  return (
    <figure className="group mx-auto flex w-full max-w-[136px] flex-col items-center gap-2 sm:max-w-[150px]">
      <div className="relative w-full">
        {showArt ? (
          owned ? (
            <button
              type="button"
              data-preview-allow
              onClick={() =>
                onOpen?.({
                  kind: 'badge',
                  name: badge.name,
                  src: zoomCandidates[0],
                  fallbacks: zoomCandidates.slice(1),
                })
              }
              aria-label={`查看 ${badge.name}`}
              className="relative block aspect-square w-full cursor-zoom-in p-0"
            >
              {art}
            </button>
          ) : (
            <div className="relative aspect-square w-full">{art}</div>
          )
        ) : (
          <div
            className={[
              'grid aspect-square w-full place-items-center rounded-full',
              owned
                ? 'bg-gradient-to-br from-[#ffe9cd] via-[#f3c795] to-[#dfa86f] ring-2 ring-[#e8bb87]'
                : 'border-2 border-dashed border-[#c9bcae] bg-[#eee5d9]/55',
            ].join(' ')}
          >
            <MedalOutline
              className={`h-[52%] w-[52%] ${owned ? 'text-white/90' : 'text-[#b9ada0]'}`}
            />
          </div>
        )}

        {/* 底座的一点投影，避免徽章像飘着 */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-[18%] bottom-[-6px] h-2 rounded-full bg-[#8a6b4d]/20 blur-[5px]"
        />
      </div>

      <figcaption className={`text-[12px] ${owned ? 'text-ink' : 'text-ink-soft/60'}`}>
        {badge.name}
      </figcaption>
    </figure>
  )
}
