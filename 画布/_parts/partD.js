
/* ---------- 左侧属性抽屉 ---------- */
function openDrawer(nodeId) {
  var node = getNode(nodeId);
  if (!node) { closeDrawer(); return; }
  if (drawerNodeId !== nodeId) {
    drawerEditAll = false;
    drawerFieldEdit = {};
  }
  drawerNodeId = nodeId;
  renderDrawer();
  drawer.classList.add('is-open');
  app.classList.add('drawer-open');
}

function closeDrawer() {
  if (!drawerNodeId && !drawer.classList.contains('is-open')) return;
  drawerNodeId = null;
  drawerEditAll = false;
  drawerFieldEdit = {};
  drawer.classList.remove('is-open');
  app.classList.remove('drawer-open');
  drawerBody.innerHTML = '';
}

function getDrawerFields(node) {
  var t = node.type;
  var titleField = {
    key: 'title', label: '标题', kind: 'text',
    get: function (n) { return n.title; },
    set: function (n, v) {
      v = String(v).replace(/\s+/g, ' ').trim();
      if (!v) return false;
      n.title = v;
    }
  };
  var noteField = {
    key: 'note', label: '备注', kind: 'textarea', placeholder: '写点什么…',
    get: function (n) { return n.note || ''; },
    set: function (n, v) { n.note = String(v); }
  };
  if (t === 'project') {
    return [
      titleField,
      {
        key: 'status', label: '状态', kind: 'select', options: PROJECT_STATUS,
        get: function (n) { return n.status || 'todo'; },
        set: function (n, v) { if (!optValue(PROJECT_STATUS, v)) return false; n.status = v; }
      },
      {
        key: 'progress', label: '进度（0-100%）', kind: 'number',
        get: function (n) { return clampProgress(n.progress); },
        set: function (n, v) { if (typeof v !== 'number' || !isFinite(v)) return false; n.progress = clampProgress(v); },
        format: function (v) { return v + '%'; }
      },
      {
        key: 'dueDate', label: '截止日期', kind: 'date', empty: '未设置',
        get: function (n) { return n.dueDate || ''; },
        set: function (n, v) { n.dueDate = String(v || ''); }
      },
      {
        key: 'note', label: '备注 / 下一步', kind: 'textarea', placeholder: '下一步要做什么…',
        get: function (n) { return n.note || ''; },
        set: function (n, v) { n.note = String(v); }
      }
    ];
  }
  if (t === 'routine') {
    return [
      titleField,
      {
        key: 'freq', label: '频率', kind: 'freq',
        get: function (n) { return n.freqMode || 'daily'; },
        format: function (v, n) { return routineFreqLabel(n); }
      },
      noteField
    ];
  }
  if (t === 'wish') {
    return [
      titleField,
      {
        key: 'status', label: '状态', kind: 'select', options: WISH_STATUS,
        get: function (n) { return n.status || 'want'; },
        set: function (n, v) { if (!optValue(WISH_STATUS, v)) return false; n.status = v; }
      },
      {
        key: 'motivation', label: '一句话动机', kind: 'text', placeholder: '为什么想做这件事？',
        get: function (n) { return n.motivation || ''; },
        set: function (n, v) { n.motivation = String(v).replace(/\s+/g, ' ').trim(); }
      },
      {
        key: 'timeRange', label: '时间范围（可选）', kind: 'text', placeholder: '如：今年夏天',
        get: function (n) { return n.timeRange || ''; },
        set: function (n, v) { n.timeRange = String(v).replace(/\s+/g, ' ').trim(); }
      }
    ];
  }
  if (t === 'note') {
    return [
      titleField,
      {
        key: 'text', label: '内容', kind: 'textarea', placeholder: '记下来…',
        get: function (n) { return n.text || ''; },
        set: function (n, v) { n.text = String(v); }
      },
      {
        key: 'color', label: '底色', kind: 'color', options: NOTE_COLORS,
        get: function (n) { return n.color || NOTE_COLORS[0].value; },
        set: function (n, v) { if (!isHexColor(v)) return false; n.color = v; }
      }
    ];
  }
  return [
    titleField,
    {
      key: 'note', label: '备注', kind: 'textarea', placeholder: '写点什么…',
      get: function (n) { return n.note || ''; },
      set: function (n, v) { n.note = String(v); }
    }
  ];
}

