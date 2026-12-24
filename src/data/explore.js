// 探索模块：规则常量、彩票任务池与随机工具
import {
  GRID_FREE_DAILY_LIMIT,
  GRID_GUARDIAN_DAILY_LIMIT,
  LOTTERY_REFRESH_COST,
  LOTTERY_REFRESH_LIMIT,
} from '../lib/membership'

// 默认（元气旅人）每天 1 张；会员每天 2 张，见 gridDailyLimitOf
export const GRID_DAILY_LIMIT = GRID_FREE_DAILY_LIMIT
export { GRID_GUARDIAN_DAILY_LIMIT, LOTTERY_REFRESH_COST, LOTTERY_REFRESH_LIMIT }
export const GRID_REWARD = 15
export const GRID_SIZE = 3
export const GRID_CELLS = GRID_SIZE * GRID_SIZE
export const GRID_CELL_MAX = 30
export const GRID_SCRATCH_OPEN_LIMIT = 2

// 刮膜判定：刮掉这个比例后视为「几乎刮完」，自动揭掉剩余覆膜
export const SCRATCH_REVEAL_RATIO = 0.88

export const LOTTERY_BASE_REWARD = 10
export const LOTTERY_NUMBER_MIN = 1
export const LOTTERY_NUMBER_MAX = 20
export const LOTTERY_NUMBER_COUNT = 10
export const LOTTERY_LUCKY_NUMBERS = [7, 17]
// 7 与 17 出现概率压低：每个特殊数字权重 1，其余数字权重 5
export const LOTTERY_LUCKY_WEIGHT = 1
export const LOTTERY_NORMAL_WEIGHT = 5

// 彩票任务池：5 个领域各 5 条，均为当天可完成的小事，尽量避开花钱、出校门、拍照上传与陌生人
export const LOTTERY_DOMAINS = [
  {
    key: 'study',
    label: '学习进修',
    tasks: [
      '专注学习或阅读 25 分钟，期间不碰手机',
      '整理今天的一门课堂笔记',
      '背记 10 个单词或 5 个专业名词',
      '提前预习明天的一节课',
      '读完一篇与课程相关的短文或资料',
    ],
  },
  {
    key: 'life',
    label: '生活自理',
    tasks: [
      '整理床铺并把桌面收拾干净',
      '清洗一次水杯或餐具',
      '清理一件不再需要的小物品',
      '把积攒的衣物洗掉或叠好',
      '开窗通风 15 分钟并顺手整理房间',
    ],
  },
  {
    key: 'health',
    label: '运动健康',
    tasks: [
      '喝够 6 杯水',
      '做 10 分钟拉伸',
      '在宿舍或操场附近散步 20 分钟',
      '完成 20 个深蹲或 1 分钟平板支撑',
      '今天吃一顿有蔬菜的正餐',
    ],
  },
  {
    key: 'mood',
    label: '情绪能量',
    tasks: [
      '写下今天的三件小确幸',
      '闭眼深呼吸 5 分钟',
      '给明天的自己写一句鼓励的话',
      '听一首喜欢的歌并放空 5 分钟',
      '记录一次今天的真实情绪',
    ],
  },
  {
    key: 'campus',
    label: '人际校园',
    tasks: [
      '给家人或老朋友发一条问候消息',
      '向室友或同学说一句真诚的感谢',
      '帮身边的人做一件举手之劳的小事',
      '在班级群或兴趣群里分享一条有用信息',
      '和室友聊五分钟近况或一起整理公共区域',
    ],
  },
  {
    key: 'create',
    label: '创意放松',
    tasks: [
      '随手画一幅五分钟小涂鸦',
      '写一段 50 字左右的小日记',
      '学一个简单的折纸或手工',
      '整理一份最近想听的主题歌单',
      '尝试五分钟冥想或听一段白噪音',
    ],
  },
]

export function shuffleList(list, random = Math.random) {
  const next = [...list]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

// 洗牌后保证和用户原来填写的顺序不同
export function shuffleGridCells(cells, random = Math.random) {
  if (cells.length < 2) return [...cells]
  const original = cells.join('\u0000')
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const next = shuffleList(cells, random)
    if (next.join('\u0000') !== original) return next
  }
  const swapped = [...cells]
  ;[swapped[0], swapped[1]] = [swapped[1], swapped[0]]
  return swapped
}

// 幸运 7：1~20 中可重复抽 10 个数字，7 / 17 权重更低
export function drawLuckyNumbers(random = Math.random) {
  const pool = []
  for (let n = LOTTERY_NUMBER_MIN; n <= LOTTERY_NUMBER_MAX; n += 1) {
    const weight = LOTTERY_LUCKY_NUMBERS.includes(n)
      ? LOTTERY_LUCKY_WEIGHT
      : LOTTERY_NORMAL_WEIGHT
    for (let i = 0; i < weight; i += 1) pool.push(n)
  }

  const numbers = []
  for (let i = 0; i < LOTTERY_NUMBER_COUNT; i += 1) {
    numbers.push(pool[Math.floor(random() * pool.length)])
  }
  return numbers
}

export function countLuckyHits(numbers = []) {
  return numbers.filter((n) => LOTTERY_LUCKY_NUMBERS.includes(Number(n))).length
}

export function luckyMultiplier(hits = 0) {
  return 2 ** Math.max(0, hits)
}

// 5 个不同领域各抽 1 条任务
export function drawLotteryTasks(random = Math.random) {
  const domains = shuffleList(LOTTERY_DOMAINS, random).slice(0, 5)
  return domains.map((domain) => {
    const index = Math.floor(random() * domain.tasks.length)
    return {
      id: `${domain.key}-${index + 1}`,
      domain: domain.label,
      text: domain.tasks[index],
      done: false,
    }
  })
}

// 刷新彩票任务：从同领域里换一条、且不与当前 5 条重复
export function drawReplacementTask(tasks = [], taskId, random = Math.random) {
  const current = tasks.find((task) => task.id === taskId)
  if (!current) throw new Error('找不到这个任务')
  const domain = LOTTERY_DOMAINS.find((item) => item.label === current.domain)
  if (!domain) throw new Error('找不到这个任务')

  const usedTexts = new Set(tasks.map((task) => task.text))
  const usedIds = new Set(tasks.map((task) => task.id))
  const candidates = domain.tasks
    .map((text, index) => ({
      id: `${domain.key}-${index + 1}`,
      domain: domain.label,
      text,
      done: false,
    }))
    .filter((task) => !usedTexts.has(task.text) && !usedIds.has(task.id))
    .filter((task) => task.id !== taskId)
  if (candidates.length === 0) throw new Error('暂时没有可刷新的任务')
  return candidates[Math.floor(random() * candidates.length)]
}
