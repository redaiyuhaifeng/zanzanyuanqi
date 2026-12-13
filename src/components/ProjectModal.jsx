import { useEffect, useState } from 'react'
import { BOX_TYPES, PROJECT_DURATIONS, boxTypeOfDays, durationOf } from '../lib/constants'
import { addDaysKey, daysUntil } from '../lib/dates'

export default function ProjectModal({ open, busy, activeCount, limit, onClose, onSubmit }) {
  const [name, setName] = useState('')
  const [duration, setDuration] = useState('week')
  const [due, setDue] = useState(addDaysKey(7))

  useEffect(() => {
    if (!open) return
    setName('')
    setDuration('week')
    setDue(addDaysKey(7))
  }, [open])

  if (!open) return null

  const days = daysUntil(due)
  const box = BOX_TYPES[boxTypeOfDays(days ?? 0)]
  const full = activeCount >= limit

  function handleSubmit(event) {
    event.preventDefault()
    if (!name.trim() || !due || busy || full) return
    onSubmit({ name: name.trim(), duration, dueDate: due, boxType: boxTypeOfDays(days ?? 0) })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="新建项目"
      onClick={onClose}
      className="fixed inset-0 z-[60] overflow-y-auto bg-ink/25 px-4 py-8 backdrop-blur-[2px]"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        className="animate-pop mx-auto w-full max-w-lg rounded-[24px] bg-[#fffdf7] p-6 shadow-[0_30px_60px_-30px_rgba(88,70,58,0.5)] ring-1 ring-white/70"
      >
        <p className="text-sm tracking-[0.2em] text-ink-soft">项目</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">新建项目</h2>
        <p className="mt-1.5 text-sm text-ink-soft">
          正在进行的项目 {activeCount}/{limit} 个。
        </p>

        <label className="mt-5 block">
          <span className="text-sm text-ink-soft">项目名称（必填）</span>
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            placeholder="比如：做完毕业设计初稿"
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-4 py-3 text-base outline-none transition focus:border-sun"
          />
        </label>

        <div className="mt-5">
          <span className="text-sm text-ink-soft">时长分类（必选）</span>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {PROJECT_DURATIONS.map((item) => {
              const active = duration === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setDuration(item.key)
                    setDue(addDaysKey(durationOf(item.key).days))
                  }}
                  aria-pressed={active}
                  className={`rounded-xl px-2 py-3 text-center text-base transition ${
                    active
                      ? 'bg-sun text-white shadow-[0_10px_18px_-14px_rgba(245,158,66,0.9)]'
                      : 'border border-line bg-white/70 text-ink-soft hover:text-ink'
                  }`}
                >
                  {item.label}
                  <span
                    className={`mt-0.5 block text-xs ${active ? 'text-white/85' : 'text-ink-soft'}`}
                  >
                    {item.hint}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <label className="mt-5 block">
          <span className="text-sm text-ink-soft">截止日期（必填）</span>
          <input
            type="date"
            value={due}
            onChange={(event) => setDue(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-4 py-3 text-base outline-none transition focus:border-sun"
          />
        </label>

        <p className="mt-2 text-sm text-ink-soft">
          按今天算还有 <span className="tabular-nums text-ink">{days ?? 0}</span> 天，完成后掉落{' '}
          <span className="font-medium text-ink">
            {box.icon} {box.label}
          </span>
          （≤7 天盲卡 · ≤60 天盲袋 · 更长盲盒）。
        </p>

        <p className="mt-5 rounded-[16px] bg-[#fbf3e6] px-4 py-3.5 text-sm leading-relaxed text-[#7a6450]">
          小元想看到真实的努力，完成项目时记得带上你的成果证明来见我哦！
        </p>

        {full && (
          <p className="mt-4 rounded-xl bg-berry/10 px-4 py-3 text-sm text-berry">
            最多同时进行 {limit} 个项目，先结算或删掉一个再来。
          </p>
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
            disabled={!name.trim() || !due || busy || full}
            className="flex-1 rounded-xl bg-sun py-3 text-base font-medium text-white transition hover:brightness-[1.03] disabled:opacity-45"
          >
            {busy ? '创建中…' : '建好它'}
          </button>
        </div>
      </form>
    </div>
  )
}