function renderDrawer() {
  var node = getNode(drawerNodeId);
  if (!node) { closeDrawer(); return; }
  drawerDot.style.background = nodeTypeColor(node);
  drawerTypeLabel.textContent = nodeTypeLabel(node);
  drawerEditBtn.textContent = drawerEditAll ? '完成' : '编辑';
  drawerEditBtn.classList.toggle('active', drawerEditAll);
  drawerHint.textContent = isDrawerEditing() ? '修改会立即保存 · Esc 退出编辑' : '点击字段即可修改，改动会立即保存';
  drawerBody.innerHTML = '';
  var fields = getDrawerFields(node);
  fields.forEach(function (f) {
    var editing = drawerEditAll || !!drawerFieldEdit[f.key];
    var row = document.createElement('div');
    row.className = 'dfield' + (editing ? ' is-editing' : '');
    row.dataset.field = f.key;
    var label = document.createElement('div');
    label.className = 'dfield-label';
    label.textContent = f.label;
    row.appendChild(label);
    if (editing) {
      row.appendChild(buildFieldControl(f, node));
    } else {
      var view = document.createElement('div');
      view.className = 'dfield-view';
      renderFieldView(view, f, node);
      view.title = '点击编辑';
      view.addEventListener('click', function (e) {
        e.stopPropagation();
        drawerFieldEdit[f.key] = true;
        renderDrawer();
        focusFieldControl(f.key);
      });
      row.appendChild(view);
    }
    drawerBody.appendChild(row);
  });
}

function renderFieldView(viewEl, f, node) {
  var val = f.get(node);
  if (f.kind === 'color') {
    var dot = document.createElement('span');
    dot.className = 'node-color-chip';
    dot.style.background = val;
    viewEl.appendChild(dot);
    var name = val;
    for (var i = 0; i < f.options.length; i++) if (f.options[i].value === val) name = f.options[i].name;
    viewEl.appendChild(document.createTextNode(name));
    return;
  }
  if (val === null || val === undefined || val === '') {
    viewEl.textContent = f.empty || '未填写';
    viewEl.classList.add('is-empty');
    return;
  }
  viewEl.textContent = f.format ? f.format(val, node) : String(val);
}

