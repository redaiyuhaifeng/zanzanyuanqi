import { useEffect, useState } from 'react'
import { durationOf, projectRewardOf } from '../lib/constants'
import { dueLabel } from '../lib/board'
import { phaseGroupsOf, projectProgressOf } from '../lib/wbs'

const ONE_HOUR_MS = 60 * 60 * 1000

function Toggle({ open }) {
  return (
    <span
      aria-hidden
      className={`shrink-0 text-[10px] text-ink-soft transition-transform duration-200 ${
        open ? 'rotate-90' : ''
      }`}
    >
      ▶
    </span>
  )
}

export default function ProjectDetail({
  open,
  project,
  steps,
  busy,
  deliverables = [],
  rewardAmount = 0,
  onClose,
  onAddTask,
  onAddSubtask,
  onAddPhase,
  onAddPhaseTask,
  onToggleStep,
  onDeleteStep,
  onSettle,
  onDelete,
  onOpenFile,
}) {
  const [adding, setAdding] = useState(null)
  const [addValue, setAddValue] = useState('')
  const [closed, setClosed] = useState({})
  const [openingPath, setOpeningPath] = useState('')
  const [fileError, setFileError] = useState('')

  useEffect(() => {
    if (open) {
      setAdding(null)
      setAddValue('')
      setClosed({})
      setOpeningPath('')
      setFileError('')
    }
  }, [open, project?.id])

  if (!open || !project) return null

  const finished = project.status === 'done'
  const duration = durationOf(project.duration)
  const reward = projectRewardOf(project.duration)
  const progress = projectProgressOf(project, steps)
  const { total, doneCount: doneLeaves, percent, allDone, phaseMode } = progress
  const groups = phaseMode ? phaseGroupsOf(steps) : []
  const ageMs = project.created_at ? Date.now() - new Date(project.created_at).getTime() : ONE_HOUR_MS
  const ageOk = ageMs >= ONE_HOUR_MS
  const minutesLeft = Math.max(1, Math.ceil((ONE_HOUR_MS - ageMs) / 60000))

  // 老三层项目：把扁平的步骤还原成 阶段 → 任务 → 子任务
  const tree = []
  if (!phaseMode) {
    steps.forEach((step) => {
      const depth = step.depth || 0
      if (depth === 0) {
        tree.push({ phase: step, tasks: [] })
        return
      }
      if (depth === 1) {
        const group = tree[tree.length - 1]
        if (group) group.tasks.push({ task: step, leaves: [] })
        return
      }
      const group = tree[tree.length - 1]
      const last = group?.tasks[group.tasks.length - 1]
      if (last) last.leaves.push(step)
    })
  }
  const childless = !phaseMode && tree.some((group) => group.tasks.some((item) => item.leaves.length === 0))
  const legacyAllDone = total > 0 && doneLeaves === total && !childless

  function openAdder(type, id, extra = {}) {
    setAdding({ type, id, ...extra })
    setAddValue('')
  }

  function toggle(id) {
    setClosed((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  async function submitAdder() {
    const text = addValue.trim()
    if (!text || busy || !adding) return
    setAddValue('')
    if (adding.type === 'task') await onAddTask?.(adding.id, text)
    else if (adding.type === 'subtask') await onAddSubtask?.(adding.id, text)
    else if (adding.type === 'phase') await onAddPhase?.(text)
    else if (adding.type === 'phaseTask') await onAddPhaseTask?.(adding.group, text)
    setAdding(null)
  }

  async function handleOpenFile(filePath) {
    if (!filePath || openingPath) return
    setOpeningPath(filePath)
    setFileError('')
    try {
      await onOpenFile?.(filePath)
    } catch (err) {
      setFileError(err?.message || '文件暂时打不开，稍后再试一次')
    } finally {
      setOpeningPath('')
    }
  }

  const renderLeafRow = (leaf) => (
    <div key={leaf.id} className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => {
          if (!leaf.done && !busy) onToggleStep?.(leaf)
        }}
        disabled={leaf.done || busy}
        className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition ${
          leaf.done ? 'cursor-default' : 'hover:bg-cream'
        }`}
      >
        <span
          className={`grid h-5 w-5 shrink-0 place-items-center rounded-[5px] border-2 text-[10px] ${
            leaf.done ? 'border-mint bg-mint text-white' : 'border-line text-transparent'
          }`}
        >
          ✓
        </span>
        <span
          className={`min-w-0 flex-1 text-sm leading-snug ${
            leaf.done ? 'text-ink-soft line-through' : 'text-ink'
          }`}
        >
          {leaf.name}
        </span>
      </button>
      {!leaf.done && (
        <button
          type="button"
          onClick={() => onDeleteStep?.(leaf)}
          aria-label="删掉这条任务"
          className="shrink-0 rounded px-1.5 text-sm text-ink-soft transition hover:text-berry"
        >
          ✕
        </button>
      )}
    </div>
  )

  const adderRow = (placeholder) => (
    <div className="mt-1.5 flex items-end gap-2">
      <input
        autoFocus
        value={addValue}
        onChange={(event) => setAddValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            submitAdder()
          }
          if (event.key === 'Escape') setAdding(null)
        }}
        maxLength={60}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-lg border border-line bg-white/80 px-3 py-2 text-base outline-none transition focus:border-sun"
      />
      <button
        type="button"
        onClick={submitAdder}
        disabled={!addValue.trim() || busy}
        className="shrink-0 rounded-lg bg-ink px-3 py-2 text-sm text-white transition hover:opacity-90 disabled:opacity-45"
      >
        加上
      </button>
      <button
        type="button"
        onClick={() => setAdding(null)}
        className="shrink-0 rounded-lg px-2 py-2 text-sm text-ink-soft transition hover:text-ink"
      >
        取消
      </button>
    </div>
  )

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="项目详情"
      onClick={onClose}
      className="fixed inset-0 z-[60] overflow-y-auto bg-ink/25 px-4 py-8 backdrop-blur-[2px]"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="animate-pop mx-auto w-full max-w-xl rounded-[24px] bg-[#fffdf7] p-6 shadow-[0_30px_60px_-30px_rgba(88,70,58,0.5)] ring-1 ring-white/70"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm tracking-[0.2em] text-ink-soft">项目详情</p>
            <h2 className="mt-1 text-2xl font-semibold leading-snug">{project.name}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
              <span>{duration.label}</span>
              <span>📅 {dueLabel(project.due_date)}</span>
              <span className="rounded-full bg-sun-soft px-2.5 py-0.5 text-xs font-medium text-[#a3611c]">
                {finished ? '结算奖励' : '结算可领'} +{rewardAmount > 0 && finished ? rewardAmount : reward} 元气
              </span>
              {finished && <span className="font-medium text-[#3f7d63]">已结算</span>}
            </div>
            {!finished && progress.currentPhase && (
              <p className="mt-1.5 text-sm text-ink-soft">当前阶段：{progress.currentPhase}</p>
            )}
          </div>
          <button
            type="button"
            data-preview-allow
            onClick={onClose}
            aria-label="关闭"
            className="shrink-0 rounded-full px-3 py-1.5 text-base text-ink-soft transition hover:bg-cream hover:text-ink"
          >
            ×
          </button>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <span className="shrink-0 text-sm text-ink-soft">
            {total ? `任务 ${doneLeaves}/${total}` : '还没添加任务'}
          </span>
          <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-[#efe1cf]">
            <span
              className={`block h-full rounded-full transition-[width] duration-300 ${
                finished ? 'bg-mint' : 'bg-sun'
              }`}
              style={{ width: `${percent}%` }}
            />
          </span>
        </div>

        {finished ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-[18px] bg-[#f7efe2] px-4 py-3.5">
              <p className="text-sm font-medium text-ink-soft">交付物</p>
              {deliverables.length > 0 ? (
                <div className="mt-2 space-y-2.5">
                  {deliverables.map((item) =>
                    item.type === 'file' ? (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleOpenFile(item.file_path)}
                        disabled={Boolean(openingPath)}
                        className="flex w-full items-center gap-2.5 rounded-xl bg-white/80 px-3.5 py-2.5 text-left transition hover:bg-white disabled:opacity-60"
                      >
                        <span aria-hidden>📎</span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                          {item.content || '交付文件'}
                        </span>
                        <span className="shrink-0 text-xs text-[#a3611c]">
                          {openingPath === item.file_path ? '打开中…' : '打开查看 →'}
                        </span>
                      </button>
                    ) : (
                      <p key={item.id} className="text-base leading-relaxed text-ink">
                        {item.content}
                      </p>
                    ),
                  )}
                </div>
              ) : (
                <p className="mt-1 text-base leading-relaxed">{project.proof_note || '—'}</p>
              )}
              {fileError && <p className="mt-2 text-xs text-berry">{fileError}</p>}
            </div>
            {deliverables.length === 0 && project.proof_image && (
              <div>
                <p className="text-sm text-ink-soft">成果截图</p>
                <img
                  src={project.proof_image}
                  alt="成果截图"
                  className="mt-1.5 max-h-72 w-full rounded-[16px] object-contain ring-1 ring-line"
                />
              </div>
            )}
            <ul className="space-y-1">
              {steps.map((step) => (
                <li
                  key={step.id}
                  style={{ marginLeft: phaseMode ? (step.depth === 0 ? 0 : 20) : (step.depth || 0) * 16 }}
                  className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-ink-soft ${
                    (step.depth || 0) === 0 ? 'mt-1 text-base font-medium' : 'text-sm'
                  }`}
                >
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-[5px] bg-mint text-xs text-white">
                    ✓
                  </span>
                  <span className="min-w-0 flex-1 line-through">{step.name}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <div className="mt-5">
              {phaseMode ? (
                <div className="space-y-4">
                  {groups.length > 0 ? (
                    groups.map((group) => {
                      const phaseTotal = group.tasks.length
                      const phaseDoneCount = group.tasks.filter((task) => task.done).length
                      const phaseDone = phaseTotal > 0 && phaseDoneCount === phaseTotal
                      const phaseOpen = !closed[group.id]

                      return (
                        <div key={group.id} className="rounded-2xl bg-[#fbf5eb]/70 px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggle(group.id)}
                              aria-expanded={phaseOpen}
                              className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-1.5 py-1.5 text-left transition hover:bg-cream"
                            >
                              <Toggle open={phaseOpen} />
                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-base font-semibold leading-snug ${
                                    phaseDone ? 'text-ink-soft' : 'text-ink'
                                  }`}
                                >
                                  {group.name}
                                </p>
                                {group.milestone && (
                                  <p className="mt-0.5 text-xs text-ink-soft">
                                    里程碑：{group.milestone}
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 text-xs tabular-nums text-ink-soft">
                                {phaseDoneCount}/{phaseTotal}
                              </span>
                            </button>
                            {group.phaseRow && (
                              <button
                                type="button"
                                onClick={() => onDeleteStep?.(group.phaseRow)}
                                aria-label="删掉这个阶段"
                                className="shrink-0 rounded px-1.5 text-sm text-ink-soft transition hover:text-berry"
                              >
                                ✕
                              </button>
                            )}
                          </div>

                          {phaseOpen && (
                            <div className="mt-1 space-y-0.5 pl-5">
                              {group.tasks.map((task) => renderLeafRow(task))}
                              {phaseTotal === 0 && (
                                <p className="px-2 py-1 text-xs text-ink-soft">这个阶段还没加任务</p>
                              )}
                              {adding?.type === 'phaseTask' && adding.id === group.id ? (
                                <div className="pt-1">{adderRow('加一条这个阶段要做的事')}</div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openAdder('phaseTask', group.id, { group })}
                                  className="mt-0.5 rounded-lg px-2 py-1 text-xs text-ink-soft transition hover:bg-cream hover:text-ink"
                                >
                                  ＋ 任务
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })
                  ) : (
                    <p className="rounded-xl bg-[#fbf3e6] px-4 py-3 text-sm leading-relaxed text-[#7a6450]">
                      还没有阶段。先在下面加一个阶段，再往阶段里加任务吧。
                    </p>
                  )}

                  <div className="pt-1">
                    {adding?.type === 'phase' ? (
                      adderRow('新阶段名称，如：基础夯实')
                    ) : (
                      <button
                        type="button"
                        onClick={() => openAdder('phase', 'new')}
                        className="rounded-xl border border-dashed border-line px-3.5 py-2 text-sm text-ink-soft transition hover:border-sun hover:text-ink"
                      >
                        ＋ 添加阶段
                      </button>
                    )}
                  </div>
                </div>
              ) : tree.length > 0 ? (
                <div className="space-y-3">
                  {tree.map((group) => {
                    const phaseLeaves = group.tasks.reduce((sum, item) => sum + item.leaves.length, 0)
                    const phaseDoneLeaves = group.tasks.reduce(
                      (sum, item) => sum + item.leaves.filter((leaf) => leaf.done).length,
                      0,
                    )
                    const phaseDone =
                      group.phase.done || (phaseLeaves > 0 && phaseDoneLeaves === phaseLeaves)
                    const phaseOpen = !closed[group.phase.id]

                    return (
                      <div key={group.phase.id}>
                        <button
                          type="button"
                          onClick={() => toggle(group.phase.id)}
                          aria-expanded={phaseOpen}
                          className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left transition hover:bg-cream"
                        >
                          <Toggle open={phaseOpen} />
                          <span
                            className={`min-w-0 flex-1 text-base font-semibold leading-snug ${
                              phaseDone ? 'text-ink-soft line-through' : 'text-ink'
                            }`}
                          >
                            {group.phase.name}
                          </span>
                          <span className="shrink-0 text-xs tabular-nums text-ink-soft">
                            {phaseDoneLeaves}/{phaseLeaves}
                          </span>
                        </button>

                        {phaseOpen && (
                          <>
                            {group.tasks.map((item) => {
                              const taskDone =
                                item.task.done ||
                                (item.leaves.length > 0 && item.leaves.every((leaf) => leaf.done))
                              const taskOpen = !closed[item.task.id]

                              return (
                                <div key={item.task.id} style={{ marginLeft: 20 }}>
                                  <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
                                    <button
                                      type="button"
                                      onClick={() => toggle(item.task.id)}
                                      aria-expanded={taskOpen}
                                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                    >
                                      <Toggle open={taskOpen} />
                                      <span
                                        className={`min-w-0 flex-1 text-base leading-snug ${
                                          taskDone ? 'text-ink-soft line-through' : 'text-ink'
                                        }`}
                                      >
                                        {item.task.name}
                                      </span>
                                    </button>
                                    {item.leaves.length === 0 && (
                                      <span className="shrink-0 text-xs text-berry">
                                        需要子任务
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => onDeleteStep?.(item.task)}
                                      aria-label="删掉这个任务"
                                      className="shrink-0 rounded px-1.5 text-sm text-ink-soft transition hover:text-berry"
                                    >
                                      ✕
                                    </button>
                                  </div>

                                  {taskOpen && (
                                    <>
                                      <div className="space-y-0.5" style={{ marginLeft: 20 }}>
                                        {item.leaves.map((leaf) => renderLeafRow(leaf))}
                                      </div>

                                      {adding?.type === 'subtask' && adding.id === item.task.id ? (
                                        <div style={{ marginLeft: 20 }}>
                                          {adderRow('给这个任务加一条子任务')}
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => openAdder('subtask', item.task.id)}
                                          className="ml-10 mt-0.5 rounded-lg px-2 py-1 text-xs text-ink-soft transition hover:bg-cream hover:text-ink"
                                        >
                                          ＋ 子任务
                                        </button>
                                      )}
                                    </>
                                  )}
                                </div>
                              )
                            })}

                            {adding?.type === 'task' && adding.id === group.phase.id ? (
                              <div style={{ marginLeft: 20 }}>
                                {adderRow('给这个阶段加一个任务')}
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openAdder('task', group.phase.id)}
                                className="ml-8 mt-0.5 rounded-lg px-2 py-1 text-xs text-ink-soft transition hover:bg-cream hover:text-ink"
                              >
                                ＋ 任务
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="rounded-xl bg-[#fbf3e6] px-4 py-3 text-sm leading-relaxed text-[#7a6450]">
                  还没有步骤。
                </p>
              )}
            </div>

            {(phaseMode ? allDone : legacyAllDone) && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onSettle?.(project)}
                  className="w-full rounded-[16px] bg-berry py-3.5 text-base font-medium text-white transition hover:brightness-[1.03]"
                >
                  提交交付物，结算领 +{reward} 元气
                </button>
                {!ageOk && (
                  <p className="mt-2 text-center text-xs text-ink-soft">
                    项目创建满 1 小时后才能结算（还需约 {minutesLeft} 分钟），可以先写总结或传文件
                  </p>
                )}
              </div>
            )}
          </>
        )}

        <div className="mt-6 flex justify-end border-t border-dashed border-line pt-4">
          <button
            type="button"
            onClick={() => onDelete?.(project)}
            className="rounded-lg px-3 py-2 text-sm text-ink-soft transition hover:bg-berry/10 hover:text-berry"
          >
            删除这个项目
          </button>
        </div>
      </div>
    </div>
  )
}
