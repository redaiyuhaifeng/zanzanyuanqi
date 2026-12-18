
// ==================== ⑤ 交互事件 ====================
/* ---------- 连线拖拽状态机 ---------- */
function cancelLinking() {
  if (!linking) return;
  var prevHover = linking.hoverId;
  linking = null;
  if (tempLine) tempLine.style.display = 'none';
  if (tempDot) tempDot.style.display = 'none';
  if (canvas) canvas.classList.remove('is-linking');
  if (prevHover) {
    var el = nodeEls.get(prevHover);
    if (el) el.classList.remove('is-drop-target');
  }
}

function startLinking(e, sourceId) {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  if (menu) { closeMenu(); return; }
  if (drawerNodeId) { closeDrawer(); return; }
  clearPointerState();
  var source = getNode(sourceId);
  if (!source) return;
  var p = connectorPoint(source);
  linking = { sourceId: sourceId, sx: p.x, sy: p.y, hoverId: null };
  canvas.classList.add('is-linking');
  updateLinking(e.clientX, e.clientY);
}

function updateLinking(clientX, clientY) {
  if (!linking) return;
  var w = toWorld(clientX, clientY);
  var hoverId = nodeIdAt(clientX, clientY);
  if (hoverId === linking.sourceId) hoverId = null;
  if (hoverId !== linking.hoverId) {
    if (linking.hoverId) {
      var prev = nodeEls.get(linking.hoverId);
      if (prev) prev.classList.remove('is-drop-target');
    }
    linking.hoverId = hoverId;
    if (hoverId) {
      var cur = nodeEls.get(hoverId);
      if (cur) cur.classList.add('is-drop-target');
    }
  }
  var g = curve(linking.sx, linking.sy, w.x, w.y);
  tempLine.setAttribute('d', g.d);
  tempLine.style.display = 'block';
  tempDot.setAttribute('cx', w.x);
  tempDot.setAttribute('cy', w.y);
  tempDot.style.display = 'block';
}

function addEdge(fromId, toId) {
  if (!fromId || !toId || fromId === toId) return null;
  if (!getNode(fromId) || !getNode(toId)) return null;
  for (var i = 0; i < state.edges.length; i++) {
    var e = state.edges[i];
    if ((e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId)) return null;
  }
  var edge = { id: uid('e'), from: fromId, to: toId };
  state.edges.push(edge);
  renderEdges();
  save();
  return edge;
}

function finishLinking(e) {
  if (!linking) return;
  var sourceId = linking.sourceId;
  var hit = document.elementFromPoint(e.clientX, e.clientY);
  var hitNode = hit && hit.closest ? hit.closest('.node') : null;
  var targetId = hitNode ? hitNode.dataset.id : null;
  if (targetId === sourceId) targetId = null;
  var onHud = !!(hit && hit.closest && hit.closest('.hud'));
  var onCanvas = !!(hit && (hit === canvas || canvas.contains(hit))) && !onHud;
  cancelLinking();
  clearPointerState();
  if (targetId) { addEdge(sourceId, targetId); return; }
  if (!onCanvas) return;
  openNewMenu(e.clientX, e.clientY, sourceId);
}

/* ---------- 指针状态清理 ---------- */
function clearPointerState() {
  if (draggingId) {
    var el = nodeEls.get(draggingId);
    if (el) el.classList.remove('is-dragging');
    draggingId = null;
    save();
  }
  if (panning) {
    panning = false;
    canvas.classList.remove('is-panning');
    save();
  }
  cancelLinking();
  closeMenu();
  resetDrawerEdit();
}

function resetDrawerEdit() {
  if (!drawerEditAll && Object.keys(drawerFieldEdit).length === 0) return;
  drawerEditAll = false;
  drawerFieldEdit = {};
  if (drawerNodeId) renderDrawer();
}

function isDrawerEditing() {
  return drawerEditAll || Object.keys(drawerFieldEdit).length > 0;
}

