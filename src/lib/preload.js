// 全局预加载：登录后尽早并行拉取各模块数据并预加载页面背景；
// 收藏页会通过 preloadCollectionAssets 在内容出现后按顺序准备：
// 已拥有展品缩略图 → 放大图 / 手办关键帧 → 手办其余帧，点击放大不用等。
import {
  listCollectionRecords,
  listDayCheckins,
  listEnergyLedger,
  listProjects,
  listProjectSteps,
  listRoutineLogs,
  listRoutines,
  listShopItems,
} from './api'
import { loadExploreState } from './explore'
import { toKey } from './checkin'
import { CACHE_KEYS, exploreCacheKey, fetchCache } from './cache'
import {
  FIGURE_FRAME_COUNT,
  backgroundUrl,
  badgeThumbUrl,
  badgeZoomUrl,
  cardThumbUrl,
  cardZoomUrl,
  figureFrameUrl,
  figureFrames,
  figureThumbUrl,
  iconUrl,
  preloadImage,
} from './assets'
import { CARDS, getSeries } from '../data/cards'
import { BADGES, BADGE_SERIES, FIGURE_SERIES } from '../data/collection'

// 背景图已去重：今日.jpg 用于封面，内页.jpg 用于其它模块
export const BACKGROUND_URLS = ['今日.jpg', '内页.jpg'].map((file) => backgroundUrl(file))

// 与 FigureSpin 首屏一致的 8 个关键帧，打开转台时先加载这几帧
export function figureKeyframeUrls(series, name, count = FIGURE_FRAME_COUNT) {
  const step = Math.max(1, Math.round(count / 8))
  const urls = []
  for (let index = 0; index < count; index += step) {
    urls.push(figureFrameUrl(series, name, index))
  }
  return urls
}

// 在浏览器空闲时执行；返回取消函数
export function whenIdle(callback, { timeout = 1200 } = {}) {
  if (typeof window === 'undefined') return () => {}
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(callback, { timeout })
    return () => window.cancelIdleCallback?.(id)
  }
  const id = setTimeout(callback, Math.min(timeout, 300))
  return () => clearTimeout(id)
}

// 限制并发地预加载一批图片（loadImage 自带去重）
export function preloadImages(urls, { concurrency = 4 } = {}) {
  const queue = [...new Set(urls.filter(Boolean))]
  if (queue.length === 0) return Promise.resolve()
  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length) await preloadImage(queue.shift())
  })
  return Promise.all(workers)
}

function isLiteConnection() {
  if (typeof navigator === 'undefined') return false
  const connection = navigator.connection
  if (!connection) return false
  return Boolean(connection.saveData) || /(^|-)2g$/.test(connection.effectiveType || '')
}

const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]))
const BADGE_BY_ID = new Map(BADGES.map((badge) => [badge.id, badge]))
const FIGURE_BY_ID = new Map(FIGURE_SERIES.items.map((figure) => [figure.id, figure]))

function ownedAssetLists(records = []) {
  const cards = []
  const badges = []
  const figures = []
  const seenCards = new Set()
  const seenBadges = new Set()
  const seenFigures = new Set()
  for (const record of records) {
    if (record.item_type === 'card') {
      const card = CARD_BY_ID.get(record.item_id)
      if (card && !seenCards.has(card.id)) {
        seenCards.add(card.id)
        cards.push(card)
      }
    } else if (record.item_type === 'badge') {
      const badge = BADGE_BY_ID.get(record.item_id)
      if (badge && !seenBadges.has(badge.id)) {
        seenBadges.add(badge.id)
        badges.push(badge)
      }
    } else if (record.item_type === 'figure') {
      const figure = FIGURE_BY_ID.get(record.item_id)
      if (figure?.hasArt && !seenFigures.has(figure.id)) {
        seenFigures.add(figure.id)
        figures.push(figure)
      }
    }
  }
  return { cards, badges, figures }
}

