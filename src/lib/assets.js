// 美术资源统一入口：所有图片放在 public/美术/ 下，文件名用中文
// 目录约定：
//   美术/卡面/<系列>/<卡名>.webp      盲盒卡面，系列名见 data/cards.js 的 SERIES.folder
//   美术/徽章/<系列>/<徽章名>.webp    收藏徽章，系列名见 data/collection.js 的 BADGE_SERIES.folder
//   美术/背景/<名字>.jpg              页面背景
//   美术/图标/<名字>.png              界面图标
// 支持 webp / png / jpg / jpeg，按顺序尝试，命中即用（扩展名请用小写）。

// 本地是 '/'，GitHub Pages 是 '/zanzanyuanqi/'，统一走 BASE_URL 才不会部署后 404
const BASE = import.meta.env.BASE_URL

export const ART_DIR = '美术'

export function artUrl(...segments) {
  return BASE + ART_DIR + '/' + segments.map((s) => encodeURIComponent(s)).join('/')
}

export const IMAGE_EXTS = ['webp', 'png', 'jpg', 'jpeg']

// 卡面候选地址：按「系列文件夹 + 卡名」拼路径，同名不同后缀都会试一遍
export function cardArtCandidates(folder, name) {
  return IMAGE_EXTS.map((ext) => artUrl('卡面', folder, `${name}.${ext}`))
}

// 徽章候选地址：同样是「系列文件夹 + 徽章名」
export function badgeArtCandidates(folder, name) {
  return IMAGE_EXTS.map((ext) => artUrl('徽章', folder, `${name}.${ext}`))
}

// 手办三视图：美术/手办/<系列>/<手办名>/<视角>.webp
// 三个角度在同一张画布尺寸、同一脚底基线上，旋转时身体不会左右跳
export const FIGURE_VIEWS = ['正面', '侧面', '背面']

export function figureViewUrl(series, name, view) {
  return artUrl('手办', series, name, `${view}.webp`)
}

export function figureViews(series, name) {
  return FIGURE_VIEWS.map((view) => figureViewUrl(series, name, view))
}

export const backgroundUrl = (name) => artUrl('背景', name)
// exts 可选：已知只用某种格式时传进来，免得先白请求一个不存在的别的后缀
export const backgroundCandidates = (name, exts = IMAGE_EXTS) =>
  exts.map((ext) => artUrl('背景', `${name}.${ext}`))
export const iconUrl = (name) => artUrl('图标', name)
