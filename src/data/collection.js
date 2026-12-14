// 收藏展室清单：卡牌来自 data/cards.js，徽章与手办在本文件里维护
// 徽章图放在 public/美术/徽章/<系列名>/<徽章名>.webp（系列名见下方 folder）

export const SHOWROOMS = [
  { key: 'card', label: '卡牌展室' },
  { key: 'badge', label: '徽章展室' },
  { key: 'figure', label: '手办展室' },
]

// 暂时让所有展品都按「已获得」显示，方便核对美术效果；接真实获得数据后删掉这个开关
export const PREVIEW_ALL_OWNED = true

export const BADGE_SERIES = {
  key: 'study',
  name: '学习进行中',
  folder: '学习进行中',
}

export const BADGES = ['刷题达人', '早八挣扎', '期末必胜', '考神附体', '阅读时光'].map(
  (name, index) => ({ id: `study-${String(index + 1).padStart(2, '0')}`, name }),
)

export const FIGURE_SERIES = {
  key: 'holiday',
  name: '元气假日系列',
  // 手办图目录：public/美术/手办/<folder>/<手办名>/spin-00.webp … spin-23.webp（24 帧转台）
  folder: '元气假日系列',
  items: [
    { id: 'holiday-01', name: '夏日海滩', hasArt: true },
    { id: 'holiday-02', name: '森林野营', hasArt: true },
    { id: 'holiday-03', name: '元气音乐节', hasArt: true },
    // 还没有模型的仍是虚线人形占位
    { id: 'holiday-04', name: '基础款' },
    { id: 'holiday-05', name: '午夜电影' },
  ],
}

// 收藏等级：展品总数每满 5 件升一级，Lv.1 起步
export const LEVEL_STEP = 5
export const LEVEL_TITLE = '元气收藏家'
