import { G } from './shared.js'

/* ---------- 菜单系统（同一时间只允许一个） ---------- */
G.placeMenu = function placeMenu(el, clientX, clientY) {
  var rect = G.canvas.getBoundingClientRect();
  el.style.display = 'block';
  var w = el.offsetWidth || 150;
  var h = el.offsetHeight || 180;
  var left = clientX - rect.left;
  var top = clientY - rect.top;
  left = Math.max(8, Math.min(left, rect.width - w - 8));
  top = Math.max(8, Math.min(top, rect.height - h - 8));
  el.style.left = left + 'px';
  el.style.top = top + 'px';
};

G.placeTopRightMenu = function placeTopRightMenu(el) {
  var rect = G.canvas.getBoundingClientRect();
  el.style.display = 'block';
  var w = el.offsetWidth || 150;
  el.style.left = Math.max(8, rect.width - w - 18) + 'px';
  el.style.top = '60px';
};

G.closeMenu = function closeMenu() {
  G.menu = null;
  G.MENU_PANELS.forEach(function (el) { if (el) el.style.display = 'none'; });
  if (G.canvas) G.canvas.classList.remove('has-menu');
  if (G.tidyBtn) {
    G.tidyBtn.classList.remove('is-pressed');
    G.tidyBtn.setAttribute('aria-expanded', 'false');
  }
};
G.isCustomFormOpen = function isCustomFormOpen() {
  return !!(G.menu && G.menu.kind === 'custom');
};

G.markMenuOpen = function markMenuOpen() {
  if (G.canvas) G.canvas.classList.add('has-menu');
};

/* 一键整理菜单：相对按钮容器 #tidyWrap 计算 left/top，紧贴按钮下方且不超出视口 */
G.placeTidyMenu = function placeTidyMenu() {
  if (!G.tidyWrap || !G.tidyBtn) return;
  var wrapRect = G.tidyWrap.getBoundingClientRect();
  var btnRect = G.tidyBtn.getBoundingClientRect();
  G.tidyMenu.style.display = 'block';
  var w = G.tidyMenu.offsetWidth || 150;
  var h = G.tidyMenu.offsetHeight || 180;
  var canvasRect = G.canvas.getBoundingClientRect();
  var viewW = window.innerWidth || document.documentElement.clientWidth || canvasRect.width || 1280;
  var viewH = window.innerHeight || document.documentElement.clientHeight || canvasRect.height || 800;
  var left = btnRect.right - w;           // 默认右对齐按钮右边缘
  if (left < 8) left = 8;
  if (left + w > viewW - 8) left = Math.max(8, viewW - w - 8);
  var top = btnRect.bottom + 10;          // 按钮下方留 10px 间距（正好落在工具条胶囊下缘外）
  if (top + h > viewH - 8) top = Math.max(8, viewH - h - 8);
  G.tidyMenu.style.left = Math.round(left - wrapRect.left) + 'px';
  G.tidyMenu.style.top = Math.round(top - wrapRect.top) + 'px';
};

G.openNewMenu = function openNewMenu(clientX, clientY, sourceId) {
  G.closeMenu();
  G.menu = { kind: 'new', world: G.toWorld(clientX, clientY), sourceId: sourceId || null };
  G.markMenuOpen();
  G.renderCustomTypeList();
  G.newPasteBtn.disabled = !G.clipboard || !!sourceId;
  G.placeMenu(G.newMenu, clientX, clientY);
};

G.renderCustomTypeList = function renderCustomTypeList() {
  G.customTypeList.innerHTML = '';
  G.state.customTypes.forEach(function (ct, idx) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'menu-custom-item';
    b.dataset.customIndex = String(idx);
    var dot = document.createElement('span');
    dot.className = 'btn-dot';
    dot.style.background = ct.color;
    var icon = document.createElement('span');
    icon.className = 'ct-icon';
    icon.textContent = ct.icon;
    b.appendChild(dot);
    b.appendChild(icon);
    b.appendChild(document.createTextNode(ct.name));
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      G.pickNewCustomType(idx);
    });
    b.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      e.stopPropagation();
      G.openCtypeMenu(e.clientX, e.clientY, idx);
    });
    G.customTypeList.appendChild(b);
  });
};

