import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import ExploreGridPanel from '../components/ExploreGridPanel'
import ExploreLotteryPanel from '../components/ExploreLotteryPanel'
import Toast from '../components/Toast'
import { backgroundUrl } from '../lib/assets'
import { exploreErrorMessage, loadExploreState } from '../lib/explore'
import { GRID_DAILY_LIMIT } from '../data/explore'

const POSTCARD_TONES = {
  grid: {
    blotch:
      'bg-[radial-gradient(circle,rgba(255,211,160,0.55),rgba(255,238,215,0)_68%)]',
    stamp: 'border-[#e7c295] bg-gradient-to-br from-[#fff1dd] to-[#ffe0bd] text-[#c96a20]',
    activeBadge: 'bg-sun-soft text-[#a3611c]',
    dot: 'bg-sun',
  },
  lottery: {
    blotch:
      'bg-[radial-gradient(circle,rgba(165,220,198,0.5),rgba(230,245,238,0)_68%)]',
    stamp: 'border-[#b9ddcf] bg-gradient-to-br from-[#eaf7f1] to-[#d9efe6] text-[#3f8f76]',
    activeBadge: 'bg-[#e6f5ee] text-[#3f8f76]',
    dot: 'bg-mint',
  },
}

function PostcardIcon({ type }) {
  if (type === 'grid') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[19px] w-[19px]"
        aria-hidden
      >
        <rect x="4" y="4" width="16" height="16" rx="2.5" />
        <path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16" />
      </svg>
    )
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[19px] w-[19px]"
      aria-hidden
    >
      <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5z" />
      <path d="M4 10.5h16" strokeDasharray="2.5 3" />
      <path d="M12 13.2l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 15.3l2-.3z" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
      aria-hidden
    >
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  )
}

function Postcard({
  order,
  title,
  subtitle,
  status,
  toneKey,
  active,
  selected,
  onClick,
}) {
  const tone = POSTCARD_TONES[toneKey]
  const tilt = order === 1 ? '-rotate-[1.6deg]' : 'rotate-[1.2deg]'

  return (
    <div
      className={`${tilt} transition-transform duration-200 ${
        active ? 'scale-[1.015]' : 'hover:scale-[1.01]'
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`group relative w-full overflow-hidden rounded-[17px] border bg-[#fffdf9] p-4 text-left shadow-[0_16px_26px_-20px_rgba(90,66,45,0.7)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_30px_-20px_rgba(90,66,45,0.8)] ${
          active ? 'border-sun/70 ring-2 ring-sun/25' : 'border-[#eadbc9]'
        }`}
      >
        <span
          aria-hidden
          className={`pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full ${tone.blotch}`}
        />

        {/* 邮戳 */} 
        <span
          aria-hidden
          className="pointer-events-none absolute right-11 top-2 h-12 w-12 rounded-full border border-[#c9b099]/35"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute right-[3.15rem] top-[0.9rem] h-8 w-8 rounded-full border border-dashed border-[#c9b099]/35"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9px] tracking-[0.22em] text-ink-soft/60">
              POSTCARD · 0{order}
            </p>
            <p className="font-energy mt-1.5 text-[21px] font-semibold tracking-wide text-[#5b4030]">
              {title}
            </p>
          </div>

          <span
            className={`relative grid h-11 w-9 shrink-0 rotate-3 place-items-center rounded-[3px] border border-dashed shadow-sm ${tone.stamp}`}
          >
            <PostcardIcon type={toneKey} />
          </span>
        </div>

        <p className="relative mt-1.5 max-w-[86%] text-xs leading-relaxed text-ink-soft">
          {subtitle}
        </p>

        <div className="relative mt-4 flex items-center justify-between gap-2">
          <p
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
              active ? tone.activeBadge : 'bg-[#fbf5ec] text-ink-soft'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                active ? tone.dot : 'bg-ink-soft/40'
              }`}
            />
            {status}
          </p>

          <span className="flex shrink-0 items-center gap-1 text-[11px] text-ink-soft/80">
            {selected ? (active ? '正在翻阅' : '已翻开') : '翻开'}
            <ArrowIcon />
          </span>
        </div>
      </button>
    </div>
  )
}

