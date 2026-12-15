// 全局预加载：页面背景、收藏展品图、各模块数据都在登录后的空闲时间提前拉好，
// 这样切换模块和打开看板 / 放大查看时都能直接命中缓存。
import {
  listCollectionRecords,
  listDayCheckins,
  listEnergyLedger,
  listProjects,
  listProjectSteps,
  listRoutineLogs,
  listRoutines,
  listShopItems,
  listTasks,
} from './api'
import { loadExploreState } from './explore'
import { toKey } from './checkin'
import { CACHE_KEYS, exploreCacheKey, fetchCache } from './cache'
import {
  FIGURE_FRAME_COUNT,
  badgeArtCandidates,
  backgroundUrl,
  cardArtCandidates,
  figureFrameUrl,
  iconUrl,
  preloadImage,
} from './assets'
import { CARDS, getSeries } from '../data/cards'
import { BADGES, BADGE_SERIES, FIGURE_SERIES } from '../data/collection'

export const BACKGROUND_URLS = ['今日', '打卡', '待办', '收藏', '我的'].map((name) =>
  backgroundUrl(`${name}.jpg`),
)

export const ICON_URLS = ['盲卡.png', '盲袋.png', '盲盒.png'].map((file) => `${iconUrl(file)}?v=2`)

export const CARD_ART_URLS = CARDS.map(
  (card) =>
    card.imageUrl || cardArtCandidates(getSeries(card.series).folder, card.name)[0],
)

export const BADGE_ART_URLS = BADGES.map(
  (badge) => badgeArtCandidates(BADGE_SERIES.folder, badge.name)[0],
)

const FIGURE_ITEMS = FIGURE_SERIES.items.filter((figure) => figure.hasArt)

export const FIGURE_COVER_URLS = FIGURE_ITEMS.map((figure) =>
  figureFrameUrl(FIGURE_SERIES.folder, figure.name, 0),
)

export const BOARD_ART_URLS = [
  ...CARD_ART_URLS,
  ...BADGE_ART_URLS,
  ...FIGURE_COVER_URLS,
  ...ICON_URLS,
]

// 与 FigureSpin 首屏一致的 8 个关键帧，放大打开转台时不用等
export function figureKeyframeUrls(series, name, count = FIGURE_FRAME_COUNT) {
  const step = Math.max(1, Math.round(count / 8))
  const urls = []
  for (let index = 0; index < count; index += step) {
    urls.push(figureFrameUrl(series, name, index))
  }
  return urls
}

export const FIGURE_KEYFRAME_URLS = FIGURE_ITEMS.flatMap((figure) =>
  figureKeyframeUrls(FIGURE_SERIES.folder, figure.name),
)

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

function warmUpData() {
  const jobs = [
    [CACHE_KEYS.tasks, listTasks],
    [CACHE_KEYS.routines, listRoutines],
    [CACHE_KEYS.routineLogs, listRoutineLogs],
    [CACHE_KEYS.projects, listProjects],
    [CACHE_KEYS.projectSteps, listProjectSteps],
    [CACHE_KEYS.dayCheckins, listDayCheckins],
    [CACHE_KEYS.energyLedger, listEnergyLedger],
    [CACHE_KEYS.collectionRecords, listCollectionRecords],
    [CACHE_KEYS.shopItems, listShopItems],
    [exploreCacheKey(toKey(new Date())), loadExploreState],
  ]
  jobs.forEach(([key, loader]) => {
    fetchCache(key, loader).catch(() => {})
  })
}

export function warmUpApp() {
  if (typeof window === 'undefined') return
  // 背景图最优先：立即预加载并解码，切页时直接命中缓存
  BACKGROUND_URLS.forEach((url) => preloadImage(url))

  whenIdle(warmUpData, { timeout: 400 })

  whenIdle(() => {
    if (isLiteConnection()) return
    preloadImages(BOARD_ART_URLS, { concurrency: 4 }).then(() => {
      preloadImages(FIGURE_KEYFRAME_URLS, { concurrency: 4 })
    })
  }, { timeout: 1500 })
}
