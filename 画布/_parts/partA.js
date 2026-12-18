
// ==================== ③ 状态模型 ====================
var STORAGE_KEY = 'yuanqi_canvas_v2';
var SCALE_MIN = 0.4;
var SCALE_MAX = 2.0;
var NODE_TYPES = ['project', 'routine', 'wish', 'note', 'custom'];
var TYPE_LABEL = { project: '项目', routine: '日常', wish: '愿望', note: '便签', custom: '自定义' };
var DEFAULT_HEIGHT = 96;
var COL_X = [80, 360, 640, 920, 1200];
var COL_STEP = 280;
var ROW_GAP = 40;
var GRID = 24;
var NEW_NODE_OFFSET = 20;
var PASTE_OFFSET = 24;
var DRAG_THRESHOLD = 3;
var UNDO_MS = 5000;
var MAX_CUSTOM_TYPES = 8;

/* 自定义类型可选颜色（预设 6 色）与图标 */
var CUSTOM_COLORS = [
  { name: '珊瑚', value: '#e07a5f' },
  { name: '琥珀', value: '#e0a63c' },
  { name: '青竹', value: '#6faa7f' },
  { name: '湖蓝', value: '#4a90e2' },
  { name: '藤紫', value: '#8e6fd8' },
  { name: '卡其', value: '#c9a66b' }
];
var CUSTOM_ICONS = ['★', '●', '▲', '◆', '✿', '☁'];

/* 便签底色 */
var NOTE_COLORS = [
  { name: '米黄', value: '#fff9e8' },
  { name: '浅绿', value: '#eef7ea' },
  { name: '浅蓝', value: '#eaf3fc' },
  { name: '浅粉', value: '#fdeeee' }
];

/* 状态选项 */
var PROJECT_STATUS = [
  { value: 'todo', label: '未开始' },
  { value: 'doing', label: '进行中' },
  { value: 'done', label: '已完成' }
];
var WISH_STATUS = [
  { value: 'want', label: '想做' },
  { value: 'doing', label: '进行中' },
  { value: 'done', label: '已实现' }
];

/* 连线关系定义：未设置时为默认虚线暖棕色 */
var RELATIONS = {
  advance: { label: '推进', color: '#e07a2e', dash: '' },
  support: { label: '支撑', color: '#4f8a60', dash: '12 4' },
  influence: { label: '影响', color: '#8e6fd8', dash: '2 5' },
  reference: { label: '参考', color: '#9a8a78', dash: '7 5' }
};
var RELATION_ORDER = ['advance', 'support', 'influence', 'reference'];

/* 全局状态 */
var state = {
  nodes: [],
  edges: [],
  customTypes: [],
  view: { x: 0, y: 0, scale: 1 },
  ui: { selectedId: null }
};

/* 运行时交互状态 */
var draggingId = null;
var dragOffsetX = 0;
var dragOffsetY = 0;
var panning = false;
var panLastX = 0;
var panLastY = 0;
var linking = null;
var editingId = null;
var menu = null;
var clipboard = null;
var drawerNodeId = null;
var drawerEditAll = false;
var drawerFieldEdit = {};
var toastTimer = 0;
var toastUndoHandler = null;
var skipClickAfterDrag = false;
var lastEdgeCutAt = 0;
var lastCreatedAt = 0;

var dragStartX = 0, dragStartY = 0, dragMoved = false;
var panStartX = 0, panStartY = 0, panMoved = false;

var nodeEls = new Map();
var edgeEls = new Map();

/* DOM 引用 */
var app, canvas, world, nodesLayer, edgeLines, edgeBtns, tempLine, tempDot;
var newMenu, nodeMenu, edgeMenu, tidyMenu, ctypeMenu, customForm, helpPanel, confirmMenu;
var drawer, drawerDot, drawerTypeLabel, drawerHint, drawerBody, drawerEditBtn, drawerCloseBtn;
var customTypeList, customAddBtn, newPasteBtn, customNameInput, customColorList, customIconList;
var customFormTitle, customFormError, customConfirmBtn, customCancelBtn;
var toast, toastText, toastUndoBtn;
var zoomLabel, ctxPasteBtn;
var MENU_PANELS = [];

function $(id) { return document.getElementById(id); }

