import { G } from './shared.js'

/* ---------- 事件绑定 ---------- */
G.bindHudGuards = function bindHudGuards(el) {
  if (!el) return;
  ['mousedown', 'click', 'dblclick', 'contextmenu', 'mouseup', 'pointerdown', 'pointerup',
   'input', 'change', 'keydown', 'keyup', 'keypress', 'focusin', 'focusout', 'wheel'].forEach(function (type) {
    el.addEventListener(type, function (e) {
      // HUD 内非输入控件的全局快捷键（Delete/Backspace/Escape）仍需到达 window 处理逻辑
      if (type === 'keydown' && (e.key === 'Delete' || e.key === 'Backspace' || e.key === 'Escape') && !G.isTypingTarget(e.target)) return;
      e.stopPropagation();
      if (type === 'contextmenu') e.preventDefault();
    });
  });
};

G.bindEvents = function bindEvents() {
  G.canvas.addEventListener('mousedown', G.onCanvasMouseDown);
  G.canvas.addEventListener('click', G.onCanvasClick);
  G.canvas.addEventListener('dblclick', G.onCanvasDblClick);
  G.canvas.addEventListener('contextmenu', G.onCanvasContextMenu);
  G.canvas.addEventListener('mouseup', G.onCanvasMouseUpForProgress);
  G.canvas.addEventListener('wheel', G.onWheel, { passive: false });
  G.canvas.addEventListener('focusout', G.onTitleFocusOut);
  G.canvas.addEventListener('keydown', G.onTitleKeyDown);
  G.canvas.addEventListener('keydown', G.onCanvasInputKeyGuard);
  G.canvas.addEventListener('keyup', G.onCanvasInputKeyGuard);
  G.canvas.addEventListener('keypress', G.onCanvasInputKeyGuard);
  G.canvas.addEventListener('mouseleave', G.clearPointerState);

  G.addGlobalListener(window, 'mousemove', G.onPointerMove);
  G.addGlobalListener(window, 'mouseup', G.onPointerUp, true);
  G.addGlobalListener(window, 'blur', G.clearPointerState);
  G.addGlobalListener(window, 'keydown', G.onWindowKeyDown);
  // 一键整理菜单：点击按钮容器外部任意处关闭（捕获阶段，避免被 HUD 阻止冒泡）
  G.addGlobalListener(document, 'mousedown', function (e) {
    if (!G.menu || G.menu.kind !== 'tidy') return;
    if (e.target && e.target.closest && e.target.closest('#tidyWrap')) return;
    if (G.isInsideNoCanvasEvent(e.target)) return;
    G.closeMenu();
  }, true);

  G.bindHudGuards(G.byId('topBar'));
  G.bindHudGuards(G.byId('zoomBar'));
  G.bindHudGuards(G.drawer);
  G.drawer.addEventListener('keydown', G.onDrawerKeyDown);
  G.drawerBody.addEventListener('focusout', G.onDrawerBodyFocusOut);
  G.bindHudGuards(G.toast);
  G.MENU_PANELS.forEach(G.bindHudGuards);

  /* 多选右键菜单 */
  G.byId('multiDeleteBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!G.menu || G.menu.kind !== 'multi') return;
    var ids = G.selectedIds().slice();
    G.closeMenu();
    G.deleteNodesByIds(ids, true);
  });
  var batchBtns = G.multiMenu.querySelectorAll('[data-batch-priority]');
  for (var b = 0; b < batchBtns.length; b++) {
    (function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!G.menu || G.menu.kind !== 'multi') return;
        var value = btn.dataset.batchPriority;
        var ids = G.selectedIds().slice();
        G.closeMenu();
        G.setPriorityForNodes(ids, value === 'clear' ? null : value);
      });
    })(batchBtns[b]);
  }
  G.byId('multiCancelBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    G.closeMenu();
  });

  /* 新建类型菜单 */
  var newTypeBtns = G.newMenu.querySelectorAll('[data-new]');
  for (var i = 0; i < newTypeBtns.length; i++) {
    (function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        G.pickNewType(btn.dataset.new);
      });
    })(newTypeBtns[i]);
  }
  G.newPasteBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var m = G.menu;
    if (!m || m.kind !== 'new') return;
    G.closeMenu();
    G.pasteNode(m.world.x, m.world.y);
  });
  G.customAddBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (!G.menu || G.menu.kind !== 'new') return;
    if (G.state.customTypes.length >= G.MAX_CUSTOM_TYPES) {
      G.showToast('最多保存 8 种自定义类型，请先删除不用的类型', null, null);
      return;
    }
    G.openCustomForm('create', -1);
  });

  /* 节点右键菜单 */
  G.byId('ctxCopyBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!G.menu || G.menu.kind !== 'node') return;
    G.copyNode(G.menu.nodeId);
    G.closeMenu();
  });
  G.ctxPasteBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (!G.menu || G.menu.kind !== 'node') return;
    var m = G.menu;
    G.closeMenu();
    G.pasteNode(m.world.x, m.world.y);
  });
  G.byId('ctxDeleteBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!G.menu || G.menu.kind !== 'node') return;
    var id = G.menu.nodeId;
    G.closeMenu();
    G.deleteNodeById(id, true);
  });
  G.byId('ctxCancelBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    G.closeMenu();
  });

  /* 连线关系菜单 */
  var relBtns = G.edgeMenu.querySelectorAll('[data-rel]');
  for (var r = 0; r < relBtns.length; r++) {
    (function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!G.menu || G.menu.kind !== 'edge') return;
        var id = G.menu.edgeId;
        G.setEdgeRelation(id, btn.dataset.rel);
        G.closeMenu();
      });
    })(relBtns[r]);
  }
  G.byId('edgeClearBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!G.menu || G.menu.kind !== 'edge') return;
    var id = G.menu.edgeId;
    G.setEdgeRelation(id, null);
    G.closeMenu();
  });

  /* 一键整理菜单 */
  var tidyBtns = G.tidyMenu.querySelectorAll('[data-tidy]');
  for (var t = 0; t < tidyBtns.length; t++) {
    (function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var m = G.menu;
        G.closeMenu();
        if (!m || m.kind !== 'tidy') return;
        G.tidy(btn.dataset.tidy);
      });
    })(tidyBtns[t]);
  }

  /* 自定义类型右键菜单 */
  G.byId('ctypeRenameBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!G.menu || G.menu.kind !== 'ctype') return;
    G.openCustomForm('edit', G.menu.index);
  });
  G.byId('ctypeDeleteBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!G.menu || G.menu.kind !== 'ctype') return;
    var idx = G.menu.index;
    G.closeMenu();
    if (G.state.customTypes[idx]) {
      G.state.customTypes.splice(idx, 1);
      G.save();
    }
  });
  G.byId('ctypeCancelBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    G.closeMenu();
  });

  /* 自定义类型表单 */
  G.customCancelBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    G.closeMenu();
  });
  G.customConfirmBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    G.submitCustomForm();
  });
  G.customNameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      G.submitCustomForm();
    } else if (e.key === 'Escape') {
      // 输入框内 Esc 不关闭弹窗、不清空内容
      e.preventDefault();
      e.stopPropagation();
    } else {
      e.stopPropagation();
    }
  });
  G.customNameInput.addEventListener('keyup', function (e) { e.stopPropagation(); });
  G.customNameInput.addEventListener('keypress', function (e) { e.stopPropagation(); });

  /* 重置画布二次确认 */
  G.byId('confirmCancelBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    G.closeMenu();
  });
  G.byId('confirmResetBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    G.resetCanvas();
  });

  /* 顶部工具条 */
  G.byId('tidyBtn').addEventListener('click', function (e) { e.stopPropagation(); G.toggleTidyMenu(); });
  G.highlightBtn.addEventListener('click', function (e) { e.stopPropagation(); G.toggleHighlightImportant(); });
  G.byId('clearEdgesBtn').addEventListener('click', function (e) { e.stopPropagation(); G.clearEdges(); });
  G.byId('resetViewBtn').addEventListener('click', function (e) { e.stopPropagation(); G.resetViewport(); });
  G.byId('resetCanvasBtn').addEventListener('click', function (e) { e.stopPropagation(); G.openResetConfirm(); });
  G.byId('helpBtn').addEventListener('click', function (e) { e.stopPropagation(); G.toggleHelp(); });

  /* 缩放条 */
  G.byId('zoomOutBtn').addEventListener('click', function () { G.zoomByButton(-1); });
  G.byId('zoomInBtn').addEventListener('click', function () { G.zoomByButton(1); });
  G.byId('zoomResetBtn').addEventListener('click', function () { G.resetViewport(); });

  /* 抽屉按钮 */
  G.drawerCloseBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    G.closeDrawer();
  });
  G.drawerEditBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (!G.drawerNodeId) return;
    G.setDrawerEditAll(!G.drawerEditAll);
  });

  /* toast 撤销 */
  G.toastUndoBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var fn = G.toastUndoHandler;
    G.hideToast();
    if (fn) fn();
  });
};
