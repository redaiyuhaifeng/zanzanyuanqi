// 日期展示工具：项目卡片与详情里的截止日期文案
import { toKey } from './checkin'

export function dueLabel(key) {
  if (!key) return ''
  const todayKey = toKey(new Date())
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowKey = toKey(tomorrow)
  if (key === todayKey) return '今天'
  if (key === tomorrowKey) return '明天'

  const [year, month, day] = key.split('-').map(Number)
  return year === new Date().getFullYear() ? `${month} 月 ${day} 日` : `${year}/${month}/${day}`
}

// 'YYYY-MM-DD' 字符串直接比大小即可判断过期
export const isOverdue = (key) => Boolean(key) && key < toKey(new Date())
