import { G } from './shared.js'

// ==================== ④ 渲染函数 ====================
G.toWorld = function toWorld(clientX, clientY) {
  var rect = G.canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left - G.state.view.x) / G.state.view.scale,
    y: (clientY - rect.top - G.state.view.y) / G.state.view.scale
  };
};

G.nodeSize = function nodeSize(node) {
  var el = G.nodeEls.get(node.id);
  if (el && el.offsetHeight > 0) return { w: el.offsetWidth || 220, h: el.offsetHeight };
  return { w: 220, h: G.DEFAULT_HEIGHT };
};

G.connectorPoint = function connectorPoint(node) {
  var s = G.nodeSize(node);
  return { x: node.x + s.w, y: node.y + s.h / 2 };
};

G.targetAnchor = function targetAnchor(node) {
  var s = G.nodeSize(node);
  return { x: node.x, y: node.y + s.h / 2 };
};

G.curve = function curve(x1, y1, x2, y2) {
  var bend = Math.abs(x2 - x1) * 0.5;
  var c1x = x1 + bend, c2x = x2 - bend;
  var d = 'M ' + x1 + ' ' + y1 + ' C ' + c1x + ' ' + y1 + ', ' + c2x + ' ' + y2 + ', ' + x2 + ' ' + y2;
  var mx = (x1 + 3 * c1x + 3 * c2x + x2) / 8;
  var my = (y1 + y2) / 2;
  // 中点切线/法线：关系标签沿法线偏移到连线旁侧（不压线）
  var tx = 0.75 * (c1x - x1) + 1.5 * (c2x - c1x) + 0.75 * (x2 - c2x);
  var ty = 1.5 * (y2 - y1);
  var nlen = Math.sqrt(tx * tx + ty * ty) || 1;
  var nx = -ty / nlen, ny = tx / nlen;
  if (ny > 0) { nx = -nx; ny = -ny; }
  var labX = mx + nx * 20;
  var labY = my + ny * 20;
  // 三次贝塞尔 t=1/3 处：小剪刀位置（避开中点标签）
  var t = 1 / 3, u = 1 - t;
  var a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
  var cutX = a * x1 + b * c1x + c * c2x + e * x2;
  var cutY = (a + b) * y1 + (c + e) * y2;
  return { d: d, mx: mx, my: my, labX: labX, labY: labY, cutX: cutX, cutY: cutY };
};

G.edgeGeometry = function edgeGeometry(edge) {
  var from = G.getNode(edge.from), to = G.getNode(edge.to);
  if (!from || !to) return null;
  var a = G.connectorPoint(from), b = G.targetAnchor(to);
  return G.curve(a.x, a.y, b.x, b.y);
};

G.nodeIdAt = function nodeIdAt(clientX, clientY) {
  var hit = document.elementFromPoint(clientX, clientY);
  var nodeEl = hit && hit.closest ? hit.closest('.node') : null;
  return nodeEl ? nodeEl.dataset.id : null;
};

/* ---------- 节点外观 ---------- */
G.nodeTypeColor = function nodeTypeColor(node) {
  if (node.type === 'project') return '#f08a3c';
  if (node.type === 'task') return '#4d8ee6';
  if (node.type === 'routine') return '#6faa7f';
  if (node.type === 'goal') return '#8e6fd8';
  if (node.type === 'note') return '#c9b48c';
  return node.color || G.CUSTOM_COLORS[0].value;
};

G.nodeTypeLabel = function nodeTypeLabel(node) {
  if (node.type === 'custom') {
    return (node.icon ? node.icon + ' ' : '') + (node.customName || '自定义');
  }
  return G.TYPE_LABEL[node.type] || node.type;
};

G.applyNodeTheme = function applyNodeTheme(el, node) {
  var bar = el.querySelector('.node-bar');
  if (node.type === 'custom' && bar) bar.style.background = node.color || G.CUSTOM_COLORS[0].value;
  if (node.type === 'note') el.style.background = node.color || G.NOTE_COLORS[0].value;
};