function buildFieldControl(f, node) {
  var val = f.get(node);
  if (f.kind === 'text' || f.kind === 'number' || f.kind === 'date') {
    var input = document.createElement('input');
    input.className = 'dinput';
    input.type = f.kind === 'date' ? 'date' : (f.kind === 'number' ? 'number' : 'text');
    if (f.kind === 'number') { input.min = '0'; input.max = '100'; input.step = '1'; }
    if (f.placeholder) input.placeholder = f.placeholder;
    input.value = (val === null || val === undefined) ? '' : String(val);
    input.addEventListener('input', function () {
      if (f.kind === 'number') {
        if (input.value === '') return;
        var num = parseFloat(input.value);
        if (!isFinite(num)) return;
        applyFieldChange(node, f, num);
      } else {
        applyFieldChange(node, f, input.value);
      }
    });
    return input;
  }
  if (f.kind === 'textarea') {
    var ta = document.createElement('textarea');
    ta.className = 'dinput dtextarea';
    ta.rows = 3;
    if (f.placeholder) ta.placeholder = f.placeholder;
    ta.value = (val === null || val === undefined) ? '' : String(val);
    ta.addEventListener('input', function () { applyFieldChange(node, f, ta.value); });
    return ta;
  }
  if (f.kind === 'select') {
    var sel = document.createElement('select');
    sel.className = 'dinput dselect';
    f.options.forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      sel.appendChild(o);
    });
    sel.value = val;
    sel.addEventListener('change', function () { applyFieldChange(node, f, sel.value); });
    return sel;
  }
  if (f.kind === 'color') {
    var wrap = document.createElement('div');
    wrap.className = 'dcolor-swatches';
    f.options.forEach(function (opt) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dcolor' + (val === opt.value ? ' is-active' : '');
      b.style.background = opt.value;
      b.title = opt.name;
      b.dataset.color = opt.value;
      b.addEventListener('click', function () {
        applyFieldChange(node, f, opt.value);
        var sibs = wrap.querySelectorAll('.dcolor');
        for (var i = 0; i < sibs.length; i++) sibs[i].classList.toggle('is-active', sibs[i] === b);
      });
      wrap.appendChild(b);
    });
    return wrap;
  }
  if (f.kind === 'freq') {
    var fwrap = document.createElement('div');
    fwrap.className = 'dfreq-wrap';
    var modeSel = document.createElement('select');
    modeSel.className = 'dinput';
    [['daily', '每天'], ['weekly', '每周 N 次'], ['custom', '自定义']].forEach(function (pair) {
      var o = document.createElement('option');
      o.value = pair[0];
      o.textContent = pair[1];
      modeSel.appendChild(o);
    });
    modeSel.value = node.freqMode || 'daily';
    modeSel.addEventListener('change', function () {
      node.freqMode = modeSel.value;
      save();
      updateNodeCardSummary(node);
      renderDrawer();
      focusFieldControl('freq');
    });
    fwrap.appendChild(modeSel);
    if ((node.freqMode || 'daily') === 'weekly') {
      var cnt = document.createElement('input');
      cnt.type = 'number';
      cnt.min = '1';
      cnt.max = '99';
      cnt.step = '1';
      cnt.className = 'dinput';
      cnt.value = String(node.freqCount || 3);
      cnt.addEventListener('input', function () {
        var v = parseInt(cnt.value, 10);
        if (!isFinite(v) || v < 1) return;
        node.freqCount = Math.min(99, v);
        save();
        updateNodeCardSummary(node);
      });
      fwrap.appendChild(cnt);
      var suf = document.createElement('span');
      suf.className = 'dfreq-suffix';
      suf.textContent = '次 / 周';
      fwrap.appendChild(suf);
    } else if (node.freqMode === 'custom') {
      var ctxt = document.createElement('input');
      ctxt.type = 'text';
      ctxt.className = 'dinput';
      ctxt.placeholder = '例如：每两周一次';
      ctxt.value = node.freqCustom || '';
      ctxt.addEventListener('input', function () {
        node.freqCustom = ctxt.value;
        save();
        updateNodeCardSummary(node);
      });
      fwrap.appendChild(ctxt);
    }
    return fwrap;
  }
  return document.createTextNode('');
}

function applyFieldChange(node, f, value) {
  var ok = f.set(node, value);
  if (ok === false) return;
  if (f.key === 'title') {
    var nel = nodeEls.get(node.id);
    var t = nel && nel.querySelector('.node-title');
    if (t && t.textContent !== node.title) t.textContent = node.title;
  }
  save();
  updateNodeCardSummary(node);
  updateEdgesOf(node.id);
}

function focusFieldControl(key) {
  var row = drawerBody.querySelector('[data-field="' + key + '"]');
  if (!row) return;
  var c = row.querySelector('input, textarea, select');
  if (c) { try { c.focus(); } catch (e) {} }
}

function refreshDrawerTitle(node) {
  if (drawerNodeId !== node.id) return;
  if (drawerEditAll || drawerFieldEdit.title) {
    var inp = drawerBody.querySelector('[data-field="title"] input');
    if (inp && document.activeElement !== inp) inp.value = node.title;
    return;
  }
  var view = drawerBody.querySelector('[data-field="title"] .dfield-view');
  if (view) {
    view.textContent = node.title;
    view.classList.remove('is-empty');
  }
}

