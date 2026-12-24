import { useCallback, useEffect, useRef, useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import ScratchSurface from './ScratchSurface'
import { useAuth } from '../context/AuthContext'
import {
  abandonGrid,
  checkGridCell,
  createGrid,
  exploreErrorMessage,
  revealGridCell,
} from '../lib/explore'
import {
  GRID_CELL_MAX,
  GRID_CELLS,
  GRID_DAILY_LIMIT,
  GRID_REWARD,
  GRID_SCRATCH_OPEN_LIMIT,
  SCRATCH_REVEAL_RATIO,
} from '../data/explore'

function GridConfirmDialog({ open, scratchMode, onToggle, busy, onClose, onConfirm }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, onClose])

  // 锁滚动，并把滚动条宽度写进 --lock-gutter，页面背景层不会跟着缩放
  useEffect(() => {
    if (!open) return undefined

    const gap = window.innerWidth - document.documentElement.clientWidth
    const previousOverflow = document.body.style.overflow
    const previousPadding = document.body.style.paddingRight
    const previousGutter = document.documentElement.style.getPropertyValue('--lock-gutter')

    document.body.style.overflow = 'hidden'
    if (gap > 0) {
      document.body.style.paddingRight = `${gap}px`
      document.documentElement.style.setProperty('--lock-gutter', `${gap}px`)
    }

    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPadding
      document.documentElement.style.setProperty('--lock-gutter', previousGutter)
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[75] grid place-items-center overflow-hidden p-4">
      <div
        onClick={() => {
          if (!busy) onClose()
        }}
        aria-hidden
        className="absolute inset-0 bg-[#3a2e28]/45 backdrop-blur-[2px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="确认这张九宫格"
        className="relative w-[min(92vw,410px)] animate-pop rounded-[26px] border border-white/70 bg-[#fffdf7] p-6 shadow-[0_28px_54px_-30px_rgba(58,46,40,0.6),0_2px_0_#f0e3d6]"
      >
        <h2 className="text-[17px] font-semibold">确认这张九宫格？</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
          确认后九格内容就会固定下来，不能再修改。
        </p>

        <div className="mt-4 flex items-start justify-between gap-4 rounded-[16px] bg-[#fbf3e6] px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-sm font-medium">升级为刮刮乐</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              系统会随机打乱九格内容并覆上刮刮膜；同时最多刮开两格，打勾后才能继续刮开下一格。
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={scratchMode}
            aria-label="升级为刮刮乐"
            onClick={() => onToggle(!scratchMode)}
            className={`relative mt-1 h-8 w-14 shrink-0 rounded-full transition ${
              scratchMode ? 'bg-sun' : 'bg-line'
            }`}
          >
            <span
              className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
                scratchMode ? 'left-7' : 'left-1'
              }`}
            />
          </button>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="flex-1 rounded-2xl border border-line py-2.5 text-sm text-ink-soft transition hover:bg-cream disabled:opacity-50"
          >
            再想想
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="flex-1 rounded-2xl bg-sun py-2.5 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03] disabled:opacity-50"
          >
            {busy ? '正在开始…' : '确认开始'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function ExploreGridPanel({ grids, limit = GRID_DAILY_LIMIT, reload, applyState, notify }) {
  const { user, patchProfile } = useAuth()
  const [draft, setDraft] = useState(() => Array(GRID_CELLS).fill(''))
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [scratchMode, setScratchMode] = useState(false)
  const [creating, setCreating] = useState(false)
  const [busyCell] = useState(null)
  const [abandonTarget, setAbandonTarget] = useState(null)
  const [abandoning, setAbandoning] = useState(false)
  const [justFinished, setJustFinished] = useState(null)

  const gridsRef = useRef(grids)
  gridsRef.current = grids
  const queueRef = useRef(Promise.resolve())
  const pendingRef = useRef(0)

  const applyGrids = useCallback(
    (updater) => {
      const current = gridsRef.current
      const next = typeof updater === 'function' ? updater(current) : updater
      gridsRef.current = next
      applyState({ grids: next })
    },
    [applyState],
  )

  // 发奖 / 打勾等写库按顺序执行，界面已经先动起来
  const enqueue = useCallback((task) => {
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
  }, [])

  const activeGrid = grids.find((grid) => grid.status === 'active') || null
  const doneGrids = grids.filter((grid) => grid.status === 'done')
  const remaining = Math.max(0, limit - grids.length)
  const displayGrid =
    activeGrid ||
    justFinished ||
    (remaining === 0 && doneGrids.length > 0 ? doneGrids[doneGrids.length - 1] : null)
  const isActive = Boolean(activeGrid && displayGrid && activeGrid.id === displayGrid.id)
  const displayCells = displayGrid
    ? Array.isArray(displayGrid.display_cells)
      ? displayGrid.display_cells
      : displayGrid.cells
    : []
  const doneList = displayGrid && Array.isArray(displayGrid.done) ? displayGrid.done : []
  const revealedList =
    displayGrid && Array.isArray(displayGrid.revealed) ? displayGrid.revealed : []
  const openCount = revealedList.filter((index) => !doneList.includes(index)).length
  const isScratch = displayGrid?.mode === 'scratch'

  function updateDraft(index, value) {
    setDraft((prev) => prev.map((cell, i) => (i === index ? value : cell)))
  }

  function handleOpenConfirm() {
    const cleaned = draft.map((cell) => cell.trim())
    if (cleaned.some((cell) => !cell)) {
      notify('请先把九格都填满再确定')
      return
    }
    if (cleaned.some((cell) => cell.length > GRID_CELL_MAX)) {
      notify(`每格最多 ${GRID_CELL_MAX} 个字`)
      return
    }
    if (new Set(cleaned).size !== cleaned.length) {
      notify('九格内容不能相同')
      return
    }
    setScratchMode(false)
    setConfirmOpen(true)
  }

  async function handleCreate() {
    if (!user || creating) return
    setCreating(true)
    try {
      const cleaned = draft.map((cell) => cell.trim())
      const created = await createGrid(user.id, cleaned, scratchMode)
      applyGrids((prev) => [...prev, created])
      setConfirmOpen(false)
      setJustFinished(null)
      setDraft(Array(GRID_CELLS).fill(''))
      notify(scratchMode ? '刮刮乐九宫格已生成，开始刮开吧' : '九宫格已生成，加油完成吧')
    } catch (err) {
      notify(exploreErrorMessage(err))
    } finally {
      setCreating(false)
    }
  }

  function replaceGrid(target) {
    applyGrids((prev) => prev.map((grid) => (grid.id === target.id ? target : grid)))
  }

  function handleCheck(index) {
    if (!user || !displayGrid) return
    const active = gridsRef.current.find((grid) => grid.id === displayGrid.id)
    if (!active || active.status !== 'active') return

    const revealed = Array.isArray(active.revealed) ? active.revealed : []
    const done = Array.isArray(active.done) ? active.done : []
    const isScratchNow = active.mode === 'scratch'
    if (isScratchNow) {
      if (!revealed.includes(index) || done.includes(index)) return
    }

    let nextDone
    if (isScratchNow) {
      nextDone = [...done, index].sort((a, b) => a - b)
    } else if (done.includes(index)) {
      nextDone = done.filter((item) => item !== index)
    } else {
      nextDone = [...done, index].sort((a, b) => a - b)
    }

    const finishing = nextDone.length === GRID_CELLS
    const reward = active.reward || GRID_REWARD
    const optimistic = finishing
      ? {
          ...active,
          done: nextDone,
          status: 'done',
          completed_at: new Date().toISOString(),
          rewarded: true,
        }
      : { ...active, done: nextDone }

    replaceGrid(optimistic)
    if (finishing) {
      setJustFinished(optimistic)
      patchProfile((prev) => ({ energy: (prev?.energy ?? 0) + reward }))
      notify(`九宫格全部完成，元气 +${reward}`)
    }

    enqueue(async () => {
      try {
        const result = await checkGridCell(user.id, active.id, index)
        if (result.energyReward > 0) {
          setJustFinished(result.grid)
          if (pendingRef.current <= 1) replaceGrid(result.grid)
        } else if (finishing) {
          patchProfile((prev) => ({ energy: Math.max(0, (prev?.energy ?? 0) - reward) }))
          setJustFinished(result.grid)
          if (pendingRef.current <= 1) replaceGrid(result.grid)
        } else if (pendingRef.current <= 1) {
          replaceGrid(result.grid)
        }
      } catch (err) {
        notify(exploreErrorMessage(err))
        if (finishing) {
          patchProfile((prev) => ({ energy: Math.max(0, (prev?.energy ?? 0) - reward) }))
          setJustFinished(null)
        }
        reload().catch(() => {})
      }
    })
  }

  function handleReveal(index) {
    const active = gridsRef.current.find((grid) => grid.id === displayGrid?.id)
    if (!active || active.status !== 'active') return Promise.resolve()
    const revealed = Array.isArray(active.revealed) ? active.revealed : []
    if (revealed.includes(index)) return Promise.resolve()
    const optimistic = {
      ...active,
      revealed: [...revealed, index].sort((a, b) => a - b),
    }

    // 先把内容露出来，不等网络
    replaceGrid(optimistic)

    return enqueue(async () => {
      try {
        const updated = await revealGridCell(active.id, index)
        if (pendingRef.current <= 1) replaceGrid(updated)
      } catch (err) {
        notify(exploreErrorMessage(err))
        reload().catch(() => {})
        throw err
      }
    })
  }

  async function handleAbandon() {
    if (!abandonTarget || abandoning) return
    setAbandoning(true)
    try {
      const updated = await abandonGrid(abandonTarget.id)
      replaceGrid(updated)
      setAbandonTarget(null)
      setJustFinished(null)
      notify('已放弃这张九宫格，今日次数仍已占用')
    } catch (err) {
      notify(exploreErrorMessage(err))
    } finally {
      setAbandoning(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[10px] tracking-[0.22em] text-ink-soft/65">POSTCARD · 01</p>
          <h2 className="font-energy mt-0.5 text-[24px] font-semibold tracking-wide text-[#5b4030]">
            九宫格
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-sun-soft/70 px-3 py-1 text-[11px] font-medium tabular-nums text-[#a3611c]">
            今日 {grids.length}/{limit}
          </span>
          {isActive && (
            <button
              type="button"
              onClick={() => setAbandonTarget(activeGrid)}
              className="rounded-full border border-line px-3 py-1 text-[11px] text-ink-soft transition hover:bg-cream hover:text-berry"
            >
              放弃这张
            </button>
          )}
        </div>
      </div>

      {!displayGrid ? (
        remaining > 0 ? (
          <>
            <p className="mt-3 text-[13px] leading-relaxed text-ink-soft">
              在九格里写下今天想完成的九件小事，填满后点确定。每格最多 {GRID_CELL_MAX} 字，九格内容不能相同。
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              {draft.map((value, index) => (
                <label
                  key={index}
                  className="relative aspect-square rounded-[15px] border border-[#ead8c5] bg-[#fffdf9] p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] transition-colors focus-within:border-sun focus-within:bg-white"
                >
                  <textarea
                    value={value}
                    maxLength={GRID_CELL_MAX}
                    onChange={(event) => updateDraft(index, event.target.value)}
                    placeholder={`第 ${index + 1} 格`}
                    aria-label={`九宫格第 ${index + 1} 格`}
                    className="h-full w-full resize-none bg-transparent px-0.5 pb-3 pt-1 text-center text-xs leading-[1.4] text-ink outline-none placeholder:text-ink-soft/40 sm:text-[13px]"
                  />
                  <span className="pointer-events-none absolute bottom-1 right-1.5 text-[9px] tabular-nums text-ink-soft/40">
                    {value.length}/{GRID_CELL_MAX}
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={draft.every((cell) => !cell)}
                onClick={() => setDraft(Array(GRID_CELLS).fill(''))}
                className="rounded-full border border-line px-4 py-2 text-sm text-ink-soft transition hover:bg-cream disabled:opacity-40"
              >
                清空
              </button>
              <button
                type="button"
                onClick={handleOpenConfirm}
                className="rounded-full bg-sun px-5 py-2 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03]"
              >
                确定
              </button>
            </div>
          </>
        ) : (
          <div className="mt-5 flex flex-col items-center gap-2 rounded-[20px] border border-dashed border-line bg-cream/50 px-4 py-9 text-center">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-sun-soft text-lg">
              🗂
            </span>
            <p className="text-xs leading-relaxed text-ink-soft">
              今日九宫格次数已用完，明天再来吧。
            </p>
          </div>
        )
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                isScratch ? 'bg-[#f0e6f7] text-[#7b5b9a]' : 'bg-sun-soft/70 text-[#a3611c]'
              }`}
            >
              {isScratch ? '刮刮乐玩法' : '普通九宫格'}
            </span>
            {displayGrid.status === 'done' && (
              <span className="rounded-full bg-[#e6f5ee] px-2.5 py-1 text-[11px] font-medium text-[#3f8f76]">
                已完成
              </span>
            )}
          </div>

          {displayGrid.status === 'done' ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-[#f3e1cb] bg-gradient-to-r from-[#fff1dc] to-[#fffaf3] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-sun text-sm font-semibold text-white shadow-sm">
                  ✓
                </span>
                <div>
                  <p className="text-sm font-medium text-[#5b4030]">九宫格已完成</p>
                  <p className="text-[11px] text-ink-soft">
                    元气 +{displayGrid.reward || GRID_REWARD} 已到账
                  </p>
                </div>
              </div>
              {justFinished && remaining > 0 ? (
                <button
                  type="button"
                  onClick={() => setJustFinished(null)}
                  className="rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-[#a3611c] ring-1 ring-[#f0d6b5] transition hover:bg-sun-soft/50"
                >
                  再写一张
                </button>
              ) : remaining === 0 ? (
                <span className="text-[11px] text-ink-soft">今日次数已做满</span>
              ) : null}
            </div>
          ) : (
            <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
              {isScratch
                ? openCount >= GRID_SCRATCH_OPEN_LIMIT
                  ? '已刮开两格，先在已刮开的格子上打勾，再刮下一格。'
                  : '按住格子慢慢擦开覆膜；同时最多刮开两格，刮开后点击格子打勾。'
                : '按你写的内容自由完成，完成后点格子打勾；九格全部打勾即可获得 15 元气。'}
            </p>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
            {displayCells.map((cell, index) => {
              const isDone = doneList.includes(index)

              if (isScratch) {
                if (isDone) {
                  return (
                    <div
                      key={index}
                      className="relative aspect-square animate-fade rounded-[16px] border border-[#cfe6dc] bg-[#f1faf5] p-2"
                    >
                      <span className="flex h-full w-full items-center justify-center break-words pb-0.5 pt-2 text-center text-[11px] leading-[1.4] text-ink sm:text-[13px]">
                        {cell}
                      </span>
                      <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-mint text-xs text-white shadow-sm">
                        ✓
                      </span>
                    </div>
                  )
                }

                if (revealedList.includes(index)) {
                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={!isActive || busyCell !== null}
                      onClick={() => handleCheck(index)}
                      aria-label={`将第 ${index + 1} 格打勾完成`}
                      className="group relative aspect-square animate-fade rounded-[16px] border border-sun/60 bg-white p-2 shadow-[0_0_0_3px_rgba(245,158,66,0.12)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_18px_-14px_rgba(90,66,45,0.7)] disabled:opacity-70"
                    >
                      <span className="flex h-full w-full items-center justify-center break-words pb-0.5 pt-2 text-center text-[11px] leading-[1.4] text-ink sm:text-[13px]">
                        {cell}
                      </span>
                      <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full border border-sun bg-white text-xs text-sun shadow-sm">
                        {busyCell === index ? '…' : ''}
                      </span>
                    </button>
                  )
                }

                const canScratch = isActive && openCount < GRID_SCRATCH_OPEN_LIMIT && busyCell === null
                return (
                  <div
                    key={index}
                    className="relative aspect-square overflow-hidden rounded-[16px] border border-[#e3d3c0] bg-[#fbf4e8] shadow-[inset_0_1px_2px_rgba(120,90,60,0.12)]"
                  >
                    <ScratchSurface
                      onReveal={() => handleReveal(index)}
                      disabled={!canScratch}
                      threshold={SCRATCH_REVEAL_RATIO}
                      hint="刮开"
                      brushRadius={12}
                      className="relative h-full w-full"
                    />
                    <span
                      className={`pointer-events-none absolute inset-x-1 bottom-1.5 z-10 select-none text-center text-[8px] leading-[1.25] tracking-tight text-[#7a6657]/80 transition-opacity duration-300 sm:bottom-2 sm:text-[9px] ${
                        busyCell === index ? 'opacity-0' : 'opacity-100'
                      }`}
                    >
                      干净刮开后内容呈现哦
                    </span>
                    {openCount >= GRID_SCRATCH_OPEN_LIMIT && isActive && (
                      <button
                        type="button"
                        onClick={() => notify('先把已刮开的格子打勾，才能继续刮开下一格')}
                        aria-label="先打勾已刮开的格子"
                        className="absolute inset-0 z-20 grid place-items-center"
                      >
                        <span className="rounded-full bg-[#5b4030]/60 px-2 py-1 text-[9px] font-medium text-white">
                          先打勾
                        </span>
                      </button>
                    )}
                  </div>
                )
              }

              return (
                <button
                  key={index}
                  type="button"
                  disabled={!isActive || busyCell !== null}
                  onClick={() => handleCheck(index)}
                  aria-label={`${isDone ? '取消完成' : '完成'}第 ${index + 1} 格`}
                  aria-pressed={isDone}
                  className={`group relative aspect-square rounded-[16px] border p-2 transition-all duration-200 disabled:cursor-default ${
                    isDone
                      ? 'border-[#cfe6dc] bg-[#f1faf5]'
                      : isActive
                        ? 'border-[#ead8c5] bg-[#fffdf9] hover:-translate-y-0.5 hover:border-sun/60 hover:shadow-[0_12px_18px_-14px_rgba(90,66,45,0.65)]'
                        : 'border-[#ead8c5] bg-[#fffdf9]'
                  }`}
                >
                  <span className="flex h-full w-full items-center justify-center break-words pb-0.5 pt-2 text-center text-[11px] leading-[1.4] text-ink sm:text-[13px]">
                    {cell}
                  </span>
                  <span
                    className={`absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full text-xs transition ${
                      isDone
                        ? 'bg-mint text-white shadow-sm'
                        : 'border border-[#e4ceb8] bg-white/90 text-transparent group-hover:border-sun'
                    }`}
                  >
                    ✓
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}

      <GridConfirmDialog
        open={confirmOpen}
        scratchMode={scratchMode}
        onToggle={setScratchMode}
        busy={creating}
        onClose={() => {
          if (!creating) setConfirmOpen(false)
        }}
        onConfirm={handleCreate}
      />

      <ConfirmDialog
        open={Boolean(abandonTarget)}
        title="要放弃这张九宫格吗？"
        body="放弃后本张立即作废，今天已占用的 1 次机会不会退回。"
        confirmLabel={abandoning ? '放弃中…' : '放弃'}
        cancelLabel="继续做"
        tone="berry"
        onConfirm={handleAbandon}
        onClose={() => {
          if (!abandoning) setAbandonTarget(null)
        }}
      />
    </div>
  )
}
