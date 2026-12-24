// 买断制会员体系：等级、权益文案与前后端共用的额度常量
// 规则数值对照（修改需同步）：免费 AI 1 次/天、守护者 AI 5 次/天、守护者打卡加成 +5、加成类型 checkin、功能标识 wbs_suggest；
// 会员每月 5 次补签（不结转）、九宫格每天免费 1 次 / 会员 2 次、彩票刷新每张最多 5 次 / 每次 5 元气 / 会员免费
// 对应位置：src/lib/membership.js、src/data/explore.js、supabase/functions/wbs-suggest/index.ts、
//           supabase/functions/admin-users/index.ts、supabase/schema.sql（save_day_checkin / consume_ai_usage / backfill_day_checkin / refresh_lottery_task）
export const FREE_AI_LIMIT = 1
export const GUARDIAN_AI_LIMIT = 5
export const GUARDIAN_DAILY_BONUS = 5
export const MAKEUP_MONTHLY_LIMIT = 5
export const GRID_FREE_DAILY_LIMIT = 1
export const GRID_GUARDIAN_DAILY_LIMIT = 2
export const LOTTERY_REFRESH_LIMIT = 5
export const LOTTERY_REFRESH_COST = 5
export const AI_FEATURE = 'wbs_suggest'
export const CHECKIN_BONUS_TYPE = 'checkin'

export const TIER_LABELS = {
  free: '元气旅人',
  guardian: '元气守护者',
}

export const SOURCE_LABELS = {
  manual: '管理员手动开通',
}

export const GUARDIAN_BENEFITS = [
  {
    key: 'canvas',
    title: '自由生活画布',
    desc: '解锁画布功能，节点、连线与自定义类型随时记录。',
  },
  {
    key: 'daily_bonus',
    title: '每日打卡额外 +5 元气',
    desc: '每天首次打卡在基础元气之外额外 +5 元气，每日一次。',
  },
  {
    key: 'ai_quota',
    title: '小元帮我拆 5 次/天',
    desc: '每天可使用 5 次「小元帮我拆」（元气旅人每天 1 次）。',
  },
  {
    key: 'makeup',
    title: '每月 5 次补签',
    desc: '每月可补签本月漏打的日子 5 次，不结转次月。',
  },
  {
    key: 'grid_limit',
    title: '九宫格 2 次/天',
    desc: '九宫格每天可做 2 张（元气旅人每天 1 张）。',
  },
  {
    key: 'lottery_refresh',
    title: '彩票刷新免费',
    desc: '每张彩票最多刷新 5 次任务，会员免费（元气旅人每次 5 元气）。',
  },
  {
    key: 'lifetime',
    title: '买断制 · 长期有效',
    desc: '一次开通长期有效，不自动过期、不自动降级。',
  },
]

export function isGuardian(profile) {
  return profile?.membership_tier === 'guardian'
}

export function aiLimitOf(profile) {
  return isGuardian(profile) ? GUARDIAN_AI_LIMIT : FREE_AI_LIMIT
}

export function gridDailyLimitOf(profile) {
  return isGuardian(profile) ? GRID_GUARDIAN_DAILY_LIMIT : GRID_FREE_DAILY_LIMIT
}

export function tierLabel(profileOrTier) {
  const tier = typeof profileOrTier === 'string' ? profileOrTier : profileOrTier?.membership_tier
  return TIER_LABELS[tier] || TIER_LABELS.free
}

export function sourceLabel(source) {
  if (!source) return '—'
  return SOURCE_LABELS[source] || source
}

// 自然日按北京时间计算，与 Supabase 函数保持一致
export function todayShanghaiKey(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date)
    const pick = (type) => parts.find((part) => part.type === type)?.value || ''
    const year = pick('year')
    const month = pick('month')
    const day = pick('day')
    if (year && month && day) return `${year}-${month}-${day}`
  } catch {
    // 环境不支持时退回本地日期
  }
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
