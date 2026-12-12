// 卡牌配置：改文案、换图片、加减卡都在这个文件里，业务代码不用动
// 卡面图不用在这里填路径：把图片放到 public/美术/卡面/ 下，文件名与下面 name 完全一致即可自动生效
// （支持 png/webp/jpg/jpeg；想用整张图填满就保持默认，想留白放图标式素材可加 artFit: 'contain'）
// imageUrl 留空时会自动按上面的规则找图，找不到才回退渐变 + emoji

export const SERIES = [
  { key: 'study', name: '自习室', desc: '那些安静着用力的时刻' },
  { key: 'life', name: '生活碎片', desc: '把日子过成自己的样子' },
]

export const RARITY_META = {
  common: {
    label: '普通',
    order: 1,
    card: 'from-[#FFF7EA] to-[#FFE3C2]',
    ring: 'ring-[#F1DAC0]',
    chip: 'bg-white/70 text-[#A9845F]',
    glow: '',
  },
  rare: {
    label: '稀有',
    order: 2,
    card: 'from-[#EAF1FF] to-[#CFDFFF]',
    ring: 'ring-[#B8CEFF]',
    chip: 'bg-white/70 text-[#5B7BB5]',
    glow: 'shadow-[0_0_32px_rgba(140,175,255,0.5)]',
  },
  limited: {
    label: '限定',
    order: 3,
    card: 'from-[#FFF1CB] to-[#FFD59A]',
    ring: 'ring-[#EFC177]',
    chip: 'bg-white/75 text-[#A9742D]',
    glow: 'shadow-[0_0_40px_rgba(245,158,66,0.55)]',
  },
}

export const RARITY_ORDER = ['common', 'rare', 'limited']

export const CARDS = [
  // ---------- 自习室 ----------
  {
    id: 'study-01',
    name: '第七排靠窗',
    series: 'study',
    rarity: 'common',
    emoji: '📚',
    imageUrl: '',
    message: '你选了一个能看见天空的位置。',
  },
  {
    id: 'study-02',
    name: '续杯的咖啡',
    series: 'study',
    rarity: 'common',
    emoji: '☕',
    imageUrl: '',
    message: '续的不是咖啡，是再坐一会儿的决心。',
  },
  {
    id: 'study-03',
    name: '写满的便签',
    series: 'study',
    rarity: 'common',
    emoji: '✏️',
    imageUrl: '',
    message: '一张张便签，是你给自己的路标。',
  },
  {
    id: 'study-04',
    name: '十一点的台灯',
    series: 'study',
    rarity: 'common',
    emoji: '🌙',
    imageUrl: '',
    message: '这个点了还在，已经很了不起。',
  },
  {
    id: 'study-05',
    name: '循环的白噪音',
    series: 'study',
    rarity: 'common',
    emoji: '🎧',
    imageUrl: '',
    message: '世界安静下来，只剩下你在推进。',
  },
  {
    id: 'study-06',
    name: '半冷的茶',
    series: 'study',
    rarity: 'common',
    emoji: '🍵',
    imageUrl: '',
    message: '忙起来忘了喝，说明你正沉在里面。',
  },
  {
    id: 'study-07',
    name: '突然读懂',
    series: 'study',
    rarity: 'rare',
    emoji: '🧠',
    imageUrl: '',
    message: '那一刻的“哦——原来是这样”，值一整个下午。',
  },
  {
    id: 'study-08',
    name: '整本笔记',
    series: 'study',
    rarity: 'rare',
    emoji: '📖',
    imageUrl: '',
    message: '厚厚一本，是你和这门课握手言和的证据。',
  },
  {
    id: 'study-09',
    name: '通宵后的清晨',
    series: 'study',
    rarity: 'rare',
    emoji: '🕯️',
    imageUrl: '',
    message: '天亮了，你把自己从 deadline 手里抢了回来。',
  },
  {
    id: 'study-10',
    name: '满绩的那天',
    series: 'study',
    rarity: 'limited',
    emoji: '🏆',
    imageUrl: '',
    message: '不是运气，是很多个不起眼的晚上叠出来的。',
  },

  // ---------- 生活碎片 ----------
  {
    id: 'life-01',
    name: '阳台的风',
    series: 'life',
    rarity: 'common',
    emoji: '🌿',
    imageUrl: '',
    message: '什么都没做，只是站着吹了会儿风，也很好。',
  },
  {
    id: 'life-02',
    name: '食堂三楼',
    series: 'life',
    rarity: 'common',
    emoji: '🍜',
    imageUrl: '',
    message: '今天吃到的那一口，值得记下来。',
  },
  {
    id: 'life-03',
    name: '骑过操场',
    series: 'life',
    rarity: 'common',
    emoji: '🚲',
    imageUrl: '',
    message: '风从耳边过去的时候，你在自己的速度里。',
  },
  {
    id: 'life-04',
    name: '周五的电影',
    series: 'life',
    rarity: 'common',
    emoji: '🎬',
    imageUrl: '',
    message: '允许自己停下来两小时，这也是计划的一部分。',
  },
  {
    id: 'life-05',
    name: '晒到的太阳',
    series: 'life',
    rarity: 'common',
    emoji: '🌤️',
    imageUrl: '',
    message: '十分钟的太阳，能顶半天的电量。',
  },
  {
    id: 'life-06',
    name: '晾好的袜子',
    series: 'life',
    rarity: 'common',
    emoji: '🧦',
    imageUrl: '',
    message: '把生活照顾好的小事，也算完成。',
  },
  {
    id: 'life-07',
    name: '弹对的和弦',
    series: 'life',
    rarity: 'rare',
    emoji: '🎸',
    imageUrl: '',
    message: '手指终于记住了，比脑子先一步。',
  },
  {
    id: 'life-08',
    name: '剥好的橘子',
    series: 'life',
    rarity: 'rare',
    emoji: '🍊',
    imageUrl: '',
    message: '分一半给室友，快乐会翻倍。',
  },
  {
    id: 'life-09',
    name: '早睡的那一夜',
    series: 'life',
    rarity: 'rare',
    emoji: '🛏️',
    imageUrl: '',
    message: '能放下手机的人，掌握了一种稀缺能力。',
  },
  {
    id: 'life-10',
    name: '被记住的瞬间',
    series: 'life',
    rarity: 'limited',
    emoji: '🌟',
    imageUrl: '',
    message: '很多年后你还会想起今天，虽然它看起来平平无奇。',
  },
]

export const CARD_MAP = CARDS.reduce((acc, card) => {
  acc[card.id] = card
  return acc
}, {})

export function getCard(cardId) {
  return CARD_MAP[cardId]
}

export function getSeries(key) {
  return SERIES.find((item) => item.key === key) || SERIES[0]
}

export function cardsOfSeries(key) {
  return CARDS.filter((card) => card.series === key)
}

export const TOTAL_CARDS = CARDS.length
