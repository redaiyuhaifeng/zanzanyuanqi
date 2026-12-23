// 收藏展室清单：卡牌来自 data/cards.js，徽章与手办在本文件里维护
// 徽章图放在 public/美术/徽章/<系列名>/<徽章名>.webp（系列名见下方 folder）

export const SHOWROOMS = [
  { key: 'card', label: '卡牌展室' },
  { key: 'badge', label: '徽章展室' },
  { key: 'figure', label: '手办展室' },
]

export const BADGE_SERIES = [
  {
    key: 'study',
    name: '学习进行中',
    folder: '学习进行中',
    items: [
      { name: '刷题达人', quality: 'normal' },
      { name: '早八挣扎', quality: 'normal' },
      { name: '期末必胜', quality: 'normal' },
      { name: '考神附体', quality: 'energy' },
      { name: '阅读时光', quality: 'normal' },
    ],
  },
  {
    key: 'seasons',
    name: '四季年暖',
    folder: '四季年暖',
    items: [
      { name: '春 · 樱', quality: 'energy' },
      { name: '夏 · 萤', quality: 'normal' },
      { name: '秋 · 枫', quality: 'energy' },
      { name: '冬 · 雪', quality: 'energy' },
    ],
  },
]

export const BADGES = BADGE_SERIES.flatMap((series) =>
  series.items.map((badge, index) => ({
    id: `${series.key}-${String(index + 1).padStart(2, '0')}`,
    series: series.key,
    folder: series.folder,
    ...badge,
  })),
)

export const FIGURE_SERIES = {
  key: 'holiday',
  name: '元气假日系列',
  // 手办图目录：public/美术/手办/<folder>/<手办名>/spin-00.webp … spin-47.webp（48 帧转台）
  folder: '元气假日系列',
  items: [
    { id: 'holiday-01', name: '夏日海滩', hasArt: true },
    { id: 'holiday-02', name: '森林野营', hasArt: true },
    { id: 'holiday-03', name: '元气音乐节', hasArt: true },
    { id: 'holiday-04', name: '周末影院', hasArt: true },
  ],
}

// 收藏积分：首次获得按品质给分，重复获得减半（向下取整）
export const COLLECTION_POINTS = {
  card: { normal: 10, energy: 20 },
  badge: { normal: 12, energy: 28 },
  figure: { normal: 50, energy: 50 },
}

// 每满 100 积分升一级，Lv.1 起步；每升一级奖励 66 元气
export const LEVEL_POINTS = 100
export const LEVEL_REWARD_ENERGY = 66
export const LEVEL_TITLE = '元气收藏家'

// 抽取时出元气品质的概率：1%（约每 100 次出 1 次）
export const ENERGY_QUALITY_RATE = 0.01

// 店铺商品：盲卡只出卡牌、盲袋只出徽章、盲盒只出手办
export const SHOP_GOODS = [
  { kind: 'card', label: '随机盲卡', price: 18 },
  { kind: 'bag', label: '随机盲袋', price: 58 },
  { kind: 'box', label: '随机盲盒', price: 128 },
]

// 元气购买价位表（仅线下购买展示，不做线上支付；由管理员后台发放）
export const ENERGY_PACKAGES = [
  { yuan: 1, base: 10, bonus: 0, tag: '' },
  { yuan: 6, base: 60, bonus: 8, tag: '热门' },
  { yuan: 18, base: 180, bonus: 18, tag: '' },
  { yuan: 48, base: 480, bonus: 48, tag: '' },
  { yuan: 60, base: 600, bonus: 88, tag: '超值' },
]

export function collectionPoints(itemType, quality = 'normal', isDuplicate = false) {
  const table = COLLECTION_POINTS[itemType] || {}
  const base = table[quality] ?? table.normal ?? 0
  return isDuplicate ? Math.floor(base / 2) : base
}

export function collectionLevel(points = 0) {
  return Math.floor(Math.max(0, points) / LEVEL_POINTS) + 1
}
