import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import EnergyMeter from '../components/EnergyMeter'
import TaskCard from '../components/TaskCard'
import { useAuth } from '../context/AuthContext'
import { listGoals, listTasks } from '../lib/api'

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

export default function Today() {
  const { profile } = useAuth()
  const [goals, setGoals] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  const goalTitle = (goalId) => goals.find((goal) => goal.id === goalId)?.title || ''
  const pending = tasks.filter((task) => !task.is_done)
  const doneToday = tasks.filter(
    (task) => task.is_done && task.done_at && new Date(task.done_at) >= startOfToday(),
  )
  const heavyPending = pending.filter((task) => task.type === 'heavy').length

  return (
    <div className="animate-rise space-y-6">
      <header>
        <p className="text-sm text-ink-soft">{todayLabel}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          {profile?.nickname ? `${profile.nickname}，今天也攒一点点` : '今天也攒一点点元气'}
        </h1>
      </header>

      <EnergyMeter energy={profile?.energy ?? 0} />

      {error && (
        <p className="rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl border border-line bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">今日待办</h2>
            <Link to="/goals" className="text-sm text-ink-soft hover:text-ink">
              去拆解 →
            </Link>
          </div>

          {loading ? (
            <p className="mt-6 text-sm text-ink-soft">正在读取…</p>
          ) : pending.length === 0 && doneToday.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-3 py-8 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cream text-xl">
                🌱
              </span>
              <p className="text-sm text-ink-soft">
                还没有事件。先去「目标」里拆出第一个小事件吧。
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {pending.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  goalTitle={goalTitle(task.goal_id)}
                />
              ))}

              {pending.length === 0 && (
                <p className="rounded-2xl bg-cream px-4 py-3 text-sm text-ink-soft">
                  今天的事件都完成了。做点别的也很好，明天再来。
                </p>
              )}
            </div>
          )}

          {doneToday.length > 0 && (
            <div className="mt-6">
              <p className="text-xs text-ink-soft">今天已经完成 {doneToday.length} 件</p>
              <div className="mt-2 space-y-2">
                {doneToday.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    goalTitle={goalTitle(task.goal_id)}
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="space-y-6">
          <div className="rounded-3xl border border-line bg-white p-6">
            <h2 className="font-medium">最近获得</h2>
            <div className="mt-6 flex flex-col items-center gap-3 py-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cream text-xl">
                🎁
              </span>
              <p className="text-sm text-ink-soft">
                完成重事件会立刻开出一个盲盒，卡片会出现在这里。
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-6">
            <h2 className="font-medium">今天的节奏</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-baseline justify-between">
                <dt className="text-ink-soft">待完成事件</dt>
                <dd className="tabular-nums">{pending.length}</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-ink-soft">其中重事件</dt>
                <dd className="tabular-nums">{heavyPending}</dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-ink-soft">今日已完成</dt>
                <dd className="tabular-nums">{doneToday.length}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-ink-soft">
              打卡与开盒会在下一步接入，现在的圆圈还不能点。
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
