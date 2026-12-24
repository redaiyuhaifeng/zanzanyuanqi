import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import MonthlyMeter from '../components/MonthlyMeter'
import CheckinCalendar from '../components/CheckinCalendar'
import CheckinModal from '../components/CheckinModal'
import Toast from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import {
  backfillDayCheckin,
  listDayCheckins,
  listEnergyLedger,
  listMonthMakeupDays,
  listProjects,
  listRoutineLogs,
  listRoutines,
  saveDayCheckin,
  syncMonthCheckinRewards,
} from '../lib/api'
import { CHECKIN_ENERGY } from '../lib/constants'
import { GUARDIAN_DAILY_BONUS, MAKEUP_MONTHLY_LIMIT, isGuardian } from '../lib/membership'
import { checkinName, fromKey, streakDays, toKey, typeOf } from '../lib/checkin'
import { INNER_BACKGROUND_URL } from '../lib/assets'
import {
  CACHE_KEYS,
  hasCache,
  peekCache,
  refreshCache,
  setCache,
} from '../lib/cache'

const toCheckinMap = (rows = []) =>
  Object.fromEntries(
    rows.map((row) => [row.day, { type: row.type, label: row.label, note: row.note }]),
  )

const earnedFromLedger = (ledger = []) =>
  ledger
    .filter((row) => (row.delta ?? 0) > 0)
    .reduce((sum, row) => sum + row.delta, 0)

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

