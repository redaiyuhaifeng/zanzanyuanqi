import { G } from './shared.js'

/* ---------- 键盘：Esc 清理 / Delete 删除 ---------- */
G.isInsideNoCanvasEvent = function isInsideNoCanvasEvent(target) {
  return !!(target && target.closest && target.closest('[data-no-canvas-event="true"]'));
};
G.isTypingTarget = function isTypingTarget(target) {
  if (!target) return false;
  var tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  if (target.closest) {
    if (target.closest('input, textarea, select, [contenteditable="true"], [data-edit-field]')) return true;
  }
  return false;
};
G.isNoCanvasInputTarget = function isNoCanvasInputTarget(target) {
  return G.isInsideNoCanvasEvent(target) || G.isTypingTarget(target);
};

G.onWindowKeyDown = function onWindowKeyDown(e) {
  if (G.isTypingTarget(e.target)) return;
  if (e.key === 'Escape') {
    if (G.boxSelecting) { G.cancelBoxSelect(); return; }
    if (G.editingId) { G.exitEdit(false); return; }
    if (G.linking) { G.cancelLinking(); return; }
    if (G.menu) { G.closeMenu(); return; }
    if (G.drawerNodeId && G.isDrawerEditing()) { G.exitDrawerEditing(); return; }
    // 再次 Esc：关闭抽屉并清除选择（同时恢复上下游高亮）
    if (G.selectedIds().length || G.drawer.classList.contains('is-open')) {
      G.clearSelection();
      G.closeDrawer();
      G.save();
      return;
    }
    if (G.toast.classList.contains('is-show')) G.hideToast();
    return;
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (G.editingId) return;
    if (G.isTypingTarget(e.target) || G.isTypingTarget(document.activeElement)) return;
    if (G.isCustomFormOpen()) return;
    if (G.isDrawerEditing()) return;
    var ids = G.selectedIds().slice();
    if (!ids.length) return;
    e.preventDefault();
    G.deleteNodesByIds(ids, true);
  }
};

/* 抽屉内部键盘：Esc 在输入框中只退出输入（抽屉保持打开），否则退出编辑 / 关闭抽屉 */
G.onDrawerKeyDown = function onDrawerKeyDown(e) {
  if (e.key !== 'Escape') return;
  e.stopPropagation();
  if (G.isTypingTarget(e.target)) {
    e.preventDefault();
    try { e.target.blur(); } catch (err) {}
    // 单字段编辑在 blur 的 flush 中原地还原为只读视图；整栏编辑保持编辑态
    return;
  }
  e.preventDefault();
  if (G.isDrawerEditing()) { G.exitDrawerEditing(); return; }
  G.clearSelection();
  G.closeDrawer();
  G.save();
};

/* 高亮重要模式 */
G.syncHighlightButton = function syncHighlightButton() {
  if (!G.highlightBtn) return;
  G.highlightBtn.classList.toggle('is-on', !!G.state.highlightImportant);
  G.highlightBtn.setAttribute('aria-pressed', G.state.highlightImportant ? 'true' : 'false');
};

G.applyAllNodeStates = function applyAllNodeStates() {
  G.state.nodes.forEach(function (n) {
    var el = G.nodeEls.get(n.id);
    if (el) G.applyNodeState(el, n);
  });
};

G.toggleHighlightImportant = function toggleHighlightImportant() {
  G.state.highlightImportant = !G.state.highlightImportant;
  G.syncHighlightButton();
  G.applyAllNodeStates();
  G.save();
};