G.pickNewType = function pickNewType(type) {
  var m = G.menu;
  G.closeMenu();
  if (!m || m.kind !== 'new') return;
  var offset = m.sourceId ? G.NEW_NODE_OFFSET : 0;
  var node = G.addNode(type, m.world.x + offset, m.world.y + offset, null);
  if (!node) return;
  if (m.sourceId && G.getNode(m.sourceId)) G.addEdge(m.sourceId, node.id);
  G.enterEdit(node.id);
};

G.pickNewCustomType = function pickNewCustomType(index) {
  var m = G.menu;
  var ct = G.state.customTypes[index];
  G.closeMenu();
  if (!m || m.kind !== 'new' || !ct) return;
  var offset = m.sourceId ? G.NEW_NODE_OFFSET : 0;
  var node = G.addNode('custom', m.world.x + offset, m.world.y + offset, { customName: ct.name, color: ct.color, icon: ct.icon });
  if (!node) return;
  if (m.sourceId && G.getNode(m.sourceId)) G.addEdge(m.sourceId, node.id);
  G.enterEdit(node.id);
};

G.openNodeMenu = function openNodeMenu(clientX, clientY, nodeId) {
  if (!G.getNode(nodeId)) return;
  if (G.isMultiSelected() && G.isSelectedId(nodeId)) {
    G.openMultiMenu(clientX, clientY);
    return;
  }
  G.closeMenu();
  G.menu = { kind: 'node', nodeId: nodeId, world: G.toWorld(clientX, clientY) };
  G.markMenuOpen();
  G.ctxPasteBtn.disabled = !G.clipboard;
  G.placeMenu(G.nodeMenu, clientX, clientY);
};

G.openMultiMenu = function openMultiMenu(clientX, clientY) {
  var ids = G.selectedIds();
  if (ids.length < 2) return;
  G.closeMenu();
  G.menu = { kind: 'multi', world: G.toWorld(clientX, clientY) };
  G.markMenuOpen();
  G.multiMenuCount.textContent = String(ids.length);
  G.placeMenu(G.multiMenu, clientX, clientY);
};

G.setPriorityForNodes = function setPriorityForNodes(ids, value) {
  var p = G.validPriority(value) ? value : null;
  var changed = false;
  ids.forEach(function (id) {
    var n = G.getNode(id);
    if (!n) return;
    n.priority = p;
    changed = true;
    if (G.drawerNodeId === id && !G.isDrawerEditing()) {
      G.updateDrawerHeader(n);
      G.syncDrawerFieldViews(n);
    }
  });
  if (changed) {
    G.refreshLinkageAll();
    G.save();
  }
};

G.openEdgeMenu = function openEdgeMenu(clientX, clientY, edgeId) {
  if (!G.getEdge(edgeId)) return;
  G.closeMenu();
  G.menu = { kind: 'edge', edgeId: edgeId, world: G.toWorld(clientX, clientY) };
  G.markMenuOpen();
  G.placeMenu(G.edgeMenu, clientX, clientY);
};

G.toggleTidyMenu = function toggleTidyMenu() {
  if (G.menu && G.menu.kind === 'tidy') { G.closeMenu(); return; }
  G.closeMenu();
  G.menu = { kind: 'tidy' };
  G.markMenuOpen();
  G.placeTidyMenu();
  if (G.tidyBtn) {
    G.tidyBtn.classList.add('is-pressed');
    G.tidyBtn.setAttribute('aria-expanded', 'true');
  }
};

G.openResetConfirm = function openResetConfirm() {
  if (G.menu && G.menu.kind === 'reset') { G.closeMenu(); return; }
  G.closeMenu();
  G.menu = { kind: 'reset' };
  G.markMenuOpen();
  G.placeTopRightMenu(G.confirmMenu);
};

G.toggleHelp = function toggleHelp() {
  if (G.menu && G.menu.kind === 'help') { G.closeMenu(); return; }
  G.closeMenu();
  G.menu = { kind: 'help' };
  G.markMenuOpen();
  G.placeTopRightMenu(G.helpPanel);
};

G.openCtypeMenu = function openCtypeMenu(clientX, clientY, index) {
  if (!G.state.customTypes[index]) return;
  G.closeMenu();
  G.menu = { kind: 'ctype', index: index };
  G.markMenuOpen();
  G.placeMenu(G.ctypeMenu, clientX, clientY);
};

