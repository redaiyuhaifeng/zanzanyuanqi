import { G } from './shared.js'

/* ---------- 节点数据：创建 / 归一化 / 存取 ---------- */
G.createNodeData = function createNodeData(type, wx, wy, preset) {
  var node = {
    id: G.uid('n'),
    type: type,
    title: '',
    priority: null,
    x: Math.round(wx),
    y: Math.round(wy),
    createdAt: G.nextCreatedAt()
  };
  if (type === 'project') {
    node.title = '新项目'; node.status = 'todo'; node.progress = 0; node.progressMode = 'auto'; node.dueDate = ''; node.nextStep = ''; node.note = '';
  } else if (type === 'task') {
    node.title = '新任务'; node.status = 'todo'; node.dueDate = ''; node.note = '';
  } else if (type === 'routine') {
    node.title = '新日常'; node.freqMode = 'daily'; node.freqCount = 3; node.freqCustom = ''; node.done = false; node.note = '';
  } else if (type === 'goal') {
    node.title = '新目标'; node.status = 'want'; node.motivation = ''; node.dueDate = '';
  } else if (type === 'note') {
    node.title = '新便签'; node.content = ''; node.color = G.NOTE_COLORS[0].value;
  } else if (type === 'custom') {
    node.title = '新自定义'; node.customName = '自定义'; node.color = G.CUSTOM_COLORS[0].value; node.icon = G.CUSTOM_ICONS[0]; node.note = '';
  }
  if (preset && typeof preset === 'object') G.applyNodePreset(node, preset);
  return node;
};

G.applyNodePreset = function applyNodePreset(node, p) {
  var t = node.type;
  if (typeof p.title === 'string' && p.title) node.title = p.title;
  if (G.validPriority(p.priority)) node.priority = p.priority;
  else if (p.priority === null || p.priority === '') node.priority = null;
  if (t === 'project') {
    if (p.status && G.optValue(G.PROJECT_STATUS, p.status)) node.status = p.status;
    if (G.validProgressMode(p.progressMode)) node.progressMode = p.progressMode;
    if (typeof p.progress === 'number' && isFinite(p.progress)) node.progress = G.clampProgress(p.progress);
    if (typeof p.dueDate === 'string') node.dueDate = p.dueDate;
    if (typeof p.nextStep === 'string') node.nextStep = p.nextStep;
    if (typeof p.note === 'string') node.note = p.note;
  } else if (t === 'task') {
    if (p.status && G.optValue(G.TASK_STATUS, p.status)) node.status = p.status;
    if (typeof p.dueDate === 'string') node.dueDate = p.dueDate;
    if (typeof p.note === 'string') node.note = p.note;
  } else if (t === 'routine') {
    if (p.freqMode === 'daily' || p.freqMode === 'weekly' || p.freqMode === 'custom') node.freqMode = p.freqMode;
    if (typeof p.freqCount === 'number' && isFinite(p.freqCount) && p.freqCount >= 1) node.freqCount = Math.round(p.freqCount);
    if (typeof p.freqCustom === 'string') node.freqCustom = p.freqCustom;
    if (typeof p.done === 'boolean') node.done = p.done;
    if (typeof p.note === 'string') node.note = p.note;
  } else if (t === 'goal') {
    if (p.status && G.optValue(G.GOAL_STATUS, p.status)) node.status = p.status;
    if (typeof p.motivation === 'string') node.motivation = p.motivation;
    if (typeof p.dueDate === 'string') node.dueDate = p.dueDate;
  } else if (t === 'note') {
    if (typeof p.content === 'string') node.content = p.content;
    else if (typeof p.text === 'string') node.content = p.text;
    if (G.isHexColor(p.color)) node.color = p.color;
  } else if (t === 'custom') {
    if (typeof p.customName === 'string' && p.customName) {
      node.customName = p.customName;
      if (!(typeof p.title === 'string' && p.title)) node.title = '新' + p.customName;
    }
    if (G.isHexColor(p.color)) node.color = p.color;
    if (typeof p.icon === 'string' && p.icon) node.icon = p.icon;
    if (typeof p.note === 'string') node.note = p.note;
  }
};