export default function Todo() {
  const { user, profile, patchProfile } = useAuth()
  const guardian = isGuardian(profile)
  const [routines, setRoutines] = useState(() => peekCache(CACHE_KEYS.routines) ?? [])
  const [logs, setLogs] = useState(() => peekCache(CACHE_KEYS.routineLogs) ?? [])
  const [projects, setProjects] = useState(() => peekCache(CACHE_KEYS.projects) ?? [])
  const [loading, setLoading] = useState(
    () =>
      !hasCache(CACHE_KEYS.routines) ||
      !hasCache(CACHE_KEYS.routineLogs) ||
      !hasCache(CACHE_KEYS.projects),
  )
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')

  // 打卡数据来自数据库，跟着账号走
  const [checkins, setCheckins] = useState(() =>
    toCheckinMap(peekCache(CACHE_KEYS.dayCheckins) ?? []),
  )
  const [checkinsLoading, setCheckinsLoading] = useState(
    () => !hasCache(CACHE_KEYS.dayCheckins),
  )
  // 累计获得的元气（从第一天到现在，不是本月），来自元气流水里所有正向记录
  const [totalEarned, setTotalEarned] = useState(() =>
    earnedFromLedger(peekCache(CACHE_KEYS.energyLedger) ?? []),
  )
  const hydratedRef = useRef(
    hasCache(CACHE_KEYS.routines) &&
      hasCache(CACHE_KEYS.routineLogs) &&
      hasCache(CACHE_KEYS.projects),
  )
  const checkinsHydratedRef = useRef(hasCache(CACHE_KEYS.dayCheckins))
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  // 本月已用补签次数（null 表示还没读到）
  const [makeupUsed, setMakeupUsed] = useState(null)
  // 当前正在补签的日期键
  const [backfillKey, setBackfillKey] = useState(null)
  const todayKey = toKey(new Date())
  // 左侧面板当前看的是哪一天，默认今天
  const [selectedKey, setSelectedKey] = useState(todayKey)

  // 元气粒子的飞行参数与落地涟漪
  const energyRef = useRef(null)
  const energyNumberRef = useRef(null)
  const timersRef = useRef([])
  const flightGainRef = useRef(0)
  const checkinMutationRef = useRef(0)
  const [flight, setFlight] = useState(null)
  const [energyPulse, setEnergyPulse] = useState(false)
  // 本次打卡成功的元气拆分提示（基础 / 守护者加成分开显示）
  const [awardNotice, setAwardNotice] = useState(null)

  useEffect(
    () => () => {
      timersRef.current.forEach(clearTimeout)
    },
    [],
  )

  // 月度签到奖励：自动发放到我的 · 待拆，并把新物品同步进待拆缓存
  const claimMonthRewards = useCallback(
    async (month, count) => {
      if (!user) return { granted: [], items: [] }
      try {
        const result = await syncMonthCheckinRewards(user.id, month, count)
        if (Array.isArray(result.items) && result.items.length > 0) {
          const cached = peekCache(CACHE_KEYS.shopItems)
          if (Array.isArray(cached)) {
            const known = new Set(cached.map((item) => item.id))
            setCache(CACHE_KEYS.shopItems, [
              ...cached,
              ...result.items.filter((item) => !known.has(item.id)),
            ])
          }
        }
        return result
      } catch (err) {
        return { granted: [], items: [], error: err }
      }
    },
    [user],
  )

  const refresh = useCallback(async () => {
    const currentKey = toKey(new Date())
    const monthPrefixNow = currentKey.slice(0, 7)
    const mutationToken = checkinMutationRef.current
    // 打卡单独兜底：表还没建时不该把整页拖垮，给一句能照做的提示
    const checkinsJob = refreshCache(CACHE_KEYS.dayCheckins, listDayCheckins)
      .then((rows) => {
        // 刷新期间本地刚打过卡，忽略这次旧结果，避免把乐观状态盖回去
        if (checkinMutationRef.current !== mutationToken) return
        setCheckins(toCheckinMap(rows))
        // 已经达到月度节点的打卡，打开页面时自动补发到待拆
        const monthTotal = rows.filter((row) => row.day.startsWith(monthPrefixNow)).length
        if (monthTotal >= 7) {
          claimMonthRewards(monthPrefixNow, monthTotal).then((result) => {
            if (result.granted?.length) {
              setFlash('本月签到奖励已放入我的 · 待拆')
            } else if (result.error?.message) {
              setFlash(result.error.message)
            }
          })
        }
      })
      .catch((err) => {
        if (checkinsHydratedRef.current) return
        if (err?.code === '42P01' || /relation .* does not exist/i.test(err?.message || '')) {
          setError('打卡数据暂时读取失败，请稍后再试')
        } else {
          setError(`打卡数据读取失败：${err.message}`)
        }
      })
      .finally(() => {
        setCheckinsLoading(false)
      })

    const ledgerJob = refreshCache(CACHE_KEYS.energyLedger, listEnergyLedger)
      .then((ledger) => {
        if (checkinMutationRef.current !== mutationToken) return
        setTotalEarned(earnedFromLedger(ledger))
      })
      .catch(() => {
        // 累计数字拿不到不影响打卡主流程，保持上一次的值即可
      })

    const makeupJob = listMonthMakeupDays()
      .then((days) => setMakeupUsed(days.length))
      .catch(() => {})

    const [nextRoutines, nextLogs, nextProjects] = await Promise.all([
      refreshCache(CACHE_KEYS.routines, listRoutines),
      refreshCache(CACHE_KEYS.routineLogs, listRoutineLogs),
      refreshCache(CACHE_KEYS.projects, listProjects),
    ])
    setRoutines(nextRoutines)
    setLogs(nextLogs)
    setProjects(nextProjects)

    await Promise.all([checkinsJob, ledgerJob, makeupJob])
  }, [claimMonthRewards])

  useEffect(() => {
    refresh()
      .catch((err) => {
        if (!hydratedRef.current) setError(err.message)
      })
      .finally(() => setLoading(false))
  }, [refresh])

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(''), 2200)
    return () => clearTimeout(timer)
  }, [flash])

  // 跳字匀速飞到「累计获得」的数字上，落地那一刻数字再加，保证同步
  function settleEnergy(gain) {
    setTotalEarned((prev) => prev + gain)
    setEnergyPulse(true)
    timersRef.current.push(setTimeout(() => setEnergyPulse(false), 650))
  }

  function flyEnergy(gain = CHECKIN_ENERGY) {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    const cell = document.querySelector(`[data-day="${todayKey}"]`)
    const target = energyNumberRef.current
    if (reduceMotion || !cell || !target) {
      settleEnergy(gain)
      return
    }

    const from = cell.getBoundingClientRect()
    const to = target.getBoundingClientRect()
    const startX = from.left + from.width / 2
    const startY = from.top + from.height / 2
    const dx = to.left + to.width / 2 - startX
    const dy = to.top + to.height / 2 - startY
    const distance = Math.hypot(dx, dy)
    const duration = Math.min(0.95, Math.max(0.55, distance / 1200))

    flightGainRef.current = gain
    setFlight({ id: Date.now(), x: startX, y: startY, dx, dy, gain, duration })
  }

  function handleFlightEnd() {
    if (!flight) return
    const gain = flight.gain
    flightGainRef.current = 0
    setFlight(null)
    settleEnergy(gain)
  }

  // 打卡：服务端负责基础 +1 与会员当日首次额外 +5，并写 daily_bonus_claims 去重
  async function handleCheckin({ type, label, note }) {
    if (!user || saving) return
    const previousInfo = checkins[todayKey]
    const wasChecked = Boolean(previousInfo)
    const optimisticRow = { type, label, note }
    checkinMutationRef.current += 1
    setSaving(true)

    const optimisticBase = wasChecked ? 0 : CHECKIN_ENERGY
    const optimisticBonus = wasChecked ? 0 : guardian ? GUARDIAN_DAILY_BONUS : 0
    const optimisticGain = optimisticBase + optimisticBonus
    const previousTotal = totalEarned
    const previousLedgerCache = peekCache(CACHE_KEYS.energyLedger)
    const previousProfileEnergy = profile?.energy ?? 0

    // 先立刻更新界面：关弹窗、填格子、更新缓存、飞元气，不等网络
    setAwardNotice(null)
    setCheckins((prev) => ({ ...prev, [todayKey]: optimisticRow }))
    const cachedRows = peekCache(CACHE_KEYS.dayCheckins)
    if (Array.isArray(cachedRows)) {
      const nextRow = { day: todayKey, type, label: label || null, note: note || null }
      const nextRows = cachedRows.some((row) => row.day === todayKey)
        ? cachedRows.map((row) => (row.day === todayKey ? { ...row, ...nextRow } : row))
        : [...cachedRows, nextRow].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
      setCache(CACHE_KEYS.dayCheckins, nextRows)
    }
    setSelectedKey(todayKey)
    setModalOpen(false)

    if (!wasChecked) {
      patchProfile((prev) => ({ energy: (prev?.energy ?? 0) + optimisticGain }))
      const cachedLedger = peekCache(CACHE_KEYS.energyLedger)
      if (Array.isArray(cachedLedger)) {
        const nowIso = new Date().toISOString()
        const optimisticRows = [
          { delta: CHECKIN_ENERGY, reason: 'checkin', note: '每日打卡', created_at: nowIso },
        ]
        if (optimisticBonus > 0) {
          optimisticRows.unshift({
            delta: optimisticBonus,
            reason: 'reward',
            note: '守护者每日打卡加成',
            created_at: nowIso,
          })
        }
        setCache(CACHE_KEYS.energyLedger, [...optimisticRows, ...cachedLedger])
      }
      flyEnergy(optimisticGain)
      setAwardNotice({ base: CHECKIN_ENERGY, bonus: optimisticBonus })
      setFlash(
        optimisticBonus > 0
          ? `元气 +${CHECKIN_ENERGY} · 守护者加成 +${optimisticBonus}`
          : `元气 +${CHECKIN_ENERGY}`,
      )
    } else {
      setFlash('今天的手账换了一页')
    }

    try {
      const result = await saveDayCheckin(user.id, {
        day: todayKey,
        type,
        label,
        note,
      })
      const { created, baseGained, bonusGained, energyGained, energy } = result

      if (typeof energy === 'number') {
        // 用服务器真实值校准，避免多设备 / 重复提交时偏差
        patchProfile(() => ({ energy }))
      }

      if (!wasChecked && !created) {
        // 服务端说今天其实已打过卡：服务器元气值已校准，回退本地动画与累计数字
        if (flightGainRef.current > 0) {
          flightGainRef.current = 0
          setFlight(null)
        }
        setTotalEarned(previousTotal)
        if (Array.isArray(previousLedgerCache)) {
          setCache(CACHE_KEYS.energyLedger, previousLedgerCache)
        }
        setAwardNotice(null)
        setFlash('今天的手账换了一页')
      } else if (!wasChecked && created) {
        setAwardNotice({ base: baseGained, bonus: bonusGained })
        if (energyGained !== optimisticGain) {
          // 与服务端结果有差异时校准累计显示与账本缓存
          if (flightGainRef.current > 0) {
            flightGainRef.current = energyGained
            setFlight((prev) => (prev ? { ...prev, gain: energyGained } : prev))
          } else {
            setTotalEarned((prev) => Math.max(0, prev + (energyGained - optimisticGain)))
          }
          if (Array.isArray(previousLedgerCache)) {
            const nowIso = new Date().toISOString()
            const rows = []
            if (baseGained > 0) {
              rows.push({ delta: baseGained, reason: 'checkin', note: '每日打卡', created_at: nowIso })
            }
            if (bonusGained > 0) {
              rows.push({
                delta: bonusGained,
                reason: 'reward',
                note: '守护者每日打卡加成',
                created_at: nowIso,
              })
            }
            setCache(CACHE_KEYS.energyLedger, [...rows, ...previousLedgerCache])
          }
        }
        const gainText =
          baseGained > 0
            ? `元气 +${baseGained}${bonusGained > 0 ? ` · 守护者加成 +${bonusGained}` : ''}`
            : '今天的手账换了一页'
        setFlash(
          bonusGained > 0
            ? gainText
            : guardian && baseGained > 0
              ? `${gainText} · 今日守护者加成已领取`
              : gainText,
        )
        // 月度签到节点奖励：达到节点就自动放进我的 · 待拆
        const monthPrefixNow = todayKey.slice(0, 7)
        const nextMonthCount =
          Object.keys(checkins).filter((key) => key.startsWith(monthPrefixNow)).length + 1
        if (nextMonthCount >= 7) {
          claimMonthRewards(monthPrefixNow, nextMonthCount).then((rewardResult) => {
            if (rewardResult.granted?.length) {
              const labels = rewardResult.granted
                .map((kind) => (kind === 'bag' ? '盲袋' : '盲卡'))
                .join('、')
              const suffix = `签到奖励${labels}已放入我的 · 待拆`
              setFlash(
                bonusGained > 0
                  ? `元气 +${baseGained} · 守护者加成 +${bonusGained} · ${suffix}`
                  : `元气 +${baseGained} · ${suffix}`,
              )
            } else if (rewardResult.error?.message) {
              setFlash(
                bonusGained > 0
                  ? `元气 +${baseGained} · 守护者加成 +${bonusGained} · ${rewardResult.error.message}`
                  : `元气 +${baseGained} · ${rewardResult.error.message}`,
              )
            }
          })
        }
      }
    } catch (err) {
      // 回退本次乐观更新
      setCheckins((prev) => {
        const next = { ...prev }
        if (previousInfo) next[todayKey] = previousInfo
        else delete next[todayKey]
        return next
      })
      const cachedRowsNow = peekCache(CACHE_KEYS.dayCheckins)
      if (Array.isArray(cachedRowsNow)) {
        if (previousInfo) {
          setCache(
            CACHE_KEYS.dayCheckins,
            cachedRowsNow.map((row) =>
              row.day === todayKey
                ? {
                    day: todayKey,
                    type: previousInfo.type,
                    label: previousInfo.label || null,
                    note: previousInfo.note || null,
                  }
                : row,
            ),
          )
        } else {
          setCache(
            CACHE_KEYS.dayCheckins,
            cachedRowsNow.filter((row) => row.day !== todayKey),
          )
        }
      }
      if (!wasChecked) {
        if (flightGainRef.current > 0) {
          flightGainRef.current = 0
          setFlight(null)
        }
        setTotalEarned(previousTotal)
        if (Array.isArray(previousLedgerCache)) {
          setCache(CACHE_KEYS.energyLedger, previousLedgerCache)
        }
        patchProfile(() => ({ energy: previousProfileEnergy }))
        setAwardNotice(null)
      }
      setFlash(err.message)
    } finally {
      setSaving(false)
    }
  }

  // 补签：只补本月已过去且未打卡的日子，服务端校验会员身份与本月次数并 +1 元气
  async function handleBackfill(targetKey, { type, label, note }) {
    if (!user || saving || !targetKey) return
    setSaving(true)
    const previousCheckins = checkins
    const previousLedgerCache = peekCache(CACHE_KEYS.energyLedger)
    const row = { type, label, note }
    try {
      const result = await backfillDayCheckin(user.id, {
        day: targetKey,
        type,
        label,
        note,
      })
      const nextCheckins = { ...previousCheckins, [targetKey]: row }
      setCheckins(nextCheckins)
      const cachedRows = peekCache(CACHE_KEYS.dayCheckins)
      if (Array.isArray(cachedRows)) {
        const nextRow = { day: targetKey, type, label: label || null, note: note || null }
        const nextRows = cachedRows.some((item) => item.day === targetKey)
          ? cachedRows.map((item) => (item.day === targetKey ? { ...item, ...nextRow } : item))
          : [...cachedRows, nextRow].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0))
        setCache(CACHE_KEYS.dayCheckins, nextRows)
      }
      if (typeof result.energy === 'number') {
        patchProfile(() => ({ energy: result.energy }))
      } else if (result.baseGained > 0) {
        patchProfile((prev) => ({ energy: (prev?.energy ?? 0) + result.baseGained }))
      }
      if (result.baseGained > 0) {
        setTotalEarned((prev) => prev + result.baseGained)
        if (Array.isArray(previousLedgerCache)) {
          setCache(CACHE_KEYS.energyLedger, [
            {
              delta: result.baseGained,
              reason: 'checkin',
              note: '补签打卡',
              created_at: new Date().toISOString(),
            },
            ...previousLedgerCache,
          ])
        }
      }
      setMakeupUsed(result.used)
      setBackfillKey(null)
      const dateText = fromKey(targetKey).toLocaleDateString('zh-CN', {
        month: 'long',
        day: 'numeric',
      })
      const baseText = `${dateText}已补签 · 元气 +${result.baseGained}`
      setFlash(baseText)
      // 补签计入当月打卡天数，跨过节点立即发放月度奖励
      const monthPrefixNow = todayKey.slice(0, 7)
      const nextMonthCount =
        Object.keys(nextCheckins).filter((key) => key.startsWith(monthPrefixNow)).length
      if (nextMonthCount >= 7) {
        claimMonthRewards(monthPrefixNow, nextMonthCount).then((rewardResult) => {
          if (rewardResult.granted?.length) {
            const labels = rewardResult.granted
              .map((kind) => (kind === 'bag' ? '盲袋' : '盲卡'))
              .join('、')
            setFlash(`${baseText} · 签到奖励${labels}已放入我的 · 待拆`)
          } else if (rewardResult.error?.message) {
            setFlash(`${baseText} · ${rewardResult.error.message}`)
          }
        })
      }
    } catch (err) {
      setFlash(err.message)
    } finally {
      setSaving(false)
    }
  }

  const monthPrefix = todayKey.slice(0, 7)
  const monthCount = Object.keys(checkins).filter((key) => key.startsWith(monthPrefix)).length
  const makeupRemaining =
    makeupUsed === null ? null : Math.max(0, MAKEUP_MONTHLY_LIMIT - makeupUsed)
  const streak = streakDays(checkins)
  const now = new Date()
  const monthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

  // 与待办页「今日待办」同口径：今天还没勾的习惯日常 + 还没做过的一次性日常 + 进行中的项目
  const logToday = (routineId) =>
    logs.some((log) => log.routine_id === routineId && log.day === todayKey)
  const everDone = (routineId) => logs.some((log) => log.routine_id === routineId)

  const routinesTodo = routines.filter((routine) =>
    routine.is_habit ? !logToday(routine.id) : !everDone(routine.id),
  )
  const activeProjects = projects.filter((project) => project.status === 'active')

  // 日常完成记录落在哪天，日历上就给那一天标一个小圆点
  const taskDays = useMemo(
    () => [...new Set(logs.map((log) => log.day).filter(Boolean))],
    [logs],
  )

  const isTodaySelected = selectedKey === todayKey
  const selectedInfo = checkins[selectedKey]
  const selectedType = selectedInfo ? typeOf(selectedInfo.type) : null
  const canBackfillDay =
    guardian &&
    selectedKey < todayKey &&
    selectedKey.slice(0, 7) === monthPrefix &&
    !selectedInfo

  return (
    <>
      {/* 打卡页背景：整屏铺开，盖一层米色薄纱保证卡片和文字读得清。
          必须放在 animate-rise 容器外面，否则 transform 会让 fixed 相对容器定位。 */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${INNER_BACKGROUND_URL})`,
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
        </header>

        <div className="animate-rise mt-5">
          <div ref={energyRef} className={`rounded-2xl ${energyPulse ? 'animate-land' : ''}`}>
            <MonthlyMeter
              month={now.getMonth() + 1}
              monthCount={monthCount}
              monthDays={monthDays}
              totalEarned={totalEarned}
              numberRef={energyNumberRef}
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
                  data-preview-allow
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

                  {guardian && !selectedInfo && (
                    <p className="mt-2 text-center text-[11px] text-ink-soft">
                      今日首次打卡：基础 +{CHECKIN_ENERGY} ·{' '}
                      <span className="font-medium text-[#a3611c]">
                        守护者加成 +{GUARDIAN_DAILY_BONUS}
                      </span>
                    </p>
                  )}

                  {awardNotice && (
                    <div className="mt-2 flex flex-wrap justify-center gap-2 text-[11px]">
                      <span className="rounded-full bg-white/80 px-3 py-1 font-medium text-ink ring-1 ring-line">
                        基础元气 +{awardNotice.base}
                      </span>
                      {awardNotice.bonus > 0 && (
                        <span className="rounded-full bg-sun-soft/80 px-3 py-1 font-medium text-[#a3611c] ring-1 ring-[#f4dfc6]">
                          守护者加成 +{awardNotice.bonus}
                        </span>
                      )}
                    </div>
                  )}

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
                        去完成 →
                      </Link>
                    </div>

                    {loading ? (
                      <p className="mt-3 text-xs text-ink-soft">正在读取…</p>
                    ) : routinesTodo.length === 0 && activeProjects.length === 0 ? (
                      <div className="mt-3 flex flex-col items-center gap-2 rounded-2xl bg-white/60 px-3 py-5 text-center">
                        <span className="grid h-9 w-9 place-items-center rounded-xl bg-cream text-base">
                          🌱
                        </span>
                        <p className="text-[11px] leading-relaxed text-ink-soft">
                          今天还没有待办。去「待办」里安排今天要做的事吧。
                        </p>
                      </div>
                    ) : (
                      <div className="mt-2.5 space-y-2">
                        {routinesTodo.map((routine) => (
                          <Link
                            key={routine.id}
                            to="/goals"
                            className="flex items-center gap-2 rounded-2xl bg-white/70 px-3 py-2.5 text-xs text-ink transition hover:bg-white"
                          >
                            <span className="min-w-0 flex-1 truncate">{routine.name}</span>
                            <span className="shrink-0 text-[11px] text-ink-soft">日常</span>
                          </Link>
                        ))}
                        {activeProjects.map((project) => (
                          <Link
                            key={project.id}
                            to="/goals"
                            className="flex items-center gap-2 rounded-2xl bg-white/70 px-3 py-2.5 text-xs text-ink transition hover:bg-white"
                          >
                            <span className="min-w-0 flex-1 truncate">{project.name}</span>
                            <span className="shrink-0 text-[11px] text-ink-soft">项目</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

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
                        这天打卡 · 基础元气 +{CHECKIN_ENERGY}
                      </p>
                    </div>
                  </div>

                  <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm leading-relaxed">
                    {selectedInfo.note || '这天没写备注'}
                  </p>
                </>
              ) : (
                <div className="flex flex-col items-center gap-2.5 rounded-2xl bg-white/60 px-4 py-8 text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-cream text-lg">
                    🍃
                  </span>
                  <p className="text-[11px] leading-relaxed text-ink-soft">
                    这天没有打卡记录。
                  </p>
                  {canBackfillDay && (
                    <button
                      type="button"
                      disabled={makeupRemaining === 0}
                      onClick={() => setBackfillKey(selectedKey)}
                      className="rounded-full bg-sun px-4 py-1.5 text-xs font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                    >
                      {makeupRemaining === null
                        ? '补签'
                        : `补签 · 本月剩 ${makeupRemaining}/${MAKEUP_MONTHLY_LIMIT} 次`}
                    </button>
                  )}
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

      <CheckinModal
        open={Boolean(backfillKey)}
        onClose={() => {
          if (!saving) setBackfillKey(null)
        }}
        onConfirm={(payload) => handleBackfill(backfillKey, payload)}
        busy={saving}
        dateLabel={backfillKey ? dayLabel(backfillKey) : ''}
        isBackfill
        remaining={makeupRemaining}
      />

      {flight && (
        <span
          key={flight.id}
          aria-hidden
          onAnimationEnd={handleFlightEnd}
          className="pointer-events-none fixed z-[60] animate-fly select-none text-2xl font-semibold text-sun will-change-transform [text-shadow:0_2px_6px_rgba(245,158,66,0.35)]"
          style={{
            left: flight.x,
            top: flight.y,
            animationDuration: `${flight.duration}s`,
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
