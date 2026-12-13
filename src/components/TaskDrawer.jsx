import { useEffect, useState } from 'react'
import { TASK_TYPES, getType } from '../lib/constants'
import { toKey } from '../lib/checkin'

const CATEGORIES = [
  { key: 'study', label: '学习', icon: '📚' },
  { key: 'life', label: '生活', icon: '🌿' },
  { key: 'work', label: '工作', icon: '💼' },
  { key: 'other', label: '其他', icon: '✨' },
]

const URGENCIES = [
  { key: 'low', label: '低', chip: 'border-line text-ink-soft' },
  { key: 'mid', label: '中', chip: 'border-sun/70 bg-sun-soft/60 text-[#8a6427]' },
  { key: 'high', label: '高', chip: 'border-berry/70 bg-berry/5 text-berry' },
]

let seed = 0
const nextRowKey = () => {
  seed += 1
  return `row-${Date.now()}-${seed}`
}

const emptyRows = () => [{ id: nextRowKey(), name: '', done: false }]

export default function TaskDrawer({ open, initial, busy = false, onClose, onSubmit }) {
  const editing = Boolean(initial)

  const [name, setName] = useState('')
  const [type, setType] = useState('light')
  const [category, setCategory] = useState('study')
  const [advanced, setAdvanced] = useState(false)
  const [urgency, setUrgency] = useState('mid')
  const [note, setNote] = useState('')
  const [assignee, setAssignee] = useState('')
  const [deliverable, setDeliverable] = useState('')
  const [due, setDue] = useState('')
  const [rows, setRows] = useState(emptyRows)

  // 打开时：新建用空白页，编辑用原值
  useEffect(() => {
    if (!open) return
    setName(initial?.name || '')
    setType(initial?.type || 'light')
    setCategory(initial?.category || 'study')
    setAdvanced(editing)
    setUrgency(initial?.urgency || 'mid')
    setNote(initial?.note || '')
    setAssignee(initial?.assignee || '')
    setDeliverable(initial?.deliverable || '')
    setDue(initial?.due_date || '')
    setRows(
      initial?.subtasks?.length
        ? initial.subtasks.map((item) => ({
            id: item.id,
            name: item.name,
            done: Boolean(item.done),
          }))
        : emptyRows(),
    )
  }, [open, initial, editing])

  // 抽屉打开时锁滚动，并把滚动条宽度写进 --lock-gutter，页面背景层不会跟着缩放
  useEffect(() => {
    if (!open) return undefined

    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }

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

  function updateRow(id, value) {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, name: value } : row)))
  }

  function addRow() {
    setRows((prev) => [...prev, { id: nextRowKey(), name: '', done: false }])
  }

  function removeRow(id) {
    setRows((prev) => {
      if (prev.length <= 1) {
        return prev.map((row) => (row.id === id ? { ...row, name: '' } : row))
      }
      return prev.filter((row) => row.id !== id)
    })
  }

  const ready = name.trim().length > 0

  function handleSave() {
    if (!ready) return
    const subtasks = rows
      .filter((row) => row.name.trim())
      .map((row, index) => ({
        id: row.id.startsWith('row-') ? `step-${Date.now()}-${index}` : row.id,
        name: row.name.trim(),
        done: row.done,
      }))

    onSubmit({
      name: name.trim(),
      type,
      category,
      urgency,
      note: note.trim(),
      assignee: assignee.trim(),
      deliverable: deliverable.trim(),
      dueDate: due || null,
      subtasks,
    })
  }

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden ${open ? '' : 'pointer-events-none'}`}
      aria-hidden={!open}
    >
      {/* 一层很淡的暖色遮罩，点它收起抽屉 */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-[#3e2b23]/10 transition-opacity duration-200 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={editing ? '编辑待办' : '新建待办'}
        inert={!open}
        className={`absolute right-0 top-0 flex h-full w-[min(94vw,430px)] flex-col bg-[#fffdf7] shadow-[0_0_50px_-12px_rgba(58,46,40,0.35)] transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <header className="flex items-start justify-between gap-3 border-b border-line/70 px-5 py-4">
          <div>
            <p className="text-[11px] tracking-[0.2em] text-ink-soft">
              {editing ? '改一改这张' : '写一张新的'}
            </p>
            <h2 className="mt-1 text-lg font-semibold">{editing ? '编辑待办' : '新建待办'}</h2>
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

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <label className="block">
            <span className="text-sm font-medium">要做什么</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value.slice(0, 40))}
              maxLength={40}
              placeholder="例如：写完课程论文初稿"
              className="mt-1.5 w-full rounded-xl border border-line bg-white/85 px-3 py-2.5 text-sm outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
            />
          </label>

          <div>
            <p className="text-sm font-medium">这件事有多重</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {TASK_TYPES.map((item) => {
                const active = type === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setType(item.key)}
                    aria-pressed={active}
                    className={`rounded-xl border px-2 py-2 text-center transition ${
                      active
                        ? 'border-sun bg-sun-soft text-ink'
                        : 'border-line bg-white/70 text-ink-soft hover:border-sun/60'
                    }`}
                  >
                    <span className="block text-xs font-medium">{item.label}</span>
                    <span className="mt-0.5 block text-[10px]">
                      {item.key === 'heavy' ? '即开盒' : `+${item.energy} 元气`}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-ink-soft">{getType(type).hint}</p>
          </div>

          <div>
            <p className="text-sm font-medium">归到哪一类</p>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {CATEGORIES.map((item) => {
                const active = category === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setCategory(item.key)}
                    aria-pressed={active}
                    className={`flex flex-col items-center gap-1 rounded-xl border py-2 transition ${
                      active
                        ? 'border-sun bg-sun-soft text-ink'
                        : 'border-line bg-white/70 text-ink-soft hover:border-sun/60'
                    }`}
                  >
                    <span aria-hidden className="text-base leading-none">
                      {item.icon}
                    </span>
                    <span className="text-[11px]">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setAdvanced((open) => !open)}
              aria-expanded={advanced}
              className="w-full rounded-xl border border-dashed border-line px-3 py-2 text-left text-xs text-ink-soft transition hover:border-sun/60 hover:text-ink"
            >
              {advanced ? '收起高级设置 ▴' : '展开高级设置 ▾（紧急程度、备注、交付物、子任务）'}
            </button>

            {advanced && (
              <div className="mt-4 animate-pop space-y-4">
                <div>
                  <p className="text-xs text-ink-soft">紧急程度</p>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {URGENCIES.map((item) => {
                      const active = urgency === item.key
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setUrgency(item.key)}
                          aria-pressed={active}
                          className={`rounded-lg border px-2 py-1.5 text-xs transition ${
                            active ? item.chip : 'border-line bg-white/70 text-ink-soft'
                          }`}
                        >
                          {item.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-ink-soft">安排到哪天（日历上会标一个小圆点）</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <input
                      type="date"
                      value={due}
                      onChange={(event) => setDue(event.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-line bg-white/85 px-2 py-1.5 text-xs outline-none transition focus:border-sun"
                    />
                    <button
                      type="button"
                      onClick={() => setDue(toKey(new Date()))}
                      className="shrink-0 rounded-lg border border-line px-2.5 py-1.5 text-[11px] text-ink-soft transition hover:border-sun/60 hover:text-ink"
                    >
                      今天
                    </button>
                    <button
                      type="button"
                      onClick={() => setDue('')}
                      disabled={!due}
                      className="shrink-0 rounded-lg border border-line px-2.5 py-1.5 text-[11px] text-ink-soft transition hover:border-sun/60 hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      清除
                    </button>
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs text-ink-soft">备注</span>
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value.slice(0, 120))}
                    maxLength={120}
                    rows={2}
                    placeholder="想记下来的细节，比如截止时间、卡点…"
                    className="mt-1.5 w-full resize-none rounded-xl border border-line bg-white/85 px-3 py-2 text-sm leading-relaxed outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-xs text-ink-soft">关联人（选填）</span>
                    <input
                      value={assignee}
                      onChange={(event) => setAssignee(event.target.value.slice(0, 30))}
                      maxLength={30}
                      placeholder="和谁一起"
                      className="mt-1.5 w-full rounded-xl border border-line bg-white/85 px-3 py-2 text-sm outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-ink-soft">交付物（选填）</span>
                    <input
                      value={deliverable}
                      onChange={(event) => setDeliverable(event.target.value.slice(0, 120))}
                      maxLength={120}
                      placeholder="文档名或链接"
                      className="mt-1.5 w-full rounded-xl border border-line bg-white/85 px-3 py-2 text-sm outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
                    />
                  </label>
                </div>

                <div>
                  <div className="flex items-baseline justify-between">
                    <p className="text-xs text-ink-soft">拆成几步（子任务）</p>
                    <span className="text-[11px] text-ink-soft">回车加一行</span>
                  </div>
                  <div className="mt-1.5 space-y-1.5">
                    {rows.map((row, index) => (
                      <div key={row.id} className="flex items-center gap-1.5">
                        <span className="w-4 shrink-0 text-center text-[11px] tabular-nums text-ink-soft">
                          {index + 1}
                        </span>
                        <input
                          value={row.name}
                          onChange={(event) => updateRow(row.id, event.target.value.slice(0, 40))}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault()
                              addRow()
                            }
                          }}
                          maxLength={40}
                          placeholder="一小步，例如：列提纲"
                          className="min-w-0 flex-1 rounded-lg border border-line bg-white/85 px-2.5 py-1.5 text-sm outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
                        />
                        <button
                          type="button"
                          onClick={() => removeRow(row.id)}
                          aria-label="删掉这一行"
                          className="shrink-0 rounded-full px-1.5 text-xs text-line transition hover:text-berry"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={addRow}
                    className="mt-2 rounded-lg border border-dashed border-line px-3 py-1.5 text-xs text-ink-soft transition hover:border-sun/60 hover:text-ink"
                  >
                    ＋ 再加一行
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="flex gap-2 border-t border-line/70 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-line px-4 py-3 text-sm text-ink-soft transition hover:bg-cream"
          >
            再想想
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!ready || busy}
            className="flex-1 rounded-2xl bg-sun py-3 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-soft disabled:shadow-none"
          >
            {busy ? '保存中…' : editing ? '保存修改' : '贴到看板上'}
          </button>
        </footer>
      </aside>
    </div>
  )
}
