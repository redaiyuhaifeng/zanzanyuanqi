// 美术资源统一入口：所有图片放在 public/美术/ 下，文件名用中文
// 目录约定：
//   美术/卡面/<卡名>.png        盲盒卡面，卡名必须与 cards.js 里的 name 完全一致
//   美术/背景/<名字>.png        页面背景
//   美术/图标/<名字>.png        界面图标
//   美术/小屋/<名字>.png        元气小屋装饰
// 支持 png / webp / jpg / jpeg，按顺序尝试，命中即用（扩展名请用小写）。

// 本地是 '/'，GitHub Pages 是 '/zanzanyuanqi/'，统一走 BASE_URL 才不会部署后 404
const BASE = import.meta.env.BASE_URL

export const ART_DIR = '美术'

export function artUrl(...segments) {
  return BASE + ART_DIR + '/' + segments.map((s) => encodeURIComponent(s)).join('/')
}

export const IMAGE_EXTS = ['png', 'webp', 'jpg', 'jpeg']

// 卡面候选地址：同名不同后缀都会试一遍，全部取不到就回退 emoji
export function cardArtCandidates(name) {
  return IMAGE_EXTS.map((ext) => artUrl('卡面', `${name}.${ext}`))
}

export const backgroundUrl = (name) => artUrl('背景', name)
// exts 可选：已知只用某种格式时传进来，免得先白请求一个不存在的别的后缀
export const backgroundCandidates = (name, exts = IMAGE_EXTS) =>
  exts.map((ext) => artUrl('背景', `${name}.${ext}`))
export const iconUrl = (name) => artUrl('图标', name)
export const hutUrl = (name) => artUrl('小屋', name)