G.applyNodeState = function applyNodeState(el, node) {
  if (!el || !node) return;
  var done = G.isNodeCompleted(node);
  el.classList.toggle('is-done', done);
  el.classList.toggle('is-doing', G.isNodeDoing(node) && !done);
  el.classList.toggle('is-overdue', G.isNodeOverdue(node));
  var dim = !!G.state.highlightImportant && node.priority !== 'high' && node.priority !== 'medium';
  el.classList.toggle('is-dimmed', dim);
};

G.syncPriorityBadge = function syncPriorityBadge(el, node) {
  var badge = el.querySelector('.node-priority');
  if (G.validPriority(node.priority)) {
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'node-priority';
      el.appendChild(badge);
    }
    badge.className = 'node-priority p-' + node.priority;
    badge.dataset.priority = node.priority;
    badge.textContent = G.optLabel(G.PRIORITY_OPTIONS, node.priority);
  } else if (badge && badge.parentNode) {
    badge.parentNode.removeChild(badge);
  }
};

/* 同步卡片外观：类型条/底色、类型文案（自定义图标）、重要程度徽标、状态视觉 */
G.applyNodeChrome = function applyNodeChrome(el, node) {
  if (!el || !node) return;
  G.applyNodeTheme(el, node);
  var typeEl = el.querySelector('.node-type');
  if (typeEl) typeEl.textContent = G.nodeTypeLabel(node);
  G.syncPriorityBadge(el, node);
  G.applyNodeState(el, node);
};

G.makeMeta = function makeMeta(text) {
  var el = document.createElement('div');
  el.className = 'node-meta';
  el.textContent = text;
  return el;
};

G.makeStatusBadge = function makeStatusBadge(list, status) {
  var badge = document.createElement('span');
  badge.className = 'node-status st-' + G.statusClass(status);
  badge.textContent = G.optLabel(list, status);
  return badge;
};

G.makeSummaryText = function makeSummaryText(text, className) {
  var el = document.createElement('div');
  el.className = className;
  el.textContent = text;
  return el;
};

G.toggleTaskDone = function toggleTaskDone(node) {
  node.status = node.status === 'done' ? 'todo' : 'done';
  if (G.drawerNodeId === node.id && !G.isDrawerEditing()) {
    G.updateDrawerHeader(node);
    G.syncDrawerFieldViews(node);
  }
  G.refreshLinkageAll();
  G.save();
};

G.toggleRoutineDone = function toggleRoutineDone(node) {
  node.done = !node.done;
  if (G.drawerNodeId === node.id && !G.isDrawerEditing()) {
    G.updateDrawerHeader(node);
    G.syncDrawerFieldViews(node);
  }
  G.refreshLinkageAll();
  G.save();
};

G.bindCardToggle = function bindCardToggle(badge, nodeType, handler) {
  badge.addEventListener('mousedown', function (e) { e.stopPropagation(); });
  badge.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (G.skipClickAfterDrag) { G.skipClickAfterDrag = false; return; }
    var nodeEl = badge.closest('.node');
    var node = nodeEl && G.getNode(nodeEl.dataset.id);
    if (!node || node.type !== nodeType) return;
    handler(node);
  });
};

G.makeDueEl = function makeDueEl(node) {
  var overdue = G.isNodeOverdue(node);
  var el = document.createElement('span');
  el.className = 'node-due' + (overdue ? ' is-overdue' : '');
  el.textContent = (overdue ? '已过期 · 截止 ' : '截止 ') + node.dueDate;
  return el;
};

G.makeLinkMeta = function makeLinkMeta(text) {
  var el = document.createElement('div');
  el.className = 'node-link-meta';
  el.textContent = text;
  return el;
};

/* 卡片附加提示：最多保留 2 个（风险 / 高优任务 / 状态建议） */
G.appendNodeHints = function appendNodeHints(wrap, chips) {
  var list = (chips || []).filter(Boolean).slice(0, 2);
  if (!list.length) return;
  var row = document.createElement('div');
  row.className = 'node-hints';
  list.forEach(function (c) {
    var chip = document.createElement('span');
    chip.className = 'node-hint hint-' + c.kind;
    if (c.dot) {
      var dot = document.createElement('span');
      dot.className = 'hint-dot';
      chip.appendChild(dot);
    }
    chip.appendChild(document.createTextNode(c.text));
    row.appendChild(chip);
  });
  wrap.appendChild(row);
};