/* ---------- 卡片标题编辑 ---------- */
function enterEdit(nodeId) {
  if (menu) closeMenu();
  var node = getNode(nodeId);
  var el = nodeEls.get(nodeId);
  if (!node || !el) return;
  if (editingId && editingId !== nodeId) exitEdit(true);
  editingId = nodeId;
  var titleEl = el.querySelector('.node-title');
  if (!titleEl) return;
  titleEl.contentEditable = 'true';
  titleEl.classList.add('is-editing');
  state.ui.selectedId = nodeId;
  syncSelection();
  try {
    titleEl.focus();
    var range = document.createRange();
    range.selectNodeContents(titleEl);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  } catch (err) {}
}

function exitEdit(commit) {
  if (!editingId) return;
  var id = editingId;
  editingId = null;
  var node = getNode(id);
  var el = nodeEls.get(id);
  if (!el) return;
  var titleEl = el.querySelector('.node-title');
  if (!titleEl) return;
  var oldTitle = node ? node.title : titleEl.textContent;
  var nextTitle = String(titleEl.textContent || '').replace(/\s+/g, ' ').trim();
  titleEl.contentEditable = 'false';
  titleEl.classList.remove('is-editing');
  if (commit && node && nextTitle && nextTitle !== node.title) {
    node.title = nextTitle;
    titleEl.textContent = nextTitle;
    updateEdgesOf(id);
    save();
  } else {
    titleEl.textContent = oldTitle;
  }
  if (node) refreshDrawerTitle(node);
}

function onTitleFocusOut(e) {
  var titleEl = e.target.closest ? e.target.closest('.node-title') : null;
  if (!titleEl) return;
  var nodeEl = titleEl.closest('.node');
  if (!nodeEl) return;
  if (editingId === nodeEl.dataset.id) exitEdit(true);
}

function onTitleKeyDown(e) {
  var titleEl = e.target.closest ? e.target.closest('.node-title') : null;
  if (!titleEl) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    e.stopPropagation();
    exitEdit(true);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    exitEdit(false);
  }
}

/* ---------- 卡片进度条点击 ---------- */
function onCanvasMouseUpForProgress(e) {
  var bar = e.target.closest ? e.target.closest('.node-progress') : null;
  if (!bar) return;
  var nodeEl = bar.closest('.node');
  var node = nodeEl && getNode(nodeEl.dataset.id);
  if (!node || node.type !== 'project') return;
  var next = clampProgress(node.progress) + 25;
  node.progress = next > 100 ? 0 : next;
  updateNodeCardSummary(node);
  updateEdgesOf(node.id);
  if (drawerNodeId === node.id && !isDrawerEditing()) renderDrawer();
  save();
}

/* ---------- 键盘：Esc 清理 / Delete 删除 ---------- */
function isTypingTarget(target) {
  if (!target) return false;
  var tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  if (target.closest && target.closest('[contenteditable="true"]')) return true;
  return false;
}

function onWindowKeyDown(e) {
  if (e.key === 'Escape') {
    if (editingId) { exitEdit(false); return; }
    if (linking) { cancelLinking(); return; }
    if (menu) { closeMenu(); return; }
    if (drawerNodeId) {
      if (isDrawerEditing()) {
        drawerEditAll = false;
        drawerFieldEdit = {};
        renderDrawer();
        return;
      }
      closeDrawer();
      return;
    }
    if (toast.classList.contains('is-show')) hideToast();
    return;
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (editingId) return;
    if (isTypingTarget(e.target) || isTypingTarget(document.activeElement)) return;
    if (!state.ui.selectedId) return;
    e.preventDefault();
    deleteNodeById(state.ui.selectedId, true);
  }
}

/* ---------- 事件绑定 ---------- */
function bindHudGuards(el) {
  if (!el) return;
  ['mousedown', 'click', 'dblclick', 'contextmenu'].forEach(function (type) {
    el.addEventListener(type, function (e) {
      e.stopPropagation();
      if (type === 'contextmenu') e.preventDefault();
    });
  });
}

