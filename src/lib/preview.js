// 登录页「先看看页面」预览模式：只读浏览，不读写任何业务数据。
// 状态放 sessionStorage，刷新后仍停留在预览；关闭标签页即退出。
const STORAGE_KEY = 'zanzan_preview_mode'

export const PREVIEW_MESSAGE = '注册后可以体验完整功能哦'

let memoryActive = false
let gateHandler = null

export function isPreviewActive() {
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
