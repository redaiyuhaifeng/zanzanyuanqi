// 待办看板的本地暂存：接数据库前，新建的待办和补充字段都存在这里
import { toKey } from './checkin'

export const BOARD_TASKS_KEY = 'yuanqi.board.tasks.v1'
export const BOARD_EXTRAS_KEY = 'yuanqi.board.extras.v1'

export function readStored(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key))
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

export const loadBoardTasks = () => {
  const list = readStored(BOARD_TASKS_KEY, [])
  return Array.isArray(list) ? list : []
}

export const loadBoardExtras = () => {
  const stored = readStored(BOARD_EXTRAS_KEY, {})
  return stored && typeof stored === 'object' ? stored : {}
}

// 任务被指派到哪一天：先看本地补充字段，再看任务本身的 due_date（接库后）
export const dueOf = (task, extras) => extras[task.id]?.due_date || task.due_date || null

// 日历上要标小圆点的日子（只看没完成的）
export function dueDays(tasks, extras) {
  const days = new Set()
  tasks.forEach((task) => {
    if (task.is_done) return
    const day = dueOf(task, extras)
    if (day) days.add(day)
  })
  return [...days]
}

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