// 列表展示需要的图：手办盲盒图标 + 已拥有卡牌/徽章/手办缩略图
export function collectionDisplayUrls(records = []) {
  const { cards, badges, figures } = ownedAssetLists(records)
  const urls = [iconUrl('盲盒.webp')]
  cards.forEach((card) => {
    urls.push(card.imageUrl || cardThumbUrl(getSeries(card.series).folder, card.name))
  })
  badges.forEach((badge) => {
    urls.push(badgeThumbUrl(BADGE_SERIES.folder, badge.name))
  })
  figures.forEach((figure) => {
    urls.push(figureThumbUrl(FIGURE_SERIES.folder, figure.name))
  })
  return [...new Set(urls)]
}

// 点击放大立刻要用的图：卡牌/徽章轻量放大图 + 手办 8 个关键帧
export function collectionZoomUrls(records = []) {
  const { cards, badges, figures } = ownedAssetLists(records)
  const urls = []
  cards.forEach((card) => {
    urls.push(card.imageUrl || cardZoomUrl(getSeries(card.series).folder, card.name))
  })
  badges.forEach((badge) => {
    urls.push(badgeZoomUrl(BADGE_SERIES.folder, badge.name))
  })
  figures.forEach((figure) => {
    urls.push(...figureKeyframeUrls(FIGURE_SERIES.folder, figure.name))
  })
  return [...new Set(urls)]
}

// 手办转台的其余帧（关键帧之后继续在后台补齐）
function collectionFigureRestUrls(records = []) {
  const { figures } = ownedAssetLists(records)
  const step = Math.max(1, Math.round(FIGURE_FRAME_COUNT / 8))
  const urls = []
  figures.forEach((figure) => {
    figureFrames(FIGURE_SERIES.folder, figure.name).forEach((url, index) => {
      if (index % step !== 0) urls.push(url)
    })
  })
  return [...new Set(urls)]
}

// 收藏页内容就绪后调用：先把列表图备齐，再立即准备放大资源，最后补齐手办其余帧
export function preloadCollectionAssets(records = []) {
  if (typeof window === 'undefined') return Promise.resolve()
  const firstBatch = [...collectionDisplayUrls(records), ...collectionZoomUrls(records)]
  if (firstBatch.length === 0) return Promise.resolve()
  const ready = preloadImages(firstBatch, { concurrency: 4 })
  if (isLiteConnection()) return ready
  const rest = collectionFigureRestUrls(records)
  if (rest.length === 0) return ready
  return ready.then(() => preloadImages(rest, { concurrency: 4 }))
}

function warmUpData() {
  const jobs = [
    [CACHE_KEYS.routines, listRoutines],
    [CACHE_KEYS.routineLogs, listRoutineLogs],
    [CACHE_KEYS.projects, listProjects],
    [CACHE_KEYS.projectSteps, listProjectSteps],
    [CACHE_KEYS.dayCheckins, listDayCheckins],
    [CACHE_KEYS.energyLedger, listEnergyLedger],
    [CACHE_KEYS.shopItems, listShopItems],
    [exploreCacheKey(toKey(new Date())), loadExploreState],
  ]
  jobs.forEach(([key, loader]) => {
    fetchCache(key, loader).catch(() => {})
  })

  // 收藏记录回来后，空闲时先预加载已拥有展品的列表缩略图（放大资源等进收藏页再按顺序补齐）
  fetchCache(CACHE_KEYS.collectionRecords, listCollectionRecords)
    .then((records) => {
      if (isLiteConnection()) return
      const urls = collectionDisplayUrls(records)
      if (urls.length === 0) return
      whenIdle(() => {
        preloadImages(urls, { concurrency: 4 })
      }, { timeout: 600 })
    })
    .catch(() => {})
}

export function warmUpApp() {
  if (typeof window === 'undefined') return
  // 背景图最优先：立即预加载并解码，切页时直接命中缓存
  BACKGROUND_URLS.forEach((url) => preloadImage(url))
  warmUpData()
}
