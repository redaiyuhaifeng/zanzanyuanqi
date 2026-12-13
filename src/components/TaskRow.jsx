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
  low: { label: '低', chip: 'border border-dashed border-line text-ink-soft' },
  mid: { label: '中', chip: 'border border-dashed border-sun/70 bg-sun-soft/40 text-[#8a6427]' },
  high: { label: '高', chip: 'border border-dashed border-berry/70 bg-berry/5 text-berry' },
}

const BADGE = {
  light: 'bg-mint/15 text-mint',
  medium: 'bg-sun-soft text-ink',
  heavy: 'bg-berry/10 text-berry',
}

export default function TaskRow({
  task,
  goalTitle,
  expanded,
  busy,
  onToggleExpand,
  onComplete,
  onToggleStep,
  onEdit,
  onDelete,
  onAssign,
}) {
  const meta = getType(task.type)
  const category = CATEGORY[task.category] || CATEGORY.other
  const urgency = URGENCY[task.urgency] || URGENCY.mid
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : []
  const doneSubtasks = subtasks.filter((item) => item.done).length
  const percent = subtasks.length ? Math.round((doneSubtasks / subtasks.length) * 100) : 0
  const done = Boolean(task.is_done)

  return (
    <article
      data-task={task.id}
      onClick={onToggleExpand}
      className={[
        'cursor-pointer rounded-[14px] px-4 py-3 transition-colors',
        done
          ? 'bg-[#fbf6ec]/85 ring-1 ring-[#efe3d3]'
          : 'bg-[#fffdf7] ring-1 ring-[#f0e3d6] shadow-[0_14px_22px_-20px_rgba(122,106,96,0.7)]',
        expanded ? 'ring-sun/45' : '',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            if (!done) onComplete?.()
          }}
          disabled={done || busy}
          aria-label={done ? '已完成' : '标记完成'}
          className={[
            'mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-dashed text-sm transition',
            done
              ? 'border-mint bg-mint text-white'
              : busy
                ? 'cursor-wait border-sun/60 text-sun'
                : 'border-line text-transparent hover:border-sun hover:text-sun',
          ].join(' ')}
        >
          {done ? '✓' : busy ? '…' : '✓'}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h3
              className={[
                'min-w-0 flex-1 text-[15px] font-semibold leading-snug',
                done ? 'text-ink-soft line-through' : 'text-ink',
              ].join(' ')}
            >
              {task.name}
            </h3>
            <span className={`shrink-0 rounded-[4px] px-1.5 py-0.5 text-[11px] ${urgency.chip}`}>
              {urgency.label}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-soft">
            <span className={`rounded-full px-2 py-0.5 ${BADGE[task.type]}`}>{meta.label}</span>
            {task.type === 'heavy' && (
              <span className="rounded-full bg-berry/10 px-2 py-0.5 text-berry">🎁 开盒</span>
            )}
            {task.due_date && (
              <span
                className={`rounded-full px-2 py-0.5 ${
                  isOverdue(task.due_date) && !done ? 'bg-berry/10 text-berry' : 'bg-white/80'
                }`}
              >
                📅 {dueLabel(task.due_date)}
              </span>
            )}
            {goalTitle && <span className="min-w-0 truncate">{goalTitle}</span>}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          {task.type !== 'heavy' && (
            <span className="text-xs tabular-nums text-sun">+{task.energy_value}</span>
          )}
          <span
            aria-hidden
            className={`text-[11px] text-ink-soft transition-transform duration-200 ${
              expanded ? 'rotate-180' : ''
            }`}
          >
            ⌄
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onToggleExpand?.()
        }}
        aria-expanded={expanded}
        className="mt-2.5 flex w-full items-center gap-2 rounded-lg py-0.5 text-left text-[11px] text-ink-soft transition hover:text-ink"
      >
        <span className="shrink-0">
          {subtasks.length > 0 ? `${doneSubtasks}/${subtasks.length} 个子任务` : '还没有子任务'}
        </span>
        <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#efe1cf]">
          <span
            className="block h-full rounded-full bg-sun transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </span>
        <span className="shrink-0">{expanded ? '收起' : '展开'}</span>
      </button>

      {expanded && (
        <div
          onClick={(event) => event.stopPropagation()}
          className="mt-3 space-y-3 border-t border-dashed border-line/80 pt-3"
        >
          {subtasks.length > 0 ? (
            <ul className="space-y-1">
              {subtasks.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onToggleStep?.(item)}
                    disabled={done || busy}
                    className={`flex w-full items-start gap-2 rounded-lg px-1.5 py-1.5 text-left text-sm transition ${
                      done ? 'cursor-default' : 'hover:bg-cream/70'
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid shrink-0 place-items-center rounded-[4px] border-2 border-dashed text-[10px] ${
                        item.done ? 'border-mint bg-mint text-white' : 'border-line text-transparent'
                      }`}
                      style={{ height: '1.1rem', width: '1.1rem' }}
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
          ) : (
            <p className="rounded-lg bg-white/60 px-3 py-2 text-[11px] text-ink-soft">
              还没拆步骤，点「编辑」就能加子任务。
            </p>
          )}

          {task.note && (
            <div>
              <p className="text-[11px] tracking-[0.16em] text-ink-soft">备注</p>
              <p className="mt-1 rounded-lg bg-white/70 px-3 py-2 text-sm leading-relaxed">
                {task.note}
              </p>
            </div>
          )}

          {(task.assignee || task.deliverable) && (
            <div className="flex flex-wrap gap-2 text-[11px]">
              {task.assignee && (
                <span className="rounded-lg bg-white/70 px-2.5 py-1.5">
                  <span className="text-ink-soft">关联人 </span>
                  {task.assignee}
                </span>
              )}
              {task.deliverable && (
                <span className="min-w-0 rounded-lg bg-white/70 px-2.5 py-1.5">
                  <span className="text-ink-soft">交付物 </span>
                  <span className="break-all">{task.deliverable}</span>
                </span>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-ink-soft">安排到</span>
            <input
              type="date"
              value={task.due_date || ''}
              onChange={(event) => onAssign?.(event.target.value || null)}
              disabled={done}
              className="rounded-lg border border-line bg-white/85 px-2 py-1 text-[11px] outline-none transition focus:border-sun disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => onAssign?.(toKey(new Date()))}
              disabled={done}
              className="rounded-lg border border-line px-2 py-1 text-[11px] text-ink-soft transition hover:border-sun/60 hover:text-ink disabled:opacity-60"
            >
              今天
            </button>
            {task.due_date && !done && (
              <button
                type="button"
                onClick={() => onAssign?.(null)}
                className="rounded-lg border border-line px-2 py-1 text-[11px] text-ink-soft transition hover:border-sun/60 hover:text-ink"
              >
                清除
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={onEdit}
              className="rounded-lg border border-line px-3 py-1.5 text-[11px] text-ink transition hover:bg-cream"
            >
              编辑
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="rounded-lg px-3 py-1.5 text-[11px] text-ink-soft transition hover:bg-berry/10 hover:text-berry"
            >
              删除
            </button>
            {done && !task.local && (
              <span className="ml-auto text-[11px] text-ink-soft">已完成，不能撤回</span>
            )}
            {done && task.local && (
              <span className="ml-auto text-[11px] text-ink-soft">本地完成，搬库后同步</span>
            )}
          </div>
        </div>
      )}
    </article>
  )
}
