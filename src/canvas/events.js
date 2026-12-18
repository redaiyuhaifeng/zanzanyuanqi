import { G } from './shared.js'

// ==================== ⑤ 交互事件 ====================
/* ---------- 连线拖拽状态机 ---------- */
G.cancelLinking = function cancelLinking() {
  if (!G.linking) return;
  var prevHover = G.linking.hoverId;
  G.linking = null;
  if (G.tempLine) G.tempLine.style.display = 'none';
  if (G.tempDot) G.tempDot.style.display = 'none';
  if (G.canvas) G.canvas.classList.remove('is-linking');
  if (prevHover) {
    var el = G.nodeEls.get(prevHover);
    if (el) el.classList.remove('is-drop-target');
  }
};

G.startLinking = function startLinking(e, sourceId) {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  if (G.menu) { G.closeMenu(); return; }
  if (G.drawerNodeId) { G.closeDrawer(); return; }
  G.clearPointerState();
  var source = G.getNode(sourceId);
  if (!source) return;
  var p = G.connectorPoint(source);
  G.linking = { sourceId: sourceId, sx: p.x, sy: p.y, hoverId: null };
  G.canvas.classList.add('is-linking');
  G.updateLinking(e.clientX, e.clientY);
};

G.updateLinking = function updateLinking(clientX, clientY) {
  if (!G.linking) return;
  var w = G.toWorld(clientX, clientY);
  var hoverId = G.nodeIdAt(clientX, clientY);
  if (hoverId === G.linking.sourceId) hoverId = null;
  if (hoverId !== G.linking.hoverId) {
    if (G.linking.hoverId) {
      var prev = G.nodeEls.get(G.linking.hoverId);
      if (prev) prev.classList.remove('is-drop-target');
    }
    G.linking.hoverId = hoverId;
    if (hoverId) {
      var cur = G.nodeEls.get(hoverId);
      if (cur) cur.classList.add('is-drop-target');
    }
  }
  var g = G.curve(G.linking.sx, G.linking.sy, w.x, w.y);
  G.tempLine.setAttribute('d', g.d);
  G.tempLine.style.display = 'block';
  G.tempDot.setAttribute('cx', w.x);
  G.tempDot.setAttribute('cy', w.y);
  G.tempDot.style.display = 'block';
};

G.addEdge = function addEdge(fromId, toId) {
  if (!fromId || !toId || fromId === toId) return null;
  var fromNode = G.getNode(fromId), toNode = G.getNode(toId);
  if (!fromNode || !toNode) return null;
  for (var i = 0; i < G.state.edges.length; i++) {
    var e = G.state.edges[i];
    if ((e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId)) return null;
  }
  var edge = { id: G.uid('e'), from: fromId, to: toId, createdAt: G.nextCreatedAt() };
  // 按节点类型自动给出自然语义（可右键改）：任务↔项目 / 项目↔目标 = 推进/归属，日常↔项目/目标 = 支撑；其余保持未设置（相关）
  var autoRel = G.defaultRelationForPair(fromNode, toNode);
  if (autoRel) edge.relation = autoRel;
  G.state.edges.push(edge);
  G.renderEdges();
  G.refreshLinkageAll();
  G.save();
  return edge;
};

G.finishLinking = function finishLinking(e) {
  if (!G.linking) return;
  var sourceId = G.linking.sourceId;
  var hit = document.elementFromPoint(e.clientX, e.clientY);
  var hitNode = hit && hit.closest ? hit.closest('.node') : null;
  var targetId = hitNode ? hitNode.dataset.id : null;
  var onHud = !!(hit && hit.closest && hit.closest('.hud'));
  var onCanvas = !!(hit && (hit === G.canvas || G.canvas.contains(hit))) && !onHud;
  G.cancelLinking();
  G.clearPointerState();
  if (targetId === sourceId) return;   // 拖回自身：取消，不弹菜单
  if (targetId) { G.addEdge(sourceId, targetId); return; }
  if (!onCanvas) return;
  G.openNewMenu(e.clientX, e.clientY, sourceId);
};

