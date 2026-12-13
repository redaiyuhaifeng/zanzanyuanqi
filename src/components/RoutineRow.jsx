export default function RoutineRow({
  routine,
  done,
  busy,
  showEdit = false,
  onComplete,
  onEdit,
}) {
  const habit = Boolean(routine.is_habit)

  return (
    <div
      onClick={() => {
        if (!showEdit && !done && !busy) onComplete?.()
      }}
      className={`flex items-center gap-3 rounded-[18px] px-4 py-3.5 ring-1 transition ${
        done
          ? 'bg-[#f7efe2]/80 ring-[#eee0ce]'
          : 'bg-[#fffdf7] ring-[#f0e3d6] shadow-[0_16px_26px_-24px_rgba(122,106,96,0.75)]'
      } ${done || showEdit ? '' : 'cursor-pointer hover:ring-sun/50'}`}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          if (!done && !busy) onComplete?.()
        }}
        disabled={done || busy}
        aria-label={done ? '今天已完成' : '完成这条日常'}
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-dashed text-base transition ${
          done
            ? 'border-mint bg-mint text-white'
            : busy
              ? 'cursor-wait border-sun/60 text-sun'
              : 'border-line text-transparent hover:border-sun hover:text-sun'
        }`}
      >
        {done ? '✓' : busy ? '…' : '✓'}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={`text-base font-medium leading-snug ${
            done ? 'text-ink-soft line-through' : 'text-ink'
          }`}
        >
          {routine.name}
        </p>
        <p className="mt-0.5 text-sm text-ink-soft">
          {habit ? (done ? '习惯日常 · 今天已完成，明天见' : '习惯日常 · 每天一次') : done ? '已完成' : '一次性日常'}
        </p>
      </div>

      {showEdit && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            onEdit?.()
          }}
          aria-label="编辑这条日常"
          className="shrink-0 rounded-lg px-2.5 py-1.5 text-sm text-ink-soft transition hover:bg-cream hover:text-ink"
        >
          编辑
        </button>
      )}
    </div>
  )
}
