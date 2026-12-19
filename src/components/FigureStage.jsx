import { useEffect, useMemo, useRef, useState } from 'react'
import { FIGURE_BASELINE, figureFrames, figureThumbUrl, iconUrl } from '../lib/assets'

const BOX_ART = `${iconUrl('盲盒.png')}?v=2`

// 手办展示台：未获得是立在台面上的未拆盲盒，已获得是掀开盒盖、手办站在盒口
// 有美术的手办显示转台的第一帧，点开可以拖动转一圈；还没有图的仍是虚线人形占位
export default function FigureStage({ figure, series, owned, onOpen }) {
  const stageRef = useRef(null)
  const views = useMemo(
    () => (figure.hasArt ? figureFrames(series, figure.name) : []),
    [figure.hasArt, figure.name, series],
  )
  const [coverError, setCoverError] = useState(false)
  useEffect(() => setCoverError(false), [figure.name, series])
  const hasArt = owned && views.length > 0
  const coverSrc = coverError ? views[0] : figureThumbUrl(series, figure.name)

  function handleMove(event) {
    const el = stageRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width - 0.5
    el.style.setProperty('--sway', `${(px * 18).toFixed(2)}deg`)
    el.style.setProperty('--shift', `${(px * 5).toFixed(2)}px`)
  }

  function handleLeave() {
    const el = stageRef.current
    if (!el) return
    el.style.setProperty('--sway', '0deg')
    el.style.setProperty('--shift', '0px')
  }

  return (
    <figure className="group flex flex-col items-center gap-2">
      <div
        className="w-full pt-2 [perspective:900px]"
        onMouseMove={owned ? handleMove : undefined}
        onMouseLeave={handleLeave}
      >
        <div
          className="relative mx-auto h-[274px] w-[124px]"
          style={{
            transform: 'rotateY(var(--sway, 0deg))',
            transformStyle: 'preserve-3d',
            transition: 'transform 240ms ease-out',
          }}
        >
          {owned ? (
            <>
              {/* 盒口的暖光 */}
              <span
                aria-hidden
                className="absolute bottom-[98px] left-1/2 h-14 w-[92px] -translate-x-1/2 rounded-full bg-[#ffcf8f]/55 blur-[12px]"
              />

              {/* 手办本体：有图就显示正面，点开 360° 转动；没图仍是虚线人形 */}
              {hasArt ? (
                <button
                  type="button"
                  data-preview-allow
                  onClick={() =>
                    onOpen?.({ kind: 'figure', name: figure.name, views })
                  }
                  aria-label={`查看 ${figure.name}`}
                  className="absolute inset-x-0 bottom-[102px] flex cursor-zoom-in justify-center border-0 bg-transparent p-0"
                  style={{ transform: 'translateX(var(--shift, 0px))' }}
                >
                  <img
                    src={coverSrc}
                    alt={figure.name}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    onError={() => setCoverError(true)}
                    className="block h-[172px] w-auto max-w-none select-none drop-shadow-[0_10px_14px_rgba(120,90,60,0.28)]"
                    // 帧图下方有一段透明边，往下推一点，脚才踩在盒口上
                    style={{ transform: `translateY(${FIGURE_BASELINE * 100}%)` }}
                  />
                </button>
              ) : (
                <svg
                  viewBox="0 0 56 96"
                  aria-hidden
                  className="absolute bottom-[102px] left-1/2 h-[96px] w-[52px] -translate-x-1/2 drop-shadow-[0_6px_8px_rgba(120,90,60,0.22)]"
                  style={{ transform: 'translateX(calc(-50% + var(--shift, 0px)))' }}
                >
                  <g fill="#e9c398" stroke="#9c7048" strokeWidth="2" strokeDasharray="5 3">
                    <circle cx="28" cy="15" r="10" />
                    <path d="M28 27c-10 0-16 6-16 15v18c0 5 4 8 8 8h16c4 0 8-3 8-8V42c0-9-6-15-16-15z" />
                  </g>
                </svg>
              )}

              {/* 盒身：去掉上半截，盒口变低，手办站在盒口上 */}
              <img
                src={BOX_ART}
                alt=""
                aria-hidden
                className="absolute bottom-0 left-1/2 h-[150px] w-[122px] -translate-x-1/2 object-contain mix-blend-multiply"
                style={{ clipPath: 'inset(30% 0 0 0)' }}
              />

              {/* 盒口内部的一点暗影，让「打开」看得出来 */}
              <span
                aria-hidden
                className="absolute bottom-[99px] left-1/2 h-[12px] w-[104px] -translate-x-1/2 rounded-[50%] bg-[#6b4a2f]/45 blur-[1px]"
              />
            </>
          ) : (
            <>
              <img
                src={BOX_ART}
                alt=""
                aria-hidden
                className={[
                  'absolute bottom-0 left-1/2 h-[150px] w-[122px] -translate-x-1/2 object-contain mix-blend-multiply',
                  'drop-shadow-[0_12px_16px_rgba(120,90,60,0.28)]',
                  'transition-transform duration-300 ease-out group-hover:-translate-y-1',
                ].join(' ')}
              />
              <span className="absolute right-[0px] top-[108px] grid h-7 w-7 place-items-center rounded-full bg-white/90 text-[15px] font-semibold text-[#b4784d] ring-1 ring-[#e6c9a8]">
                ？
              </span>
            </>
          )}
        </div>
      </div>

      <figcaption
        className={`max-w-full truncate text-[13px] ${owned ? 'text-ink' : 'text-ink-soft/60'}`}
      >
        {owned ? figure.name : '？？？'}
      </figcaption>
    </figure>
  )
}
