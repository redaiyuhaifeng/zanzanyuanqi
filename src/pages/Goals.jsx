import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import TaskNote from '../components/TaskNote'
import TaskDrawer from '../components/TaskDrawer'
import Toast from '../components/Toast'
import { listGoals, listTasks } from '../lib/api'
import { TASK_TYPES, getType } from '../lib/constants'
import { backgroundUrl } from '../lib/assets'

// 新建的待办先存在浏览器本地，接数据库前不会丢，但换设备看不到
const LOCAL_KEY = 'yuanqi.board.tasks.v1'

const todayLabel = new Date().toLocaleDateString('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

function loadLocalTasks() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    const list = JSON.parse(raw)
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

// 旧事件没有这些字段，先给一个默认值，等下一步能编辑了再改
function normalize(task) {
  return {
    category: 'other',
    urgency: 'mid',
    note: '',
    assignee: '',
    deliverable: '',
    ...task,
    subtasks: Array.isArray(task.subtasks) ? task.subtasks : [],
  }
}

function Lane({ title, hint, count, children }) {
  return (
    <section className="rounded-[18px] border border-dashed border-[#e7d7c2] bg-[#fffdf7]/70 p-3.5 backdrop-blur-[2px]">
      <header className="flex items-center justify-between px-1">
        <h2 className="text-sm font-medium">
          {title}
          <span className="ml-1.5 text-[11px] tabular-nums text-ink-soft">{count}</span>
        </h2>
        <span className="text-[11px] text-ink-soft">{hint}</span>
      </header>
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  )
}

export default function Goals() {
  const [goals, setGoals] = useState([])
  const [dbTasks, setDbTasks] = useState([])
  const [localTasks, setLocalTasks] = useState(loadLocalTasks)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [flash, setFlash] = useState('')

  useEffect(() => {
    let alive = true
    Promise.all([listGoals(), listTasks()])
      .then(([nextGoals, nextTasks]) => {
        if (!alive) return
        setGoals(nextGoals)
        setDbTasks(nextTasks.map(normalize))
      })
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(localTasks))
    } catch {
      // 浏览器禁用本地存储时，页面照样能用，只是刷新后不保留
    }
  }, [localTasks])

  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 2200)
    return () => clearTimeout(timer)
  }, [flash])

  const tasks = useMemo(() => [...localTasks, ...dbTasks], [localTasks, dbTasks])

  const goalTitle = (goalId) => goals.find((goal) => goal.id === goalId)?.title || ''
  const pending = tasks.filter((task) => !task.is_done)
  const done = tasks.filter((task) => task.is_done)
  const doneToday = done.filter(
    (task) => task.done_at && new Date(task.done_at) >= startOfToday(),
  ).length
  const heavyPending = pending.filter((task) => task.type === 'heavy').length

  const energyLine = TASK_TYPES.map((item) =>
    item.key === 'heavy' ? `${item.label}完成即开盒` : `${item.label} +${item.energy}`,
  ).join(' · ')

  function handleCreate(payload) {
    const task = normalize({
      id: `local-${Date.now()}`,
      user_id: null,
      goal_id: null,
      name: payload.name,
      type: payload.type,
      energy_value: getType(payload.type).energy,
      is_done: false,
      done_at: null,
      created_at: new Date().toISOString(),
      category: payload.category,
      urgency: payload.urgency,
      note: payload.note,
      assignee: payload.assignee,
      deliverable: payload.deliverable,
      subtasks: payload.subtasks,
    })

    setLocalTasks((prev) => [task, ...prev])
    setDrawerOpen(false)
    setFlash('贴好了，先做第一步吧')
  }

  return (
    <>
      {/* 背景层：整屏铺开，必须在 animate-rise 容器外，否则 fixed 会跟着容器定位 */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${backgroundUrl('今日.jpg')})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-gradient-to-b from-cream/70 via-cream/62 to-cream/78"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <header className="animate-rise flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink-soft">{todayLabel}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">待办</h1>
          <p className="mt-1 text-sm text-ink-soft">把大事拆成能动手的小步，一张一张贴上去。</p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="rounded-full bg-sun px-5 py-2.5 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03]"
        >
          ＋ 新建待办
        </button>
      </header>

      {error && (
        <p className="animate-rise mt-4 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
      )}

      <div className="animate-rise mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        {/* 左：任务看板 */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Lane title="待办" hint="还没开始" count={pending.length}>
            {loading ? (
              <p className="px-1 text-xs text-ink-soft">正在读取…</p>
            ) : pending.length === 0 ? (
              <p className="rounded-[10px] bg-white/55 px-3 py-7 text-center text-[11px] leading-relaxed text-ink-soft">
                还没有待办。点右上角「新建待办」，先贴一张便利贴上去。
              </p>
            ) : (
              pending.map((task) => (
                <TaskNote key={task.id} task={task} goalTitle={goalTitle(task.goal_id)} />
              ))
            )}
          </Lane>

          <Lane title="已完成" hint="翻过去的一页" count={done.length}>
            {loading ? (
              <p className="px-1 text-xs text-ink-soft">正在读取…</p>
            ) : done.length === 0 ? (
              <p className="rounded-[10px] bg-white/55 px-3 py-7 text-center text-[11px] leading-relaxed text-ink-soft">
                还没有完成的事。做完一件，它会挪到这一栏。
              </p>
            ) : (
              done.map((task) => (
                <TaskNote key={task.id} task={task} goalTitle={goalTitle(task.goal_id)} />
              ))
            )}
          </Lane>
        </div>

        {/* 右：概览与快捷入口 */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="rounded-[20px] bg-[#fffdf7]/88 p-4 shadow-[0_20px_44px_-34px_rgba(122,106,96,0.6)] ring-1 ring-white/70 backdrop-blur-[3px]">
            <p className="text-[11px] tracking-[0.2em] text-ink-soft">今日概览</p>
            <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl bg-white/70 py-2">
                <dt className="text-[11px] text-ink-soft">待办</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{pending.length}</dd>
              </div>
              <div className="rounded-xl bg-white/70 py-2">
                <dt className="text-[11px] text-ink-soft">重事件</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{heavyPending}</dd>
              </div>
              <div className="rounded-xl bg-white/70 py-2">
                <dt className="text-[11px] text-ink-soft">今日完成</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{doneToday}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-[20px] bg-[#fffdf7]/88 p-4 shadow-[0_20px_44px_-34px_rgba(122,106,96,0.6)] ring-1 ring-white/70 backdrop-blur-[3px]">
            <p className="text-[11px] tracking-[0.2em] text-ink-soft">快速跳转</p>
            <div className="mt-2 space-y-1.5">
              <Link
                to="/todo"
                className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 text-sm transition hover:bg-white"
              >
                <span>打开打卡日历</span>
                <span className="text-ink-soft">→</span>
              </Link>
              <Link
                to="/gacha"
                className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 text-sm transition hover:bg-white"
              >
                <span>去开盲盒</span>
                <span className="text-ink-soft">→</span>
              </Link>
            </div>
          </section>

          <section className="rounded-[20px] border border-dashed border-[#e7d7c2] px-4 py-3 text-[11px] leading-relaxed text-ink-soft">
            {energyLine}。
            <br />
            这里新建的待办先存在这台设备的浏览器里，接上数据库后会跨设备同步；子任务的勾选、编辑和删除在下一步开放。
          </section>
        </aside>
      </div>

      <TaskDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onCreate={handleCreate}
      />
      <Toast text={flash} />
    </>
  )
}