/* ---------- 画布指针事件 ---------- */
function onCanvasMouseDown(e) {
  if (e.button !== 0) return;
  if (e.target.closest && e.target.closest('.hud')) return;
  if (menu) { closeMenu(); return; }
  clearPointerState();
  if (e.target.closest && e.target.closest('.connector')) return;
  if (e.target.closest && e.target.closest('.edge-ctl, .edge-hit, .edge-line, .edge-label')) return;
  var titleEl = e.target.closest ? e.target.closest('.node-title') : null;
  if (editingId && titleEl) {
    var editingNode = titleEl.closest('.node');
    if (editingNode && editingNode.dataset.id === editingId) return;
  }
  var nodeEl = e.target.closest ? e.target.closest('.node') : null;
  if (nodeEl) {
    var node = getNode(nodeEl.dataset.id);
    if (!node) return;
    if (drawerNodeId) return;
    e.preventDefault();
    var w = toWorld(e.clientX, e.clientY);
    draggingId = node.id;
    dragOffsetX = w.x - node.x;
    dragOffsetY = w.y - node.y;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragMoved = false;
    return;
  }
  if (drawerNodeId) closeDrawer();
  panning = true;
  panLastX = e.clientX;
  panLastY = e.clientY;
  panStartX = e.clientX;
  panStartY = e.clientY;
  panMoved = false;
}

function onPointerMove(e) {
  if (linking) { updateLinking(e.clientX, e.clientY); return; }
  if (draggingId) {
    if (!dragMoved) {
      if (Math.abs(e.clientX - dragStartX) < DRAG_THRESHOLD && Math.abs(e.clientY - dragStartY) < DRAG_THRESHOLD) return;
      dragMoved = true;
      var del = nodeEls.get(draggingId);
      if (del) del.classList.add('is-dragging');
    }
    var node = getNode(draggingId);
    if (!node) return;
    var w = toWorld(e.clientX, e.clientY);
    node.x = w.x - dragOffsetX;
    node.y = w.y - dragOffsetY;
    updateNodePos(node);
    return;
  }
  if (panning) {
    if (!panMoved) {
      if (Math.abs(e.clientX - panStartX) < DRAG_THRESHOLD && Math.abs(e.clientY - panStartY) < DRAG_THRESHOLD) return;
      panMoved = true;
      canvas.classList.add('is-panning');
      panLastX = e.clientX;
      panLastY = e.clientY;
      return;
    }
    var dx = e.clientX - panLastX;
    var dy = e.clientY - panLastY;
    panLastX = e.clientX;
    panLastY = e.clientY;
    state.view.x += dx;
    state.view.y += dy;
    applyView();
  }
}

function onPointerUp(e) {
  if (linking) { finishLinking(e); return; }
  if (!draggingId && !panning) return;
  if (draggingId && dragMoved) {
    skipClickAfterDrag = true;
    setTimeout(function () { skipClickAfterDrag = false; }, 0);
  }
  clearPointerState();
}

function onCanvasClick(e) {
  if (e.target.closest && e.target.closest('.hud')) return;
  if (skipClickAfterDrag) { skipClickAfterDrag = false; return; }
  if (e.target.closest && e.target.closest('.edge-ctl, .edge-hit, .edge-line, .edge-label')) return;
  var nodeEl = e.target.closest ? e.target.closest('.node') : null;
  if (nodeEl) {
    var id = nodeEl.dataset.id;
    if (!getNode(id)) return;
    if (state.ui.selectedId !== id) {
      state.ui.selectedId = id;
      syncSelection();
      save();
    }
    openDrawer(id);
    return;
  }
  if (state.ui.selectedId) {
    state.ui.selectedId = null;
    syncSelection();
    save();
  }
  closeDrawer();
}