/* ---------- 指针状态清理（失焦 / 鼠标离开画布 / 交互结束） ---------- */
G.clearPointerState = function clearPointerState() {
  G.canvas.classList.remove('is-dragging-node');
  if (G.draggingId) {
    var el = G.nodeEls.get(G.draggingId);
    if (el) el.classList.remove('is-dragging');
    G.dragGroup.forEach(function (g) {
      var ge = G.nodeEls.get(g.id);
      if (ge) ge.classList.remove('is-dragging');
    });
    G.draggingId = null;
    G.dragGroup = [];
    G.save();
  }
  if (G.panning) {
    G.panning = false;
    G.canvas.classList.remove('is-panning');
    G.save();
  }
  G.cancelBoxSelect();
  G.cancelLinking();
  G.clearAllEdgeHovers();
  // 输入弹窗不因窗口失焦 / 鼠标离开而关闭，避免输入中断与草稿丢失
  if (!G.isCustomFormOpen()) G.closeMenu();
  // 注意：不在这里重置抽屉编辑态，避免失焦 / 鼠标抬起误退出输入
};

G.resetDrawerEdit = function resetDrawerEdit() {
  if (!G.isDrawerEditing()) return;
  G.exitDrawerEditing();
};

G.isDrawerEditing = function isDrawerEditing() {
  return G.drawerEditAll || Object.keys(G.drawerFieldEdit).length > 0;
};

/* ---------- Shift 框选 ---------- */
G.startBoxSelect = function startBoxSelect(e) {
  G.boxSelecting = true;
  G.boxMoved = false;
  G.boxStartClientX = e.clientX;
  G.boxStartClientY = e.clientY;
  G.boxCurClientX = e.clientX;
  G.boxCurClientY = e.clientY;
  G.canvas.classList.add('is-box-selecting');
  if (G.selectBox) G.selectBox.style.display = 'none';
};

G.boxClientRect = function boxClientRect() {
  return {
    left: Math.min(G.boxStartClientX, G.boxCurClientX),
    top: Math.min(G.boxStartClientY, G.boxCurClientY),
    right: Math.max(G.boxStartClientX, G.boxCurClientX),
    bottom: Math.max(G.boxStartClientY, G.boxCurClientY)
  };
};

G.updateBoxSelect = function updateBoxSelect(e) {
  if (!G.boxSelecting) return;
  G.boxCurClientX = e.clientX;
  G.boxCurClientY = e.clientY;
  if (!G.boxMoved) {
    if (Math.abs(e.clientX - G.boxStartClientX) < G.DRAG_THRESHOLD && Math.abs(e.clientY - G.boxStartClientY) < G.DRAG_THRESHOLD) return;
    G.boxMoved = true;
  }
  var br = G.boxClientRect();
  var cRect = G.canvas.getBoundingClientRect();
  if (G.selectBox) {
    G.selectBox.style.display = 'block';
    G.selectBox.style.left = (br.left - cRect.left) + 'px';
    G.selectBox.style.top = (br.top - cRect.top) + 'px';
    G.selectBox.style.width = (br.right - br.left) + 'px';
    G.selectBox.style.height = (br.bottom - br.top) + 'px';
  }
  G.nodeEls.forEach(function (el) {
    var r = el.getBoundingClientRect();
    var hit = !(r.right < br.left || r.left > br.right || r.bottom < br.top || r.top > br.bottom);
    el.classList.toggle('is-boxed', hit);
  });
};

G.boxSelectIds = function boxSelectIds() {
  if (!G.boxMoved) return [];
  var br = G.boxClientRect();
  var ids = [];
  G.state.nodes.forEach(function (node) {
    var el = G.nodeEls.get(node.id);
    if (!el) return;
    var r = el.getBoundingClientRect();
    if (!(r.right < br.left || r.left > br.right || r.bottom < br.top || r.top > br.bottom)) ids.push(node.id);
  });
  return ids;
};

G.cancelBoxSelect = function cancelBoxSelect() {
  if (G.selectBox) G.selectBox.style.display = 'none';
  G.boxSelecting = false;
  G.boxMoved = false;
  if (G.canvas) G.canvas.classList.remove('is-box-selecting');
  G.nodeEls.forEach(function (el) { el.classList.remove('is-boxed'); });
};

