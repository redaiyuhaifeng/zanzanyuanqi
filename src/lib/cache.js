// 页面数据内存缓存：切页时先用缓存秒开，再在后台静默刷新；
// 任何写操作后强制重新拉取并写回缓存，保证各页面数据一致。
const store = new Map() // key -> { data, at }
const inflight = new Map() // key -> Promise
const seq = new Map() // key -> 最新一次请求编号，防止旧请求覆盖新数据

// 进入页面时，这个时间窗口内的缓存视为新鲜，直接使用不再重复请求
export const CACHE_FRESH_MS = 20000

export const CACHE_KEYS = {
  tasks: 'tasks',
  routines: 'routines',
  routineLogs: 'routine_logs',
  projects: 'projects',
  projectSteps: 'project_steps',
  dayCheckins: 'day_checkins',
  energyLedger: 'energy_ledger',
  collectionRecords: 'collection_records',
  shopItems: 'shop_items',
  exploreState: 'explore_state',
}

export function exploreCacheKey(today) {
  return `${CACHE_KEYS.exploreState}:${today}`
}

export function hasCache(key) {
  return store.has(key)
}

export function peekCache(key) {
  return store.get(key)?.data
}

export function setCache(key, data) {
  seq.set(key, (seq.get(key) || 0) + 1)
  store.set(key, { data, at: Date.now() })
  inflight.delete(key)
}

export function clearCache() {
  store.clear()
  inflight.clear()
  seq.clear()
}

function startFetch(key, loader) {
  const id = (seq.get(key) || 0) + 1
  seq.set(key, id)
  const promise = Promise.resolve()
    .then(loader)
    .then((data) => {
      if (seq.get(key) === id) {
        store.set(key, { data, at: Date.now() })
        inflight.delete(key)
      }
      return data
    })
    .catch((error) => {
      if (seq.get(key) === id) inflight.delete(key)
      throw error
    })
  inflight.set(key, promise)
  return promise
}

// 有缓存就直接返回；没有缓存时合并同一 key 的并发请求
export function fetchCache(key, loader) {
  if (store.has(key)) return Promise.resolve(store.get(key).data)
  if (inflight.has(key)) return inflight.get(key)
  return startFetch(key, loader)
}

// 强制拉取最新数据写回缓存；已有请求时也重新请求，最后一次结果生效。
// maxAge > 0 时：缓存还在新鲜期内就直接返回，不再重复请求（写操作后不要传 maxAge）
export function refreshCache(key, loader, { maxAge = 0 } = {}) {
  const entry = store.get(key)
  if (entry && maxAge > 0 && Date.now() - entry.at < maxAge) {
    return Promise.resolve(entry.data)
  }
  if (!entry && inflight.has(key)) return inflight.get(key)
  return startFetch(key, loader)
}