G.normalizeNode = function normalizeNode(raw, idx) {
  if (!raw || typeof raw.id !== 'string') return null;
  // 旧版 wish（愿望）自动迁移为 goal（目标），保留 id / 坐标 / 标题 / 连线
  var type = raw.type === 'wish' ? 'goal' : raw.type;
  if (G.NODE_TYPES.indexOf(type) === -1) return null;
  var node = {
    id: raw.id,
    type: type,
    title: typeof raw.title === 'string' && raw.title ? raw.title : '未命名',
    priority: G.validPriority(raw.priority) ? raw.priority : null,
    x: typeof raw.x === 'number' && isFinite(raw.x) ? raw.x : 80,
    y: typeof raw.y === 'number' && isFinite(raw.y) ? raw.y : 80 + (idx || 0) * 24,
    createdAt: typeof raw.createdAt === 'number' && isFinite(raw.createdAt) ? raw.createdAt : (1700000000000 + (idx || 0) * 1000)
  };
  var metaText = typeof raw.meta === 'string' ? raw.meta : '';
  if (type === 'project') {
    node.status = raw.status && G.optValue(G.PROJECT_STATUS, raw.status) ? raw.status : 'todo';
    node.progressMode = raw.progressMode === 'manual' ? 'manual' : 'auto';
    node.progress = G.clampProgress(raw.progress);
    node.dueDate = typeof raw.dueDate === 'string' ? raw.dueDate : '';
    node.nextStep = typeof raw.nextStep === 'string' ? raw.nextStep : '';
    node.note = typeof raw.note === 'string' ? raw.note : metaText;
  } else if (type === 'task') {
    node.status = raw.status && G.optValue(G.TASK_STATUS, raw.status) ? raw.status : 'todo';
    node.dueDate = typeof raw.dueDate === 'string' ? raw.dueDate : '';
    node.note = typeof raw.note === 'string' ? raw.note : metaText;
  } else if (type === 'routine') {
    node.freqMode = (raw.freqMode === 'daily' || raw.freqMode === 'weekly' || raw.freqMode === 'custom') ? raw.freqMode : (metaText ? 'custom' : 'daily');
    node.freqCount = typeof raw.freqCount === 'number' && isFinite(raw.freqCount) && raw.freqCount >= 1 ? Math.round(raw.freqCount) : 3;
    node.freqCustom = typeof raw.freqCustom === 'string' ? raw.freqCustom : metaText;
    node.done = !!raw.done;
    node.note = typeof raw.note === 'string' ? raw.note : '';
  } else if (type === 'goal') {
    node.status = raw.status && G.optValue(G.GOAL_STATUS, raw.status) ? raw.status : 'want';
    node.motivation = typeof raw.motivation === 'string' ? raw.motivation : '';
    node.dueDate = typeof raw.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dueDate) ? raw.dueDate : '';
  } else if (type === 'note') {
    node.content = typeof raw.content === 'string' ? raw.content : (typeof raw.text === 'string' ? raw.text : metaText);
    node.color = G.isHexColor(raw.color) ? raw.color : G.NOTE_COLORS[0].value;
  } else if (type === 'custom') {
    node.customName = typeof raw.customName === 'string' && raw.customName ? raw.customName : '自定义';
    node.color = G.isHexColor(raw.color) ? raw.color : G.CUSTOM_COLORS[0].value;
    node.icon = typeof raw.icon === 'string' && raw.icon ? raw.icon : G.CUSTOM_ICONS[0];
    node.note = typeof raw.note === 'string' ? raw.note : metaText;
  }
  return node;
};

G.addNode = function addNode(type, wx, wy, preset) {
  if (G.NODE_TYPES.indexOf(type) === -1) return null;
  if (typeof wx !== 'number' || !isFinite(wx)) wx = 0;
  if (typeof wy !== 'number' || !isFinite(wy)) wy = 0;
  var node = G.createNodeData(type, wx, wy, preset);
  G.state.nodes.push(node);
  G.renderNode(node);
  G.selectOnly(node.id);
  if (G.drawer.dataset.type === 'multi' && G.drawer.classList.contains('is-open')) G.closeDrawer();
  G.save();
  return node;
};

/* ---------- 删除与撤销（单节点 / 多选批量） ---------- */
G.deleteNodeById = function deleteNodeById(id, withToast) {
  G.deleteNodesByIds([id], withToast);
};

