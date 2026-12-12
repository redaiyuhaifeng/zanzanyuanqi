import { useEffect, useState } from 'react'
import { CHECKIN_TYPES } from '../lib/checkin'

const MAX_NOTE = 50

export default function CheckinDrawer({ open, onClose, onConfirm, dateLabel = '' }) {
  const [type, setType] = useState('')
  const [note, setNote] = useState('')

  // 每次打开都是崭新的一张便利贴
  useEffect(() => {
    if (!open) return
    setType('')
    setNote('')
  }, [open])

  useEffect(() => {
    if (!open) return undefined

    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)

    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  function handleConfirm() {
    if (!type) return
    onConfirm({ type, note: note.trim().slice(0, MAX_NOTE) })
  }

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden ${open ? '' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-ink/25 transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="今天打卡"
        inert={!open}
        className={`absolute inset-y-0 right-0 flex w-[min(92vw,380px)] flex-col bg-[#fffdf7] shadow-[-18px_0_40px_-28px_rgba(58,46,40,0.55)] transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex items-start justify-between gap-3 border-b border-line/80 px-6 py-5">
          <div>
            <p className="text-xs tracking-[0.18em] text-ink-soft">今天</p>
            <h2 className="mt-1 text-lg font-semibold">{dateLabel}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="grid h-8 w-8 place-items-center rounded-full text-ink-soft transition hover:bg-cream hover:text-ink"
          >
            ✕
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <div>
            <p className="text-sm font-medium">今天在攒什么元气</p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {CHECKIN_TYPES.map((item) => {
                const active = type === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setType(item.id)}
                    aria-pressed={active}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-2.5 transition ${
                      active
                        ? `${item.ring} ${item.soft} shadow-sm`
                        : 'border-transparent bg-white/70 hover:border-line'
                    }`}
                  >
                    <span className="text-lg leading-none">{item.icon}</span>
                    <span className={`text-[11px] ${active ? 'text-ink' : 'text-ink-soft'}`}>
                      {item.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="checkin-note" className="text-sm font-medium">
                今天的一句话
              </label>
              <span className="text-[11px] tabular-nums text-ink-soft">
                {note.length}/{MAX_NOTE}
              </span>
            </div>
            <textarea
              id="checkin-note"
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, MAX_NOTE))}
              maxLength={MAX_NOTE}
              rows={4}
              placeholder="写点什么记录今天吧…"
              className="mt-2 w-full resize-none rounded-2xl border border-line bg-white/80 px-4 py-3 text-sm leading-relaxed outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
            />
          </div>

          <p className="rounded-2xl bg-cream px-4 py-3 text-xs leading-relaxed text-ink-soft">
            打卡只记录今天，之前的格子补不了。断一天也不会扣元气。
          </p>
        </div>

        <footer className="border-t border-line/80 px-6 py-4">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!type}
            className="w-full rounded-2xl bg-sun py-3 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition disabled:bg-line disabled:text-ink-soft disabled:shadow-none"
          >
            {type ? '确认打卡' : '先选一个类型吧'}
          </button>
        </footer>
      </aside>
    </div>
  )
}
