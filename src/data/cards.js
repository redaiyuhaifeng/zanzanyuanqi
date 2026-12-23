// 卡牌配置：改文案、换图片、加减卡都在这个文件里，业务代码不用动
// 卡面图放在 public/美术/卡面/<系列名>/<卡名>.webp（系列名与下面 SERIES 的 folder 一致）
// 找不到图时回退渐变 + emoji，不会白块

export const SERIES = [
  { key: 'fortune', name: '好运占卜', folder: '好运占卜' },
  { key: 'newworld', name: '小元新世纪', folder: '小元新世纪' },
  { key: 'zodiac', name: '星座指南', folder: '星座指南' },
  { key: 'melody', name: '一曲风韵', folder: '一曲风韵' },
  { key: 'fairytale', name: '云端童话', folder: '云端童话' },
  { key: 'jobhunt', name: '小元求职中', folder: '小元求职中' },
  { key: 'breakthrough', name: '次元突破', folder: '次元突破' },
  { key: 'shadowcity', name: '影之城', folder: '影之城' },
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

  // ---------- 一曲风韵 ----------
  CARD('melody-01', '抚琴乐', 'melody', 'energy'),
  CARD('melody-02', '宫灯夜', 'melody'),
  CARD('melody-03', '琵琶行', 'melody'),
  CARD('melody-04', '青花瓷', 'melody'),
  CARD('melody-05', '提灯欢', 'melody', 'energy'),
  CARD('melody-06', '油纸伞', 'melody'),
  CARD('melody-07', '折扇涧', 'melody'),

  // ---------- 云端童话 ----------
  CARD('fairytale-01', '茶壶垂钓', 'fairytale'),
  CARD('fairytale-02', '颠倒市镇', 'fairytale', 'energy'),
  CARD('fairytale-03', '奶茶棋盘', 'fairytale', 'energy'),
  CARD('fairytale-04', '闹钟滑梯', 'fairytale'),
  CARD('fairytale-05', '书页迷宫', 'fairytale'),
  CARD('fairytale-06', '云海鲸梦', 'fairytale'),

  // ---------- 小元求职中 ----------
  CARD('jobhunt-01', '程序员', 'jobhunt'),
  CARD('jobhunt-02', '花艺师', 'jobhunt'),
  CARD('jobhunt-03', '咖啡师', 'jobhunt'),
  CARD('jobhunt-04', '快递员', 'jobhunt'),
  CARD('jobhunt-05', '乐队吉他手', 'jobhunt'),
  CARD('jobhunt-06', '设计师', 'jobhunt'),
  CARD('jobhunt-07', '实习记者', 'jobhunt'),
  CARD('jobhunt-08', '实习教师', 'jobhunt'),
  CARD('jobhunt-09', '实习医生', 'jobhunt'),
  CARD('jobhunt-10', '研究员', 'jobhunt'),

  // ---------- 次元突破 ----------
  CARD('breakthrough-01', '绯樱巫女', 'breakthrough'),
  CARD('breakthrough-02', '机关术士', 'breakthrough'),
  CARD('breakthrough-03', '结界', 'breakthrough'),
  CARD('breakthrough-04', '熔核锻神', 'breakthrough'),
  CARD('breakthrough-05', '深海歌姬', 'breakthrough', 'energy'),
  CARD('breakthrough-06', '占星术士', 'breakthrough'),
  CARD('breakthrough-07', '终焉观测者', 'breakthrough', 'energy'),

  // ---------- 影之城 ----------
  CARD('shadowcity-01', '影蝶', 'shadowcity'),
  CARD('shadowcity-02', '影鹤', 'shadowcity'),
  CARD('shadowcity-03', '影狐', 'shadowcity'),
  CARD('shadowcity-04', '影龙', 'shadowcity', 'energy'),
]

export function getSeries(key) {
  return SERIES.find((item) => item.key === key) || SERIES[0]
}

export function cardsOfSeries(key) {
  return CARDS.filter((card) => card.series === key)
}