/* 通用提示：影响便签（任意节点均可被标记风险） */
G.commonRiskChip = function commonRiskChip(node, lk) {
  if (node.type === 'project' || node.type === 'goal') return null;
  if (lk.influenceNoteCount > 0) return { kind: 'risk', dot: true, text: '风险便签 ' + lk.influenceNoteCount + ' 条' };
  return null;
};

G.buildProjectSummary = function buildProjectSummary(wrap, node, lk) {
  var prow = document.createElement('div');
  prow.className = 'node-status-row';
  prow.appendChild(G.makeStatusBadge(G.PROJECT_STATUS, node.status || 'todo'));
  if (node.dueDate) prow.appendChild(G.makeDueEl(node));
  wrap.appendChild(prow);

  var pinfo = G.computeProjectProgress(node);
  var barWrap = document.createElement('div');
  barWrap.className = 'node-progress' + (pinfo.mode === 'manual' ? '' : ' is-readonly');
  barWrap.title = G.projectProgressBarTitle(pinfo);
  var fill = document.createElement('i');
  fill.style.width = pinfo.progress + '%';
  barWrap.appendChild(fill);
  wrap.appendChild(barWrap);

  var pctText = document.createElement('div');
  pctText.className = 'node-progress-text';
  pctText.textContent = pinfo.text;
  wrap.appendChild(pctText);

  var metaParts = [];
  if (pinfo.mode === 'manual' && lk.taskTotal > 0) metaParts.push('关联任务 ' + lk.taskDone + '/' + lk.taskTotal);
  if (lk.supportRoutineCount > 0) metaParts.push('支撑日常 ' + lk.supportRoutineCount + ' 个');
  if (metaParts.length) wrap.appendChild(G.makeLinkMeta(metaParts.join(' · ')));

  var chips = [];
  var riskText = G.riskHintText(node, lk);
  if (riskText) chips.push({ kind: 'risk', dot: true, text: riskText });
  if (lk.highOpenTaskCount > 0) chips.push({ kind: 'high', text: '含高优任务' });
  if (G.projectSuggestsDone(node, lk)) chips.push({ kind: 'suggest', text: '可标记完成' });
  G.appendNodeHints(wrap, chips);
};

G.buildGoalSummary = function buildGoalSummary(wrap, node, lk) {
  var grow = document.createElement('div');
  grow.className = 'node-status-row';
  grow.appendChild(G.makeStatusBadge(G.GOAL_STATUS, node.status || 'want'));
  if (node.dueDate) grow.appendChild(G.makeDueEl(node));
  wrap.appendChild(grow);

  if (lk.linkedProjectCount > 0) {
    var barWrap = document.createElement('div');
    barWrap.className = 'node-progress is-readonly';
    barWrap.title = '直接关联项目的进度平均值（只读）';
    var fill = document.createElement('i');
    fill.style.width = lk.goalAvgProgress + '%';
    barWrap.appendChild(fill);
    wrap.appendChild(barWrap);
    var txt = document.createElement('div');
    txt.className = 'node-progress-text';
    txt.textContent = '关联项目进度 ' + lk.goalAvgProgress + '%';
    wrap.appendChild(txt);
  }
  if (lk.supportRoutineCount > 0) wrap.appendChild(G.makeLinkMeta('支撑日常 ' + lk.supportRoutineCount + ' 个'));

  var chips = [];
  var riskText = G.riskHintText(node, lk);
  if (riskText) chips.push({ kind: 'risk', dot: true, text: riskText });
  if (G.goalSuggestsDone(node, lk)) chips.push({ kind: 'suggest', text: '可标记达成' });
  G.appendNodeHints(wrap, chips);

  if (node.motivation) wrap.appendChild(G.makeSummaryText(node.motivation, 'node-motivation'));
};

