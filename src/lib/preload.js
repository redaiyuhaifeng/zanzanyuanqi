// 全局预加载：只预取最近会用到的数据，图片留给对应页面按需加载，
// 避免登录后一次性抢走带宽和图片解码开销。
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
import { FIGURE_FRAME_COUNT, figureFrameUrl, preloadImage } from './assets'

// 与 FigureSpin 首屏一致的 8 个关键帧，放大打开转台时不用等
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

const DATA_JOBS = [
  [CACHE_KEYS.routines, listRoutines],
  [CACHE_KEYS.projects, listProjects],
  [CACHE_KEYS.dayCheckins, listDayCheckins],
  [CACHE_KEYS.routineLogs, listRoutineLogs],
  [CACHE_KEYS.projectSteps, listProjectSteps],
  [CACHE_KEYS.energyLedger, listEnergyLedger],
  [CACHE_KEYS.collectionRecords, listCollectionRecords],
  [CACHE_KEYS.shopItems, listShopItems],
  [exploreCacheKey(toKey(new Date())), loadExploreState],
]

// 数据预热：省流量 / 2G 环境跳过；最多两路并发，避免登录后所有请求一拥而上
function warmUpData() {
  if (isLiteConnection()) return Promise.resolve()
  const queue = [...DATA_JOBS]
  const worker = async () => {
    while (queue.length > 0) {
      const [key, loader] = queue.shift()
      await fetchCache(key, loader).catch(() => {})
    }
  }
  return Promise.all([worker(), worker()])
}

export function warmUpApp() {
  if (typeof window === 'undefined') return
  whenIdle(warmUpData, { timeout: 1200 })
}