/* 小工具 */
function uid(prefix) { return prefix + '_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1e6).toString(36); }
function getNode(id) { for (var i = 0; i < state.nodes.length; i++) if (state.nodes[i].id === id) return state.nodes[i]; return null; }
function getEdge(id) { for (var i = 0; i < state.edges.length; i++) if (state.edges[i].id === id) return state.edges[i]; return null; }
function optValue(list, v) { for (var i = 0; i < list.length; i++) if (list[i].value === v) return true; return false; }
function optLabel(list, v) { for (var i = 0; i < list.length; i++) if (list[i].value === v) return list[i].label; return list[0].label; }
function isHexColor(s) { return typeof s === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(s); }
function clampProgress(v) { v = typeof v === 'number' && isFinite(v) ? Math.round(v) : 0; return Math.max(0, Math.min(100, v)); }
function statusClass(status) { if (status === 'doing') return 'doing'; if (status === 'done') return 'done'; return 'todo'; }
function routineFreqLabel(node) {
  if (node.freqMode === 'weekly') return '每周 ' + (node.freqCount || 1) + ' 次';
  if (node.freqMode === 'custom') return node.freqCustom || '自定义';
  return '每天';
}
function nextCreatedAt() {
  var now = Date.now();
  lastCreatedAt = now > lastCreatedAt ? now : lastCreatedAt + 1;
  return lastCreatedAt;
}
function svgEl(tag) { return document.createElementNS('http://www.w3.org/2000/svg', tag); }
function cloneData(obj) { return JSON.parse(JSON.stringify(obj)); }

// ==================== ④ 渲染函数 ====================
function toWorld(clientX, clientY) {
  var rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left - state.view.x) / state.view.scale,
    y: (clientY - rect.top - state.view.y) / state.view.scale
  };
}

function nodeSize(node) {
  var el = nodeEls.get(node.id);
  if (el && el.offsetHeight > 0) return { w: el.offsetWidth || 220, h: el.offsetHeight };
  return { w: 220, h: DEFAULT_HEIGHT };
}

function connectorPoint(node) {
  var s = nodeSize(node);
  return { x: node.x + s.w, y: node.y + s.h / 2 };
}

function targetAnchor(node) {
  var s = nodeSize(node);
  return { x: node.x, y: node.y + s.h / 2 };
}

function curve(x1, y1, x2, y2) {
  var bend = Math.abs(x2 - x1) * 0.5;
  var c1x = x1 + bend, c2x = x2 - bend;
  var d = 'M ' + x1 + ' ' + y1 + ' C ' + c1x + ' ' + y1 + ', ' + c2x + ' ' + y2 + ', ' + x2 + ' ' + y2;
  var mx = (x1 + 3 * c1x + 3 * c2x + x2) / 8;
  var my = (y1 + 3 * y1 + 3 * y2 + y2) / 8;
  return { d: d, mx: mx, my: my };
}

function edgeGeometry(edge) {
  var from = getNode(edge.from), to = getNode(edge.to);
  if (!from || !to) return null;
  var a = connectorPoint(from), b = targetAnchor(to);
  return curve(a.x, a.y, b.x, b.y);
}

function nodeIdAt(clientX, clientY) {
  var hit = document.elementFromPoint(clientX, clientY);
  var nodeEl = hit && hit.closest ? hit.closest('.node') : null;
  return nodeEl ? nodeEl.dataset.id : null;
}

/* ---------- 节点外观 ---------- */
function nodeTypeColor(node) {
  if (node.type === 'project') return '#f08a3c';
  if (node.type === 'routine') return '#6faa7f';
  if (node.type === 'wish') return '#8e6fd8';
  if (node.type === 'note') return '#c9a66b';
  return node.color || CUSTOM_COLORS[0].value;
}

function nodeTypeLabel(node) {
  if (node.type === 'custom') {
    return (node.icon ? node.icon + ' ' : '') + (node.customName || '自定义');
  }
  return TYPE_LABEL[node.type] || node.type;
}

function applyNodeTheme(el, node) {
  var bar = el.querySelector('.node-bar');
  if (node.type === 'custom' && bar) bar.style.background = node.color || CUSTOM_COLORS[0].value;
  if (node.type === 'note') el.style.background = node.color || NOTE_COLORS[0].value;
}

function makeMeta(text) {
  var el = document.createElement('div');
  el.className = 'node-meta';
  el.textContent = text;
  return el;
}

