// 全局业务常量：改这里就能调整数值，不需要动业务代码
export const CHECKIN_ENERGY = 1 // 每天打卡获得的元气
export const MONTH_CARD_MILESTONES = [7, 14, 21, 28] // 当月打卡到这些天数各得一张随机盲卡

// ---------------- 待办重构：日常 / 项目 ----------------

export const ROUTINE_LIMIT = 10 // 最多同时养 10 个日常
export const ROUTINE_ENERGY_LIMIT = 5 // 每天前 5 个完成的日常各 +1 元气
export const ROUTINE_ENERGY = 1 // 单个日常的元气
export const PROJECT_LIMIT = 5 // 最多同时进行 5 个项目
export const PROJECT_STEP_ENERGY = 0 // 子任务勾选不再单独发元气，统一在项目结算发放
export const PROJECT_COMPLETE_DAILY_LIMIT = 50 // 每日项目结算奖励上限（服务端校验）
export const PROJECT_MAX_FILE_SIZE = 5 * 1024 * 1024 // 交付文件单个 ≤ 5MB

// 时长分类同时决定结算元气奖励（week 15 / month 25 / long 50）
export const PROJECT_DURATIONS = [
  { key: 'week', label: '周项目', days: 7, hint: '7 天内收尾', reward: 15 },
  { key: 'month', label: '月项目', days: 30, hint: '一个月内收尾', reward: 25 },
  { key: 'long', label: '长期项目', days: 90, hint: '长线慢慢磨', reward: 50 },
]

export function projectRewardOf(durationKey) {
  return durationOf(durationKey).reward ?? 15
}

export const BOX_TYPES = {
  card: { label: '盲卡' },
  bag: { label: '盲袋' },
  box: { label: '盲盒' },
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
