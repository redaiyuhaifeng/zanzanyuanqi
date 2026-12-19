// 登录页「先看看页面」预览模式：只读浏览，不读写任何业务数据。
// 状态放 sessionStorage，刷新后仍停留在预览；关闭标签页即退出。
const STORAGE_KEY = 'zanzan_preview_mode'

export const PREVIEW_MESSAGE = '注册后可以体验完整功能哦'

// 独立预览快照构建时为 true（见 vite.snapshot.config.js），主站构建恒为 false。
// 快照固定为 2026-12-18 版本的页面与演示内容，不随主站后续版本更新。
export const IS_PREVIEW_SNAPSHOT = __PREVIEW_SNAPSHOT__

let memoryActive = false
let gateHandler = null

// 快照挂在主站 /preview/index.html，按当前路径反推主站根路径
export function previewSiteRoot() {
  if (typeof window === 'undefined') return '/'
  return window.location.pathname.replace(/\/preview(?:\/.*)?$/i, '/') || '/'
}

// 从预览快照退出到主站登录 / 注册页：只清存储、不触发预览态重渲染，
// 避免受保护路由抢先跳到快照内的 /login
export function leavePreviewToLogin(mode = 'signin') {
  if (typeof window === 'undefined') return
  setPreviewActive(false)
  window.location.assign(
    previewSiteRoot() + (mode === 'signup' ? 'login?mode=signup' : 'login'),
  )
}

export function isPreviewActive() {
  // 主站不再承载实时预览，只有独立快照构建里才启用预览态
  if (!IS_PREVIEW_SNAPSHOT) return false
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(STORAGE_KEY) === '1'
    }
  } catch {
    // 隐私模式等禁用了 sessionStorage 时退回内存标记
  }
  return memoryActive
}

export function setPreviewActive(active) {
  memoryActive = Boolean(active)
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (active) window.sessionStorage.setItem(STORAGE_KEY, '1')
      else window.sessionStorage.removeItem(STORAGE_KEY)
    }
  } catch {
    // ignore storage failures
  }
}

export function registerPreviewGate(handler) {
  gateHandler = handler
  return () => {
    if (gateHandler === handler) gateHandler = null
  }
}

export function openPreviewGate() {
  if (typeof gateHandler === 'function') gateHandler()
}

// 预览模式下所有写操作统一走这里：弹注册提示并拒绝，不产生真实数据
export function blockPreviewAction() {
  openPreviewGate()
  return Promise.reject(new Error(PREVIEW_MESSAGE))
}