G.buildNodeSummary = function buildNodeSummary(node) {
  var wrap = document.createElement('div');
  wrap.className = 'node-summary';
  var lk = G.computeLinkage(node);
  var riskChip = G.commonRiskChip(node, lk);
  if (node.type === 'project') {
    G.buildProjectSummary(wrap, node, lk);
  } else if (node.type === 'task') {
    var trow = document.createElement('div');
    trow.className = 'node-status-row';
    var tst = node.status === 'done' ? 'done' : 'todo';
    var tbadge = G.makeStatusBadge(G.TASK_STATUS, tst);
    tbadge.classList.add('is-toggle');
    tbadge.title = '点击切换完成状态';
    G.bindCardToggle(tbadge, 'task', G.toggleTaskDone);
    trow.appendChild(tbadge);
    if (node.dueDate) trow.appendChild(G.makeDueEl(node));
    wrap.appendChild(trow);
    G.appendNodeHints(wrap, [riskChip]);
  } else if (node.type === 'routine') {
    var rrow = document.createElement('div');
    rrow.className = 'node-status-row';
    var freq = document.createElement('span');
    freq.className = 'node-freq';
    freq.textContent = '频率 · ' + G.routineFreqLabel(node);
    rrow.appendChild(freq);
    var rbadge = G.makeStatusBadge(G.ROUTINE_STATUS, node.done ? 'done' : 'todo');
    rbadge.classList.add('is-toggle');
    rbadge.title = '点击切换打卡状态';
    G.bindCardToggle(rbadge, 'routine', G.toggleRoutineDone);
    rrow.appendChild(rbadge);
    wrap.appendChild(rrow);
    if (lk.supportTargetCount > 0) wrap.appendChild(G.makeLinkMeta('支撑 ' + lk.supportTargetCount + ' 个项目/目标'));
    G.appendNodeHints(wrap, [riskChip]);
  } else if (node.type === 'goal') {
    G.buildGoalSummary(wrap, node, lk);
  } else if (node.type === 'note') {
    if (lk.neighborCount > 0) wrap.appendChild(G.makeLinkMeta('关联 ' + lk.neighborCount + ' 个'));
    if (node.content) wrap.appendChild(G.makeSummaryText(node.content, 'node-note-text'));
    G.appendNodeHints(wrap, [riskChip]);
  } else if (node.type === 'custom') {
    if (node.note) wrap.appendChild(G.makeMeta(node.note));
    wrap.appendChild(G.makeLinkMeta('关联 ' + lk.neighborCount + ' 个'));
    G.appendNodeHints(wrap, [riskChip]);
  }
  return wrap;
};

G.updateNodeCardSummary = function updateNodeCardSummary(node) {
  var el = G.nodeEls.get(node.id);
  if (!el) return;
  var old = el.querySelector('.node-summary');
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var body = el.querySelector('.node-body');
  if (body) body.appendChild(G.buildNodeSummary(node));
  G.applyNodeChrome(el, node);
};

/*
 * 联动总刷新：所有会改变联动结果的入口（连线增删、语义/状态/优先级/截止日期修改、删除撤销、加载等）统一调用
 * 只重算数据与卡片摘要/连线几何，不重建抽屉字段控件，避免打断抽屉输入
 */
G.refreshLinkageAll = function refreshLinkageAll() {
  G.recalculateAllProjects();
  G.state.nodes.forEach(function (n) {
    var el = G.nodeEls.get(n.id);
    if (el) G.updateNodeCardSummary(n);
  });
  G.refreshAllEdges();
  G.applyLinkHighlight();
  if (G.drawerNodeId && G.drawer.classList.contains('is-open')) {
    var dn = G.getNode(G.drawerNodeId);
    if (dn) {
      if (dn.type === 'project') G.syncProjectDrawerProgress(dn);
      G.syncDrawerLinkage(dn);
    }
  }
};

