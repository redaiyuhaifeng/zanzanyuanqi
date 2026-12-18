
/* ---------- 节点数据：创建 / 归一化 / 存取 ---------- */
function createNodeData(type, wx, wy, preset) {
  var node = {
    id: uid('n'),
    type: type,
    title: '',
    meta: '',
    progress: null,
    x: Math.round(wx),
    y: Math.round(wy),
    createdAt: nextCreatedAt()
  };
  if (type === 'project') {
    node.title = '新项目'; node.progress = 0; node.status = 'todo'; node.dueDate = ''; node.note = '';
  } else if (type === 'routine') {
    node.title = '新日常'; node.freqMode = 'weekly'; node.freqCount = 3; node.freqCustom = ''; node.note = '';
  } else if (type === 'wish') {
    node.title = '新愿望'; node.status = 'want'; node.motivation = ''; node.timeRange = '';
  } else if (type === 'note') {
    node.title = '新便签'; node.text = ''; node.color = NOTE_COLORS[0].value;
  } else if (type === 'custom') {
    node.title = '新自定义'; node.customName = '自定义'; node.color = CUSTOM_COLORS[0].value; node.icon = CUSTOM_ICONS[0]; node.note = '';
  }
  if (preset && typeof preset === 'object') applyNodePreset(node, preset);
  return node;
}

function applyNodePreset(node, p) {
  var t = node.type;
  if (typeof p.title === 'string' && p.title) node.title = p.title;
  if (t === 'project') {
    if (p.status && optValue(PROJECT_STATUS, p.status)) node.status = p.status;
    if (typeof p.progress === 'number' && isFinite(p.progress)) node.progress = clampProgress(p.progress);
    if (typeof p.dueDate === 'string') node.dueDate = p.dueDate;
    if (typeof p.note === 'string') node.note = p.note;
  } else if (t === 'routine') {
    if (p.freqMode === 'daily' || p.freqMode === 'weekly' || p.freqMode === 'custom') node.freqMode = p.freqMode;
    if (typeof p.freqCount === 'number' && isFinite(p.freqCount) && p.freqCount >= 1) node.freqCount = Math.round(p.freqCount);
    if (typeof p.freqCustom === 'string') node.freqCustom = p.freqCustom;
    if (typeof p.note === 'string') node.note = p.note;
  } else if (t === 'wish') {
    if (p.status && optValue(WISH_STATUS, p.status)) node.status = p.status;
    if (typeof p.motivation === 'string') node.motivation = p.motivation;
    if (typeof p.timeRange === 'string') node.timeRange = p.timeRange;
  } else if (t === 'note') {
    if (typeof p.text === 'string') node.text = p.text;
    if (isHexColor(p.color)) node.color = p.color;
  } else if (t === 'custom') {
    if (typeof p.customName === 'string' && p.customName) {
      node.customName = p.customName;
      if (!(typeof p.title === 'string' && p.title)) node.title = '新' + p.customName;
    }
    if (isHexColor(p.color)) node.color = p.color;
    if (typeof p.icon === 'string' && p.icon) node.icon = p.icon;
    if (typeof p.note === 'string') node.note = p.note;
  }
}

function normalizeNode(raw, idx) {
  if (!raw || typeof raw.id !== 'string') return null;
  if (NODE_TYPES.indexOf(raw.type) === -1) return null;
  var type = raw.type;
  var node = {
    id: raw.id,
    type: type,
    title: typeof raw.title === 'string' && raw.title ? raw.title : '未命名',
    meta: typeof raw.meta === 'string' ? raw.meta : '',
    progress: null,
    x: typeof raw.x === 'number' && isFinite(raw.x) ? raw.x : 80,
    y: typeof raw.y === 'number' && isFinite(raw.y) ? raw.y : 80 + (idx || 0) * 24,
    createdAt: typeof raw.createdAt === 'number' && isFinite(raw.createdAt) ? raw.createdAt : (1700000000000 + (idx || 0) * 1000)
  };
  var metaText = node.meta;
  if (type === 'project') {
    node.progress = clampProgress(raw.progress);
    node.status = raw.status && optValue(PROJECT_STATUS, raw.status) ? raw.status : (node.progress >= 100 ? 'done' : node.progress > 0 ? 'doing' : 'todo');
    node.dueDate = typeof raw.dueDate === 'string' ? raw.dueDate : '';
    node.note = typeof raw.note === 'string' ? raw.note : metaText;
  } else if (type === 'routine') {
    node.freqMode = (raw.freqMode === 'daily' || raw.freqMode === 'weekly' || raw.freqMode === 'custom') ? raw.freqMode : (metaText ? 'custom' : 'daily');
    node.freqCount = typeof raw.freqCount === 'number' && isFinite(raw.freqCount) && raw.freqCount >= 1 ? Math.round(raw.freqCount) : 3;
    node.freqCustom = typeof raw.freqCustom === 'string' ? raw.freqCustom : metaText;
    node.note = typeof raw.note === 'string' ? raw.note : '';
  } else if (type === 'wish') {
    node.status = raw.status && optValue(WISH_STATUS, raw.status) ? raw.status : 'want';
    node.motivation = typeof raw.motivation === 'string' ? raw.motivation : '';
    node.timeRange = typeof raw.timeRange === 'string' ? raw.timeRange : metaText;
  } else if (type === 'note') {
    node.text = typeof raw.text === 'string' ? raw.text : metaText;
    node.color = isHexColor(raw.color) ? raw.color : NOTE_COLORS[0].value;
  } else if (type === 'custom') {
    node.customName = typeof raw.customName === 'string' && raw.customName ? raw.customName : '自定义';
    node.color = isHexColor(raw.color) ? raw.color : CUSTOM_COLORS[0].value;
    node.icon = typeof raw.icon === 'string' && raw.icon ? raw.icon : CUSTOM_ICONS[0];
    node.note = typeof raw.note === 'string' ? raw.note : metaText;
  }
  return node;
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    return false;
  }
}