function onCanvasDblClick(e) {
  if (e.target.closest && e.target.closest('.hud')) return;
  if (e.target.closest && e.target.closest('.node, .edge-ctl, .edge-hit, .edge-line, .edge-label')) return;
  if (Date.now() - lastEdgeCutAt < 400) return;
  if (linking) { cancelLinking(); return; }
  if (editingId) exitEdit(true);
  openNewMenu(e.clientX, e.clientY, null);
}

function onCanvasContextMenu(e) {
  e.preventDefault();
  if (e.target.closest && e.target.closest('.hud')) return;
  if (e.target.closest && e.target.closest('.edge-ctl, .edge-hit, .edge-line, .edge-label')) return;
  if (linking) cancelLinking();
  var nodeEl = e.target.closest ? e.target.closest('.node') : null;
  if (nodeEl) { openNodeMenu(e.clientX, e.clientY, nodeEl.dataset.id); return; }
  openNewMenu(e.clientX, e.clientY, null);
}

/* ---------- 菜单系统（同一时间只允许一个） ---------- */
function placeMenu(el, clientX, clientY) {
  var rect = canvas.getBoundingClientRect();
  el.style.display = 'block';
  var w = el.offsetWidth || 150;
  var h = el.offsetHeight || 180;
  var left = clientX - rect.left;
  var top = clientY - rect.top;
  left = Math.max(8, Math.min(left, rect.width - w - 8));
  top = Math.max(8, Math.min(top, rect.height - h - 8));
  el.style.left = left + 'px';
  el.style.top = top + 'px';
}

function placeTopRightMenu(el) {
  var rect = canvas.getBoundingClientRect();
  el.style.display = 'block';
  var w = el.offsetWidth || 150;
  el.style.left = Math.max(8, rect.width - w - 18) + 'px';
  el.style.top = '60px';
}

function closeMenu() {
  menu = null;
  MENU_PANELS.forEach(function (el) { if (el) el.style.display = 'none'; });
}

function openNewMenu(clientX, clientY, sourceId) {
  closeMenu();
  menu = { kind: 'new', world: toWorld(clientX, clientY), sourceId: sourceId || null };
  renderCustomTypeList();
  newPasteBtn.disabled = !clipboard || !!sourceId;
  placeMenu(newMenu, clientX, clientY);
}

function renderCustomTypeList() {
  customTypeList.innerHTML = '';
  state.customTypes.forEach(function (ct, idx) {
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
      pickNewCustomType(idx);
    });
    b.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openCtypeMenu(e.clientX, e.clientY, idx);
    });
    customTypeList.appendChild(b);
  });
}

function pickNewType(type) {
  var m = menu;
  closeMenu();
  if (!m || m.kind !== 'new') return;
  var offset = m.sourceId ? NEW_NODE_OFFSET : 0;
  var node = addNode(type, m.world.x + offset, m.world.y + offset, null);
  if (!node) return;
  if (m.sourceId && getNode(m.sourceId)) addEdge(m.sourceId, node.id);
  enterEdit(node.id);
}

function pickNewCustomType(index) {
  var m = menu;
  var ct = state.customTypes[index];
  closeMenu();
  if (!m || m.kind !== 'new' || !ct) return;
  var offset = m.sourceId ? NEW_NODE_OFFSET : 0;
  var node = addNode('custom', m.world.x + offset, m.world.y + offset, { customName: ct.name, color: ct.color, icon: ct.icon });
  if (!node) return;
  if (m.sourceId && getNode(m.sourceId)) addEdge(m.sourceId, node.id);
  enterEdit(node.id);
}

function openNodeMenu(clientX, clientY, nodeId) {
  if (!getNode(nodeId)) return;
  closeMenu();
  menu = { kind: 'node', nodeId: nodeId, world: toWorld(clientX, clientY) };
  ctxPasteBtn.disabled = !clipboard;
  placeMenu(nodeMenu, clientX, clientY);
}

