import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import MonthlyMeter from '../components/MonthlyMeter'
import CheckinCalendar from '../components/CheckinCalendar'
import CheckinModal from '../components/CheckinModal'
import TaskCard from '../components/TaskCard'
import GachaModal from '../components/GachaModal'
import Toast from '../components/Toast'
import CardFace from '../components/CardFace'
import { useAuth } from '../context/AuthContext'
import {
  completeTask,
  listDayCheckins,
  listEnergyLedger,
  listGachaRecords,
  listGoals,
  listTasks,
  openGacha,
  saveDayCheckin,
} from '../lib/api'
import { getCard } from '../data/cards'
import { CHECKIN_ENERGY } from '../lib/constants'
import { checkinName, fromKey, streakDays, toKey, typeOf } from '../lib/checkin'
import { backgroundUrl } from '../lib/assets'
import { BOARD_EXTRAS_KEY, BOARD_TASKS_KEY, dueDays, readStored } from '../lib/board'

const todayLabel = new Date().toLocaleDateString('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

const dayLabel = (key) =>
  fromKey(key).toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })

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

  // 打卡数据来自数据库，跟着账号走
  const [checkins, setCheckins] = useState({})
  const [checkinsLoading, setCheckinsLoading] = useState(true)
  // 累计获得的元气（从第一天到现在，不是本月），来自元气流水里所有正向记录
  const [totalEarned, setTotalEarned] = useState(0)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const todayKey = toKey(new Date())
  // 左侧面板当前看的是哪一天，默认今天
  const [selectedKey, setSelectedKey] = useState(todayKey)

  // 元气粒子的飞行参数与落地涟漪
  const energyRef = useRef(null)
  const timersRef = useRef([])
  const [flight, setFlight] = useState(null)
  const [energyPulse, setEnergyPulse] = useState(false)

  useEffect(
    () => () => {
      timersRef.current.forEach(clearTimeout)
    },
    [],
  )

  const refresh = useCallback(async () => {
    const [nextGoals, nextTasks, nextRecords] = await Promise.all([
      listGoals(),
      listTasks(),
      listGachaRecords(4),
    ])
    setGoals(nextGoals)
    setTasks(nextTasks)
    setRecords(nextRecords)

    // 打卡单独兜底：表还没建时不该把整页拖垮，给一句能照做的提示
    try {
      const rows = await listDayCheckins()
      setCheckins(
        Object.fromEntries(
          rows.map((row) => [row.day, { type: row.type, label: row.label, note: row.note }]),
        ),
      )
    } catch (err) {
      if (err?.code === '42P01' || /relation .* does not exist/i.test(err?.message || '')) {
        setError('打卡还差一张表：请在 Supabase → SQL Editor 里重新运行 supabase/schema.sql（可重复执行）')
      } else {
        setError(`打卡数据读取失败：${err.message}`)
      }
    } finally {
      setCheckinsLoading(false)
    }

    try {
      const ledger = await listEnergyLedger()
      setTotalEarned(
        ledger
          .filter((row) => (row.delta ?? 0) > 0)
          .reduce((sum, row) => sum + row.delta, 0),
      )
    } catch {
      // 累计数字拿不到不影响打卡主流程，保持上一次的值即可
    }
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

  // 从今天的格子飞出一个「+N」，落到顶部累计元气上
  function flyEnergy(gain = CHECKIN_ENERGY) {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (reduceMotion) return

    const cell = document.querySelector(`[data-day="${todayKey}"]`)
    const meter = energyRef.current
    if (!cell || !meter) return

    const from = cell.getBoundingClientRect()
    const to = meter.getBoundingClientRect()
    const startX = from.left + from.width / 2
    const startY = from.top + from.height / 2

    setFlight({
      id: Date.now(),
      x: startX,
      y: startY,
      dx: to.left + 30 - startX,
      dy: to.top + 34 - startY,
      gain,
    })

    timersRef.current.push(setTimeout(() => setEnergyPulse(true), 640))
    timersRef.current.push(setTimeout(() => setEnergyPulse(false), 1200))
    timersRef.current.push(setTimeout(() => setFlight(null), 900))
  }

  async function handleCheckin({ type, label, note }) {
    if (!user || saving) return
    setSaving(true)

    try {
      const { created, energyGained } = await saveDayCheckin(user.id, {
        day: todayKey,
        type,
        label,
        note,
      })

      setCheckins((prev) => ({ ...prev, [todayKey]: { type, label, note } }))
      setSelectedKey(todayKey)
      setModalOpen(false)
      await refreshProfile()

      if (created) flyEnergy(energyGained)
      setFlash(created ? `元气 +${energyGained}` : '今天的手账换了一页')
    } catch (err) {
      setFlash(err.message)
    } finally {
      setSaving(false)
    }
  }

  const monthPrefix = todayKey.slice(0, 7)
  const monthCount = Object.keys(checkins).filter((key) => key.startsWith(monthPrefix)).length
  const streak = streakDays(checkins)
  const now = new Date()
  const monthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

  const goalTitle = (goalId) => goals.find((goal) => goal.id === goalId)?.title || ''
  const pending = tasks.filter((task) => !task.is_done)
  const doneToday = tasks.filter(
    (task) => task.is_done && task.done_at && new Date(task.done_at) >= startOfToday(),
  )
  const heavyPending = pending.filter((task) => task.type === 'heavy').length

  // 待办页把任务指派到某天后，日历上给那一天标一个小圆点
  const taskDays = useMemo(() => {
    const extras = readStored(BOARD_EXTRAS_KEY, {})
    const local = readStored(BOARD_TASKS_KEY, [])
    const all = [...(Array.isArray(local) ? local : []), ...tasks]
    return dueDays(all, extras && typeof extras === 'object' ? extras : {})
  }, [tasks])

  const isTodaySelected = selectedKey === todayKey
  const selectedInfo = checkins[selectedKey]
  const selectedType = selectedInfo ? typeOf(selectedInfo.type) : null

  return (
    <>
      {/* 打卡页背景：整屏铺开，盖一层米色薄纱保证卡片和文字读得清。
          必须放在 animate-rise 容器外面，否则 transform 会让 fixed 相对容器定位。 */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${backgroundUrl('打卡.jpg')})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-gradient-to-b from-cream/65 via-cream/60 to-cream/75"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <div className="mx-auto w-full max-w-5xl">
        <header className="animate-rise flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm text-ink-soft">{todayLabel}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">打卡</h1>
          </div>
          <p className="text-sm text-ink-soft">
            待完成 <span className="tabular-nums text-ink">{pending.length}</span> 件 · 今日已完成{' '}
            <span className="tabular-nums text-ink">{doneToday.length}</span> 件
          </p>
        </header>

        <div className="animate-rise mt-5">
          <div ref={energyRef} className={`rounded-2xl ${energyPulse ? 'animate-land' : ''}`}>
            <MonthlyMeter
              month={now.getMonth() + 1}
              monthCount={monthCount}
              monthDays={monthDays}
              totalEarned={totalEarned}
            />
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
        )}

        <div className="mt-6 grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
          {/* 左：当天面板（移动端排在日历后面，保证先看到日历） */}
          <aside className="order-2 rounded-[26px] bg-[#fffdf7]/88 p-5 shadow-[0_20px_44px_-32px_rgba(122,106,96,0.55)] ring-1 ring-white/70 backdrop-blur-[3px] lg:order-1 lg:sticky lg:top-24">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] tracking-[0.2em] text-ink-soft">
                  {isTodaySelected ? '今天' : '那一天'}
                </p>
                <h2 className="mt-1 text-lg font-semibold tracking-tight">
                  {dayLabel(selectedKey)}
                </h2>
              </div>
              {!isTodaySelected && (
                <button
                  type="button"
                  onClick={() => setSelectedKey(todayKey)}
                  className="shrink-0 rounded-full border border-line px-3 py-1 text-xs text-ink-soft transition hover:bg-cream hover:text-ink"
                >
                  回到今天
                </button>
              )}
            </div>

            {/* key 变了才重放一次淡入，不位移，避免切换时闪 */}
            <div key={selectedKey} className="mt-4 min-h-[320px] animate-fade space-y-4">
              {isTodaySelected ? (
                <>
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="w-full rounded-2xl bg-sun py-2.5 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03]"
                  >
                    {selectedInfo ? '修改今天的记录' : `今天打卡 +${CHECKIN_ENERGY}`}
                  </button>

                  {selectedInfo && (
                    <div className="flex items-center gap-2.5 rounded-2xl bg-white/70 px-3 py-2.5">
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm ${selectedType?.chip}`}
                      >
                        {selectedType?.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-medium">{checkinName(selectedInfo)}</p>
                        <p className="truncate text-[11px] text-ink-soft">
                          {selectedInfo.note || '今天没写备注'}
                        </p>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-medium">今日待办</h3>
                      <Link to="/goals" className="text-xs text-ink-soft hover:text-ink">
                        去拆解 →
                      </Link>
                    </div>

                    {loading ? (
                      <p className="mt-3 text-xs text-ink-soft">正在读取…</p>
                    ) : pending.length === 0 && doneToday.length === 0 ? (
                      <div className="mt-3 flex flex-col items-center gap-2 rounded-2xl bg-white/60 px-3 py-5 text-center">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-cream text-base">
                          🌱
                        </span>
                        <p className="text-[11px] leading-relaxed text-ink-soft">
                          还没有事件。先去「目标」里拆出第一个小事件吧。
                        </p>
                      </div>
                    ) : (
                      <div className="mt-2.5 space-y-2">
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
                          <p className="rounded-2xl bg-white/60 px-3 py-2.5 text-[11px] leading-relaxed text-ink-soft">
                            今天的事件都完成了。做点别的也很好，明天再来。
                          </p>
                        )}
                      </div>
                    )}

                    {doneToday.length > 0 && (
                      <div className="mt-3">
                        <p className="text-[11px] text-ink-soft">今天已完成 {doneToday.length} 件</p>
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
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-medium">最近获得</h3>
                      <Link to="/collection" className="text-xs text-ink-soft hover:text-ink">
                        图鉴 →
                      </Link>
                    </div>

                    {records.length === 0 ? (
                      <div className="mt-3 flex flex-col items-center gap-2 rounded-2xl bg-white/60 px-3 py-5 text-center">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-cream text-base">
                          🎁
                        </span>
                        <p className="text-[11px] leading-relaxed text-ink-soft">
                          完成重事件会立刻开出一个盲盒，卡片会出现在这里。
                        </p>
                      </div>
                    ) : (
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {records.map((record) => {
                          const card = getCard(record.card_id)
                          if (!card) return null
                          return <CardFace key={record.id} card={card} />
                        })}
                      </div>
                    )}
                  </div>

                  <dl className="flex items-center justify-between rounded-2xl bg-white/60 px-3 py-2.5 text-[11px] text-ink-soft">
                    <div className="text-center">
                      <dt>待完成</dt>
                      <dd className="mt-0.5 text-sm tabular-nums text-ink">{pending.length}</dd>
                    </div>
                    <div className="text-center">
                      <dt>重事件</dt>
                      <dd className="mt-0.5 text-sm tabular-nums text-ink">{heavyPending}</dd>
                    </div>
                    <div className="text-center">
                      <dt>已完成</dt>
                      <dd className="mt-0.5 text-sm tabular-nums text-ink">{doneToday.length}</dd>
                    </div>
                  </dl>
                </>
              ) : selectedInfo ? (
                <>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-base shadow-sm ${selectedType?.chip}`}
                    >
                      {selectedType?.icon}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{checkinName(selectedInfo)}</p>
                      <p className="text-[11px] text-ink-soft">
                        这天打卡 · 元气 +{CHECKIN_ENERGY}
                      </p>
                    </div>
                  </div>

                  <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm leading-relaxed">
                    {selectedInfo.note || '这天没写备注'}
                  </p>

                  <p className="text-[11px] leading-relaxed text-ink-soft">
                    过去的格子只能看，不能补签；想补的话，明天重新开始就好。
                  </p>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2.5 rounded-2xl bg-white/60 px-4 py-8 text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-cream text-lg">
                    🍃
                  </span>
                  <p className="text-[11px] leading-relaxed text-ink-soft">
                    这天没有打卡记录。过去的格子只能看，不能补签。
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5 space-y-1">
              {checkinsLoading && <p className="text-[11px] text-ink-soft">正在读取打卡记录…</p>}
              {streak > 0 && (
                <p className="text-sm font-medium">
                  已连续打卡 <span className="tabular-nums text-sun">{streak}</span> 天
                </p>
              )}
              <p className="text-[11px] leading-relaxed text-ink-soft">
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
          </aside>

          {/* 右：日历，占更大面积 */}
          <div className="order-1 lg:order-2">
            <CheckinCalendar
              checkins={checkins}
              selectedKey={selectedKey}
              onSelect={setSelectedKey}
              taskDays={taskDays}
            />
          </div>
        </div>
      </div>

      <CheckinModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={handleCheckin}
        busy={saving}
        dateLabel={todayLabel}
      />
      <GachaModal
        open={gacha.open}
        result={gacha.result}
        onClose={() => setGacha({ open: false, result: null })}
      />

      {flight && (
        <span
          key={flight.id}
          aria-hidden
          className="pointer-events-none fixed z-[60] animate-fly select-none text-2xl font-semibold text-sun drop-shadow-[0_2px_6px_rgba(245,158,66,0.35)]"
          style={{
            left: flight.x,
            top: flight.y,
            '--fly-x': `${flight.dx}px`,
            '--fly-y': `${flight.dy}px`,
          }}
        >
          +{flight.gain}
        </span>
      )}

      <Toast text={flash} />
    </>
  )
}
