import { useEffect, useState } from 'react'

export default function RoutineModal({ open, initial, remaining, busy, onClose, onSubmit }) {
  const editing = Boolean(initial)
  const [name, setName] = useState('')
  const [isHabit, setIsHabit] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(initial?.name || '')
    setIsHabit(Boolean(initial?.is_habit))
  }, [open, initial])

  if (!open) return null

  function handleSubmit(event) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || busy) return
    onSubmit({ name: trimmed, isHabit })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editing ? '编辑日常' : '新建日常'}
      onClick={onClose}
      className="fixed inset-0 z-[60] overflow-y-auto bg-ink/25 px-4 py-10 backdrop-blur-[2px]"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        className="animate-pop mx-auto w-full max-w-md rounded-[24px] bg-[#fffdf7] p-6 shadow-[0_30px_60px_-30px_rgba(88,70,58,0.5)] ring-1 ring-white/70"
      >
        <p className="text-sm tracking-[0.2em] text-ink-soft">日常</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">
          {editing ? '改这条日常' : '新建一条日常'}
        </h2>

        <label className="mt-5 block">
          <span className="text-sm text-ink-soft">要做什么</span>
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={30}
            placeholder="比如：早起喝一杯温水"
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-4 py-3 text-base outline-none transition focus:border-sun"
          />
        </label>

        <div className="mt-5 flex items-start justify-between gap-4 rounded-[16px] bg-[#fbf3e6] px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-base font-medium">设为习惯日常</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              每天都能勾一次，今天勾完，明天自动变回未完成。
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isHabit}
            onClick={() => setIsHabit((value) => !value)}
            className={`relative mt-1 h-8 w-14 shrink-0 rounded-full transition ${
              isHabit ? 'bg-sun' : 'bg-line'
            }`}
          >
            <span
              className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
                isHabit ? 'left-7' : 'left-1'
              }`}
            />
          </button>
        </div>

        {!editing && remaining !== undefined && (
          <p className="mt-3 text-sm text-ink-soft">还能再加 {remaining} 个日常。</p>
        )}

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-line py-3 text-base text-ink-soft transition hover:bg-cream"
          >
            算了
          </button>
          <button
            type="submit"
            disabled={!name.trim() || busy}
            className="flex-1 rounded-xl bg-sun py-3 text-base font-medium text-white transition hover:brightness-[1.03] disabled:opacity-45"
          >
            {busy ? '保存中…' : '保存'}
          </button>
        </div>
      </form>
    </div>
  )
}