function openEdgeMenu(clientX, clientY, edgeId) {
  if (!getEdge(edgeId)) return;
  closeMenu();
  menu = { kind: 'edge', edgeId: edgeId, world: toWorld(clientX, clientY) };
  placeMenu(edgeMenu, clientX, clientY);
}

function toggleTidyMenu() {
  if (menu && menu.kind === 'tidy') { closeMenu(); return; }
  closeMenu();
  menu = { kind: 'tidy' };
  placeTopRightMenu(tidyMenu);
}

function openResetConfirm() {
  if (menu && menu.kind === 'reset') { closeMenu(); return; }
  closeMenu();
  menu = { kind: 'reset' };
  placeTopRightMenu(confirmMenu);
}

function toggleHelp() {
  if (menu && menu.kind === 'help') { closeMenu(); return; }
  closeMenu();
  menu = { kind: 'help' };
  placeTopRightMenu(helpPanel);
}

function openCtypeMenu(clientX, clientY, index) {
  if (!state.customTypes[index]) return;
  closeMenu();
  menu = { kind: 'ctype', index: index };
  placeMenu(ctypeMenu, clientX, clientY);
}

/* ---------- 自定义类型表单 ---------- */
function openCustomForm(mode, editIndex) {
  var prev = menu;
  var world = prev && prev.world ? { x: prev.world.x, y: prev.world.y } : { x: 0, y: 0 };
  var sourceId = prev && prev.sourceId ? prev.sourceId : null;
  closeMenu();
  var draft = (mode === 'edit' && state.customTypes[editIndex]) ? state.customTypes[editIndex] : { name: '', color: CUSTOM_COLORS[0].value, icon: CUSTOM_ICONS[0] };
  menu = {
    kind: 'custom',
    mode: mode === 'edit' ? 'edit' : 'create',
    editIndex: typeof editIndex === 'number' ? editIndex : -1,
    world: world,
    sourceId: sourceId,
    color: draft.color,
    icon: draft.icon
  };
  customFormTitle.textContent = menu.mode === 'edit' ? '重命名自定义类型' : '自定义类型';
  customConfirmBtn.textContent = menu.mode === 'edit' ? '保存修改' : '创建节点';
  customNameInput.value = draft.name || '';
  customFormError.textContent = '';
  renderCustomFormChoices();
  customForm.style.display = 'block';
  var rect = canvas.getBoundingClientRect();
  var cw = customForm.offsetWidth || 280;
  var ch = customForm.offsetHeight || 280;
  customForm.style.left = Math.max(8, Math.round((rect.width - cw) / 2)) + 'px';
  customForm.style.top = Math.max(8, Math.round((rect.height - ch) / 2)) + 'px';
  try { customNameInput.focus(); } catch (err) {}
}

function renderCustomFormChoices() {
  customColorList.innerHTML = '';
  CUSTOM_COLORS.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dcolor' + (menu && menu.color === c.value ? ' is-active' : '');
    b.style.background = c.value;
    b.title = c.name;
    b.dataset.color = c.value;
    b.addEventListener('click', function () {
      if (!menu || menu.kind !== 'custom') return;
      menu.color = c.value;
      var nodes = customColorList.querySelectorAll('.dcolor');
      for (var i = 0; i < nodes.length; i++) nodes[i].classList.toggle('is-active', nodes[i] === b);
    });
    customColorList.appendChild(b);
  });
  customIconList.innerHTML = '';
  CUSTOM_ICONS.forEach(function (ic) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dicon' + (menu && menu.icon === ic ? ' is-active' : '');
    b.textContent = ic;
    b.dataset.icon = ic;
    b.addEventListener('click', function () {
      if (!menu || menu.kind !== 'custom') return;
      menu.icon = ic;
      var nodes = customIconList.querySelectorAll('.dicon');
      for (var i = 0; i < nodes.length; i++) nodes[i].classList.toggle('is-active', nodes[i] === b);
    });
    customIconList.appendChild(b);
  });
}