G.deleteNodesByIds = function deleteNodesByIds(ids, withToast) {
  if (!ids || !ids.length) return;
  var idSet = {};
  var targets = [];
  G.state.nodes.forEach(function (n, i) {
    if (ids.indexOf(n.id) !== -1 && !idSet[n.id]) {
      idSet[n.id] = true;
      targets.push({ node: G.cloneData(n), index: i });
    }
  });
  if (!targets.length) return;
  var removedEdges = [];
  G.state.edges.forEach(function (e, i) {
    if (idSet[e.from] || idSet[e.to]) removedEdges.push({ edge: G.cloneData(e), index: i });
  });
  if (G.editingId && idSet[G.editingId]) G.editingId = null;
  if (G.linking && idSet[G.linking.sourceId]) G.cancelLinking();
  if (G.draggingId && idSet[G.draggingId]) { G.draggingId = null; G.dragGroup = []; G.canvas.classList.remove('is-dragging-node'); }
  G.cancelBoxSelect();
  if (G.drawerNodeId && idSet[G.drawerNodeId]) G.closeDrawer();
  G.state.nodes = G.state.nodes.filter(function (n) { return !idSet[n.id]; });
  G.state.edges = G.state.edges.filter(function (e) { return !(idSet[e.from] || idSet[e.to]); });
  G.state.ui.selectedIds = G.selectedIds().filter(function (id) { return !idSet[id]; });
  G.syncPrimarySelection();
  targets.forEach(function (t) { G.removeNodeEl(t.node.id); });
  G.syncSelection();
  G.renderEdges();
  G.refreshLinkageAll();
  // 多选抽屉：更新剩余选择状态
  if (G.drawer.dataset.type === 'multi' && G.drawer.classList.contains('is-open')) {
    var rest = G.selectedIds();
    if (rest.length >= 2) G.updateMultiDrawer();
    else if (rest.length === 1) G.openDrawer(rest[0]);
    else G.closeDrawer();
  }
  G.save();
  if (withToast) {
    var text = targets.length > 1 ? '已删除 ' + targets.length + ' 个节点' : '已删除节点';
    G.showToast(text, '撤销', function () { G.restoreDeletedNodes(targets, removedEdges); });
  }
};

G.restoreDeletedNodes = function restoreDeletedNodes(targets, removedEdges) {
  var sorted = targets.slice().sort(function (a, b) { return a.index - b.index; });
  var restoredIds = [];
  sorted.forEach(function (t) {
    if (G.getNode(t.node.id)) return;
    var n = G.normalizeNode(t.node, G.state.nodes.length);
    if (!n) return;
    var at = Math.max(0, Math.min(t.index, G.state.nodes.length));
    G.state.nodes.splice(at, 0, n);
    G.renderNode(n);
    restoredIds.push(n.id);
  });
  (removedEdges || []).slice().sort(function (a, b) { return a.index - b.index; }).forEach(function (item) {
    var e = item.edge;
    if (!G.getNode(e.from) || !G.getNode(e.to)) return;
    if (G.getEdge(e.id)) return;
    for (var i = 0; i < G.state.edges.length; i++) {
      var x = G.state.edges[i];
      if ((x.from === e.from && x.to === e.to) || (x.from === e.to && x.to === e.from)) return;
    }
    var restored = { id: e.id, from: e.from, to: e.to };
    if (typeof e.createdAt === 'number' && isFinite(e.createdAt)) restored.createdAt = e.createdAt;
    var restoredRel = G.normalizeRelation(e.relation);
    if (restoredRel) restored.relation = restoredRel;
    var at = Math.max(0, Math.min(item.index, G.state.edges.length));
    G.state.edges.splice(at, 0, restored);
  });
  G.renderEdges();
  G.refreshLinkageAll();
  G.setSelection(restoredIds);
  if (restoredIds.length >= 2) G.openMultiDrawer();
  else if (restoredIds.length === 1) G.openDrawer(restoredIds[0]);
  else G.closeDrawer();
  G.save();
};

G.restoreDeletedNode = function restoreDeletedNode(nodeData, edges, index) {
  G.restoreDeletedNodes([{ node: nodeData, index: index }], (edges || []).map(function (e, i) { return { edge: e, index: i }; }));
};

