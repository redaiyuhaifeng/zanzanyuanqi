// 美术资源统一入口：所有图片放在 public/美术/ 下，文件名用中文
// 目录约定：
//   美术/卡面/<系列>/<卡名>.webp      盲盒卡面，系列名见 data/cards.js 的 SERIES.folder
//   美术/徽章/<系列>/<徽章名>.webp    收藏徽章，系列名见 data/collection.js 的 BADGE_SERIES[].folder
//   美术/背景/<名字>.jpg              页面背景
//   美术/图标/<名字>.png              界面图标
// 支持 webp / png / jpg / jpeg，按顺序尝试，命中即用（扩展名请用小写）。

import { IS_PREVIEW_SNAPSHOT, previewSiteRoot } from './preview'

// 本地是 '/'，GitHub Pages 是 '/zanzanyuanqi/'，统一走 BASE_URL 才不会部署后 404；
// 独立预览快照自带一份美术资源，从 /preview/美术/ 读取
const BASE = IS_PREVIEW_SNAPSHOT
  ? previewSiteRoot() + 'preview/'
  : import.meta.env.BASE_URL

export const ART_DIR = '美术'

export function artUrl(...segments) {
  return BASE + ART_DIR + '/' + segments.map((s) => encodeURIComponent(s)).join('/')
}

export const IMAGE_EXTS = ['webp', 'png', 'jpg', 'jpeg']

// 卡面候选地址：按「系列文件夹 + 卡名」拼路径，同名不同后缀都会试一遍
export function cardArtCandidates(folder, name) {
  return IMAGE_EXTS.map((ext) => artUrl('卡面', folder, `${name}.${ext}`))
}

// 展室列表用的轻量缩略图（原图留给放大查看）
export function cardThumbUrl(folder, name) {
  return artUrl('卡面', folder, 'thumb', `${name}.webp`)
}

// 放大查看用的轻量版卡面（比原图小一半以上，放大瞬间即可显示）
export function cardZoomUrl(folder, name) {
  return artUrl('卡面', folder, 'zoom', `${name}.webp`)
}

// 徽章候选地址：同样是「系列文件夹 + 徽章名」
export function badgeArtCandidates(folder, name) {
  return IMAGE_EXTS.map((ext) => artUrl('徽章', folder, `${name}.${ext}`))
}

export function badgeThumbUrl(folder, name) {
  return artUrl('徽章', folder, 'thumb', `${name}.webp`)
}

export function badgeZoomUrl(folder, name) {
  return artUrl('徽章', folder, 'zoom', `${name}.webp`)
}

// 手办转台：美术/手办/<系列>/<手办名>/spin-00.webp … spin-47.webp
// 48 帧、每帧 7.5°，从正面开始；同一画布、同一脚底基线，转起来身体不会左右跳
export const FIGURE_FRAME_COUNT = 48
// 画面底边到脚底的透明留白（占整幅高度的比例），前端靠它把脚对到展台面上
export const FIGURE_BASELINE = 0.086

export function figureFrameUrl(series, name, index) {
  return artUrl('手办', series, name, `spin-${String(index).padStart(2, '0')}.webp`)
}

export function figureFrames(series, name, count = FIGURE_FRAME_COUNT) {
  return Array.from({ length: count }, (_, index) => figureFrameUrl(series, name, index))
}

// 展台列表用的封面缩略图（完整 48 帧留给拖拽旋转）
export function figureThumbUrl(series, name) {
  return artUrl('手办', series, name, 'thumb.webp')
}

export const backgroundUrl = (name) => artUrl('背景', name)
// 除封面外，其它页面共用这一张内页背景（避免同一张图重复存放、重复下载）
export const INNER_BACKGROUND_URL = backgroundUrl('内页.jpg')
// exts 可选：已知只用某种格式时传进来，免得先白请求一个不存在的别的后缀
export const backgroundCandidates = (name, exts = IMAGE_EXTS) =>
  exts.map((ext) => artUrl('背景', `${name}.${ext}`))
export const iconUrl = (name) => artUrl('图标', name)

// 已解码的图片对象：手办转台等需要反复画到 canvas 的地方直接复用，不重新解码
const loadedImages = new Map()
const loadingImages = new Map()

// 加载并解码一张图片；同一地址只请求、解码一次，失败时允许下次重试
export function loadImage(url) {
  if (!url || typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null)
  }
  if (loadedImages.has(url)) return Promise.resolve(loadedImages.get(url))
  if (loadingImages.has(url)) return loadingImages.get(url)

  const promise = new Promise((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    const finish = () => {
      loadedImages.set(url, img)
      loadingImages.delete(url)
      resolve(img)
    }
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finish).catch(finish)
      } else {
        finish()
      }
    }
    img.onerror = () => {
      loadingImages.delete(url)
      resolve(null)
    }
    img.src = url
  })
  loadingImages.set(url, promise)
  return promise
}

// 已经加载完成的图片（同步判断，用来让首帧直接显示）
export function getLoadedImage(url) {
  return loadedImages.get(url) || null
}

// 预加载图片：命中缓存后弹窗里直接显示，不用等图片慢慢刷出来
export function preloadImage(url) {
  return loadImage(url).then(() => undefined)
}