/* ---------- 自定义类型表单 ---------- */
G.openCustomForm = function openCustomForm(mode, editIndex) {
  var prev = G.menu;
  var customWorld = prev && prev.world ? { x: prev.world.x, y: prev.world.y } : { x: 0, y: 0 };
  var sourceId = prev && prev.sourceId ? prev.sourceId : null;
  G.closeMenu();
  var draft = (mode === 'edit' && G.state.customTypes[editIndex]) ? G.state.customTypes[editIndex] : { name: '', color: G.CUSTOM_COLORS[0].value, icon: G.CUSTOM_ICONS[0] };
  G.menu = {
    kind: 'custom',
    mode: mode === 'edit' ? 'edit' : 'create',
    editIndex: typeof editIndex === 'number' ? editIndex : -1,
    world: customWorld,
    sourceId: sourceId,
    color: draft.color,
    icon: draft.icon
  };
  G.markMenuOpen();
  G.customFormTitle.textContent = G.menu.mode === 'edit' ? '重命名自定义类型' : '自定义类型';
  G.customConfirmBtn.textContent = G.menu.mode === 'edit' ? '保存修改' : '创建节点';
  G.customNameInput.value = draft.name || '';
  G.customFormError.textContent = '';
  G.renderCustomFormChoices();
  G.customForm.style.display = 'block';
  var rect = G.canvas.getBoundingClientRect();
  var cw = G.customForm.offsetWidth || 280;
  var ch = G.customForm.offsetHeight || 280;
  G.customForm.style.left = Math.max(8, Math.round((rect.width - cw) / 2)) + 'px';
  G.customForm.style.top = Math.max(8, Math.round((rect.height - ch) / 2)) + 'px';
  try { G.customNameInput.focus(); } catch (err) {}
};

G.renderCustomFormChoices = function renderCustomFormChoices() {
  G.customColorList.innerHTML = '';
  G.CUSTOM_COLORS.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dcolor' + (G.menu && G.menu.color === c.value ? ' is-active' : '');
    b.style.background = c.value;
    b.title = c.name;
    b.dataset.color = c.value;
    b.addEventListener('mousedown', function (e) {
      // 保持名称输入框焦点与选区，点击色块后可继续输入
      e.preventDefault();
      e.stopPropagation();
    });
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!G.menu || G.menu.kind !== 'custom') return;
      G.menu.color = c.value;
      var nodes = G.customColorList.querySelectorAll('.dcolor');
      for (var i = 0; i < nodes.length; i++) nodes[i].classList.toggle('is-active', nodes[i] === b);
      try { G.customNameInput.focus(); } catch (err) {}
    });
    G.customColorList.appendChild(b);
  });
  G.customIconList.innerHTML = '';
  G.CUSTOM_ICONS.forEach(function (ic) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dicon' + (G.menu && G.menu.icon === ic ? ' is-active' : '');
    b.textContent = ic;
    b.dataset.icon = ic;
    b.addEventListener('mousedown', function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!G.menu || G.menu.kind !== 'custom') return;
      G.menu.icon = ic;
      var nodes = G.customIconList.querySelectorAll('.dicon');
      for (var i = 0; i < nodes.length; i++) nodes[i].classList.toggle('is-active', nodes[i] === b);
      try { G.customNameInput.focus(); } catch (err) {}
    });
    G.customIconList.appendChild(b);
  });
};

G.submitCustomForm = function submitCustomForm() {
  if (!G.menu || G.menu.kind !== 'custom') return;
  var name = String(G.customNameInput.value || '').replace(/\s+/g, ' ').trim();
  if (!name) {
    G.customFormError.textContent = '请填写类型名称';
    try { G.customNameInput.focus(); } catch (e1) {}
    return;
  }
  if (name.length > 12) name = name.slice(0, 12);
  var color = G.isHexColor(G.menu.color) ? G.menu.color : G.CUSTOM_COLORS[0].value;
  var icon = G.menu.icon || G.CUSTOM_ICONS[0];
  if (G.menu.mode === 'edit') {
    var ct = G.state.customTypes[G.menu.editIndex];
    if (!ct) { G.closeMenu(); return; }
    ct.name = name;
    ct.color = color;
    ct.icon = icon;
    G.save();
    G.closeMenu();
    return;
  }
  if (G.state.customTypes.length >= G.MAX_CUSTOM_TYPES) {
    G.customFormError.textContent = '最多保存 8 种自定义类型，请先删除不用的类型';
    return;
  }
  var m = G.menu;
  G.state.customTypes.push({ id: G.uid('ct'), name: name, color: color, icon: icon, createdAt: Date.now() });
  G.save();
  G.closeMenu();
  var offset = m.sourceId ? G.NEW_NODE_OFFSET : 0;
  var node = G.addNode('custom', m.world.x + offset, m.world.y + offset, { customName: name, color: color, icon: icon });
  if (!node) return;
  if (m.sourceId && G.getNode(m.sourceId)) G.addEdge(m.sourceId, node.id);
  G.enterEdit(node.id);
};