function buildNodeSummary(node) {
  var wrap = document.createElement('div');
  wrap.className = 'node-summary';
  if (node.type === 'project') {
    var row = document.createElement('div');
    row.className = 'node-status-row';
    var badge = document.createElement('span');
    var st = node.status || 'todo';
    badge.className = 'node-status st-' + statusClass(st);
    badge.textContent = optLabel(PROJECT_STATUS, st);
    row.appendChild(badge);
    if (node.dueDate) {
      var due = document.createElement('span');
      due.className = 'node-due';
      due.textContent = '截止 ' + node.dueDate;
      row.appendChild(due);
    }
    wrap.appendChild(row);

    var pct = clampProgress(node.progress);
    var barWrap = document.createElement('div');
    barWrap.className = 'node-progress';
    barWrap.title = '点击调整进度';
    var fill = document.createElement('i');
    fill.style.width = pct + '%';
    barWrap.appendChild(fill);
    wrap.appendChild(barWrap);

    var pctText = document.createElement('div');
    pctText.className = 'node-progress-text';
    pctText.textContent = '进度 ' + pct + '%';
    wrap.appendChild(pctText);

    if (node.note) wrap.appendChild(makeMeta(node.note));
  } else if (node.type === 'routine') {
    var freq = document.createElement('div');
    freq.className = 'node-freq';
    freq.textContent = '频率 · ' + routineFreqLabel(node);
    wrap.appendChild(freq);
    if (node.note) wrap.appendChild(makeMeta(node.note));
  } else if (node.type === 'wish') {
    var wrow = document.createElement('div');
    wrow.className = 'node-status-row';
    var wbadge = document.createElement('span');
    var wst = node.status || 'want';
    wbadge.className = 'node-status st-' + statusClass(wst);
    wbadge.textContent = optLabel(WISH_STATUS, wst);
    wrow.appendChild(wbadge);
    wrap.appendChild(wrow);
    if (node.motivation) wrap.appendChild(makeMeta(node.motivation));
    if (node.timeRange) wrap.appendChild(makeMeta('时间 · ' + node.timeRange));
  } else if (node.type === 'note') {
    if (node.text) {
      var txt = document.createElement('div');
      txt.className = 'node-note-text';
      txt.textContent = node.text;
      wrap.appendChild(txt);
    }
  } else if (node.type === 'custom') {
    if (node.note) wrap.appendChild(makeMeta(node.note));
  }
  return wrap;
}

function updateNodeCardSummary(node) {
  var el = nodeEls.get(node.id);
  if (!el) return;
  var old = el.querySelector('.node-summary');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var body = el.querySelector('.node-body');
  if (body) body.appendChild(buildNodeSummary(node));
  applyNodeTheme(el, node);
}

/* ---------- 节点 DOM ---------- */
function createNodeEl(node) {
  var el = document.createElement('div');
  el.className = 'node node-' + node.type;
  el.dataset.id = node.id;

  var bar = document.createElement('div');
  bar.className = 'node-bar';
  el.appendChild(bar);

  var body = document.createElement('div');
  body.className = 'node-body';
  el.appendChild(body);

  var type = document.createElement('div');
  type.className = 'node-type';
  type.textContent = nodeTypeLabel(node);
  body.appendChild(type);

  var title = document.createElement('div');
  title.className = 'node-title';
  title.contentEditable = 'false';
  title.spellcheck = false;
  title.textContent = node.title;
  title.addEventListener('dblclick', function (e) {
    e.preventDefault();
    e.stopPropagation();
    enterEdit(node.id);
  });
  body.appendChild(title);

  body.appendChild(buildNodeSummary(node));

  var conn = document.createElement('button');
  conn.type = 'button';
  conn.className = 'connector';
  conn.title = '按住拖到另一张卡片，建立连线';
  conn.textContent = '+';
  conn.addEventListener('mousedown', function (e) { startLinking(e, node.id); });
  conn.addEventListener('click', function (e) { e.stopPropagation(); });
  el.appendChild(conn);

  applyNodeTheme(el, node);
  applyNodePos(el, node);
  return el;
}

function applyNodePos(el, node) {
  el.style.transform = 'translate(' + node.x + 'px, ' + node.y + 'px)';
}

function renderNode(node) {
  var old = nodeEls.get(node.id);
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var el = createNodeEl(node);
  nodesLayer.appendChild(el);
  nodeEls.set(node.id, el);
}

function removeNodeEl(id) {
  var el = nodeEls.get(id);
  if (el && el.parentNode) el.parentNode.removeChild(el);
  nodeEls.delete(id);
}

function renderAll() {
  editingId = null;
  nodesLayer.innerHTML = '';
  nodeEls.clear();
  state.nodes.forEach(function (node) {
    var el = createNodeEl(node);
    nodesLayer.appendChild(el);
    nodeEls.set(node.id, el);
  });
  renderEdges();
  applyView();
  syncSelection();
}