function load() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    var data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return false;
    if (!Array.isArray(data.nodes) || !Array.isArray(data.edges)) return false;
    var customTypes = [];
    if (Array.isArray(data.customTypes)) {
      data.customTypes.forEach(function (ct) {
        if (customTypes.length >= MAX_CUSTOM_TYPES) return;
        if (!ct || typeof ct.name !== 'string' || !ct.name) return;
        customTypes.push({
          name: ct.name.slice(0, 12),
          color: isHexColor(ct.color) ? ct.color : CUSTOM_COLORS[0].value,
          icon: typeof ct.icon === 'string' && ct.icon ? ct.icon : CUSTOM_ICONS[0]
        });
      });
    }
    var nodes = [];
    var ids = {};
    data.nodes.forEach(function (rawNode, i) {
      var n = normalizeNode(rawNode, i);
      if (!n || ids[n.id]) return;
      ids[n.id] = true;
      nodes.push(n);
    });
    var edges = [];
    var eids = {};
    data.edges.forEach(function (e) {
      if (!e || typeof e.from !== 'string' || typeof e.to !== 'string') return;
      if (e.from === e.to || !ids[e.from] || !ids[e.to]) return;
      var id = typeof e.id === 'string' && e.id && !eids[e.id] ? e.id : uid('e');
      if (eids[id]) return;
      eids[id] = true;
      var edge = { id: id, from: e.from, to: e.to };
      if (typeof e.relation === 'string' && RELATIONS[e.relation]) edge.relation = e.relation;
      edges.push(edge);
    });
    var view = { x: 0, y: 0, scale: 1 };
    if (data.view && typeof data.view === 'object') {
      if (typeof data.view.x === 'number' && isFinite(data.view.x)) view.x = data.view.x;
      if (typeof data.view.y === 'number' && isFinite(data.view.y)) view.y = data.view.y;
      if (typeof data.view.scale === 'number' && isFinite(data.view.scale)) view.scale = Math.max(SCALE_MIN, Math.min(SCALE_MAX, data.view.scale));
    }
    state.nodes = nodes;
    state.edges = edges;
    state.customTypes = customTypes;
    state.view = view;
    state.ui = { selectedId: null };
    return true;
  } catch (err) {
    return false;
  }
}

function addNode(type, wx, wy, preset) {
  if (NODE_TYPES.indexOf(type) === -1) return null;
  if (typeof wx !== 'number' || !isFinite(wx)) wx = 0;
  if (typeof wy !== 'number' || !isFinite(wy)) wy = 0;
  var node = createNodeData(type, wx, wy, preset);
  state.nodes.push(node);
  renderNode(node);
  state.ui.selectedId = node.id;
  syncSelection();
  save();
  return node;
}

/* ---------- 删除与撤销 ---------- */
function deleteNodeById(id, withToast) {
  var node = getNode(id);
  if (!node) return;
  var index = state.nodes.indexOf(node);
  var removedNode = cloneData(node);
  var removedEdges = [];
  state.edges.forEach(function (e) {
    if (e.from === id || e.to === id) removedEdges.push(cloneData(e));
  });
  if (editingId === id) editingId = null;
  if (linking && linking.sourceId === id) cancelLinking();
  if (drawerNodeId === id) closeDrawer();
  state.nodes = state.nodes.filter(function (n) { return n.id !== id; });
  state.edges = state.edges.filter(function (e) { return e.from !== id && e.to !== id; });
  if (state.ui.selectedId === id) state.ui.selectedId = null;
  removeNodeEl(id);
  renderEdges();
  syncSelection();
  save();
  if (withToast) {
    showToast('已删除节点', '撤销', function () {
      restoreDeletedNode(removedNode, removedEdges, index);
    });
  }
}