/* ---------- 一键整理（多模式） ---------- */
G.nodeStatusKey = function nodeStatusKey(node) {
  if (node.type === 'project' || node.type === 'task' || node.type === 'goal') {
    if (node.status === 'doing') return 'doing';
    if (node.status === 'done') return 'done';
    return 'todo';
  }
  if (node.type === 'routine') return node.done ? 'done' : 'none';
  return 'none';
};

G.placeColumn = function placeColumn(list, col) {
  var y = 80;
  list.forEach(function (node) {
    node.x = G.COL_X[col] !== undefined ? G.COL_X[col] : G.COL_X[0] + col * G.COL_STEP;
    node.y = y;
    y += G.nodeSize(node).h + G.ROW_GAP;
    G.updateNodePos(node);
  });
};

G.tidy = function tidy(mode) {
  mode = mode || 'type';
  if (mode === 'type') {
    G.NODE_TYPES.forEach(function (type, col) {
      var list = G.state.nodes.filter(function (node) { return node.type === type; });
      G.placeColumn(list, col);
    });
  } else if (mode === 'status') {
    var groups = [[], [], [], []];
    G.state.nodes.forEach(function (node) {
      var key = G.nodeStatusKey(node);
      if (key === 'todo') groups[0].push(node);
      else if (key === 'doing') groups[1].push(node);
      else if (key === 'done') groups[2].push(node);
      else groups[3].push(node);
    });
    var col = 0;
    groups.forEach(function (g) {
      if (!g.length) return;
      G.placeColumn(g, col);
      col += 1;
    });
  } else if (mode === 'relation') {
    var adj = {};
    var order = {};
    G.state.nodes.forEach(function (node, idx) { adj[node.id] = []; order[node.id] = idx; });
    G.state.edges.forEach(function (e) {
      if (adj[e.from] && adj[e.to]) { adj[e.from].push(e.to); adj[e.to].push(e.from); }
    });
    var visited = {};
    var comps = [];
    var isolated = [];
    G.state.nodes.forEach(function (node) {
      if (visited[node.id]) return;
      var queue = [node.id];
      visited[node.id] = true;
      var comp = [];
      while (queue.length) {
        var id = queue.shift();
        var cur = G.getNode(id);
        if (cur) comp.push(cur);
        (adj[id] || []).forEach(function (nb) {
          if (!visited[nb]) { visited[nb] = true; queue.push(nb); }
        });
      }
      if (comp.length <= 1) { if (comp[0]) isolated.push(comp[0]); }
      else comps.push(comp);
    });
    comps.sort(function (a, b) {
      var ka = Math.min.apply(null, a.map(function (x) { return order[x.id]; }));
      var kb = Math.min.apply(null, b.map(function (x) { return order[x.id]; }));
      return ka - kb;
    });
    if (isolated.length) comps.push(isolated);
    comps.forEach(function (comp, c) { G.placeColumn(comp, c); });
  } else if (mode === 'created') {
    var sorted = G.state.nodes.slice().sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    G.placeColumn(sorted, 0);
  }
  G.refreshLinkageAll();
  G.save();
};

/* ---------- 清空 / 重置 / 缩放 ---------- */
G.clearEdges = function clearEdges() {
  if (!G.state.edges.length) return;
  G.state.edges = [];
  G.renderEdges();
  G.refreshLinkageAll();
  G.hideToast();
  G.save();
};

G.resetViewport = function resetViewport() {
  G.state.view = { x: 0, y: 0, scale: 1 };
  G.applyView();
  G.save();
};

G.resetCanvas = function resetCanvas() {
  G.closeMenu();
  G.closeDrawer();
  G.cancelLinking();
  G.cancelBoxSelect();
  G.clearAllEdgeHovers();
  G.draggingId = null;
  G.dragGroup = [];
  G.panning = false;
  G.editingId = null;
  G.hideToast();
  G.state.nodes = [];
  G.state.edges = [];
  G.state.view = { x: 0, y: 0, scale: 1 };
  G.state.ui = { selectedId: null, selectedIds: [] };
  G.state.highlightImportant = false;
  G.syncHighlightButton();
  G.nodeEls.clear();
  G.edgeEls.clear();
  G.nodesLayer.innerHTML = '';
  G.edgeBtns.innerHTML = '';
  G.edgeLines.innerHTML = '';
  G.applyView();
  G.syncSelection();
  G.save();
};