function updateNodePos(node) {
  var el = nodeEls.get(node.id);
  if (el) applyNodePos(el, node);
  updateEdgesOf(node.id);
}

/* ---------- 连线 DOM ---------- */
function renderEdges() {
  edgeLines.innerHTML = '';
  edgeBtns.innerHTML = '';
  edgeEls.clear();
  state.edges.forEach(function (edge) {
    if (!getNode(edge.from) || !getNode(edge.to)) return;
    var hit = svgEl('path');
    hit.setAttribute('class', 'edge-hit');
    var line = svgEl('path');
    var rel = edge.relation && RELATIONS[edge.relation] ? edge.relation : '';
    line.setAttribute('class', 'edge-line' + (rel ? ' rel-' + rel : ''));
    line.setAttribute('marker-end', 'url(#edgeArrow' + (rel ? '-' + rel : '') + ')');
    edgeLines.appendChild(hit);
    edgeLines.appendChild(line);

    var ctl = document.createElement('button');
    ctl.type = 'button';
    ctl.className = 'edge-ctl';
    ctl.dataset.id = edge.id;
    ctl.title = '点击切断连线';
    ctl.textContent = '×';

    var label = document.createElement('div');
    label.className = 'edge-label' + (rel ? ' rel-' + rel : '');
    label.dataset.id = edge.id;
    if (rel) {
      label.textContent = RELATIONS[rel].label;
      label.style.display = 'block';
    }

    edgeBtns.appendChild(ctl);
    edgeBtns.appendChild(label);

    edgeEls.set(edge.id, { hit: hit, line: line, ctl: ctl, label: label });
    bindEdgeEvents(edge.id, hit, line, ctl);
    updateEdge(edge);
  });
}

function bindEdgeEvents(edgeId, hit, line, ctl) {
  function enter() { setEdgeHover(edgeId, true); }
  function leave(e) {
    var rt = e.relatedTarget;
    if (rt === ctl || rt === hit || rt === line) return;
    setEdgeHover(edgeId, false);
  }
  function cut(e) { e.stopPropagation(); cutEdge(edgeId); }
  function openRel(e) {
    e.preventDefault();
    e.stopPropagation();
    openEdgeMenu(e.clientX, e.clientY, edgeId);
  }
  function stop(e) { e.stopPropagation(); }

  hit.addEventListener('mouseenter', enter);
  hit.addEventListener('mouseleave', leave);
  line.addEventListener('mouseenter', enter);
  line.addEventListener('mouseleave', leave);
  ctl.addEventListener('mouseenter', enter);
  ctl.addEventListener('mouseleave', leave);

  hit.addEventListener('click', cut);
  line.addEventListener('click', cut);
  ctl.addEventListener('click', cut);

  hit.addEventListener('mousedown', stop);
  line.addEventListener('mousedown', stop);
  ctl.addEventListener('mousedown', stop);

  hit.addEventListener('contextmenu', openRel);
  line.addEventListener('contextmenu', openRel);
  ctl.addEventListener('contextmenu', openRel);

  hit.addEventListener('dblclick', stop);
  line.addEventListener('dblclick', stop);
  ctl.addEventListener('dblclick', stop);
}

function setEdgeHover(edgeId, on) {
  var els = edgeEls.get(edgeId);
  if (!els) return;
  els.line.classList.toggle('is-hover', on);
  els.ctl.classList.toggle('is-visible', on);
}

function updateEdge(edge) {
  var els = edgeEls.get(edge.id);
  if (!els) return;
  var g = edgeGeometry(edge);
  if (!g) return;
  els.hit.setAttribute('d', g.d);
  els.line.setAttribute('d', g.d);
  els.ctl.style.left = g.mx + 'px';
  els.ctl.style.top = g.my + 'px';
  els.label.style.left = g.mx + 'px';
  els.label.style.top = (g.my + 18) + 'px';
}

function updateEdgesOf(nodeId) {
  state.edges.forEach(function (edge) {
    if (edge.from === nodeId || edge.to === nodeId) updateEdge(edge);
  });
}

function refreshAllEdges() {
  state.edges.forEach(function (edge) { updateEdge(edge); });
}

/* ---------- 视图 ---------- */
function applyView() {
  world.style.transform = 'translate(' + state.view.x + 'px, ' + state.view.y + 'px) scale(' + state.view.scale + ')';
  zoomLabel.textContent = Math.round(state.view.scale * 100) + '%';
}

function syncSelection() {
  nodeEls.forEach(function (el, id) {
    el.classList.toggle('is-selected', id === state.ui.selectedId);
  });
}