function restoreDeletedNode(nodeData, edges, index) {
  if (!getNode(nodeData.id)) {
    var n = normalizeNode(nodeData, state.nodes.length);
    if (!n) return;
    var at = Math.max(0, Math.min(index, state.nodes.length));
    state.nodes.splice(at, 0, n);
    renderNode(n);
  }
  edges.forEach(function (e) {
    if (!getNode(e.from) || !getNode(e.to)) return;
    if (getEdge(e.id)) return;
    for (var i = 0; i < state.edges.length; i++) {
      var x = state.edges[i];
      if ((x.from === e.from && x.to === e.to) || (x.from === e.to && x.to === e.from)) return;
    }
    var restored = { id: e.id, from: e.from, to: e.to };
    if (typeof e.relation === 'string' && RELATIONS[e.relation]) restored.relation = e.relation;
    state.edges.push(restored);
  });
  renderEdges();
  state.ui.selectedId = nodeData.id;
  syncSelection();
  openDrawer(nodeData.id);
  save();
}

/* ---------- 一键整理（多模式） ---------- */
function nodeStatusKey(node) {
  if (node.type === 'project' || node.type === 'wish') {
    if (node.status === 'doing') return 'doing';
    if (node.status === 'done') return 'done';
    return 'todo';
  }
  return 'none';
}

function placeColumn(list, col) {
  var y = 80;
  list.forEach(function (node) {
    node.x = COL_X[col] !== undefined ? COL_X[col] : COL_X[0] + col * COL_STEP;
    node.y = y;
    y += nodeSize(node).h + ROW_GAP;
    updateNodePos(node);
  });
}

function tidy(mode) {
  mode = mode || 'type';
  if (mode === 'type') {
    NODE_TYPES.forEach(function (type, col) {
      var list = state.nodes.filter(function (node) { return node.type === type; });
      placeColumn(list, col);
    });
  } else if (mode === 'status') {
    var groups = [[], [], [], []];
    state.nodes.forEach(function (node) {
      var key = nodeStatusKey(node);
      if (key === 'todo') groups[0].push(node);
      else if (key === 'doing') groups[1].push(node);
      else if (key === 'done') groups[2].push(node);
      else groups[3].push(node);
    });
    var col = 0;
    groups.forEach(function (g) {
      if (!g.length) return;
      placeColumn(g, col);
      col += 1;
    });
  } else if (mode === 'relation') {
    var adj = {};
    var order = {};
    state.nodes.forEach(function (node, idx) { adj[node.id] = []; order[node.id] = idx; });
    state.edges.forEach(function (e) {
      if (adj[e.from] && adj[e.to]) { adj[e.from].push(e.to); adj[e.to].push(e.from); }
    });
    var visited = {};
    var comps = [];
    var isolated = [];
    state.nodes.forEach(function (node) {
      if (visited[node.id]) return;
      var queue = [node.id];
      visited[node.id] = true;
      var comp = [];
      while (queue.length) {
        var id = queue.shift();
        var cur = getNode(id);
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
    comps.forEach(function (comp, c) { placeColumn(comp, c); });
  } else if (mode === 'created') {
    var sorted = state.nodes.slice().sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    placeColumn(sorted, 0);
  }
  refreshAllEdges();
  save();
}

/* ---------- 清空 / 重置 / 缩放 ---------- */
function clearEdges() {
  if (!state.edges.length) return;
  state.edges = [];
  renderEdges();
  hideToast();
  save();
}

function resetViewport() {
  state.view = { x: 0, y: 0, scale: 1 };
  applyView();
  save();
}

function resetCanvas() {
  closeMenu();
  closeDrawer();
  cancelLinking();
  editingId = null;
  hideToast();
  state.nodes = [];
  state.edges = [];
  state.view = { x: 0, y: 0, scale: 1 };
  state.ui = { selectedId: null };
  nodeEls.clear();
  edgeEls.clear();
  nodesLayer.innerHTML = '';
  edgeBtns.innerHTML = '';
  edgeLines.innerHTML = '';
  applyView();
  syncSelection();
  try { localStorage.removeItem(STORAGE_KEY); } catch (err) {}
  save();
}

function zoomAt(clientX, clientY, nextScale) {
  nextScale = Math.max(SCALE_MIN, Math.min(SCALE_MAX, nextScale));
  var rect = canvas.getBoundingClientRect();
  var cx = clientX - rect.left;
  var cy = clientY - rect.top;
  var oldScale = state.view.scale;
  var wx = (cx - state.view.x) / oldScale;
  var wy = (cy - state.view.y) / oldScale;
  state.view.scale = nextScale;
  state.view.x = cx - wx * nextScale;
  state.view.y = cy - wy * nextScale;
  applyView();
  save();
}

function onWheel(e) {
  if (e.target.closest && e.target.closest('#drawer')) return;
  e.preventDefault();
  var factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
  zoomAt(e.clientX, e.clientY, state.view.scale * factor);
}

function zoomByButton(dir) {
  var rect = canvas.getBoundingClientRect();
  zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, state.view.scale * (dir > 0 ? 1.2 : 1 / 1.2));
}