G.finishBoxSelect = function finishBoxSelect(e) {
  if (!G.boxSelecting) return;
  if (G.boxMoved && e) G.updateBoxSelect(e);
  var moved = G.boxMoved;
  var chosen = moved ? G.boxSelectIds() : [];
  G.cancelBoxSelect();
  if (moved) {
    G.skipClickAfterDrag = true;
    setTimeout(function () { G.skipClickAfterDrag = false; }, 0);
  }
  if (chosen.length >= 2) {
    G.setSelection(chosen);
    G.openMultiDrawer();
    G.save();
  } else if (chosen.length === 1) {
    G.selectOnly(chosen[0]);
    G.openDrawer(chosen[0]);
    G.save();
  } else {
    G.clearSelection();
    G.closeDrawer();
    G.save();
  }
};

/* ---------- 画布指针事件 ---------- */
G.onCanvasMouseDown = function onCanvasMouseDown(e) {
  if (G.isNoCanvasInputTarget(e.target)) return;
  if (e.button !== 0) return;
  if (G.inDrawerTarget(e.target)) return;
  if (e.target.closest && e.target.closest('.hud')) return;
  if (Date.now() < G.modalDismissGuardUntil) return;
  if (G.menu) {
    var wasInputModal = G.isCustomFormOpen();
    G.closeMenu();
    if (wasInputModal) G.modalDismissGuardUntil = Date.now() + 450;
    return;
  }
  G.clearPointerState();
  G.resetDrawerEdit();
  if (e.target.closest && e.target.closest('.connector')) return;
  if (e.target.closest && e.target.closest('.edge-hit, .edge-line, .edge-label')) return;
  var titleEl = e.target.closest ? e.target.closest('.node-title') : null;
  if (G.editingId && titleEl) {
    var editingNode = titleEl.closest('.node');
    if (editingNode && editingNode.dataset.id === G.editingId) return;
  }
  var nodeEl = e.target.closest ? e.target.closest('.node') : null;
  if (nodeEl) {
    var node = G.getNode(nodeEl.dataset.id);
    if (!node) return;
    if (e.shiftKey) { e.preventDefault(); return; }  // Shift + 单击：交给 click 切换多选
    if (G.drawerNodeId) return;
    e.preventDefault();
    var w = G.toWorld(e.clientX, e.clientY);
    G.draggingId = node.id;
    G.dragStartWorldX = w.x;
    G.dragStartWorldY = w.y;
    G.dragStartX = e.clientX;
    G.dragStartY = e.clientY;
    G.dragMoved = false;
    G.dragGroup = [];
    if (G.isMultiSelected() && G.isSelectedId(node.id)) {
      G.selectedIds().forEach(function (id) {
        var n = G.getNode(id);
        if (n) G.dragGroup.push({ id: id, x: n.x, y: n.y });
      });
    } else {
      G.dragGroup = [{ id: node.id, x: node.x, y: node.y }];
    }
    return;
  }
  // 空白区域
  if (e.shiftKey) {
    e.preventDefault();
    G.startBoxSelect(e);
    return;
  }
  if (G.drawer.classList.contains('is-open')) G.closeDrawer();
  G.panning = true;
  G.panLastX = e.clientX;
  G.panLastY = e.clientY;
  G.panStartX = e.clientX;
  G.panStartY = e.clientY;
  G.panMoved = false;
};

G.onPointerMove = function onPointerMove(e) {
  if (G.boxSelecting) { G.updateBoxSelect(e); return; }
  if (G.linking) { G.updateLinking(e.clientX, e.clientY); return; }
  if (G.draggingId) {
    if (!G.dragMoved) {
      if (Math.abs(e.clientX - G.dragStartX) < G.DRAG_THRESHOLD && Math.abs(e.clientY - G.dragStartY) < G.DRAG_THRESHOLD) return;
      G.dragMoved = true;
      G.canvas.classList.add('is-dragging-node');
      G.dragGroup.forEach(function (g) {
        var gel = G.nodeEls.get(g.id);
        if (gel) gel.classList.add('is-dragging');
      });
    }
    var w = G.toWorld(e.clientX, e.clientY);
    var dx = w.x - G.dragStartWorldX;
    var dy = w.y - G.dragStartWorldY;
    G.dragGroup.forEach(function (g) {
      var n = G.getNode(g.id);
      if (!n) return;
      n.x = g.x + dx;
      n.y = g.y + dy;
      G.updateNodePos(n);
    });
    return;
  }
  if (G.panning) {
    if (!G.panMoved) {
      if (Math.abs(e.clientX - G.panStartX) < G.DRAG_THRESHOLD && Math.abs(e.clientY - G.panStartY) < G.DRAG_THRESHOLD) return;
      G.panMoved = true;
      G.canvas.classList.add('is-panning');
      G.panLastX = e.clientX;
      G.panLastY = e.clientY;
      return;
    }
    var pdx = e.clientX - G.panLastX;
    var pdy = e.clientY - G.panLastY;
    G.panLastX = e.clientX;
    G.panLastY = e.clientY;
    G.state.view.x += pdx;
    G.state.view.y += pdy;
    G.applyView();
  }
};