/* ---------- 节点 DOM ---------- */
G.createNodeEl = function createNodeEl(node) {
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
  type.textContent = G.nodeTypeLabel(node);
  body.appendChild(type);

  var title = document.createElement('div');
  title.className = 'node-title';
  title.contentEditable = 'false';
  title.spellcheck = false;
  title.textContent = node.title;
  title.addEventListener('dblclick', function (e) {
    e.preventDefault();
    e.stopPropagation();
    G.enterEdit(node.id);
  });
  body.appendChild(title);

  body.appendChild(G.buildNodeSummary(node));

  var conn = document.createElement('button');
  conn.type = 'button';
  conn.className = 'connector';
  conn.title = '按住拖到另一张卡片，建立连线';
  conn.textContent = '+';
  conn.addEventListener('mousedown', function (e) { G.startLinking(e, node.id); });
  conn.addEventListener('click', function (e) { e.stopPropagation(); });
  el.appendChild(conn);

  G.applyNodeChrome(el, node);
  G.applyNodePos(el, node);
  return el;
};

G.applyNodePos = function applyNodePos(el, node) {
  el.style.transform = 'translate(' + node.x + 'px, ' + node.y + 'px)';
};

G.renderNode = function renderNode(node) {
  var old = G.nodeEls.get(node.id);
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var el = G.createNodeEl(node);
  G.nodesLayer.appendChild(el);
  G.nodeEls.set(node.id, el);
};

G.removeNodeEl = function removeNodeEl(id) {
  var el = G.nodeEls.get(id);
  if (el && el.parentNode) el.parentNode.removeChild(el);
  G.nodeEls.delete(id);
};

G.renderAll = function renderAll() {
  G.editingId = null;
  G.nodesLayer.innerHTML = '';
  G.nodeEls.clear();
  G.state.nodes.forEach(function (node) {
    var el = G.createNodeEl(node);
    G.nodesLayer.appendChild(el);
    G.nodeEls.set(node.id, el);
  });
  G.renderEdges();
  G.applyView();
  G.syncSelection();
};

G.updateNodePos = function updateNodePos(node) {
  var el = G.nodeEls.get(node.id);
  if (el) G.applyNodePos(el, node);
  G.updateEdgesOf(node.id);
};

/* ---------- 连线 DOM ---------- */
G.renderEdges = function renderEdges() {
  G.edgeLines.innerHTML = '';
  G.edgeBtns.innerHTML = '';
  G.edgeEls.clear();
  G.state.edges.forEach(function (edge) {
    if (!G.getNode(edge.from) || !G.getNode(edge.to)) return;
    var hit = G.svgEl('path');
    hit.setAttribute('class', 'edge-hit');
    var line = G.svgEl('path');
    // 未设置语义的连线按「相关」展示与处理
    var rel = G.edgeRelationKey(edge);
    line.setAttribute('class', 'edge-line rel-' + rel);
    line.setAttribute('marker-end', 'url(#edgeArrow-' + rel + ')');
    G.edgeLines.appendChild(hit);
    G.edgeLines.appendChild(line);

    var label = document.createElement('div');
    label.className = 'edge-label rel-' + rel;
    label.dataset.id = edge.id;
    label.textContent = G.RELATIONS[rel].label;

    G.edgeBtns.appendChild(label);

    G.edgeEls.set(edge.id, { hit: hit, line: line, label: label, rel: rel });
    G.bindEdgeEvents(edge.id, hit, line);
    G.updateEdge(edge);
  });
  G.applyLinkHighlight();
};

