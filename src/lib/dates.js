// 只处理「天」粒度的日期换算：项目截止日期、剩余天数
import { toKey } from './checkin'

// 今天起往后 N 天的 key（N 可为 0）
export function addDaysKey(days = 0) {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return toKey(date)
}

// 距离某个日期还有几天（今天 = 0，过期 = 负数）
export function daysUntil(key) {
  if (!key) return null
  const [year, month, day] = key.split('-').map(Number)
  const target = new Date(year, month - 1, day)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}