export default function Explore() {
  const { user } = useAuth()
  const [grids, setGrids] = useState([])
  const [lottery, setLottery] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [selected, setSelected] = useState(null)

  const notify = useCallback((text) => setFlash(text), [])

  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 2600)
    return () => clearTimeout(timer)
  }, [flash])

  const reload = useCallback(async () => {
    const state = await loadExploreState()
    setGrids(state.grids)
    setLottery(state.lottery)
    return state
  }, [])

  useEffect(() => {
    let cancelled = false
    reload()
      .then((state) => {
        if (cancelled) return
        if (state.grids.some((grid) => grid.status === 'active')) {
          setSelected('grid')
        } else if (state.lottery && state.lottery.status === 'active') {
          setSelected('lottery')
        }
      })
      .catch((err) => {
        if (!cancelled) setError(exploreErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reload])

  const todayLabel = new Date().toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })

  const createdGrids = grids.length
  const doneGrids = grids.filter((grid) => grid.status === 'done').length
  const activeGrid = grids.find((grid) => grid.status === 'active') || null

  let gridStatus = `今日 ${createdGrids}/${GRID_DAILY_LIMIT} · 可开始`
  if (activeGrid) {
    gridStatus = `进行中 · ${activeGrid.mode === 'scratch' ? '刮刮乐' : '普通'} · 今日 ${createdGrids}/${GRID_DAILY_LIMIT}`
  } else if (createdGrids >= GRID_DAILY_LIMIT) {
    gridStatus = `今日已完成 ${doneGrids} 张 · 次数已用完`
  } else if (doneGrids > 0) {
    gridStatus = `已完成 ${doneGrids} 张 · 今日 ${createdGrids}/${GRID_DAILY_LIMIT}`
  }

  const lotteryTasks = Array.isArray(lottery?.tasks) ? lottery.tasks : []
  const lotteryDone = lotteryTasks.filter((task) => task.done).length
  let lotteryStatus = '今日未使用'
  if (lottery) {
    lotteryStatus =
      lottery.scratched || lottery.status === 'done'
        ? `今日已完成 · +${lottery.reward_energy || 0} 元气`
        : `进行中 · 任务 ${lotteryDone}/${lotteryTasks.length || 5}`
  }

  return (
    <>
      {/* 背景层：整屏铺开，必须在任何带动画的容器外面 */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${backgroundUrl('打卡.jpg')})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-gradient-to-b from-cream/70 via-cream/65 to-cream/80"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <div className="mx-auto w-full max-w-[960px]">
        <div className="relative">
          {/* 书封 / 纸叠层 */}
          <div
            aria-hidden
            className="absolute -inset-x-1.5 -inset-y-1.5 rounded-[34px] bg-gradient-to-br from-[#e8d0b5] via-[#f0dfc9] to-[#dcc0a2] shadow-[0_32px_62px_-36px_rgba(90,66,45,0.8),0_1px_0_rgba(255,255,255,0.65)_inset]"
          />

          <div className="journal-paper relative grid overflow-hidden rounded-[28px] shadow-[0_24px_50px_-34px_rgba(90,66,45,0.65),0_1px_0_rgba(255,255,255,0.85)_inset] ring-1 ring-white/70 md:grid-cols-[minmax(0,0.85fr)_18px_minmax(0,1.15fr)]">
            {/* 左页：明信片 */}
            <section className="relative flex flex-col px-5 pb-6 pt-6 sm:px-6 sm:pt-7 md:min-h-[640px]">
              <span
                aria-hidden
                className="pointer-events-none absolute -left-10 -top-12 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(255,214,165,0.45),rgba(255,244,228,0)_70%)]"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute -bottom-10 -right-8 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(196,228,214,0.35),rgba(245,250,247,0)_70%)]"
              />
              {/* 贴角纸胶带 */}
              <span
                aria-hidden
                className="absolute -left-2 top-7 h-6 w-20 -rotate-6 rounded-[2px] bg-[#f2cdb0]/55 shadow-[0_2px_4px_rgba(90,66,45,0.12)]"
              />

              <header className="relative">
                <p className="text-[10px] tracking-[0.28em] text-ink-soft/65">
                  EXPLORE JOURNAL
                </p>
                <div className="mt-1 flex items-end justify-between gap-2">
                  <h1 className="font-energy text-[26px] font-semibold leading-none tracking-wide text-[#5b4030]">
                    探索手帐
                  </h1>
                  <span className="pb-0.5 text-[11px] text-ink-soft/80">{todayLabel}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                  挑一张明信片，翻开今天的小玩法。
                </p>
              </header>

              <div className="relative mt-6 flex flex-1 flex-col justify-center gap-5">
                <Postcard
                  order={1}
                  title="九宫格"
                  subtitle="写下九件今天想做的小事，做成一张自己的完成卡。"
                  status={gridStatus}
                  toneKey="grid"
                  active={selected === 'grid'}
                  selected={Boolean(activeGrid || doneGrids > 0 || createdGrids > 0)}
                  onClick={() => setSelected('grid')}
                />
                <Postcard
                  order={2}
                  title="任意彩票"
                  subtitle="翻开一张未知的票，完成五个小任务，再刮开今天的幸运。"
                  status={lotteryStatus}
                  toneKey="lottery"
                  active={selected === 'lottery'}
                  selected={Boolean(lottery)}
                  onClick={() => setSelected('lottery')}
                />
              </div>

              <p className="relative mt-6 text-[10px] leading-relaxed text-ink-soft/65">
                ✦ 每天都可以来翻两页，慢慢攒下自己的小进步。
              </p>
            </section>

            {/* 中缝：桌面端竖向书脊阴影，窄屏隐藏 */}
            <div aria-hidden className="relative hidden md:block">
              <div className="absolute inset-y-0 -left-2 -right-2 bg-gradient-to-r from-transparent via-[#d4bea7]/55 to-transparent" />
              <div className="absolute inset-y-5 left-1/2 w-px -translate-x-1/2 bg-[#e2d1be]" />
              <div className="absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#c5ad95]/20 to-transparent" />
            </div>

            {/* 右页：玩法区 */}
            <section className="journal-paper relative min-h-[460px] border-t border-[#eadccc] px-4 pb-7 pt-5 sm:px-7 sm:pt-7 md:min-h-[640px] md:border-t-0">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-12 top-10 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(255,226,190,0.35),rgba(255,246,235,0)_70%)]"
              />
              <div className="relative">
                {error && (
                  <p className="mb-4 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">
                    {error}
                  </p>
                )}

                {loading ? (
                  <div className="flex min-h-[360px] items-center justify-center text-xs text-ink-soft">
                    正在翻开手帐…
                  </div>
                ) : (
                  <>
                    {!selected && (
                      <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 px-4 text-center">
                        <span className="grid h-16 w-16 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffe9cd,#ffd9ae)] text-2xl text-[#c97932] shadow-[0_12px_20px_-14px_rgba(200,130,60,0.7)]">
                          ✦
                        </span>
                        <p className="font-energy text-lg font-semibold tracking-wide text-[#5b4030]">
                          今天想翻哪一页？
                        </p>
                        <p className="max-w-[250px] text-xs leading-relaxed text-ink-soft">
                          从左侧选一张明信片，右页就会展开对应的小玩法。
                        </p>
                      </div>
                    )}

                    {!loading && user && (
                      <>
                        <div className={selected === 'grid' ? '' : 'hidden'}>
                          <ExploreGridPanel
                            grids={grids}
                            reload={reload}
                            notify={notify}
                          />
                        </div>
                        <div className={selected === 'lottery' ? '' : 'hidden'}>
                          <ExploreLotteryPanel
                            lottery={lottery}
                            reload={reload}
                            notify={notify}
                          />
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      <Toast text={flash} />
    </>
  )
}
