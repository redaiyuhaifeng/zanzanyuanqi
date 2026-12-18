import { G } from './shared.js'

/* 全局状态 */
G.state = {
  nodes: [],
  edges: [],
  customTypes: [],
  view: { x: 0, y: 0, scale: 1 },
  ui: { selectedId: null, selectedIds: [] },
  highlightImportant: false
};

/* 运行时交互状态 */
G.draggingId = null;
G.dragStartWorldX = 0;
G.dragStartWorldY = 0;
G.dragGroup = [];
G.panning = false;
G.panLastX = 0;
G.panLastY = 0;
G.linking = null;
G.editingId = null;
G.menu = null;
G.clipboard = null;
G.drawerNodeId = null;
G.drawerEditAll = false;
G.drawerFieldEdit = {};
G.drawerCloseTimer = 0;
G.DRAWER_CLOSE_MS = 200;
G.toastTimer = 0;
G.toastUndoHandler = null;
G.skipClickAfterDrag = false;
G.lastEdgeCutAt = 0;
G.lastCreatedAt = 0;
G.modalDismissGuardUntil = 0;

G.dragStartX = 0, G.dragStartY = 0, G.dragMoved = false;
G.panStartX = 0, G.panStartY = 0, G.panMoved = false;
G.boxSelecting = false, G.boxMoved = false;
G.boxStartClientX = 0, G.boxStartClientY = 0, G.boxCurClientX = 0, G.boxCurClientY = 0;

G.nodeEls = new Map();
G.edgeEls = new Map();

/* DOM 引用 */
G.app = undefined, G.canvas = undefined, G.world = undefined, G.nodesLayer = undefined, G.edgeLines = undefined, G.edgeBtns = undefined, G.tempLine = undefined, G.tempDot = undefined, G.selectBox = undefined;
G.newMenu = undefined, G.nodeMenu = undefined, G.edgeMenu = undefined, G.multiMenu = undefined, G.multiMenuCount = undefined, G.tidyMenu = undefined, G.tidyWrap = undefined, G.tidyBtn = undefined, G.ctypeMenu = undefined, G.customForm = undefined, G.helpPanel = undefined, G.confirmMenu = undefined;
G.highlightBtn = undefined;
G.drawer = undefined, G.drawerDot = undefined, G.drawerTypeLabel = undefined, G.drawerHint = undefined, G.drawerBody = undefined, G.drawerEditBtn = undefined, G.drawerCloseBtn = undefined;
G.customTypeList = undefined, G.customAddBtn = undefined, G.newPasteBtn = undefined, G.customNameInput = undefined, G.customColorList = undefined, G.customIconList = undefined;
G.customFormTitle = undefined, G.customFormError = undefined, G.customConfirmBtn = undefined, G.customCancelBtn = undefined;
G.toast = undefined, G.toastText = undefined, G.toastUndoBtn = undefined;
G.zoomLabel = undefined, G.ctxPasteBtn = undefined;
G.MENU_PANELS = [];

G.byId = function byId(id) { return document.getElementById(id); };

