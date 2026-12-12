import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  createGoal,
  createTask,
  deleteGoal,
  deleteTask,
  listGoals,
  listTasks,
} from '../lib/api'
import { TASK_TYPES, getType } from '../lib/constants'

const BADGE = {
  light: 'bg-mint/15 text-mint',
  medium: 'bg-sun-soft text-ink',
  heavy: 'bg-berry/10 text-berry',
}

function GoalCard({ goal, tasks, onAddTask, onDeleteTask, onDeleteGoal }) {
  const [name, setName] = useState('')
  const [type, setType] = useState('light')
  const [energy, setEnergy] = useState(getType('light').energy)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const meta = getType(goal.type)
  const doneCount = tasks.filter((task) => task.is_done).length

  function changeType(nextType) {
    setType(nextType)
    setEnergy(getType(nextType).energy)
  }

  async function submit(event) {
    event.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError('')
    try {
      await onAddTask(goal.id, {
        name: name.trim(),
        type,
        energyValue: Number(energy) || 0,
      })
      setName('')
      changeType('light')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-base font-semibold">{goal.title}</h2>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${BADGE[goal.type]}`}>
              {meta.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            {tasks.length === 0
              ? '还没有事件，从最小的一步开始拆'
              : `已拆 ${tasks.length} 个事件 · 完成 ${doneCount} 个`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`删除目标「${goal.title}」？它下面的事件会一起删除。`)) {
              onDeleteGoal(goal.id)
            }
          }}
          className="shrink-0 rounded-full px-3 py-1 text-xs text-ink-soft hover:bg-cream hover:text-berry"
        >
          删除
        </button>
      </div>

      <ul className="mt-4 space-y-2">
        {tasks.map((task) => {
          const taskMeta = getType(task.type)
          return (
            <li
              key={task.id}
              className="flex items-center gap-3 rounded-2xl bg-cream/60 px-3 py-2"
            >
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${BADGE[task.type]}`}>
                {taskMeta.label}
              </span>
              <span
                className={[
                  'min-w-0 flex-1 truncate text-sm',
                  task.is_done ? 'text-ink-soft line-through' : 'text-ink',
                ].join(' ')}
              >
                {task.name}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-ink-soft">
                {task.type === 'heavy' ? '开盒' : `+${task.energy_value}`}
              </span>
              <button
                type="button"
                onClick={() => onDeleteTask(task.id)}
                className="shrink-0 rounded-full px-2 text-xs text-line hover:text-berry"
                aria-label="删除事件"
              >
                ✕
              </button>
            </li>
          )
        })}
      </ul>

      <form onSubmit={submit} className="mt-4 flex flex-wrap items-center gap-2">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="加一个具体事件，例如：背 20 个单词"
          className="min-w-[12rem] flex-1 rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-sun"
        />
        <select
          value={type}
          onChange={(event) => changeType(event.target.value)}
          className="rounded-xl border border-line bg-white px-2 py-2 text-sm text-ink outline-none focus:border-sun"
        >
          {TASK_TYPES.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={0}
          max={10}
          value={energy}
          onChange={(event) => setEnergy(event.target.value)}
          className="w-16 rounded-xl border border-line bg-white px-2 py-2 text-center text-sm tabular-nums outline-none focus:border-sun"
          aria-label="元气值"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-ink px-4 py-2 text-sm text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {busy ? '加…' : '添加'}
        </button>
      </form>

      <p className="mt-2 text-xs text-ink-soft">
        {type === 'heavy'
          ? '重事件完成会立刻开一个盲盒，不占元气。'
          : getType(type).hint}
      </p>
      {error && <p className="mt-2 text-xs text-berry">{error}</p>}
    </section>
  )
}

export default function Goals() {
  const { user } = useAuth()
  const [goals, setGoals] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [type, setType] = useState('light')
  const [creating, setCreating] = useState(false)

  const refresh = useCallback(async () => {
    const [nextGoals, nextTasks] = await Promise.all([listGoals(), listTasks()])
    setGoals(nextGoals)
    setTasks(nextTasks)
  }, [])

  useEffect(() => {
    refresh()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [refresh])

  async function handleCreateGoal(event) {
    event.preventDefault()
    if (!title.trim() || !user) return
    setCreating(true)
    setError('')
    try {
      await createGoal(user.id, { title: title.trim(), type })
      setTitle('')
      setType('light')
      setShowForm(false)
      await refresh()
    } catch (err) {
      setError(err.message)
    } finally {
      setCreating(false)
    }
  }

  async function handleAddTask(goalId, payload) {
    if (!user) return
    await createTask(user.id, { goalId, ...payload })
    await refresh()
  }

  async function handleDeleteTask(taskId) {
    await deleteTask(taskId).catch((err) => setError(err.message))
    await refresh()
  }

  async function handleDeleteGoal(goalId) {
    await deleteGoal(goalId).catch((err) => setError(err.message))
    await refresh()
  }

  return (
    <div className="animate-rise space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">目标</h1>
          <p className="mt-1 text-sm text-ink-soft">
            大目标拆小，小事件攒元气。重事件一完成，当场开盒。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((open) => !open)}
          className="rounded-full bg-sun px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          {showForm ? '收起' : '新建目标'}
        </button>
      </header>

      {showForm && (
        <form
          onSubmit={handleCreateGoal}
          className="space-y-3 rounded-3xl border border-line bg-white p-6"
        >
          <label className="block text-sm text-ink-soft">
            目标名
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="例如：这学期把英语捡回来"
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-sun"
            />
          </label>
          <div>
            <p className="text-sm text-ink-soft">目标节奏</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {TASK_TYPES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setType(item.key)}
                  className={[
                    'rounded-xl border px-3 py-2 text-left text-xs transition-colors',
                    type === item.key
                      ? 'border-sun bg-sun-soft text-ink'
                      : 'border-line bg-white text-ink-soft hover:border-sun/60',
                  ].join(' ')}
                >
                  <span className="block text-sm font-medium">{item.label}</span>
                  <span className="mt-0.5 block">{item.hint}</span>
                </button>
              ))}
            </div>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="rounded-xl bg-sun px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {creating ? '创建中…' : '创建目标'}
          </button>
        </form>
      )}

      {error && (
        <p className="rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-ink-soft">正在读取你的目标…</p>
      ) : goals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-white/60 p-12 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-cream text-xl">
            🎯
          </span>
          <p className="mt-3 text-sm text-ink-soft">
            还没有目标。点右上角「新建目标」，写一个这学期真正想推进的事。
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              tasks={tasks.filter((task) => task.goal_id === goal.id)}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onDeleteGoal={handleDeleteGoal}
            />
          ))}
        </div>
      )}
    </div>
  )
}
