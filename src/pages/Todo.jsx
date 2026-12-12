import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import EnergyMeter from '../components/EnergyMeter'
import CheckinCalendar from '../components/CheckinCalendar'
import CheckinModal from '../components/CheckinModal'
import TaskCard from '../components/TaskCard'
import GachaModal from '../components/GachaModal'
import Toast from '../components/Toast'
import CardFace from '../components/CardFace'
import { useAuth } from '../context/AuthContext'
import {
  completeTask,
  listGachaRecords,
  listGoals,
  listTasks,
  openGacha,
} from '../lib/api'
import { getCard } from '../data/cards'
import { streakDays, toKey } from '../lib/checkin'
import { backgroundUrl } from '../lib/assets'

const todayLabel = new Date().toLocaleDateString('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

// 演示用假打卡：接真实数据前，先让日历上有几张贴纸可看。
// 接后端时把 useState(demoCheckins) 改成 useState({})，并删掉本函数。
function demoCheckins() {
  const now = new Date()
  const picks = [
    [2, 'study', '背了 40 个单词，图书馆四楼靠窗那排'],
    [4, 'move', '绕操场跑了两公里，风很大'],
    [7, 'relax', ''],
    [9, 'study', '把这周的实验报告写完了'],
    [11, 'shop', '买了块新橡皮，顺便奖励自己一杯奶茶'],
  ]

  const result = {}
  for (const [day, type, note] of picks) {
    if (day >= now.getDate()) continue
    result[toKey(new Date(now.getFullYear(), now.getMonth(), day))] = { type, note }
  }
  return result
}

function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

export default function Todo() {
  const { user, profile, refreshProfile } = useAuth()
  const [goals, setGoals] = useState([])
  const [tasks, setTasks] = useState([])
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [completingId, setCompletingId] = useState(null)
  const [gacha, setGacha] = useState({ open: false, result: null })
  const [flash, setFlash] = useState('')

  // 打卡先走前端状态；+2 的元气也只是本地演示加数，刷新后会回到数据库里的真实值
  const [checkins, setCheckins] = useState(demoCheckins)
  const [modalOpen, setModalOpen] = useState(false)
  const [localBonus, setLocalBonus] = useState(0)
  const todayKey = toKey(new Date())

  const refresh = useCallback(async () => {
    const [nextGoals, nextTasks, nextRecords] = await Promise.all([
      listGoals(),
      listTasks(),
      listGachaRecords(4),
    ])
    setGoals(nextGoals)
    setTasks(nextTasks)
    setRecords(nextRecords)
  }, [])

  useEffect(() => {
    refresh()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [refresh])

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(''), 2200)
    return () => clearTimeout(timer)
  }, [flash])

  async function handleComplete(task) {
    if (!user || completingId) return
    setCompletingId(task.id)
    setError('')

    try {
      const { energyGained, needsGacha } = await completeTask(user.id, task)

      if (needsGacha) {
        const result = await openGacha(user.id, 'heavy')
        setGacha({ open: true, result })
      } else if (energyGained > 0) {
        setFlash(`元气 +${energyGained}`)
      }

      await Promise.all([refresh(), refreshProfile()])
    } catch (err) {
      setFlash(err.message)
    } finally {
      setCompletingId(null)
    }
  }

  function handleCheckin({ type, label, note }) {
    const already = Boolean(checkins[todayKey])
    setCheckins((prev) => ({ ...prev, [todayKey]: { type, label, note } }))
    if (!already) setLocalBonus((value) => value + 2)
    setModalOpen(false)
    setFlash(already ? '今天的手账换了一页' : '元气 +2')
  }

  const monthPrefix = todayKey.slice(0, 7)
  const monthCount = Object.keys(checkins).filter((key) => key.startsWith(monthPrefix)).length
  const streak = streakDays(checkins)

  const goalTitle = (goalId) => goals.find((goal) => goal.id === goalId)?.title || ''
  const pending = tasks.filter((task) => !task.is_done)
  const doneToday = tasks.filter(
    (task) => task.is_done && task.done_at && new Date(task.done_at) >= startOfToday(),
  )
  const heavyPending = pending.filter((task) => task.type === 'heavy').length

  return (
    <>
      {/* 打卡页背景：整屏铺开，盖一层米色薄纱保证卡片和文字读得清。
          必须放在 animate-rise 容器外面，否则 transform 会让 fixed 相对容器定位。 */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-cover bg-center"
        style={{ backgroundImage: `url(${backgroundUrl('打卡.jpg')})` }}
      />
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-cream/70" />

      <div className="animate-rise space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm text-ink-soft">{todayLabel}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">打卡</h1>
        </div>
        <p className="text-sm text-ink-soft">
          待完成 <span className="tabular-nums text-ink">{pending.length}</span> 件 · 今日已完成{' '}
          <span className="tabular-nums text-ink">{doneToday.length}</span> 件
        </p>
      </header>

      <div className="mx-auto w-full max-w-3xl">
        <EnergyMeter energy={(profile?.energy ?? 0) + localBonus} flat />
      </div>

      <CheckinCalendar checkins={checkins} onPickToday={() => setModalOpen(true)} />

      <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-1">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sun-soft text-lg">
          🌱
        </span>
        <div className="space-y-0.5">
          {streak > 0 && (
            <p className="text-sm font-medium">
              已连续打卡 <span className="tabular-nums text-sun">{streak}</span> 天
            </p>
          )}
          <p className="text-sm leading-relaxed text-ink-soft">
            {monthCount > 0 ? (
              <>
                这个月，你有{' '}
                <span className="font-medium tabular-nums text-ink">{monthCount}</span>{' '}
                天在默默积攒元气哦
              </>
            ) : (
              '这个月还没打过卡，点一下今天那个虚线格子试试'
            )}
          </p>
        </div>
      </div>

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
                  onComplete={() => handleComplete(task)}
                  completing={completingId === task.id}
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
            <div className="flex items-center justify-between">
              <h2 className="font-medium">最近获得</h2>
              <Link to="/collection" className="text-xs text-ink-soft hover:text-ink">
                图鉴 →
              </Link>
            </div>

            {records.length === 0 ? (
              <div className="mt-6 flex flex-col items-center gap-3 py-6 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cream text-xl">
                  🎁
                </span>
                <p className="text-sm text-ink-soft">
                  完成重事件会立刻开出一个盲盒，卡片会出现在这里。
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {records.map((record) => {
                  const card = getCard(record.card_id)
                  if (!card) return null
                  return <CardFace key={record.id} card={card} />
                })}
              </div>
            )}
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
              点圆圈就算完成。重事件会当场开盒，轻事件攒元气。
            </p>
          </div>
        </section>
      </div>

      <CheckinModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={handleCheckin}
        dateLabel={todayLabel}
      />
      <GachaModal
        open={gacha.open}
        result={gacha.result}
        onClose={() => setGacha({ open: false, result: null })}
      />
      <Toast text={flash} />
      </div>
    </>
  )
}