G.zoomAt = function zoomAt(clientX, clientY, nextScale) {
  nextScale = Math.max(G.SCALE_MIN, Math.min(G.SCALE_MAX, nextScale));
  var rect = G.canvas.getBoundingClientRect();
  var cx = clientX - rect.left;
  var cy = clientY - rect.top;
  var oldScale = G.state.view.scale;
  var wx = (cx - G.state.view.x) / oldScale;
  var wy = (cy - G.state.view.y) / oldScale;
  G.state.view.scale = nextScale;
  G.state.view.x = cx - wx * nextScale;
  G.state.view.y = cy - wy * nextScale;
  G.applyView();
  G.save();
};

G.onWheel = function onWheel(e) {
  if (G.isNoCanvasInputTarget(e.target)) return;
  if (e.target.closest && e.target.closest('#drawer')) return;
  if (G.isCustomFormOpen()) { e.preventDefault(); return; }
  e.preventDefault();
  var factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
  G.zoomAt(e.clientX, e.clientY, G.state.view.scale * factor);
};

G.zoomByButton = function zoomByButton(dir) {
  var rect = G.canvas.getBoundingClientRect();
  G.zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, G.state.view.scale * (dir > 0 ? 1.2 : 1 / 1.2));
};

/* 云端读取结果归一化：旧 wish 自动迁移为 goal，保留自定义类型与时间戳 id */
G.normalizeCanvasData = function normalizeCanvasData(data) {
  var out = {
    nodes: [],
    edges: [],
    customTypes: [],
    view: { x: 0, y: 0, scale: 1 }
  };
  if (!data || typeof data !== 'object') return out;

  var customTypes = [];
  var typeIds = {};
  if (Array.isArray(data.customTypes)) {
    data.customTypes.forEach(function (ct, idx) {
      if (customTypes.length >= G.MAX_CUSTOM_TYPES) return;
      if (!ct || typeof ct.name !== 'string' || !ct.name) return;
      var id = typeof ct.id === 'string' && ct.id && !typeIds[ct.id] ? ct.id : G.uid('ct');
      typeIds[id] = true;
      customTypes.push({
        id: id,
        name: ct.name.slice(0, 12),
        color: G.isHexColor(ct.color) ? ct.color : G.CUSTOM_COLORS[0].value,
        icon: typeof ct.icon === 'string' && ct.icon ? ct.icon : G.CUSTOM_ICONS[0],
        createdAt: typeof ct.createdAt === 'number' && isFinite(ct.createdAt) ? ct.createdAt : Date.now() + idx
      });
    });
  }

  var nodes = [];
  var ids = {};
  if (Array.isArray(data.nodes)) {
    data.nodes.forEach(function (rawNode, i) {
      var n = G.normalizeNode(rawNode, i);
      if (!n || ids[n.id]) return;
      ids[n.id] = true;
      nodes.push(n);
    });
  }

  var edges = [];
  var eids = {};
  if (Array.isArray(data.edges)) {
    data.edges.forEach(function (e) {
      if (!e || typeof e.from !== 'string' || typeof e.to !== 'string') return;
      if (e.from === e.to || !ids[e.from] || !ids[e.to]) return;
      var id = typeof e.id === 'string' && e.id && !eids[e.id] ? e.id : G.uid('e');
      if (eids[id]) return;
      eids[id] = true;
      var edge = { id: id, from: e.from, to: e.to };
      if (typeof e.createdAt === 'number' && isFinite(e.createdAt)) edge.createdAt = e.createdAt;
      var rel = G.normalizeRelation(e.relation);
      if (rel) edge.relation = rel;
      edges.push(edge);
    });
  }

  var view = { x: 0, y: 0, scale: 1 };
  if (data.view && typeof data.view === 'object') {
    if (typeof data.view.x === 'number' && isFinite(data.view.x)) view.x = data.view.x;
    if (typeof data.view.y === 'number' && isFinite(data.view.y)) view.y = data.view.y;
    if (typeof data.view.scale === 'number' && isFinite(data.view.scale)) {
      view.scale = Math.max(G.SCALE_MIN, Math.min(G.SCALE_MAX, data.view.scale));
    }
  }

  out.nodes = nodes;
  out.edges = edges;
  out.customTypes = customTypes;
  out.view = view;
  return out;
};
