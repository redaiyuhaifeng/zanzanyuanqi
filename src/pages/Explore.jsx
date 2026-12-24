import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import ExploreGridPanel from '../components/ExploreGridPanel'
import ExploreLotteryPanel from '../components/ExploreLotteryPanel'
import Toast from '../components/Toast'
import { INNER_BACKGROUND_URL } from '../lib/assets'
import { exploreErrorMessage, loadExploreState } from '../lib/explore'
import { exploreCacheKey, peekCache, refreshCache, setCache } from '../lib/cache'
import { toKey } from '../lib/checkin'
import { gridDailyLimitOf } from '../lib/membership'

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
        className="h-[21px] w-[21px]"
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
      className="h-[21px] w-[21px]"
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
  const tilt = order === 1 ? '-rotate-[1.5deg]' : 'rotate-[1.1deg]'

  return (
    <div className={`${tilt} transition-transform duration-200`}>
      <button
        type="button"
        data-preview-allow
        onClick={onClick}
        aria-pressed={active}
        className={`group relative w-full overflow-hidden rounded-[18px] border bg-gradient-to-br from-[#fffefb] to-[#fff9f0] p-5 text-left shadow-[0_18px_30px_-22px_rgba(90,66,45,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_22px_34px_-22px_rgba(90,66,45,0.85)] ${
          active ? 'border-sun/70 ring-2 ring-sun/25' : 'border-[#eadbc9]'
        }`}
      >
        <span
          aria-hidden
          className={`pointer-events-none absolute -right-7 -top-9 h-32 w-32 rounded-full ${tone.blotch}`}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-[5px] rounded-[13px] border border-dashed border-[#eadbc9]/60"
        />

        {/* 邮戳与盖销波纹 */}
        <svg
          aria-hidden
          viewBox="0 0 88 56"
          className="pointer-events-none absolute right-9 top-2.5 h-[52px] w-[82px] -rotate-6 text-[#b99d84]/40"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
        >
          <circle cx="27" cy="28" r="17" strokeWidth="1.4" />
          <circle cx="27" cy="28" r="12.5" strokeWidth="0.8" strokeDasharray="2 2.4" />
          <path d="M10 16c4-6.5 11-10 19-10.5" strokeWidth="1.1" />
          <path
            d="M47 20c10 3 18 3 28 0M49 28c10 3 17 3 25 0M47 36c10 3 18 3 28 0"
            strokeWidth="1.3"
            opacity="0.75"
          />
        </svg>

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] tracking-[0.22em] text-ink-soft/55">
              POSTCARD · 0{order}
            </p>
            <p className="font-energy mt-1.5 text-[24px] font-semibold leading-tight tracking-wide text-[#5b4030]">
              {title}
            </p>
          </div>

          <span
            className={`relative grid h-12 w-10 shrink-0 rotate-3 place-items-center rounded-[3px] border border-dashed shadow-[0_3px_6px_rgba(90,66,45,0.12)] ${tone.stamp}`}
          >
            <PostcardIcon type={toneKey} />
          </span>
        </div>

        <p className="relative mt-2 max-w-[86%] text-[13px] leading-relaxed text-ink-soft">
          {subtitle}
        </p>

        <div className="relative mt-5 flex items-center justify-between gap-2">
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

function pickSelected(state) {
  if (!state) return null
  if (Array.isArray(state.grids) && state.grids.some((grid) => grid.status === 'active')) {
    return 'grid'
  }
  if (state.lottery && state.lottery.status === 'active') return 'lottery'
  return null
}

export default function Explore() {
  const { user, profile } = useAuth()
  const gridLimit = gridDailyLimitOf(profile)
  const todayKey = toKey(new Date())
  const cacheKey = exploreCacheKey(todayKey)
  const cachedState = peekCache(cacheKey)
  const [grids, setGrids] = useState(() => cachedState?.grids ?? [])
  const [lottery, setLottery] = useState(() => cachedState?.lottery ?? null)
  const [loading, setLoading] = useState(() => cachedState === undefined)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [selected, setSelected] = useState(() => pickSelected(cachedState))
  const hadStateRef = useRef(cachedState !== undefined)
  const touchedRef = useRef(false)
  const stateRef = useRef({
    grids: cachedState?.grids ?? [],
    lottery: cachedState?.lottery ?? null,
  })
  const localMutationRef = useRef(0)

  const notify = useCallback((text) => setFlash(text), [])

  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 2600)
    return () => clearTimeout(timer)
  }, [flash])

  const reload = useCallback(async () => {
    const mutationToken = localMutationRef.current
    const state = await refreshCache(cacheKey, loadExploreState)
    const next = { grids: state.grids ?? [], lottery: state.lottery ?? null }
    // 刷新期间本地刚刮开 / 打勾，忽略这次旧结果
    if (localMutationRef.current !== mutationToken) return state
    stateRef.current = next
    setGrids(next.grids)
    setLottery(next.lottery)
    return state
  }, [cacheKey])

  // 局部乐观更新：改完立刻刷新界面并写回缓存，不等整份状态重新拉取
  const applyState = useCallback(
    (patch) => {
      const prev = stateRef.current
      const nextPatch = typeof patch === 'function' ? patch(prev) : patch
      const next = {
        grids: nextPatch.grids !== undefined ? nextPatch.grids : prev.grids,
        lottery: nextPatch.lottery !== undefined ? nextPatch.lottery : prev.lottery,
      }
      localMutationRef.current += 1
      stateRef.current = next
      setGrids(next.grids)
      setLottery(next.lottery)
      setCache(cacheKey, { today: todayKey, grids: next.grids, lottery: next.lottery })
    },
    [cacheKey, todayKey],
  )

  useEffect(() => {
    let cancelled = false
    reload()
      .then((state) => {
        if (cancelled) return
        if (!touchedRef.current) setSelected(pickSelected(state))
      })
      .catch((err) => {
        if (!cancelled && !hadStateRef.current) setError(exploreErrorMessage(err))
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

  let gridStatus = `今日 ${createdGrids}/${gridLimit} · 可开始`
  if (activeGrid) {
    gridStatus = `进行中 · ${activeGrid.mode === 'scratch' ? '刮刮乐' : '普通'} · 今日 ${createdGrids}/${gridLimit}`
  } else if (createdGrids >= gridLimit) {
    gridStatus = `今日已完成 ${doneGrids} 张 · 次数已用完`
  } else if (doneGrids > 0) {
    gridStatus = `已完成 ${doneGrids} 张 · 今日 ${createdGrids}/${gridLimit}`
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
          backgroundImage: `url(${INNER_BACKGROUND_URL})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-gradient-to-b from-cream/70 via-cream/65 to-cream/80"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <div className="mx-auto w-full max-w-[1140px]">
        <div className="relative">
          {/* 书封 */}
          <div
            aria-hidden
            className="absolute -inset-x-1.5 -inset-y-1.5 rounded-[36px] bg-gradient-to-br from-[#e5ccb0] via-[#efdcc5] to-[#d8bb9c] shadow-[0_38px_70px_-36px_rgba(90,66,45,0.85),0_1px_0_rgba(255,255,255,0.7)_inset]"
          />
          {/* 纸页叠层 */}
          <div
            aria-hidden
            className="absolute inset-x-4 -bottom-2.5 h-12 rounded-b-[28px] bg-[#e6d3bd] shadow-[0_14px_22px_-14px_rgba(90,66,45,0.55)]"
          />
          <div
            aria-hidden
            className="absolute inset-x-2.5 -bottom-1.5 h-12 rounded-b-[28px] bg-[#f6ebdd]"
          />

          <div className="journal-paper relative grid overflow-hidden rounded-[28px] shadow-[0_26px_52px_-36px_rgba(90,66,45,0.7),0_1px_0_rgba(255,255,255,0.85)_inset] ring-1 ring-white/70 md:grid-cols-[minmax(0,0.85fr)_20px_minmax(0,1.15fr)]">
            {/* 左页：明信片 */}
            <section className="relative flex flex-col px-5 pb-7 pt-7 sm:px-7 sm:pt-8 md:min-h-[880px] md:shadow-[inset_-16px_0_24px_-22px_rgba(120,90,60,0.6)]">
              <span
                aria-hidden
                className="pointer-events-none absolute -left-10 -top-12 h-52 w-52 rounded-full bg-[radial-gradient(circle,rgba(255,214,165,0.45),rgba(255,244,228,0)_70%)]"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute -bottom-10 -right-8 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(196,228,214,0.35),rgba(245,250,247,0)_70%)]"
              />
              {/* 贴角纸胶带 */}
              <span
                aria-hidden
                className="absolute -left-2 top-9 h-6 w-24 -rotate-6 rounded-[2px] bg-[#f2cdb0]/55 shadow-[0_2px_4px_rgba(90,66,45,0.12)]"
              />

              <header className="relative">
                <p className="text-[10px] tracking-[0.3em] text-ink-soft/60">
                  EXPLORE JOURNAL
                </p>
                <div className="mt-1.5 flex items-end justify-between gap-2">
                  <h1 className="font-energy text-[30px] font-semibold leading-none tracking-wide text-[#5b4030]">
                    探索手帐
                  </h1>
                  <span className="pb-0.5 text-[11px] text-ink-soft/75">{todayLabel}</span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-ink-soft">
                  挑一张明信片，翻开今天的小玩法。
                </p>
              </header>

              <div className="relative mt-8 flex flex-1 flex-col justify-center gap-7">
                <Postcard
                  order={1}
                  title="九宫格"
                  subtitle="写下九件今天想做的小事，做成一张自己的完成卡。"
                  status={gridStatus}
                  toneKey="grid"
                  active={selected === 'grid'}
                  selected={Boolean(activeGrid || doneGrids > 0 || createdGrids > 0)}
                  onClick={() => {
                    touchedRef.current = true
                    setSelected('grid')
                  }}
                />
                <Postcard
                  order={2}
                  title="任意彩票"
                  subtitle="翻开一张未知的票，完成五个小任务，再刮开今天的幸运。"
                  status={lotteryStatus}
                  toneKey="lottery"
                  active={selected === 'lottery'}
                  selected={Boolean(lottery)}
                  onClick={() => {
                    touchedRef.current = true
                    setSelected('lottery')
                  }}
                />
              </div>

              <span
                aria-hidden
                className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[9px] tracking-[0.35em] text-ink-soft/40"
              >
                01
              </span>
            </section>

            {/* 中缝：桌面端竖向书脊阴影与缝线，窄屏隐藏 */}
            <div aria-hidden className="relative hidden md:block">
              <div className="absolute inset-y-0 -left-3 -right-3 bg-gradient-to-r from-transparent via-[#cfb79f]/60 to-transparent" />
              <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-gradient-to-b from-[#e7d6c3] via-[#c9b199] to-[#e7d6c3] opacity-70" />
              <div className="absolute inset-y-7 left-1/2 -translate-x-1/2 border-l border-dashed border-[#b8997d]/45" />
            </div>

            {/* 右页：玩法区。三层内容叠放同一格并保留占位，切换明信片时不改变手账本高度 */}
            <section className="journal-paper relative flex min-h-[640px] flex-col border-t border-[#eadccc] px-4 pb-8 pt-6 sm:px-7 sm:pt-8 md:min-h-[880px] md:border-t-0 md:shadow-[inset_16px_0_24px_-22px_rgba(120,90,60,0.6)] lg:px-8">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-12 top-10 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(255,226,190,0.35),rgba(255,246,235,0)_70%)]"
              />

              <div className="relative flex flex-1 flex-col">
                {error && (
                  <p className="mb-4 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">
                    {error}
                  </p>
                )}

                {loading ? (
                  <div className="flex flex-1 items-center justify-center text-xs text-ink-soft">
                    正在翻开手帐…
                  </div>
                ) : (
                  <div className="grid flex-1">
                    <div
                      aria-hidden={selected !== null}
                      className={`col-start-1 row-start-1 ${
                        selected === null ? '' : 'pointer-events-none opacity-0'
                      }`}
                    >
                      <div className="flex min-h-[420px] flex-col items-center justify-center gap-3 px-4 text-center">
                        <span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffe9cd,#ffd9ae)] text-2xl text-[#c97932] shadow-[0_14px_22px_-14px_rgba(200,130,60,0.75)] ring-1 ring-white/60">
                          ✦
                        </span>
                        <p className="font-energy text-xl font-semibold tracking-wide text-[#5b4030]">
                          今天想翻哪一页？
                        </p>
                        <p className="max-w-[260px] text-xs leading-relaxed text-ink-soft">
                          从左侧选一张明信片，右页就会展开对应的小玩法。
                        </p>
                      </div>
                    </div>

                    {user && (
                      <>
                        <div
                          aria-hidden={selected !== 'grid'}
                          inert={selected !== 'grid'}
                          className={`col-start-1 row-start-1 ${
                            selected === 'grid' ? '' : 'pointer-events-none opacity-0'
                          }`}
                        >
                          <ExploreGridPanel
                            grids={grids}
                            limit={gridLimit}
                            reload={reload}
                            applyState={applyState}
                            notify={notify}
                          />
                        </div>
                        <div
                          aria-hidden={selected !== 'lottery'}
                          inert={selected !== 'lottery'}
                          className={`col-start-1 row-start-1 ${
                            selected === 'lottery' ? '' : 'pointer-events-none opacity-0'
                          }`}
                        >
                          <ExploreLotteryPanel
                            lottery={lottery}
                            reload={reload}
                            applyState={applyState}
                            notify={notify}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <span
                aria-hidden
                className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[9px] tracking-[0.35em] text-ink-soft/40"
              >
                02
              </span>
            </section>
          </div>

          {/* 书签带 */}
          <div
            aria-hidden
            className="absolute left-1/2 top-full z-10 hidden h-11 w-4 -translate-x-1/2 -translate-y-2 bg-gradient-to-b from-[#d98a72] to-[#c26f59] shadow-[0_5px_6px_-4px_rgba(90,66,45,0.45)] md:block"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)' }}
          />
        </div>
      </div>

      <Toast text={flash} />
    </>
  )
}
