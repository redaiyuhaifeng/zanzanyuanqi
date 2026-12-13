// 全局业务常量：改这里就能调整数值，不需要动业务代码
export const ENERGY_THRESHOLD = 10 // 攒满 10 点元气兑换一次普通开盒
export const PITY_EVERY = 10 // 每 10 次开盒至少 1 个稀有（第 5 步启用）
export const CHECKIN_ENERGY = 1 // 每天打卡获得的元气
export const MONTH_CARD_MILESTONES = [7, 14, 21, 28] // 当月打卡到这些天数各得一张随机盲卡

// 稀有度权重，总和 100
export const RARITY_WEIGHTS = {
  common: 70,
  rare: 25,
  limited: 5,
}

// 事件三档：轻 / 中 走元气轨，重 走立即开盒轨
export const TASK_TYPES = [
  {
    key: 'light',
    label: '轻事件',
    energy: 2,
    hint: '日常小习惯，攒 1~3 点元气',
  },
  {
    key: 'medium',
    label: '中事件',
    energy: 4,
    hint: '要花点力气，攒 3~5 点元气',
  },
  {
    key: 'heavy',
    label: '重事件',
    energy: 0,
    hint: '一次性大事，完成立刻开盒',
  },
]

export const TYPE_MAP = TASK_TYPES.reduce((acc, item) => {
  acc[item.key] = item
  return acc
}, {})

export function getType(key) {
  return TYPE_MAP[key] || TYPE_MAP.light
}

// ---------------- 待办重构：日常 / 项目 ----------------

export const ROUTINE_LIMIT = 10 // 最多同时养 10 个日常
export const ROUTINE_ENERGY_LIMIT = 5 // 每天前 5 个完成的日常各 +1 元气
export const ROUTINE_ENERGY = 1 // 单个日常的元气
export const PROJECT_LIMIT = 5 // 最多同时进行 5 个项目
export const PROJECT_STEP_ENERGY = 1 // 项目里每勾一个子任务 +1 元气

// 时长分类只做展示与默认截止日期；掉落看实际天数
export const PROJECT_DURATIONS = [
  { key: 'week', label: '周项目', days: 7, hint: '7 天内收尾' },
  { key: 'month', label: '月项目', days: 30, hint: '一个月内收尾' },
  { key: 'long', label: '长期项目', days: 90, hint: '长线慢慢磨' },
]

export const BOX_TYPES = {
  card: { label: '盲卡', icon: '🎴' },
  bag: { label: '盲袋', icon: '🎁' },
  box: { label: '盲盒', icon: '📦' },
}

export function durationOf(key) {
  return PROJECT_DURATIONS.find((item) => item.key === key) || PROJECT_DURATIONS[0]
}

// 创建项目时按「截止日期 − 当天」的天数定档
export function boxTypeOfDays(days) {
  if (days <= 7) return 'card'
  if (days <= 60) return 'bag'
  return 'box'
}
