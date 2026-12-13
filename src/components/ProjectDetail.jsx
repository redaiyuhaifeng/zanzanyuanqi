import { useEffect, useState } from 'react'
import { BOX_TYPES, durationOf } from '../lib/constants'
import { dueLabel } from '../lib/board'

function AutoCheck({ done }) {
  return (
    <span
      aria-hidden
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-[6px] border-2 border-dashed text-xs ${
        done ? 'border-mint bg-mint text-white' : 'border-line text-transparent'
      }`}
    >
      ✓
    </span>
  )
}

export default function ProjectDetail({
  open,
  project,
  steps,
  busy,
  onClose,
  onAddTask,
  onAddSubtask,
  onToggleStep,
  onDeleteStep,
  onSettle,
  onDelete,
}) {
  const [adding, setAdding] = useState(null)
  const [addValue, setAddValue] = useState('')

  useEffect(() => {
    if (open) {
      setAdding(null)
      setAddValue('')
    }
  }, [open, project?.id])

  if (!open || !project) return null

  const finished = project.status === 'done'
  const box = BOX_TYPES[project.box_type] || BOX_TYPES.card
  const duration = durationOf(project.duration)

  // 把扁平的步骤还原成 阶段 → 任务 → 子任务
  const tree = []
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

  const leaves = steps.filter((step) => (step.depth || 0) === 2)
  const doneLeaves = leaves.filter((step) => step.done).length
  const total = leaves.length
  const percent = total ? Math.round((doneLeaves / total) * 100) : 0
  const childless = tree.some((group) => group.tasks.some((item) => item.leaves.length === 0))
  const allDone = total > 0 && doneLeaves === total && !childless

  function openAdder(type, id) {
    setAdding({ type, id })
    setAddValue('')
  }

  async function submitAdder() {
    const text = addValue.trim()
    if (!text || busy || !adding) return
    setAddValue('')
    if (adding.type === 'task') await onAddTask?.(adding.id, text)
    else await onAddSubtask?.(adding.id, text)
    setAdding(null)
  }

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
              <span>
                {box.icon} {box.label}
              </span>
              {finished && <span className="text-mint">已结算</span>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="shrink-0 rounded-full px-3 py-1.5 text-base text-ink-soft transition hover:bg-cream hover:text-ink"
          >
            ×
          </button>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <span className="shrink-0 text-sm text-ink-soft">
            {total ? `子任务 ${doneLeaves}/${total}` : '还没拆子任务'}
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
              <p className="text-sm text-ink-soft">我的成果说明</p>
              <p className="mt-1 text-base leading-relaxed">{project.proof_note || '—'}</p>
            </div>
            {project.proof_image && (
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
                  style={{ marginLeft: (step.depth || 0) * 16 }}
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
              <p className="text-sm text-ink-soft">
                只有最里层的子任务能勾，每勾一个 +1 元气；上层会跟着自动打勾。
              </p>

              {tree.length > 0 ? (
                <div className="mt-2 space-y-3">
                  {tree.map((group) => {
                    const phaseLeaves = group.tasks.reduce((sum, item) => sum + item.leaves.length, 0)
                    const phaseDoneLeaves = group.tasks.reduce(
                      (sum, item) => sum + item.leaves.filter((leaf) => leaf.done).length,
                      0,
                    )

                    return (
                      <div key={group.phase.id}>
                        <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
                          <AutoCheck done={group.phase.done} />
                          <span className="min-w-0 flex-1 text-base font-semibold leading-snug">
                            {group.phase.name}
                          </span>
                          <span className="shrink-0 text-xs tabular-nums text-ink-soft">
                            {phaseDoneLeaves}/{phaseLeaves}
                          </span>
                        </div>

                        {group.tasks.map((item) => (
                          <div key={item.task.id} style={{ marginLeft: 20 }}>
                            <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
                              <AutoCheck done={item.task.done} />
                              <span
                                className={`min-w-0 flex-1 text-base leading-snug ${
                                  item.task.done ? 'text-ink-soft line-through' : 'text-ink'
                                }`}
                              >
                                {item.task.name}
                              </span>
                              {item.leaves.length === 0 && (
                                <span className="shrink-0 text-xs text-berry">需要子任务</span>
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

                            {item.leaves.map((leaf) => (
                              <div
                                key={leaf.id}
                                style={{ marginLeft: 20 }}
                                className="flex items-center gap-1"
                              >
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
                                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-[5px] border-2 border-dashed text-[10px] ${
                                      leaf.done
                                        ? 'border-mint bg-mint text-white'
                                        : 'border-line text-transparent'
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
                                    aria-label="删掉这个子任务"
                                    className="shrink-0 rounded px-1.5 text-sm text-ink-soft transition hover:text-berry"
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            ))}

                            {adding?.type === 'subtask' && adding.id === item.task.id ? (
                              <div style={{ marginLeft: 20 }}>{adderRow('给这个任务加一条子任务')}</div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openAdder('subtask', item.task.id)}
                                className="ml-10 mt-0.5 rounded-lg px-2 py-1 text-xs text-ink-soft transition hover:bg-cream hover:text-ink"
                              >
                                ＋ 子任务
                              </button>
                            )}
                          </div>
                        ))}

                        {adding?.type === 'task' && adding.id === group.phase.id ? (
                          <div style={{ marginLeft: 20 }}>{adderRow('给这个阶段加一个任务')}</div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openAdder('task', group.phase.id)}
                            className="ml-8 mt-0.5 rounded-lg px-2 py-1 text-xs text-ink-soft transition hover:bg-cream hover:text-ink"
                          >
                            ＋ 任务
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-2 rounded-xl bg-[#fbf3e6] px-4 py-3 text-sm leading-relaxed text-[#7a6450]">
                  还没有步骤。这个项目是旧数据或手动建的，可以在下面按需添加。
                </p>
              )}
            </div>

            {allDone && (
              <button
                type="button"
                onClick={() => onSettle?.(project)}
                className="mt-6 w-full rounded-[16px] bg-berry py-3.5 text-base font-medium text-white transition hover:brightness-[1.03]"
              >
                子任务都做完了，提交成果
              </button>
            )}
            {!allDone && childless && (
              <p className="mt-5 rounded-xl bg-berry/8 px-4 py-3 text-sm leading-relaxed text-berry">
                有任务还没有子任务，先给它加一条，项目才走得动。
              </p>
            )}
            {!allDone && !childless && total > 0 && (
              <p className="mt-5 text-sm leading-relaxed text-ink-soft">
                全部子任务勾完后，会弹出结算手账，写下成果并（可选）带上截图，项目才算真正完成。
              </p>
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
