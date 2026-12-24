import { useEffect, useState } from 'react'
import { CHECKIN_TYPES } from '../lib/checkin'

const MAX_NOTE = 50
const MAX_LABEL = 8

export default function CheckinModal({
  open,
  onClose,
  onConfirm,
  dateLabel = '',
  busy = false,
  isBackfill = false,
  remaining = null,
}) {
  const [type, setType] = useState('')
  const [label, setLabel] = useState('')
  const [note, setNote] = useState('')

  // 每次打开都是一张空白手账页
  useEffect(() => {
    if (!open) return
    setType('')
    setLabel('')
    setNote('')
  }, [open])

  useEffect(() => {
    if (!open) return undefined

    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }

    // 锁滚动会让滚动条消失、视口变宽；除了给 body 补内边距，
    // 还要把这个宽度告诉 fixed 背景层，否则背景会跟着重新缩放、看起来像抽了一下
    const gap = window.innerWidth - document.documentElement.clientWidth
    const previousOverflow = document.body.style.overflow
    const previousPadding = document.body.style.paddingRight
    const previousGutter = document.documentElement.style.getPropertyValue('--lock-gutter')

    document.body.style.overflow = 'hidden'
    if (gap > 0) {
      document.body.style.paddingRight = `${gap}px`
      document.documentElement.style.setProperty('--lock-gutter', `${gap}px`)
    }
    window.addEventListener('keydown', onKey)

    return () => {
      document.body.style.overflow = previousOverflow
      document.body.style.paddingRight = previousPadding
      document.documentElement.style.setProperty('--lock-gutter', previousGutter)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  // 选了「自定义」就必须先给它起个名字，否则确认按钮不亮
  const customMissing = type === 'custom' && label.trim().length === 0
  const ready = Boolean(type) && !customMissing

  function handleConfirm() {
    if (!ready || busy) return
    onConfirm({
      type,
      label: type === 'custom' ? label.trim().slice(0, MAX_LABEL) : '',
      note: note.trim().slice(0, MAX_NOTE),
    })
  }

  return (
    <div
      className={`fixed inset-0 z-50 grid place-items-center overflow-hidden p-4 ${
        open ? '' : 'pointer-events-none'
      }`}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 transition-opacity duration-200 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={isBackfill ? '补签' : '今天打卡'}
        inert={!open}
        className={`relative w-[min(92vw,440px)] max-h-[88vh] overflow-y-auto rounded-[26px] border border-line/70 bg-[#fffdf7] p-6 shadow-[0_26px_50px_-26px_rgba(58,46,40,0.45),0_2px_0_#f0e3d6] transition-all duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-2 scale-[0.96] opacity-0'
        }`}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs tracking-[0.18em] text-ink-soft">
              {isBackfill ? '补签' : '今天'}
            </p>
            <h2 className="mt-1 text-lg font-semibold">{dateLabel}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="-mr-1 -mt-1 grid h-8 w-8 place-items-center rounded-full text-ink-soft transition hover:bg-cream hover:text-ink"
          >
            ✕
          </button>
        </header>

        <div className="mt-5">
          <p className="text-sm font-medium">
            {isBackfill ? '那天在攒什么元气' : '今天在攒什么元气'}
          </p>
          <div className="mt-3 grid grid-cols-5 gap-1.5">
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

          {type === 'custom' && (
            <div className="mt-3 animate-pop">
              <div className="flex items-baseline justify-between">
                <label htmlFor="checkin-label" className="text-xs text-ink-soft">
                  给它起个名字
                </label>
                <span className="text-[11px] tabular-nums text-ink-soft">
                  {label.length}/{MAX_LABEL}
                </span>
              </div>
              <input
                id="checkin-label"
                value={label}
                onChange={(event) => setLabel(event.target.value.slice(0, MAX_LABEL))}
                maxLength={MAX_LABEL}
                placeholder="比如：练琴、画画、陪家人…"
                className="mt-1.5 w-full rounded-xl border border-line bg-white/80 px-3 py-2 text-sm outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
              />
            </div>
          )}

          {customMissing && (
            <p className="mt-2 text-[11px] text-berry">自定义要先写下它叫什么</p>
          )}
        </div>

        <div className="mt-4">
          <div className="flex items-baseline justify-between">
            <label htmlFor="checkin-note" className="text-sm font-medium">
              {isBackfill ? '那天的一句话' : '今天的一句话'}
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
            rows={3}
            placeholder={isBackfill ? '写点什么记录那天吧…' : '写点什么记录今天吧…'}
            className="mt-2 w-full resize-none rounded-2xl border border-line bg-white/80 px-4 py-3 text-sm leading-relaxed outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
          />
        </div>

        <p className="mt-3 rounded-2xl bg-cream px-4 py-2.5 text-[11px] leading-relaxed text-ink-soft">
          {isBackfill
            ? `补签计入连续打卡。${typeof remaining === 'number' ? `本月还剩 ${remaining} 次。` : ''}`
            : '断一天也不会扣元气。'}
        </p>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-line px-4 py-3 text-sm text-ink-soft transition hover:bg-cream"
          >
            再想想
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!ready || busy}
            className="flex-1 rounded-2xl bg-sun py-3 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-soft disabled:shadow-none"
          >
            {busy ? '保存中…' : isBackfill ? '确认补签' : '确认打卡'}
          </button>
        </div>
      </div>
    </div>
  )
}
