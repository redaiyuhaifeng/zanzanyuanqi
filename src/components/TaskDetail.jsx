import { useEffect } from 'react'
import { getType } from '../lib/constants'
import { dueLabel, isOverdue } from '../lib/board'
import { toKey } from '../lib/checkin'

const CATEGORY = {
  study: { label: '学习', icon: '📚' },
  life: { label: '生活', icon: '🌿' },
  work: { label: '工作', icon: '💼' },
  other: { label: '其他', icon: '✨' },
}

const URGENCY = {
  low: { label: '低紧急', chip: 'border-dashed border-line text-ink-soft' },
  mid: { label: '中紧急', chip: 'border-dashed border-sun/70 bg-sun-soft/50 text-[#8a6427]' },
  high: { label: '高紧急', chip: 'border-dashed border-berry/70 bg-berry/5 text-berry' },
}

const BADGE = {
  light: 'bg-mint/15 text-mint',
  medium: 'bg-sun-soft text-ink',
  heavy: 'bg-berry/10 text-berry',
}

const STATUS_LABEL = { todo: '待办', doing: '进行中', done: '已完成' }

export default function TaskDetail({
  task,
  goalTitle,
  busy,
  onClose,
  onEdit,
  onDelete,
  onComplete,
  onStatus,
  onToggleSubtask,
  onAssign,
}) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // 锁滚动，并把滚动条宽度告诉页面背景层，避免打开弹窗时背景重新缩放
  useEffect(() => {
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
  }, [])

  const meta = getType(task.type)
  const category = CATEGORY[task.category] || CATEGORY.other
  const urgency = URGENCY[task.urgency] || URGENCY.mid
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : []
  const doneSubtasks = subtasks.filter((item) => item.done).length
  const allDone = subtasks.length > 0 && doneSubtasks === subtasks.length
  const done = Boolean(task.is_done)

  return (
    <div className="fixed inset-0 z-[52] grid place-items-center overflow-hidden p-4">
      <div onClick={onClose} className="absolute inset-0 bg-[#3e2b23]/10" />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={task.name}
        className="relative max-h-[88vh] w-[min(94vw,470px)] animate-pop overflow-y-auto rounded-[24px] border border-line/70 bg-[#fffdf7] p-6 shadow-[0_26px_50px_-26px_rgba(58,46,40,0.45),0_2px_0_#f0e3d6]"
      >
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.2em] text-ink-soft">
              <span aria-hidden className="mr-1">
                {category.icon}
              </span>
              {category.label}
            </p>
            <h2
              className={`mt-1 text-lg font-semibold leading-snug ${
                done ? 'text-ink-soft line-through' : ''
              }`}
            >
              {task.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink-soft transition hover:bg-cream hover:text-ink"
          >
            ✕
          </button>
        </header>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className={`rounded-full px-2 py-0.5 ${BADGE[task.type]}`}>{meta.label}</span>
          <span className={`rounded-[4px] border px-2 py-0.5 ${urgency.chip}`}>
            {urgency.label}
          </span>
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-ink-soft">
            {STATUS_LABEL[task.status] || '待办'}
          </span>
          {task.type === 'heavy' && (
            <span className="rounded-full bg-berry/10 px-2 py-0.5 text-berry">🎁 完成即开盒</span>
          )}
          {goalTitle && <span className="truncate text-ink-soft">{goalTitle}</span>}
        </div>

        <div className="mt-4 rounded-2xl bg-white/70 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] tracking-[0.18em] text-ink-soft">安排到哪天</p>
            {task.due_date && (
              <span
                className={`text-[11px] ${
                  isOverdue(task.due_date) && !done ? 'text-berry' : 'text-ink-soft'
                }`}
              >
                {dueLabel(task.due_date)}
                {isOverdue(task.due_date) && !done ? ' · 已经过了' : ''}
              </span>
            )}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <input
              type="date"
              value={task.due_date || ''}
              onChange={(event) => onAssign?.(event.target.value || null)}
              disabled={done}
              className="min-w-0 flex-1 rounded-lg border border-line bg-white/85 px-2 py-1.5 text-xs outline-none transition focus:border-sun disabled:cursor-not-allowed disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => onAssign?.(toKey(new Date()))}
              disabled={done}
              className="shrink-0 rounded-lg border border-line px-2.5 py-1.5 text-[11px] text-ink-soft transition hover:border-sun/60 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
            >
              今天
            </button>
            <button
              type="button"
              onClick={() => onAssign?.(null)}
              disabled={done || !task.due_date}
              className="shrink-0 rounded-lg border border-line px-2.5 py-1.5 text-[11px] text-ink-soft transition hover:border-sun/60 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
            >
              清除
            </button>
          </div>
        </div>

        {task.note && (
          <div className="mt-4">
            <p className="text-[11px] tracking-[0.18em] text-ink-soft">备注</p>
            <p className="mt-1 rounded-2xl bg-white/70 px-3.5 py-2.5 text-sm leading-relaxed">
              {task.note}
            </p>
          </div>
        )}

        {(task.assignee || task.deliverable) && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {task.assignee && (
              <div className="rounded-xl bg-white/70 px-3 py-2">
                <p className="text-[11px] text-ink-soft">关联人</p>
                <p className="mt-0.5 truncate text-sm">{task.assignee}</p>
              </div>
            )}
            {task.deliverable && (
              <div className="rounded-xl bg-white/70 px-3 py-2">
                <p className="text-[11px] text-ink-soft">交付物</p>
                <p className="mt-0.5 break-all text-sm">{task.deliverable}</p>
              </div>
            )}
          </div>
        )}

        <div className="mt-4">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-medium">子任务</h3>
            <span className="text-[11px] tabular-nums text-ink-soft">
              {subtasks.length ? `${doneSubtasks}/${subtasks.length} 已完成` : '还没有子任务'}
            </span>
          </div>

          {subtasks.length === 0 ? (
            <p className="mt-2 rounded-xl bg-white/60 px-3 py-3 text-[11px] leading-relaxed text-ink-soft">
              这张便利贴还没拆步骤。点右下角「编辑」，在「拆成几步」里一行一行加进去。
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {subtasks.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onToggleSubtask(item)}
                    disabled={done || busy}
                    className={`flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left text-sm transition ${
                      done ? 'cursor-default' : 'hover:bg-cream/70'
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[5px] border-2 border-dashed text-[10px] transition ${
                        item.done
                          ? 'border-mint bg-mint text-white'
                          : 'border-line text-transparent'
                      }`}
                    >
                      ✓
                    </span>
                    <span
                      className={`min-w-0 flex-1 leading-snug ${
                        item.done ? 'text-ink-soft line-through' : 'text-ink'
                      }`}
                    >
                      {item.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {allDone && !done && (
            <p className="mt-2 rounded-xl bg-sun-soft/70 px-3 py-2 text-[11px] leading-relaxed text-[#8a6427]">
              子任务都勾完了，点下面的「完成」就能收尾{task.type === 'heavy' ? '并开盲盒' : ''}。
            </p>
          )}
        </div>

        <div className="mt-5">
          <p className="text-[11px] tracking-[0.18em] text-ink-soft">状态</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {['todo', 'doing', 'done'].map((key) => {
              const active = (task.status || 'todo') === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onStatus(key)}
                  aria-pressed={active}
                  disabled={busy || (done && key !== 'done')}
                  className={`rounded-xl border px-2 py-2 text-xs transition ${
                    active
                      ? 'border-sun bg-sun-soft text-ink'
                      : 'border-line bg-white/70 text-ink-soft hover:border-sun/60'
                  } ${busy || (done && key !== 'done') ? 'cursor-not-allowed opacity-60' : ''}`}
                >
                  {STATUS_LABEL[key]}
                </button>
              )
            })}
          </div>
        </div>

        <footer className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDelete}
            className="rounded-2xl px-3 py-2.5 text-sm text-ink-soft transition hover:bg-berry/10 hover:text-berry"
          >
            删除
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="rounded-2xl border border-line px-4 py-2.5 text-sm text-ink transition hover:bg-cream"
          >
            编辑
          </button>
          {!done ? (
            <button
              type="button"
              onClick={onComplete}
              disabled={busy}
              className="flex-1 rounded-2xl bg-sun py-2.5 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03] disabled:opacity-60"
            >
              {busy ? '处理中…' : task.type === 'heavy' ? '完成并开盒' : '完成'}
            </button>
          ) : task.local ? (
            <button
              type="button"
              onClick={() => onStatus('todo')}
              className="flex-1 rounded-2xl border border-line py-2.5 text-sm text-ink-soft transition hover:bg-cream"
            >
              撤回完成
            </button>
          ) : (
            <span className="flex-1 text-right text-[11px] text-ink-soft">
              已完成的事件不能撤回，避免元气对不上
            </span>
          )}
        </footer>
      </div>
    </div>
  )
}
