// 卡牌配置：改文案、换图片、加减卡都在这个文件里，业务代码不用动
// 卡面图放在 public/美术/卡面/<系列名>/<卡名>.webp（系列名与下面 SERIES 的 folder 一致）
// 找不到图时回退渐变 + emoji，不会白块

export const SERIES = [
  { key: 'fortune', name: '好运占卜', folder: '好运占卜' },
  { key: 'newworld', name: '小元新世纪', folder: '小元新世纪' },
  { key: 'zodiac', name: '星座指南', folder: '星座指南' },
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

// 稀有度先统一按「普通」处理：抽取概率均等，等所有者定好分档再改这里
// 品质：normal 普通 / energy 元气（影响收藏积分与名称样式）
const CARD = (id, name, series, quality = 'normal') => ({
  id,
  name,
  series,
  rarity: 'common',
  quality,
  imageUrl: '',
})

export const CARDS = [
  // ---------- 好运占卜 ----------
  CARD('fortune-01', '世界', 'fortune'),
  CARD('fortune-02', '魔术师', 'fortune', 'energy'),
  CARD('fortune-03', '太阳', 'fortune'),
  CARD('fortune-04', '星星', 'fortune'),
  CARD('fortune-05', '月亮', 'fortune'),

  // ---------- 小元新世纪 ----------
  CARD('newworld-01', '万象交界', 'newworld', 'energy'),
  CARD('newworld-02', '崩坏降临', 'newworld'),
  CARD('newworld-03', '弑神之矛', 'newworld'),
  CARD('newworld-04', '真理矩阵', 'newworld'),
  CARD('newworld-05', '破晓之剑', 'newworld'),

  // ---------- 星座指南 ----------
  CARD('zodiac-01', '白羊座', 'zodiac'),
  CARD('zodiac-02', '金牛座', 'zodiac'),
  CARD('zodiac-03', '双子座', 'zodiac'),
  CARD('zodiac-04', '巨蟹座', 'zodiac'),
  CARD('zodiac-05', '狮子座', 'zodiac'),
  CARD('zodiac-06', '处女座', 'zodiac'),
  CARD('zodiac-07', '天秤座', 'zodiac'),
  CARD('zodiac-08', '天蝎座', 'zodiac'),
  CARD('zodiac-09', '射手座', 'zodiac'),
  CARD('zodiac-10', '魔羯座', 'zodiac'),
  CARD('zodiac-11', '水瓶座', 'zodiac'),
  CARD('zodiac-12', '双鱼座', 'zodiac'),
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