function bindEvents() {
  canvas.addEventListener('mousedown', onCanvasMouseDown);
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('dblclick', onCanvasDblClick);
  canvas.addEventListener('contextmenu', onCanvasContextMenu);
  canvas.addEventListener('mouseup', onCanvasMouseUpForProgress);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('focusout', onTitleFocusOut);
  canvas.addEventListener('keydown', onTitleKeyDown);
  canvas.addEventListener('mouseleave', clearPointerState);

  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);
  window.addEventListener('blur', clearPointerState);
  window.addEventListener('keydown', onWindowKeyDown);

  bindHudGuards($('topBar'));
  bindHudGuards($('zoomBar'));
  bindHudGuards(drawer);
  bindHudGuards(toast);
  MENU_PANELS.forEach(bindHudGuards);

  /* 新建类型菜单 */
  var newTypeBtns = newMenu.querySelectorAll('[data-new]');
  for (var i = 0; i < newTypeBtns.length; i++) {
    (function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        pickNewType(btn.dataset.new);
      });
    })(newTypeBtns[i]);
  }
  newPasteBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var m = menu;
    if (!m || m.kind !== 'new') return;
    closeMenu();
    pasteNode(m.world.x, m.world.y);
  });
  customAddBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (!menu || menu.kind !== 'new') return;
    if (state.customTypes.length >= MAX_CUSTOM_TYPES) {
      showToast('最多保存 8 种自定义类型，请先删除不用的类型', null, null);
      return;
    }
    openCustomForm('create', -1);
  });

  /* 节点右键菜单 */
  $('ctxCopyBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!menu || menu.kind !== 'node') return;
    copyNode(menu.nodeId);
    closeMenu();
  });
  ctxPasteBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (!menu || menu.kind !== 'node') return;
    var m = menu;
    closeMenu();
    pasteNode(m.world.x, m.world.y);
  });
  $('ctxDeleteBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!menu || menu.kind !== 'node') return;
    var id = menu.nodeId;
    closeMenu();
    deleteNodeById(id, true);
  });
  $('ctxCancelBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    closeMenu();
  });

  /* 连线关系菜单 */
  var relBtns = edgeMenu.querySelectorAll('[data-rel]');
  for (var r = 0; r < relBtns.length; r++) {
    (function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!menu || menu.kind !== 'edge') return;
        var id = menu.edgeId;
        setEdgeRelation(id, btn.dataset.rel);
        closeMenu();
      });
    })(relBtns[r]);
  }
  $('edgeClearBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!menu || menu.kind !== 'edge') return;
    var id = menu.edgeId;
    setEdgeRelation(id, null);
    closeMenu();
  });

  /* 一键整理菜单 */
  var tidyBtns = tidyMenu.querySelectorAll('[data-tidy]');
  for (var t = 0; t < tidyBtns.length; t++) {
    (function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var m = menu;
        closeMenu();
        if (!m || m.kind !== 'tidy') return;
        tidy(btn.dataset.tidy);
      });
    })(tidyBtns[t]);
  }

  /* 自定义类型右键菜单 */
  $('ctypeRenameBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!menu || menu.kind !== 'ctype') return;
    openCustomForm('edit', menu.index);
  });
  $('ctypeDeleteBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!menu || menu.kind !== 'ctype') return;
    var idx = menu.index;
    closeMenu();
    if (state.customTypes[idx]) {
      state.customTypes.splice(idx, 1);
      save();
    }
  });
  $('ctypeCancelBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    closeMenu();
  });

  /* 自定义类型表单 */
  customCancelBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    closeMenu();
  });
  customConfirmBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    submitCustomForm();
  });
  customNameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      submitCustomForm();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeMenu();
    }
  });

  /* 重置画布二次确认 */
  $('confirmCancelBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    closeMenu();
  });
  $('confirmResetBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    resetCanvas();
  });

  /* 顶部工具条 */
  $('tidyBtn').addEventListener('click', function (e) { e.stopPropagation(); toggleTidyMenu(); });
  $('clearEdgesBtn').addEventListener('click', function (e) { e.stopPropagation(); clearEdges(); });
  $('resetViewBtn').addEventListener('click', function (e) { e.stopPropagation(); resetViewport(); });
  $('resetCanvasBtn').addEventListener('click', function (e) { e.stopPropagation(); openResetConfirm(); });
  $('helpBtn').addEventListener('click', function (e) { e.stopPropagation(); toggleHelp(); });

  /* 缩放条 */
  $('zoomOutBtn').addEventListener('click', function () { zoomByButton(-1); });
  $('zoomInBtn').addEventListener('click', function () { zoomByButton(1); });
  $('zoomResetBtn').addEventListener('click', function () { resetViewport(); });

  /* 抽屉按钮 */
  drawerCloseBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    closeDrawer();
  });
  drawerEditBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (!drawerNodeId) return;
    drawerEditAll = !drawerEditAll;
    drawerFieldEdit = {};
    renderDrawer();
  });

  /* toast 撤销 */
  toastUndoBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var fn = toastUndoHandler;
    hideToast();
    if (fn) fn();
  });
}

