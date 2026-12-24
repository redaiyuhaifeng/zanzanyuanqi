import { useEffect, useRef, useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import ScratchSurface from './ScratchSurface'
import { useAuth } from '../context/AuthContext'
import {
  completeLotteryTask,
  createLottery,
  exploreErrorMessage,
  refreshLotteryTask,
  settleLottery,
} from '../lib/explore'
import { isGuardian } from '../lib/membership'
import {
  LOTTERY_BASE_REWARD,
  LOTTERY_LUCKY_NUMBERS,
  LOTTERY_REFRESH_COST,
  LOTTERY_REFRESH_LIMIT,
  SCRATCH_REVEAL_RATIO,
  countLuckyHits,
  drawReplacementTask,
  luckyMultiplier,
} from '../data/explore'

const SETTLE_SPARKS = [
  { left: '16%', top: '24%', dx: '-18px', dy: '-26px', delay: '0.15s' },
  { left: '84%', top: '20%', dx: '20px', dy: '-24px', delay: '0.2s' },
  { left: '11%', top: '62%', dx: '-22px', dy: '10px', delay: '0.25s' },
  { left: '89%', top: '58%', dx: '22px', dy: '8px', delay: '0.3s' },
  { left: '50%', top: '9%', dx: '0px', dy: '-24px', delay: '0.18s' },
]

function LuckyNumbers({ numbers = [], highlight = false, compact = false, celebrate = false }) {
  return (
    <div className={`grid grid-cols-5 ${compact ? 'gap-1' : 'gap-2 sm:gap-2.5'}`}>
      {numbers.map((value, index) => {
        const lucky = highlight && LOTTERY_LUCKY_NUMBERS.includes(Number(value))
        const wrapperSize = compact ? 'h-8 w-8' : 'h-10 w-10 sm:h-12 sm:w-12'
        const circleSize = compact
          ? 'h-7 w-7 text-[11px]'
          : 'h-8 w-8 text-xs sm:h-10 sm:w-10 sm:text-sm'
        return (
          <span key={index} className={`relative grid place-items-center ${wrapperSize}`}>
            {lucky && (
              <svg
                viewBox="0 0 48 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden
                className={`pointer-events-none absolute -inset-0.5 h-[calc(100%_+_4px)] w-[calc(100%_+_4px)] -rotate-6 text-berry ${
                  celebrate ? 'lucky-ring-draw' : ''
                }`}
              >
                <ellipse cx="24" cy="24" rx="21" ry="18.5" pathLength="1" />
                <path d="M10.5 18.5c4-7 12-10.5 20-9.5" pathLength="1" opacity="0.55" />
              </svg>
            )}
            <span
              className={`grid place-items-center rounded-full font-semibold tabular-nums ${circleSize} ${
                lucky
                  ? 'bg-berry/10 text-berry'
                  : 'bg-white/90 text-ink ring-1 ring-[#ead8c5]'
              } ${celebrate ? 'settle-pop' : ''}`}
              style={celebrate ? { animationDelay: `${0.05 + index * 0.05}s` } : undefined}
            >
              {value}
            </span>
          </span>
        )
      })}
    </div>
  )
}

export default function ExploreLotteryPanel({ lottery, reload, applyState, notify }) {
  const { user, profile, patchProfile } = useAuth()
  const guardian = isGuardian(profile)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [busyTask] = useState(null)
  const [refreshingTask, setRefreshingTask] = useState(null)
  const [confirmRefresh, setConfirmRefresh] = useState(null)
  const [optimistic, setOptimistic] = useState(null)
  const [celebrate, setCelebrate] = useState(false)
  const [displayReward, setDisplayReward] = useState(0)
  const settleRef = useRef(false)
  const lotteryRef = useRef(lottery)
  lotteryRef.current = lottery
  const queueRef = useRef(Promise.resolve())
  const pendingRef = useRef(0)

  const applyLottery = (next) => {
    lotteryRef.current = next
    applyState({ lottery: next })
  }

  const enqueue = (task) => {
    pendingRef.current += 1
    const run = queueRef.current.then(task, task)
    queueRef.current = run
      .then(
        () => {},
        () => {},
      )
      .finally(() => {
        pendingRef.current -= 1
      })
    return run
  }

  const tasks = Array.isArray(lottery?.tasks) ? lottery.tasks : []
  const doneCount = tasks.filter((task) => task.done).length
  const allDone = tasks.length > 0 && doneCount === tasks.length
  const dbSettled = Boolean(lottery && (lottery.scratched || lottery.status === 'done'))
  const settled = dbSettled || Boolean(optimistic)
  const refreshesUsed = Number(lottery?.refreshes_used) || 0
  const remainingRefresh = Math.max(0, LOTTERY_REFRESH_LIMIT - refreshesUsed)
  const luckyNumbers = Array.isArray(lottery?.lucky_numbers) ? lottery.lucky_numbers : []
  const hits = settled
    ? optimistic
      ? optimistic.hits
      : countLuckyHits(luckyNumbers)
    : 0
  const multiplier = settled
    ? optimistic
      ? optimistic.multiplier
      : lottery.reward_multiplier || luckyMultiplier(hits)
    : 1
  const rewardEnergy = settled
    ? optimistic
      ? optimistic.rewardEnergy
      : (lottery.reward_energy ?? LOTTERY_BASE_REWARD * multiplier)
    : 0
  const shownReward = celebrate ? displayReward : rewardEnergy

  // 数据库结算完成后，用真实结果替换本地乐观结果
  useEffect(() => {
    if (dbSettled && optimistic) setOptimistic(null)
  }, [dbSettled, optimistic])

  useEffect(() => {
    if (!celebrate) return undefined
    const timer = setTimeout(() => setCelebrate(false), 2600)
    return () => clearTimeout(timer)
  }, [celebrate])

  // 奖励数字滚动出现，让结算有明确反馈
  useEffect(() => {
    if (!celebrate) return undefined
    let frame = 0
    const duration = 700
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration))
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplayReward(Math.round(rewardEnergy * eased))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [celebrate, rewardEnergy])

  async function handleConfirmTicket() {
    if (!user || !selectedTicket || confirming) return
    setConfirming(true)
    try {
      const created = await createLottery(user.id, selectedTicket)
      applyLottery(created)
      setSelectedTicket(null)
      notify('彩票已翻开，完成 5 个小任务吧')
    } catch (err) {
      notify(exploreErrorMessage(err))
      reload().catch(() => {})
    } finally {
      setConfirming(false)
    }
  }

  function handleTask(taskId) {
    const current = lotteryRef.current
    if (!current || current.status !== 'active') return
    const currentTasks = Array.isArray(current.tasks) ? current.tasks : []
    const target = currentTasks.find((task) => task.id === taskId)
    if (!target || target.done) return

    const nextTasks = currentTasks.map((task) =>
      task.id === taskId ? { ...task, done: true } : task,
    )
    // 先打勾，再告诉后台
    applyLottery({ ...current, tasks: nextTasks })
    if (nextTasks.every((task) => task.done)) {
      notify('任务全部完成，可以刮开奖励区了')
    }

    enqueue(async () => {
      try {
        const updated = await completeLotteryTask(current.id, taskId)
        if (pendingRef.current <= 1) applyLottery(updated)
      } catch (err) {
        notify(exploreErrorMessage(err))
        reload().catch(() => {})
      }
    })
  }

  async function handleRefresh(task) {
    const current = lotteryRef.current
    if (!current || current.status !== 'active' || refreshingTask) return
    setRefreshingTask(task.id)
    try {
      const newTask = drawReplacementTask(current.tasks || [], task.id)
      const result = await refreshLotteryTask(current.id, task.id, newTask)
      applyLottery(result.lottery)
      if (typeof result.energy === 'number') {
        patchProfile(() => ({ energy: result.energy }))
      }
      notify('任务已刷新')
    } catch (err) {
      notify(exploreErrorMessage(err))
      reload().catch(() => {})
    } finally {
      setRefreshingTask(null)
    }
  }

  function handleRefreshClick(task) {
    const current = lotteryRef.current
    if (!current || current.status !== 'active' || !task || task.done) return
    if ((Number(current.refreshes_used) || 0) >= LOTTERY_REFRESH_LIMIT) {
      notify('今日刷新次数已用完')
      return
    }
    if (!guardian) {
      const energy = profile?.energy ?? 0
      if (energy < LOTTERY_REFRESH_COST) {
        notify(`元气不足，还差 ${LOTTERY_REFRESH_COST - energy} 元气`)
        return
      }
      setConfirmRefresh(task)
      return
    }
    handleRefresh(task)
  }

  async function handleRevealReward() {
    const current = lotteryRef.current
    if (!user || !current || settleRef.current) return
    settleRef.current = true
    // 幸运数字本地就能算，刮开后立刻切到结算结果，不等网络返回
    const previewHits = countLuckyHits(luckyNumbers)
    const previewMultiplier = luckyMultiplier(previewHits)
    const previewReward = LOTTERY_BASE_REWARD * previewMultiplier
    setDisplayReward(0)
    setOptimistic({
      hits: previewHits,
      multiplier: previewMultiplier,
      rewardEnergy: previewReward,
    })
    setCelebrate(true)
    patchProfile((prev) => ({ energy: (prev?.energy ?? 0) + previewReward }))
    try {
      // 刚勾完的任务可能还在后台落库，等它们写完再结算，避免被判定「任务未完成」
      await queueRef.current
      const result = await settleLottery(user.id, current.id)
      if (result.energyReward !== previewReward) {
        const delta = result.energyReward - previewReward
        patchProfile((prev) => ({ energy: Math.max(0, (prev?.energy ?? 0) + delta) }))
      }
      if (typeof result.energy === 'number') {
        patchProfile(() => ({ energy: result.energy }))
      }
      if (result.lottery) applyLottery(result.lottery)
      setOptimistic({
        hits: result.hits,
        multiplier: result.multiplier,
        rewardEnergy: result.energyReward,
      })
      notify(
        result.hits > 0
          ? `幸运 7 命中 ${result.hits} 个，元气 +${result.energyReward}`
          : `奖励已结算，元气 +${result.energyReward}`,
      )
    } catch (err) {
      settleRef.current = false
      setOptimistic(null)
      setCelebrate(false)
      patchProfile((prev) => ({ energy: Math.max(0, (prev?.energy ?? 0) - previewReward) }))
      notify(exploreErrorMessage(err))
      throw err
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[10px] tracking-[0.22em] text-ink-soft/65">POSTCARD · 02</p>
          <h2 className="font-energy mt-0.5 text-[24px] font-semibold tracking-wide text-[#5b4030]">
            任意彩票
          </h2>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-medium ${
            lottery
              ? 'bg-[#e6f5ee] text-[#3f8f76]'
              : 'bg-[#fbf3e6] text-ink-soft'
          }`}
        >
          {lottery ? (settled ? '今日已完成' : '今日已使用') : '今日未使用'}
        </span>
      </div>

      {!lottery ? (
        <>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-soft">
            三张票面相同，凭直觉选一张。确认后今天的 1 次机会立即使用，不能更换或放弃。
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-4">
            {[1, 2, 3].map((ticketNo) => {
              const selected = selectedTicket === ticketNo
              return (
                <button
                  key={ticketNo}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedTicket(ticketNo)}
                  className={`group relative flex aspect-[5/6] flex-col items-center justify-between overflow-hidden rounded-[16px] border p-2.5 text-center transition-all duration-200 sm:p-3 ${
                    selected
                      ? '-translate-y-1 border-sun/70 bg-gradient-to-br from-[#fff4e3] to-[#fffdf8] shadow-[0_16px_26px_-18px_rgba(200,130,60,0.7)] ring-2 ring-sun/25'
                      : 'border-[#e5d3bd] bg-gradient-to-br from-[#fffdfa] to-[#fbf3e6] shadow-[0_12px_22px_-18px_rgba(90,66,45,0.65)] hover:-translate-y-0.5 hover:border-sun/45'
                  }`}
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-1.5 rounded-[12px] border border-dashed border-[#decbb5]/70"
                  />
                  <span className="relative text-[8px] tracking-[0.18em] text-ink-soft/55 sm:text-[9px]">
                    LUCKY 7
                  </span>
                  <span
                    className={`relative grid h-11 w-11 place-items-center rounded-full border border-dashed font-energy text-lg font-semibold shadow-sm sm:h-14 sm:w-14 sm:text-2xl ${
                      selected
                        ? 'border-sun/70 bg-white text-sun'
                        : 'border-[#d9c6b0] bg-white/70 text-[#c4ae96]'
                    }`}
                  >
                    ?
                  </span>
                  <span className="font-energy relative text-[11px] font-semibold text-[#5b4030] sm:text-xs">
                    未知彩票
                  </span>
                  <span className="relative text-[8px] tracking-[0.16em] text-ink-soft/50 sm:text-[9px]">
                    NO.0{ticketNo}
                  </span>
                  {selected && (
                    <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-sun text-[11px] text-white shadow-sm">
                      ✓
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex items-center justify-end gap-3">
            {selectedTicket && (
              <span className="text-[11px] text-ink-soft">已选 NO.0{selectedTicket}</span>
            )}
            <button
              type="button"
              disabled={!selectedTicket || confirming}
              onClick={handleConfirmTicket}
              className="rounded-full bg-sun px-5 py-2 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03] disabled:opacity-40"
            >
              {confirming ? '正在翻开…' : '确认'}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="relative mt-3 overflow-hidden rounded-[22px] border border-[#e8d5bd] bg-gradient-to-br from-[#fffdf8] via-[#fffaf1] to-[#fff6e8] p-4 shadow-[0_18px_34px_-26px_rgba(90,66,45,0.8)]">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[radial-gradient(circle,rgba(255,214,165,0.5),rgba(255,238,215,0)_68%)]"
            />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-[0.2em] text-ink-soft/60">
                  LUCKY 7 · 元气彩票
                </p>
                <h3 className="font-energy mt-1 text-lg font-semibold text-[#5b4030]">
                  今日的五个小任务
                </h3>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-ink-soft/60">NO.</p>
                <p className="font-energy text-lg font-semibold tabular-nums text-[#a3611c]">
                  0{lottery.ticket_no}
                </p>
              </div>
            </div>

            <div className="my-3 border-t border-dashed border-[#e3d1bb]" />

            <div className="relative flex items-center justify-between text-[11px] text-ink-soft">
              <span className="tabular-nums">
                任务进度 {doneCount}/{tasks.length}
              </span>
              <span className="tabular-nums">
                {settled ? '今日已结束' : `剩余刷新 ${remainingRefresh}/${LOTTERY_REFRESH_LIMIT}`}
              </span>
            </div>
            <div className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#f0e4d5]">
              <div
                className="h-full rounded-full bg-mint transition-[width] duration-500"
                style={{ width: `${tasks.length ? (doneCount / tasks.length) * 100 : 0}%` }}
              />
            </div>

            <ul className="relative mt-3 space-y-1">
              {tasks.map((task) => (
                <li key={task.id} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={task.done || busyTask !== null || lottery.status !== 'active'}
                    onClick={() => handleTask(task.id)}
                    className={`flex min-w-0 flex-1 items-start gap-2.5 rounded-[13px] px-2 py-2 text-left transition ${
                      task.done
                        ? 'cursor-default bg-[#f1faf5]'
                        : 'hover:bg-white/85 disabled:opacity-60'
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[11px] transition ${
                        task.done
                          ? 'border-mint bg-mint text-white'
                          : busyTask === task.id
                            ? 'border-sun bg-sun-soft text-sun'
                            : 'border-[#d8c6b1] bg-white text-transparent'
                      }`}
                    >
                      {busyTask === task.id ? '…' : '✓'}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-[13px] leading-relaxed ${
                          task.done
                            ? 'text-ink-soft line-through decoration-[#d8c6b1]'
                            : 'text-ink'
                        }`}
                      >
                        {task.text}
                      </span>
                      <span className="mt-1 inline-block rounded-full bg-cream px-2 py-0.5 text-[10px] text-ink-soft">
                        {task.domain}
                      </span>
                    </span>
                  </button>
                  {lottery.status === 'active' && !task.done ? (
                    <button
                      type="button"
                      onClick={() => handleRefreshClick(task)}
                      disabled={
                        remainingRefresh <= 0 || refreshingTask !== null || busyTask !== null
                      }
                      className="w-[88px] shrink-0 rounded-full border border-[#e3d1bb] bg-white/80 px-2 py-1.5 text-center text-[10px] font-medium text-[#a3611c] transition hover:border-sun/60 hover:bg-sun-soft/40 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {refreshingTask === task.id
                        ? '刷新中…'
                        : guardian
                          ? '刷新 · 免费'
                          : `刷新 · ${LOTTERY_REFRESH_COST} 元气`}
                    </button>
                  ) : (
                    <span aria-hidden className="w-[88px] shrink-0" />
                  )}
                </li>
              ))}
            </ul>
          </div>

          {settled ? (
            <div
              className={`relative mt-3 overflow-hidden rounded-[22px] border border-[#efd6b3] bg-gradient-to-br from-[#fff7e8] to-[#fffdf8] p-4 shadow-[0_16px_30px_-26px_rgba(90,66,45,0.7)] ${
                celebrate ? 'settle-celebrate' : ''
              }`}
            >
              {celebrate && (
                <div aria-hidden className="pointer-events-none absolute inset-0">
                  {SETTLE_SPARKS.map((spark, index) => (
                    <span
                      key={index}
                      className="settle-spark absolute text-[13px] text-[#f2a33f]"
                      style={{
                        left: spark.left,
                        top: spark.top,
                        '--dx': spark.dx,
                        '--dy': spark.dy,
                        '--delay': spark.delay,
                      }}
                    >
                      ✦
                    </span>
                  ))}
                </div>
              )}

              <div className="relative flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#7a5a3a]">奖励区 · 幸运 7</p>
                <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] text-ink-soft ring-1 ring-[#edd9bd]">
                  已结算
                </span>
              </div>

              <div className="relative mt-3 rounded-[16px] bg-white/70 px-3 py-3 ring-1 ring-[#f0e0ca]">
                <LuckyNumbers numbers={luckyNumbers} highlight celebrate={celebrate} />
              </div>

              <div className="relative mt-3 flex flex-wrap items-end justify-between gap-2 border-t border-dashed border-[#e8d4b8] pt-3">
                <p className="text-xs leading-relaxed text-ink-soft">
                  {hits > 0 ? (
                    <>
                      命中 <span className="font-semibold text-berry">{hits}</span> 个 7 / 17 ·
                      奖励 ×{multiplier}
                    </>
                  ) : (
                    '本次未命中 7 或 17 · 奖励 ×1'
                  )}
                </p>
                <p
                  className={`font-energy text-2xl font-semibold leading-none text-[#d97720] ${
                    celebrate ? 'settle-pop' : ''
                  }`}
                >
                  +{shownReward}
                  <span className="ml-1 text-xs font-normal text-ink-soft">元气</span>
                </p>
              </div>
              <p className="relative mt-2 text-[11px] leading-relaxed text-ink-soft/85">
                基础奖励 {LOTTERY_BASE_REWARD} 元气，每出现一个 7 或 17 翻一倍。今日彩票机会已使用，明天再来。
              </p>
            </div>
          ) : allDone && lottery.status === 'active' ? (
            <div className="mt-3 rounded-[22px] border border-[#efd6b3] bg-gradient-to-br from-[#fff7e8] to-[#fffdf8] p-3 shadow-[0_16px_30px_-26px_rgba(90,66,45,0.7)] sm:p-4">
              <div className="flex items-center justify-between gap-2 px-1 pb-2">
                <p className="text-xs font-medium text-[#7a5a3a]">奖励区 · 幸运 7</p>
                <p className="text-[10px] text-ink-soft">按住鼠标或手指擦拭刮开</p>
              </div>

              <div className="relative h-[154px] overflow-hidden rounded-[16px] bg-[#fffaf0] ring-1 ring-[#e8d4b8] sm:h-[168px]">
                <ScratchSurface
                  onReveal={handleRevealReward}
                  threshold={SCRATCH_REVEAL_RATIO}
                  variant="gold"
                  hint="按住刮开奖励区"
                  brushRadius={18}
                  className="absolute inset-0"
                >
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-2">
                    <LuckyNumbers
                      numbers={lottery.lucky_numbers || []}
                      compact
                    />
                    <p className="text-[10px] text-ink-soft">
                      每出现一个 7 或 17，奖励翻一倍
                    </p>
                  </div>
                </ScratchSurface>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-center gap-2 rounded-[18px] border border-dashed border-[#e3d1bb] bg-[#fffaf2]/80 px-4 py-4 text-center text-xs text-ink-soft">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 shrink-0 opacity-70"
                aria-hidden
              >
                <rect x="5" y="11" width="14" height="9" rx="2" />
                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
              </svg>
              完成全部 5 个小任务后，可刮开奖励区
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmRefresh)}
        title="刷新这条任务？"
        body={`消耗 ${LOTTERY_REFRESH_COST} 元气换一条新任务。`}
        confirmLabel="刷新"
        cancelLabel="再想想"
        onConfirm={() => {
          const pending = confirmRefresh
          setConfirmRefresh(null)
          if (pending) handleRefresh(pending)
        }}
        onClose={() => setConfirmRefresh(null)}
      />
    </div>
  )
}