/* ---------- 剪贴板 ---------- */
G.copyNode = function copyNode(nodeId) {
  var node = G.getNode(nodeId);
  if (!node) return;
  var snap = G.cloneData(node);
  delete snap.id;
  delete snap.x;
  delete snap.y;
  delete snap.createdAt;
  G.clipboard = snap;
};

G.pasteNode = function pasteNode(wx, wy) {
  if (!G.clipboard || G.NODE_TYPES.indexOf(G.clipboard.type) === -1) return;
  G.addNode(G.clipboard.type, wx + G.PASTE_OFFSET, wy + G.PASTE_OFFSET, G.clipboard);
};

/* ---------- 连线语义：切断 / 关系 ---------- */
G.cutEdge = function cutEdge(edgeId) {
  var idx = -1;
  for (var i = 0; i < G.state.edges.length; i++) if (G.state.edges[i].id === edgeId) { idx = i; break; }
  if (idx === -1) return;
  G.lastEdgeCutAt = Date.now();
  var removed = G.state.edges.splice(idx, 1)[0];
  G.renderEdges();
  G.refreshLinkageAll();
  G.save();
  G.showToast('已切断连线', '撤销', function () {
    if (!G.getNode(removed.from) || !G.getNode(removed.to)) return;
    for (var i = 0; i < G.state.edges.length; i++) {
      var e = G.state.edges[i];
      if ((e.from === removed.from && e.to === removed.to) || (e.from === removed.to && e.to === removed.from)) return;
    }
    var at = Math.max(0, Math.min(idx, G.state.edges.length));
    G.state.edges.splice(at, 0, removed);
    G.renderEdges();
    G.refreshLinkageAll();
    G.save();
  });
};

G.setEdgeRelation = function setEdgeRelation(edgeId, relKey) {
  var edge = G.getEdge(edgeId);
  if (!edge) return;
  var prevRel = G.isEdgeUnset(edge) ? null : edge.relation;
  var nextRel = (relKey && G.RELATIONS[relKey]) ? relKey : null;
  if (prevRel === nextRel) return;
  if (nextRel) edge.relation = nextRel; else delete edge.relation;
  G.renderEdges();
  G.refreshLinkageAll();
  G.save();
  var nextLabel = G.RELATIONS[G.edgeRelationKey(edge)].label;
  G.showToast('连线语义：' + (nextRel ? nextLabel : '清除（默认相关）'), '撤销', function () {
    var cur = G.getEdge(edgeId);
    if (!cur) return;
    if (prevRel) cur.relation = prevRel; else delete cur.relation;
    G.renderEdges();
    G.refreshLinkageAll();
    G.save();
  });
};

/* ---------- 底部 toast ---------- */
G.showToast = function showToast(text, actionLabel, onAction) {
  if (G.toastTimer) { clearTimeout(G.toastTimer); G.toastTimer = 0; }
  G.toastText.textContent = text;
  if (actionLabel && typeof onAction === 'function') {
    G.toastUndoBtn.hidden = false;
    G.toastUndoBtn.textContent = actionLabel;
    G.toastUndoHandler = onAction;
  } else {
    G.toastUndoBtn.hidden = true;
    G.toastUndoHandler = null;
  }
  G.toast.classList.add('is-show');
  G.toastTimer = setTimeout(G.hideToast, G.UNDO_MS);
};

G.hideToast = function hideToast() {
  if (G.toastTimer) { clearTimeout(G.toastTimer); G.toastTimer = 0; }
  G.toast.classList.remove('is-show');
  G.toastUndoHandler = null;
};
