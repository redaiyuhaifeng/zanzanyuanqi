// 画布引擎：把原有画布逻辑挂到主站页面内，只负责生命周期、DOM 缓存、空状态与保存桥接
import './canvas.css'
import './constants.js'
import './state.js'
import './linkage.js'
import './render.js'
import './data.js'
import './drawer.js'
import './events.js'
import './menus.js'
import './keyboard.js'
import './bindings.js'
import { G } from './shared.js'

// 原脚本所有变更都会调用 save()：这里改成防抖写入 Supabase
G.save = function save() {
  if (G._store && G.state) G._store.scheduleSave(G.state)
}

G.updateEmptyState = function updateEmptyState() {
  if (!G.emptyHint) return
  G.emptyHint.classList.toggle('is-show', !G.state.nodes || G.state.nodes.length === 0)
}

G.addGlobalListener = function addGlobalListener(target, type, fn, options) {
  target.addEventListener(type, fn, options)
  if (!G.globalListeners) G.globalListeners = []
  G.globalListeners.push({ target, type, fn, options })
}

G.cacheDom = function cacheDom() {
  G.app = G.byId('app')
  G.canvas = G.byId('canvas')
  G.world = G.byId('world')
  G.nodesLayer = G.byId('nodes')
  G.edgeLines = G.byId('edgeLines')
  G.edgeBtns = G.byId('edgeBtns')
  G.tempLine = G.byId('tempLine')
  G.selectBox = G.byId('selectBox')
  G.emptyHint = G.byId('emptyHint')
  G.tempDot = G.byId('tempDot')
  G.newMenu = G.byId('newMenu')
  G.nodeMenu = G.byId('nodeMenu')
  G.edgeMenu = G.byId('edgeMenu')
  G.multiMenu = G.byId('multiMenu')
  G.multiMenuCount = G.byId('multiMenuCount')
  G.highlightBtn = G.byId('highlightBtn')
  G.tidyMenu = G.byId('tidyMenu')
  G.tidyWrap = G.byId('tidyWrap')
  G.tidyBtn = G.byId('tidyBtn')
  G.ctypeMenu = G.byId('ctypeMenu')
  G.customForm = G.byId('customForm')
  G.helpPanel = G.byId('helpPanel')
  G.confirmMenu = G.byId('confirmMenu')
  G.drawer = G.byId('drawer')
  G.drawerDot = G.byId('drawerDot')
  G.drawerTypeLabel = G.byId('drawerTypeLabel')
  G.drawerHint = G.byId('drawerHint')
  G.drawerBody = G.byId('drawerBody')
  G.drawerEditBtn = G.byId('drawerEditBtn')
  G.drawerCloseBtn = G.byId('drawerCloseBtn')
  G.customTypeList = G.byId('customTypeList')
  G.customAddBtn = G.byId('customAddBtn')
  G.newPasteBtn = G.byId('newPasteBtn')
  G.customNameInput = G.byId('customNameInput')
  G.customColorList = G.byId('customColorList')
  G.customIconList = G.byId('customIconList')
  G.customFormTitle = G.byId('customFormTitle')
  G.customFormError = G.byId('customFormError')
  G.customConfirmBtn = G.byId('customConfirmBtn')
  G.customCancelBtn = G.byId('customCancelBtn')
  G.toast = G.byId('toast')
  G.toastText = G.byId('toastText')
  G.toastUndoBtn = G.byId('toastUndoBtn')
  G.zoomLabel = G.byId('zoomLabel')
  G.ctxPasteBtn = G.byId('ctxPasteBtn')
  G.MENU_PANELS = [
    G.newMenu,
    G.nodeMenu,
    G.edgeMenu,
    G.multiMenu,
    G.tidyMenu,
    G.ctypeMenu,
    G.customForm,
    G.helpPanel,
    G.confirmMenu,
  ]
}

function resetRuntimeFlags() {
  G.draggingId = null
  G.dragStartWorldX = 0
  G.dragStartWorldY = 0
  G.dragGroup = []
  G.panning = false
  G.panLastX = 0
  G.panLastY = 0
  G.linking = null
  G.editingId = null
  G.menu = null
  G.clipboard = null
  G.drawerNodeId = null
  G.drawerEditAll = false
  G.drawerFieldEdit = {}
  G.drawerCloseTimer = 0
  G.toastTimer = 0
  G.toastUndoHandler = null
  G.skipClickAfterDrag = false
  G.lastEdgeCutAt = 0
  G.lastCreatedAt = 0
  G.modalDismissGuardUntil = 0
  G.dragStartX = 0
  G.dragStartY = 0
  G.dragMoved = false
  G.panStartX = 0
  G.panStartY = 0
  G.panMoved = false
  G.boxSelecting = false
  G.boxMoved = false
  G.boxStartClientX = 0
  G.boxStartClientY = 0
  G.boxCurClientX = 0
  G.boxCurClientY = 0
  G.nodeEls = new Map()
  G.edgeEls = new Map()
  G.globalListeners = []
}

export function mountCanvas({ userId, store, data }) {
  resetRuntimeFlags()
  G._store = store
  G._mounted = true
  G.cacheDom()

  const normalized = G.normalizeCanvasData(data)
  G.state.nodes = normalized.nodes
  G.state.edges = normalized.edges
  G.state.customTypes = normalized.customTypes
  G.state.view = normalized.view
  G.state.ui = { selectedId: null, selectedIds: [] }
  G.state.highlightImportant = false

  G.recalculateAllProjects()
  G.bindEvents()
  G.syncHighlightButton()
  G.renderAll()
  G.updateEmptyState()

  return {
    notifySaveError() {
      if (!G._mounted || !G.toast) return
      G.showToast('保存失败，改动仍保留在当前画布', null, null)
    },
    destroy() {
      if (!G._mounted) return
      // 离开画布前先把防抖队列里的改动立即写库
      if (store && typeof store.flush === 'function') store.flush()
      if (store && typeof store.dispose === 'function') store.dispose()
      if (G.toastTimer) clearTimeout(G.toastTimer)
      if (G.drawerCloseTimer) clearTimeout(G.drawerCloseTimer)
      G.toastTimer = 0
      G.drawerCloseTimer = 0
      ;(G.globalListeners || []).forEach((item) => {
        try {
          item.target.removeEventListener(item.type, item.fn, item.options)
        } catch (err) {
          // ignore cleanup failures
        }
      })
      G.globalListeners = []
      G._mounted = false
      G._store = null
      G.menu = null
      G.linking = null
      G.draggingId = null
      G.panning = false
      G.editingId = null
      G.clipboard = null
      G.nodeEls = new Map()
      G.edgeEls = new Map()
      G.state = {
        nodes: [],
        edges: [],
        customTypes: [],
        view: { x: 0, y: 0, scale: 1 },
        ui: { selectedId: null, selectedIds: [] },
        highlightImportant: false,
      }
      G._userId = userId
    },
  }
}
