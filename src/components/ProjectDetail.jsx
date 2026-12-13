import { useEffect, useState } from 'react'
import { BOX_TYPES, durationOf } from '../lib/constants'
import { dueLabel } from '../lib/board'

export default function ProjectDetail({
  open,
  project,
  steps,
  busy,
  onClose,
  onAddStep,
  onToggleStep,
  onDeleteStep,
  onSettle,
  onDelete,
}) {
  const [stepName, setStepName] = useState('')

  useEffect(() => {
    if (open) setStepName('')
  }, [open, project?.id])

  if (!open || !project) return null

  const finished = project.status === 'done'
  const total = steps.length
  const doneCount = steps.filter((step) => step.done).length
  const percent = total ? Math.round((doneCount / total) * 100) : 0
  const allDone = total > 0 && doneCount === total
  const box = BOX_TYPES[project.box_type] || BOX_TYPES.card
  const duration = durationOf(project.duration)

  async function handleAdd(event) {
    event.preventDefault()
    const trimmed = stepName.trim()
    if (!trimmed || busy) return
    setStepName('')
    await onAddStep?.(trimmed)
  }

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
            {total ? `${doneCount}/${total} 个子任务` : '还没拆子任务'}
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
              <p className="text-sm text-ink-soft">子任务（WBS）· 每勾一个 +1 元气</p>

              {total > 0 ? (
                <ul className="mt-2 space-y-1">
                  {steps.map((step) => (
                    <li
                      key={step.id}
                      style={{ marginLeft: (step.depth || 0) * 16 }}
                      className={`flex items-center gap-2 ${
                        (step.depth || 0) === 0 ? 'mt-2' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (!step.done && !busy) onToggleStep?.(step)
                        }}
                        disabled={step.done || busy}
                        className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-2 text-left transition ${
                          step.done ? 'cursor-default' : 'hover:bg-cream'
                        }`}
                      >
                        <span
                          className={`grid h-6 w-6 shrink-0 place-items-center rounded-[6px] border-2 border-dashed text-xs ${
                            step.done
                              ? 'border-mint bg-mint text-white'
                              : 'border-line text-transparent'
                          }`}
                        >
                          ✓
                        </span>
                        <span
                          className={`min-w-0 flex-1 leading-snug ${
                            (step.depth || 0) === 0
                              ? 'text-base font-semibold'
                              : (step.depth || 0) === 2
                                ? 'text-sm'
                                : 'text-base'
                          } ${step.done ? 'text-ink-soft line-through' : 'text-ink'}`}
                        >
                          {step.name}
                        </span>
                      </button>
                      {!step.done && (
                        <button
                          type="button"
                          onClick={() => onDeleteStep?.(step)}
                          aria-label="删掉这个子任务"
                          className="shrink-0 rounded-lg px-2 py-1 text-sm text-ink-soft transition hover:bg-berry/10 hover:text-berry"
                        >
                          ✕
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 rounded-xl bg-[#fbf3e6] px-4 py-3 text-sm leading-relaxed text-[#7a6450]">
                  先拆几步出来，项目才走得动。比如「查资料 → 写大纲 → 出初稿」。
                </p>
              )}

              <form onSubmit={handleAdd} className="mt-3 flex gap-2">
                <input
                  value={stepName}
                  onChange={(event) => setStepName(event.target.value)}
                  maxLength={60}
                  placeholder="加一步，回车就加上"
                  className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3.5 py-2.5 text-base outline-none transition focus:border-sun"
                />
                <button
                  type="submit"
                  disabled={!stepName.trim() || busy}
                  className="shrink-0 rounded-xl border border-line px-4 py-2.5 text-base text-ink transition hover:border-sun/60 disabled:opacity-45"
                >
                  添加
                </button>
              </form>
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
            {!allDone && total > 0 && (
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
