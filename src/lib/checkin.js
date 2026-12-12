// 打卡（手账日历）用的类型表与日期工具
// 类型颜色区分贴纸，图标用 emoji，暂不依赖美术资源

export const CHECKIN_TYPES = [
  { id: 'study', label: '学习', icon: '📘', chip: 'bg-[#e3edff] text-[#3b6fd4]', ring: 'border-[#3b6fd4]', soft: 'bg-[#f2f7ff]' },
  { id: 'relax', label: '放松', icon: '☀️', chip: 'bg-[#fff1d6] text-[#e08c1f]', ring: 'border-[#e08c1f]', soft: 'bg-[#fff8ea]' },
  { id: 'move', label: '锻炼', icon: '🌱', chip: 'bg-[#e2f5ea] text-[#3f9a74]', ring: 'border-[#3f9a74]', soft: 'bg-[#effaf3]' },
  { id: 'shop', label: '购物', icon: '🛍️', chip: 'bg-[#ffe6ef] text-[#e8657f]', ring: 'border-[#e8657f]', soft: 'bg-[#fff2f6]' },
  { id: 'custom', label: '自定义', icon: '✨', chip: 'bg-[#f0e8ff] text-[#8a6bd1]', ring: 'border-[#8a6bd1]', soft: 'bg-[#f7f2ff]' },
]

export const typeOf = (id) => CHECKIN_TYPES.find((type) => type.id === id)

// 展示名：自定义类型用用户自己起的名字，其余用类型名
export const checkinName = (info) => info?.label?.trim() || typeOf(info?.type)?.label || ''

export const CUSTOM_LABEL_MAX = 8

// 本地时区的日期键，避免 toISOString 的 UTC 偏移把日期算错
export function toKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export const startOfDay = (date = new Date()) => {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

// 'YYYY-MM-DD' 还原成本地日期，避免 new Date(str) 按 UTC 解析
export function fromKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

// 周一开头，返回 6 行 × 7 列，空格用 null 占位，保证月份切换时高度不跳
export function monthGrid(year, month) {
  const first = new Date(year, month, 1)
  const leading = (first.getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()

  const cells = [...Array(leading).fill(null)]
  for (let day = 1; day <= days; day += 1) cells.push(new Date(year, month, day))
  while (cells.length % 7 !== 0) cells.push(null)
  while (cells.length < 42) cells.push(null)

  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

// 连续打卡：从今天往前一天天往回数，断一天就停。
// 今天还没打卡时从昨天起数，这样白天还没点的时候不会显示成 0 天。
export function streakDays(checkins, from = new Date()) {
  const cursor = startOfDay(from)
  if (!checkins[toKey(cursor)]) cursor.setDate(cursor.getDate() - 1)

  let days = 0
  while (checkins[toKey(cursor)]) {
    days += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return days
}

export const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日']

// 手账格子的轻微倾斜：同一天每天都一样，不会来回抖
export const tiltOf = (day) => (((day * 53) % 21) - 10) / 10
