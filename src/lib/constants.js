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