// ==================== ⑥ 初始化 ====================
function createSampleNodes() {
  var base = 1700000000000;
  return [
    { id: 'n_project', type: 'project', title: '周末大扫除', meta: '预计 3 小时', progress: 40, status: 'doing', dueDate: '', note: '预计 3 小时', x: 80, y: 80, createdAt: base + 1000 },
    { id: 'n_routine', type: 'routine', title: '晨间拉伸', meta: '每天 7:00 · 15 分钟', progress: null, freqMode: 'custom', freqCount: 3, freqCustom: '每天 7:00 · 15 分钟', note: '', x: 400, y: 120, createdAt: base + 2000 },
    { id: 'n_wish', type: 'wish', title: '去看一次海', meta: '今年夏天', progress: null, status: 'want', motivation: '', timeRange: '今年夏天', x: 720, y: 80, createdAt: base + 3000 },
    { id: 'n_note', type: 'note', title: '想到就记下来', meta: '出门别忘了带伞', progress: null, text: '出门别忘了带伞', color: '#fff9e8', x: 400, y: 340, createdAt: base + 4000 }
  ];
}

function cacheDom() {
  app = $('app');
  canvas = $('canvas');
  world = $('world');
  nodesLayer = $('nodes');
  edgeLines = $('edgeLines');
  edgeBtns = $('edgeBtns');
  tempLine = $('tempLine');
  tempDot = $('tempDot');
  newMenu = $('newMenu');
  nodeMenu = $('nodeMenu');
  edgeMenu = $('edgeMenu');
  tidyMenu = $('tidyMenu');
  ctypeMenu = $('ctypeMenu');
  customForm = $('customForm');
  helpPanel = $('helpPanel');
  confirmMenu = $('confirmMenu');
  drawer = $('drawer');
  drawerDot = $('drawerDot');
  drawerTypeLabel = $('drawerTypeLabel');
  drawerHint = $('drawerHint');
  drawerBody = $('drawerBody');
  drawerEditBtn = $('drawerEditBtn');
  drawerCloseBtn = $('drawerCloseBtn');
  customTypeList = $('customTypeList');
  customAddBtn = $('customAddBtn');
  newPasteBtn = $('newPasteBtn');
  customNameInput = $('customNameInput');
  customColorList = $('customColorList');
  customIconList = $('customIconList');
  customFormTitle = $('customFormTitle');
  customFormError = $('customFormError');
  customConfirmBtn = $('customConfirmBtn');
  customCancelBtn = $('customCancelBtn');
  toast = $('toast');
  toastText = $('toastText');
  toastUndoBtn = $('toastUndoBtn');
  zoomLabel = $('zoomLabel');
  ctxPasteBtn = $('ctxPasteBtn');
  MENU_PANELS = [newMenu, nodeMenu, edgeMenu, tidyMenu, ctypeMenu, customForm, helpPanel, confirmMenu];
}

function init() {
  cacheDom();
  var loaded = load();
  if (!loaded) {
    state.nodes = createSampleNodes();
    state.edges = [];
    state.customTypes = [];
    state.view = { x: 0, y: 0, scale: 1 };
    state.ui = { selectedId: null };
    save();
  }
  bindEvents();
  renderAll();
}

init();
</script>
</body>
</html>
