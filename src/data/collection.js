// 收藏展室清单：徽章 / 手办暂时没有数据库记录与美术图，先由本文件驱动占位陈列
// 后面接通美术通道时，只改这里的 name / 图片文件名，页面组件不用动

export const SHOWROOMS = [
  { key: 'card', label: '卡牌展室' },
  { key: 'badge', label: '徽章展室' },
  { key: 'figure', label: '手办展室' },
]

// 徽章占位 8 格：名称等所有者定下真实徽章再替换
export const BADGES = Array.from({ length: 8 }, (_, index) => {
  const no = String(index + 1).padStart(2, '0')
  return { id: `badge-${no}`, name: `徽章 ${no}` }
})

export const FIGURE_SERIES = {
  key: 'holiday',
  name: '元气假日系列',
  items: [
    { id: 'holiday-01', name: '基础款' },
    { id: 'holiday-02', name: '海岛' },
    { id: 'holiday-03', name: '露营' },
    { id: 'holiday-04', name: '音乐节' },
    { id: 'holiday-05', name: '午夜电影' },
  ],
}

// 收藏等级：展品总数每满 5 件升一级，Lv.1 起步
export const LEVEL_STEP = 5
export const LEVEL_TITLE = '元气收藏家'