G.bindEdgeEvents = function bindEdgeEvents(edgeId, hit, line) {
  function enter() {
    if (G.draggingId || G.panning || G.linking) return;
    G.setEdgeHover(edgeId, true);
  }
  function leave(e) {
    var rt = e.relatedTarget;
    if (rt === hit || rt === line) return;
    G.setEdgeHover(edgeId, false);
  }
  function cut(e) {
    e.stopPropagation();
    if (G.menu) { G.closeMenu(); return; }   // 关系菜单打开时先关菜单，不误切断
    G.cutEdge(edgeId);
  }
  function openRel(e) {
    e.preventDefault();
    e.stopPropagation();
    G.openEdgeMenu(e.clientX, e.clientY, edgeId);
  }
  function stop(e) { e.stopPropagation(); }

  hit.addEventListener('mouseenter', enter);
  hit.addEventListener('mouseleave', leave);
  line.addEventListener('mouseenter', enter);
  line.addEventListener('mouseleave', leave);

  // 悬停时左键点击连线任意位置直接切断；右键只开关系菜单
  hit.addEventListener('click', cut);
  line.addEventListener('click', cut);

  hit.addEventListener('mousedown', stop);
  line.addEventListener('mousedown', stop);

  hit.addEventListener('contextmenu', openRel);
  line.addEventListener('contextmenu', openRel);

  hit.addEventListener('dblclick', stop);
  line.addEventListener('dblclick', stop);
};

G.setEdgeHover = function setEdgeHover(edgeId, on) {
  var els = G.edgeEls.get(edgeId);
  if (!els) return;
  els.line.classList.toggle('is-hover', on);
  els.label.classList.toggle('is-visible', !!(on && els.rel));
};

G.clearAllEdgeHovers = function clearAllEdgeHovers() {
  G.edgeEls.forEach(function (els, id) { G.setEdgeHover(id, false); });
};

G.updateEdge = function updateEdge(edge) {
  var els = G.edgeEls.get(edge.id);
  if (!els) return;
  var g = G.edgeGeometry(edge);
  if (!g) return;
  els.hit.setAttribute('d', g.d);
  els.line.setAttribute('d', g.d);
  els.label.style.left = g.labX + 'px';
  els.label.style.top = g.labY + 'px';
};

G.updateEdgesOf = function updateEdgesOf(nodeId) {
  G.state.edges.forEach(function (edge) {
    if (edge.from === nodeId || edge.to === nodeId) G.updateEdge(edge);
  });
};

G.refreshAllEdges = function refreshAllEdges() {
  G.state.edges.forEach(function (edge) { G.updateEdge(edge); });
};

/* ---------- 视图 ---------- */
G.applyView = function applyView() {
  G.world.style.transform = 'translate(' + G.state.view.x + 'px, ' + G.state.view.y + 'px) scale(' + G.state.view.scale + ')';
  G.zoomLabel.textContent = Math.round(G.state.view.scale * 100) + '%';
};

G.syncSelection = function syncSelection() {
  var sel = G.selectedIds();
  G.nodeEls.forEach(function (el, id) {
    el.classList.toggle('is-selected', sel.indexOf(id) !== -1);
  });
  G.applyLinkHighlight();
  if (G.updateEmptyState) G.updateEmptyState();
};

/* 上下游高亮（一跳）：仅在单选时生效；多选不启用，避免与框选/批量操作冲突 */
G.applyLinkHighlight = function applyLinkHighlight() {
  var sel = G.selectedIds();
  var focusId = sel.length === 1 ? sel[0] : null;
  var on = !!focusId && !!G.getNode(focusId);
  if (G.canvas) G.canvas.classList.toggle('has-link-focus', on);
  var related = {};
  if (on) {
    related[focusId] = true;
    G.state.edges.forEach(function (e) {
      if (!e) return;
      if (e.from === focusId) related[e.to] = true;
      else if (e.to === focusId) related[e.from] = true;
    });
  }
  G.nodeEls.forEach(function (el, id) {
    el.classList.toggle('is-link-related', on && !!related[id] && id !== focusId);
    el.classList.toggle('is-link-dim', on && !related[id]);
  });
  G.edgeEls.forEach(function (els, edgeId) {
    var edge = G.getEdge(edgeId);
    if (!edge) return;
    var active = on && (edge.from === focusId || edge.to === focusId);
    var a = G.getNode(edge.from), b = G.getNode(edge.to);
    var doneRel = !!((a && G.isNodeCompleted(a)) || (b && G.isNodeCompleted(b)));
    els.line.classList.toggle('is-link-active', active);
    els.line.classList.toggle('is-link-dim', on && !active);
    els.line.classList.toggle('is-done-rel', doneRel);
  });
};
