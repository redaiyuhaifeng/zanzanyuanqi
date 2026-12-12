import { getType } from '../lib/constants'

const BADGE = {
  light: 'bg-mint/15 text-mint',
  medium: 'bg-sun-soft text-ink',
  heavy: 'bg-berry/10 text-berry',
}

export default function TaskCard({ task, goalTitle, onComplete, completing }) {
  const meta = getType(task.type)
  const done = task.is_done
  const canFinish = Boolean(onComplete) && !done && !completing

  return (
    <div
      className={[
        'flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors',
        done ? 'border-line bg-cream/60' : 'border-line bg-white',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={onComplete}
        disabled={!canFinish}
        aria-label={done ? '已完成' : '标记完成'}
        className={[
          'grid h-8 w-8 shrink-0 place-items-center rounded-full border text-sm transition-colors',
          done
            ? 'border-mint bg-mint text-white'
            : canFinish
              ? 'border-line bg-cream text-ink-soft hover:border-sun hover:text-sun'
              : 'cursor-not-allowed border-line bg-cream text-line',
        ].join(' ')}
      >
        {done ? '✓' : completing ? '…' : ''}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={[
            'truncate text-sm',
            done ? 'text-ink-soft line-through' : 'text-ink',
          ].join(' ')}
        >
          {task.name}
        </p>
        <div className="mt-1 flex items-center gap-2 text-xs text-ink-soft">
          <span className={`rounded-full px-2 py-0.5 ${BADGE[task.type]}`}>
            {meta.label}
          </span>
          {goalTitle && <span className="truncate">{goalTitle}</span>}
        </div>
      </div>

      {task.type === 'heavy' ? (
        <span className="shrink-0 text-xs text-berry">完成即开盒</span>
      ) : (
        <span className="shrink-0 text-sm tabular-nums text-sun">
          +{task.energy_value}
        </span>
      )}
    </div>
  )
}