/* 小工具 */
G.uid = function uid(prefix) { return prefix + '_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1e6).toString(36); };
G.getNode = function getNode(id) { for (var i = 0; i < G.state.nodes.length; i++) if (G.state.nodes[i].id === id) return G.state.nodes[i]; return null; };
G.getEdge = function getEdge(id) { for (var i = 0; i < G.state.edges.length; i++) if (G.state.edges[i].id === id) return G.state.edges[i]; return null; };
G.optValue = function optValue(list, v) { for (var i = 0; i < list.length; i++) if (list[i].value === v) return true; return false; };
G.optLabel = function optLabel(list, v) { for (var i = 0; i < list.length; i++) if (list[i].value === v) return list[i].label; return list[0].label; };
G.isHexColor = function isHexColor(s) { return typeof s === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(s); };
G.clampProgress = function clampProgress(v) { v = typeof v === 'number' && isFinite(v) ? Math.round(v) : 0; return Math.max(0, Math.min(100, v)); };
G.validProgressMode = function validProgressMode(v) { return v === 'auto' || v === 'manual'; };
G.projectProgressMode = function projectProgressMode(node) { return node && node.progressMode === 'manual' ? 'manual' : 'auto'; };


G.statusClass = function statusClass(status) { if (status === 'want') return 'want'; if (status === 'doing') return 'doing'; if (status === 'done') return 'done'; return 'todo'; };
G.routineFreqLabel = function routineFreqLabel(node) {
  if (node.freqMode === 'weekly') return '每周 ' + (node.freqCount || 1) + ' 次';
  if (node.freqMode === 'custom') return node.freqCustom || '自定义';
  return '每天';
};
G.nextCreatedAt = function nextCreatedAt() {
  var now = Date.now();
  G.lastCreatedAt = now > G.lastCreatedAt ? now : G.lastCreatedAt + 1;
  return G.lastCreatedAt;
};
G.svgEl = function svgEl(tag) { return document.createElementNS('http://www.w3.org/2000/svg', tag); };
G.cloneData = function cloneData(obj) { return JSON.parse(JSON.stringify(obj)); };

/* ---------- 状态视觉判定 ---------- */
G.parseDateOnly = function parseDateOnly(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  var p = str.split('-');
  var y = parseInt(p[0], 10), m = parseInt(p[1], 10), d = parseInt(p[2], 10);
  var dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
};
G.isNodeCompleted = function isNodeCompleted(node) {
  if (!node) return false;
  if (node.type === 'project' || node.type === 'task' || node.type === 'goal') return node.status === 'done';
  if (node.type === 'routine') return !!node.done;
  return false;
};
G.isNodeDoing = function isNodeDoing(node) {
  if (!node) return false;
  return (node.type === 'project' || node.type === 'goal') && node.status === 'doing';
};
G.isNodeOverdue = function isNodeOverdue(node) {
  if (!node || !node.dueDate) return false;
  if (node.type !== 'project' && node.type !== 'task' && node.type !== 'goal') return false;
  if (G.isNodeCompleted(node)) return false;
  var due = G.parseDateOnly(node.dueDate);
  if (!due) return false;
  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return due.getTime() < today.getTime();
};

/* ---------- 多选辅助 ---------- */
G.selectedIds = function selectedIds() {
  if (!Array.isArray(G.state.ui.selectedIds)) G.state.ui.selectedIds = [];
  return G.state.ui.selectedIds;
};
G.isSelectedId = function isSelectedId(id) { return G.selectedIds().indexOf(id) !== -1; };
G.isMultiSelected = function isMultiSelected() { return G.selectedIds().length > 1; };
G.syncPrimarySelection = function syncPrimarySelection() {
  var a = G.selectedIds();
  G.state.ui.selectedId = a.length === 1 ? a[0] : null;
};
G.selectOnly = function selectOnly(id) {
  G.state.ui.selectedIds = id ? [id] : [];
  G.state.ui.selectedId = id || null;
  G.syncSelection();
};
G.clearSelection = function clearSelection() {
  G.state.ui.selectedIds = [];
  G.state.ui.selectedId = null;
  G.syncSelection();
};
G.setSelection = function setSelection(ids) {
  var wanted = {};
  (ids || []).forEach(function (id) { wanted[id] = true; });
  var clean = [];
  G.state.nodes.forEach(function (n) { if (wanted[n.id]) clean.push(n.id); });
  G.state.ui.selectedIds = clean;
  G.syncPrimarySelection();
  G.syncSelection();
};
G.toggleSelected = function toggleSelected(id) {
  if (!G.getNode(id)) return;
  var a = G.selectedIds().slice();
  var i = a.indexOf(id);
  if (i === -1) a.push(id); else a.splice(i, 1);
  G.setSelection(a);
};
G.inDrawerTarget = function inDrawerTarget(target) {
  return !!(target && target.closest && target.closest('#drawer'));
};
