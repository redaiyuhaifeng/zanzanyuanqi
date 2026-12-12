// 统计口径集中在这里，页面只负责展示

const DAY_MS = 24 * 60 * 60 * 1000

function pad(value) {
  return String(value).padStart(2, '0')
}

export function startOfDay(date = new Date()) {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

export function dayKey(date) {
  const d = new Date(date)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// 周一为一周起点
export function startOfWeek(date = new Date()) {
  const next = startOfDay(date)
  const offset = (next.getDay() + 6) % 7
  next.setDate(next.getDate() - offset)
  return next
}

export function isoWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d - yearStart) / DAY_MS + 1) / 7)
  return `${d.getUTCFullYear()}-W${pad(week)}`
}

export function uniqueCheckinDays(checkins = []) {
  return new Set(checkins.map((item) => dayKey(item.done_at)))
}

// 连续打卡天数：今天没打也不算断，从昨天往前数
export function currentStreak(checkins = []) {
  const days = uniqueCheckinDays(checkins)
  let streak = 0
  const cursor = startOfDay()

  if (!days.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }

  while (days.has(dayKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  return streak
}

export function weekDoneCount(tasks = []) {
  const weekStart = startOfWeek()
  return tasks.filter((task) => task.done_at && new Date(task.done_at) >= weekStart).length
}

const WEEK_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

// 本周每天的完成数，用于画小柱状图
export function weekSeries(tasks = []) {
  const weekStart = startOfWeek()
  const base = WEEK_LABELS.map((label, index) => {
    const day = new Date(weekStart.getTime() + index * DAY_MS)
    return { label, key: dayKey(day), count: 0 }
  })

  tasks.forEach((task) => {
    if (!task.done_at) return
    const key = dayKey(task.done_at)
    const slot = base.find((item) => item.key === key)
    if (slot) slot.count += 1
  })

  return base
}

// 累计获得的元气（只算正的流水）
export function totalEnergyEarned(ledger = []) {
  return ledger.reduce((sum, row) => (row.delta > 0 ? sum + row.delta : sum), 0)
}

export function uniqueOwnedCount(records = []) {
  return new Set(records.map((record) => record.card_id)).size
}