function submitCustomForm() {
  if (!menu || menu.kind !== 'custom') return;
  var name = String(customNameInput.value || '').replace(/\s+/g, ' ').trim();
  if (!name) {
    customFormError.textContent = '请填写类型名称';
    try { customNameInput.focus(); } catch (e1) {}
    return;
  }
  if (name.length > 12) name = name.slice(0, 12);
  var color = isHexColor(menu.color) ? menu.color : CUSTOM_COLORS[0].value;
  var icon = menu.icon || CUSTOM_ICONS[0];
  if (menu.mode === 'edit') {
    var ct = state.customTypes[menu.editIndex];
    if (!ct) { closeMenu(); return; }
    ct.name = name;
    ct.color = color;
    ct.icon = icon;
    save();
    closeMenu();
    return;
  }
  if (state.customTypes.length >= MAX_CUSTOM_TYPES) {
    customFormError.textContent = '最多保存 8 种自定义类型，请先删除不用的类型';
    return;
  }
  var m = menu;
  state.customTypes.push({ name: name, color: color, icon: icon });
  save();
  closeMenu();
  var offset = m.sourceId ? NEW_NODE_OFFSET : 0;
  var node = addNode('custom', m.world.x + offset, m.world.y + offset, { customName: name, color: color, icon: icon });
  if (!node) return;
  if (m.sourceId && getNode(m.sourceId)) addEdge(m.sourceId, node.id);
  enterEdit(node.id);
}

/* ---------- 剪贴板 ---------- */
function copyNode(nodeId) {
  var node = getNode(nodeId);
  if (!node) return;
  var snap = cloneData(node);
  delete snap.id;
  delete snap.x;
  delete snap.y;
  delete snap.createdAt;
  clipboard = snap;
}

function pasteNode(wx, wy) {
  if (!clipboard || NODE_TYPES.indexOf(clipboard.type) === -1) return;
  addNode(clipboard.type, wx + PASTE_OFFSET, wy + PASTE_OFFSET, clipboard);
}

/* ---------- 连线语义：切断 / 关系 ---------- */
function cutEdge(edgeId) {
  var idx = -1;
  for (var i = 0; i < state.edges.length; i++) if (state.edges[i].id === edgeId) { idx = i; break; }
  if (idx === -1) return;
  lastEdgeCutAt = Date.now();
  var removed = state.edges.splice(idx, 1)[0];
  renderEdges();
  save();
  showToast('已切断连线', '撤销', function () {
    if (!getNode(removed.from) || !getNode(removed.to)) return;
    for (var i = 0; i < state.edges.length; i++) {
      var e = state.edges[i];
      if ((e.from === removed.from && e.to === removed.to) || (e.from === removed.to && e.to === removed.from)) return;
    }
    var at = Math.max(0, Math.min(idx, state.edges.length));
    state.edges.splice(at, 0, removed);
    renderEdges();
    save();
  });
}

function setEdgeRelation(edgeId, relKey) {
  var edge = getEdge(edgeId);
  if (!edge) return;
  if (relKey && RELATIONS[relKey]) edge.relation = relKey;
  else delete edge.relation;
  renderEdges();
  save();
}

/* ---------- 底部 toast ---------- */
function showToast(text, actionLabel, onAction) {
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
  toastText.textContent = text;
  if (actionLabel && typeof onAction === 'function') {
    toastUndoBtn.hidden = false;
    toastUndoBtn.textContent = actionLabel;
    toastUndoHandler = onAction;
  } else {
    toastUndoBtn.hidden = true;
    toastUndoHandler = null;
  }
  toast.classList.add('is-show');
  toastTimer = setTimeout(hideToast, UNDO_MS);
}

function hideToast() {
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = 0; }
  toast.classList.remove('is-show');
  toastUndoHandler = null;
}