G.onPointerUp = function onPointerUp(e) {
  if (G.boxSelecting) { G.finishBoxSelect(e); return; }
  if (G.linking) { G.finishLinking(e); return; }
  if (!G.draggingId && !G.panning) return;
  if (G.draggingId && G.dragMoved) {
    G.skipClickAfterDrag = true;
    setTimeout(function () { G.skipClickAfterDrag = false; }, 0);
  }
  G.clearPointerState();
};

G.onCanvasClick = function onCanvasClick(e) {
  if (G.isNoCanvasInputTarget(e.target)) return;
  if (G.inDrawerTarget(e.target)) return;
  if (e.target.closest && e.target.closest('.hud')) return;
  if (Date.now() < G.modalDismissGuardUntil) return;
  if (G.skipClickAfterDrag) { G.skipClickAfterDrag = false; return; }
  if (e.target.closest && e.target.closest('.edge-hit, .edge-line, .edge-label')) return;
  var nodeEl = e.target.closest ? e.target.closest('.node') : null;
  if (nodeEl) {
    var id = nodeEl.dataset.id;
    if (!G.getNode(id)) return;
    if (e.shiftKey) {
      e.preventDefault();
      G.toggleSelected(id);
      var ids = G.selectedIds();
      if (ids.length === 0) G.closeDrawer();
      else if (ids.length === 1) G.openDrawer(ids[0]);
      else G.openMultiDrawer();
      G.save();
      return;
    }
    G.selectOnly(id);
    G.save();
    G.openDrawer(id);
    return;
  }
  // 空白单击：Shift 按下时保留当前多选
  if (e.shiftKey) return;
  if (G.selectedIds().length || G.state.ui.selectedId) {
    G.clearSelection();
    G.save();
  }
  G.closeDrawer();
};

G.onCanvasDblClick = function onCanvasDblClick(e) {
  if (G.isNoCanvasInputTarget(e.target)) return;
  if (G.inDrawerTarget(e.target)) return;
  if (e.target.closest && e.target.closest('.hud')) return;
  if (Date.now() < G.modalDismissGuardUntil) return;
  if (G.isCustomFormOpen()) return;
  if (G.boxSelecting || e.shiftKey) return;
  if (e.target.closest && e.target.closest('.node, .edge-hit, .edge-line, .edge-label')) return;
  if (Date.now() - G.lastEdgeCutAt < 400) return;
  if (G.linking) { G.cancelLinking(); return; }
  if (G.editingId) G.exitEdit(true);
  G.openNewMenu(e.clientX, e.clientY, null);
};

G.onCanvasContextMenu = function onCanvasContextMenu(e) {
  e.preventDefault();
  if (G.isNoCanvasInputTarget(e.target)) return;
  if (G.inDrawerTarget(e.target)) return;
  if (e.target.closest && e.target.closest('.hud')) return;
  if (G.isCustomFormOpen()) return;
  if (Date.now() < G.modalDismissGuardUntil) return;
  if (G.boxSelecting) return;
  if (e.target.closest && e.target.closest('.edge-hit, .edge-line, .edge-label')) return;
  if (G.linking) G.cancelLinking();
  var nodeEl = e.target.closest ? e.target.closest('.node') : null;
  if (nodeEl) { G.openNodeMenu(e.clientX, e.clientY, nodeEl.dataset.id); return; }
  G.openNewMenu(e.clientX, e.clientY, null);
};
