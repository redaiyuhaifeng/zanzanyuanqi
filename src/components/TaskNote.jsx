import { getType } from '../lib/constants'
import { dueLabel, isOverdue } from '../lib/board'

const CATEGORY = {
  study: { label: '学习', icon: '📚' },
  life: { label: '生活', icon: '🌿' },
  work: { label: '工作', icon: '💼' },
  other: { label: '其他', icon: '✨' },
}

// 紧急程度：高用红虚线框，中用黄虚线框，低用灰虚线框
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

// 每张便利贴给一个固定的小角度，按 id 算出来，刷新也不会变
function tiltOf(id = '') {
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 1000
  }
  return ((hash % 5) - 2) * 0.8
}

export default function TaskNote({ task, goalTitle, busy, onOpen, onComplete }) {
  const meta = getType(task.type)
  const category = CATEGORY[task.category] || CATEGORY.other
  const urgency = URGENCY[task.urgency] || URGENCY.mid
  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : []
  const doneSubtasks = subtasks.filter((item) => item.done).length
  const percent = subtasks.length ? Math.round((doneSubtasks / subtasks.length) * 100) : 0
  const done = Boolean(task.is_done)

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen?.()
        }
      }}
      style={{ transform: `rotate(${tiltOf(task.id)}deg)` }}
      className={[
        'relative cursor-pointer rounded-[6px] bg-[#fffdf3] px-4 pb-3.5 pt-4 outline-none',
        'shadow-[0_16px_26px_-22px_rgba(122,106,96,0.85),inset_0_1px_0_rgba(255,255,255,0.9)]',
        'ring-1 ring-[#f2e4d1] transition-shadow hover:shadow-[0_18px_30px_-20px_rgba(122,106,96,0.9)]',
        'focus-visible:ring-2 focus-visible:ring-sun/60',
        done ? 'opacity-65' : '',
      ].join(' ')}
    >
      {/* 顶端的一小条胶带 */}
      <span
        aria-hidden
        className="absolute -top-1.5 left-6 h-3.5 w-12 -rotate-2 rounded-[2px] bg-[#f7e9d2]/80"
      />

      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            if (!done) onComplete?.()
          }}
          disabled={done || busy}
          aria-label={done ? '已完成' : '标记完成'}
          className={[
            'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-dashed text-[11px] transition',
            done
              ? 'border-mint bg-mint text-white'
              : busy
                ? 'cursor-wait border-sun/60 text-sun'
                : 'border-line text-transparent hover:border-sun hover:text-sun',
          ].join(' ')}
        >
          {done ? '✓' : busy ? '…' : '✓'}
        </button>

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

      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-soft">
        <span className={`rounded-full px-2 py-0.5 ${BADGE[task.type]}`}>{meta.label}</span>
        {task.type === 'heavy' && (
          <span className="rounded-full bg-berry/10 px-2 py-0.5 text-berry">🎁 开盒</span>
        )}
        {task.status === 'doing' && !done && (
          <span className="rounded-full bg-sun-soft px-2 py-0.5 text-[#8a6427]">进行中</span>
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
        <span className="min-w-0 truncate">
          <span aria-hidden className="mr-0.5">
            {category.icon}
          </span>
          {category.label}
        </span>
        {goalTitle && <span className="min-w-0 truncate">· {goalTitle}</span>}
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] text-ink-soft">
          <span>
            {subtasks.length > 0 ? `${doneSubtasks}/${subtasks.length} 个子任务已完成` : '还没有子任务'}
          </span>
          {task.type !== 'heavy' && (
            <span className="tabular-nums text-sun">+{task.energy_value}</span>
          )}
        </div>

        {subtasks.length > 0 && (
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#efe1cf]">
            <div
              className="h-full rounded-full bg-sun transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
      </div>
    </article>
  )
}
