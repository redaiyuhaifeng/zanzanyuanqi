import { G } from './shared.js'

/* ---------- 左侧属性抽屉 ---------- */
G.openDrawer = function openDrawer(nodeId) {
  var node = G.getNode(nodeId);
  if (!node) { G.closeDrawer(); return; }
  // 同一节点编辑中重复点击：不重建内容，避免打断输入
  if (G.drawerNodeId === nodeId && G.drawer.classList.contains('is-open') && G.isDrawerEditing()) return;
  if (G.drawerCloseTimer) { clearTimeout(G.drawerCloseTimer); G.drawerCloseTimer = 0; }
  var wasOpen = !!(G.drawerNodeId && G.drawer.classList.contains('is-open'));
  var prevType = G.drawer.dataset.type || '';
  var wasEditing = G.isDrawerEditing();
  if (G.drawerNodeId !== nodeId) {
    G.drawerEditAll = false;
    G.drawerFieldEdit = {};
  }
  G.drawerNodeId = nodeId;
  if (wasOpen && prevType === node.type && !wasEditing && !G.isDrawerEditing() && G.drawerBody.children.length) {
    // 切换同类型节点：保持打开，只原地刷新标题区与字段值
    G.updateDrawerHeader(node);
    G.syncDrawerFieldViews(node);
    G.syncDrawerLinkage(node);
  } else {
    G.renderDrawer();
  }
  G.drawer.dataset.type = node.type;
  G.drawer.classList.add('is-open');
  G.app.classList.add('drawer-open');
};

G.closeDrawer = function closeDrawer() {
  if (!G.drawerNodeId && !G.drawer.classList.contains('is-open')) return;
  G.drawerNodeId = null;
  G.drawerEditAll = false;
  G.drawerFieldEdit = {};
  G.drawer.classList.remove('is-open');
  G.app.classList.remove('drawer-open');
  // 内容等滑出动画结束后再清空，避免关闭过程中闪白
  if (G.drawerCloseTimer) clearTimeout(G.drawerCloseTimer);
  G.drawerCloseTimer = setTimeout(function () {
    G.drawerCloseTimer = 0;
    if (G.drawer.classList.contains('is-open')) return;
    G.drawerBody.innerHTML = '';
    G.drawer.dataset.type = '';
  }, G.DRAWER_CLOSE_MS);
};

/* 多选抽屉：显示「已选中 N 个节点」，不显示单节点属性 */
G.openMultiDrawer = function openMultiDrawer() {
  var ids = G.selectedIds();
  if (ids.length < 2) {
    if (ids.length === 1) G.openDrawer(ids[0]);
    else G.closeDrawer();
    return;
  }
  if (G.drawerCloseTimer) { clearTimeout(G.drawerCloseTimer); G.drawerCloseTimer = 0; }
  if (G.drawerNodeId === null && G.drawer.dataset.type === 'multi' && G.drawer.classList.contains('is-open') && G.drawerBody.querySelector('.multi-drawer-info')) {
    G.updateMultiDrawer();
    return;
  }
  G.drawerNodeId = null;
  G.drawerEditAll = false;
  G.drawerFieldEdit = {};
  G.drawer.dataset.type = 'multi';
  G.drawerDot.style.background = 'var(--blue)';
  G.drawerTypeLabel.textContent = '多选';
  G.drawerEditBtn.style.display = 'none';
  G.drawerEditBtn.classList.remove('active');
  G.drawerEditBtn.textContent = '编辑';
  G.drawerHint.textContent = '拖动任一选中节点可整组移动';
  G.drawerBody.innerHTML = '';
  var info = document.createElement('div');
  info.className = 'multi-drawer-info';
  var count = document.createElement('div');
  count.className = 'multi-drawer-count';
  count.textContent = '已选中 ' + ids.length + ' 个节点';
  var sub = document.createElement('div');
  sub.className = 'multi-drawer-sub';
  sub.textContent = '按住 Shift 单击可追加或取消选择；拖动任一选中节点可整组移动；按 Delete 批量删除；右键可批量设置重要程度。';
  info.appendChild(count);
  info.appendChild(sub);
  G.drawerBody.appendChild(info);
  G.drawer.classList.add('is-open');
  G.app.classList.add('drawer-open');
};

G.updateMultiDrawer = function updateMultiDrawer() {
  if (G.drawer.dataset.type !== 'multi' || !G.drawer.classList.contains('is-open')) return;
  var n = G.selectedIds().length;
  if (n < 2) {
    if (n === 1) G.openDrawer(G.selectedIds()[0]);
    else G.closeDrawer();
    return;
  }
  var count = G.drawerBody.querySelector('.multi-drawer-count');
  if (count) count.textContent = '已选中 ' + n + ' 个节点';
};

G.projectProgressFieldFor = function projectProgressFieldFor(node) {
  if (G.projectProgressMode(node) === 'auto') {
    return {
      key: 'progress', label: '进度（自动）', kind: 'readonly', readOnly: true,
      get: function (n) { return G.computeProjectProgress(n).text; },
      format: function (v) { return v; },
      set: function () { return false; }
    };
  }
  return {
    key: 'progress', label: '进度（0-100%）', kind: 'number',
    get: function (n) { return G.clampProgress(n.progress); },
    set: function (n, v) {
      if (G.projectProgressMode(n) !== 'manual') return false;
      if (typeof v !== 'number' || !isFinite(v)) return false;
      n.progress = G.clampProgress(v);
    },
    format: function (v) { return v + '%'; }
  };
};

G.getDrawerFields = function getDrawerFields(node) {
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
  var priorityField = {
    key: 'priority', label: '重要程度', kind: 'select', options: G.PRIORITY_OPTIONS, empty: '未设置',
    get: function (n) { return G.validPriority(n.priority) ? n.priority : ''; },
    set: function (n, v) {
      if (v === '' || v === null || v === undefined || v === 'clear' || v === 'none') { n.priority = null; return; }
      if (!G.validPriority(v)) return false;
      n.priority = v;
    },
    format: function (v) { return G.optLabel(G.PRIORITY_OPTIONS, v); }
  };
  if (t === 'project') {
    return [
      titleField,
      priorityField,
      {
        key: 'status', label: '状态', kind: 'select', options: G.PROJECT_STATUS,
        get: function (n) { return n.status || 'todo'; },
        set: function (n, v) { if (!G.optValue(G.PROJECT_STATUS, v)) return false; n.status = v; },
        format: function (v) { return G.optLabel(G.PROJECT_STATUS, v); }
      },
      {
        key: 'progressMode', label: '进度模式', kind: 'select', options: G.PROJECT_PROGRESS_MODES,
        get: function (n) { return G.projectProgressMode(n); },
        set: function (n, v) {
          if (!G.validProgressMode(v)) return false;
          var cur = G.projectProgressMode(n);
          if (cur === v) { n.progressMode = v; return; }
          if (v === 'manual') {
            // 切换为手动时保留当前自动计算值作为初始手动值
            var info = G.computeProjectProgress(n);
            n.progress = info.hasTasks ? info.progress : G.clampProgress(n.progress);
            n.progressMode = 'manual';
          } else {
            n.progressMode = 'auto';
            G.recalculateProjectNode(n);
          }
        },
        format: function (v) { return G.optLabel(G.PROJECT_PROGRESS_MODES, v); }
      },
      G.projectProgressFieldFor(node),
      {
        key: 'dueDate', label: '截止日期（可选）', kind: 'date', empty: '未设置',
        get: function (n) { return n.dueDate || ''; },
        set: function (n, v) { n.dueDate = String(v || ''); }
      },
      {
        key: 'nextStep', label: '下一步（可选）', kind: 'text', placeholder: '下一步要做什么…',
        get: function (n) { return n.nextStep || ''; },
        set: function (n, v) { n.nextStep = String(v).replace(/\s+/g, ' ').trim(); }
      },
      {
        key: 'note', label: '备注（可选）', kind: 'textarea', placeholder: '补充说明…',
        get: function (n) { return n.note || ''; },
        set: function (n, v) { n.note = String(v); }
      }
    ];
  }
  if (t === 'task') {
    return [
      titleField,
      priorityField,
      {
        key: 'status', label: '状态', kind: 'select', options: G.TASK_STATUS,
        get: function (n) { return n.status === 'done' ? 'done' : 'todo'; },
        set: function (n, v) { if (!G.optValue(G.TASK_STATUS, v)) return false; n.status = v; },
        format: function (v) { return G.optLabel(G.TASK_STATUS, v); }
      },
      {
        key: 'dueDate', label: '截止日期（可选）', kind: 'date', empty: '未设置',
        get: function (n) { return n.dueDate || ''; },
        set: function (n, v) { n.dueDate = String(v || ''); }
      },
      noteField
    ];
  }
  if (t === 'routine') {
    return [
      titleField,
      priorityField,
      {
        key: 'freq', label: '频率', kind: 'freq',
        get: function (n) { return n.freqMode || 'daily'; },
        format: function (v, n) { return G.routineFreqLabel(n); }
      },
      {
        key: 'done', label: '打卡状态', kind: 'select', options: G.ROUTINE_STATUS,
        get: function (n) { return n.done ? 'done' : 'todo'; },
        set: function (n, v) { if (!G.optValue(G.ROUTINE_STATUS, v)) return false; n.done = v === 'done'; },
        format: function (v) { return G.optLabel(G.ROUTINE_STATUS, v); }
      },
      noteField
    ];
  }
  if (t === 'goal') {
    return [
      titleField,
      priorityField,
      {
        key: 'status', label: '状态', kind: 'select', options: G.GOAL_STATUS,
        get: function (n) { return n.status || 'want'; },
        set: function (n, v) { if (!G.optValue(G.GOAL_STATUS, v)) return false; n.status = v; },
        format: function (v) { return G.optLabel(G.GOAL_STATUS, v); }
      },
      {
        key: 'motivation', label: '一句话动机', kind: 'text', placeholder: '为什么想达成这个目标？',
        get: function (n) { return n.motivation || ''; },
        set: function (n, v) { n.motivation = String(v).replace(/\s+/g, ' ').trim(); }
      },
      {
        key: 'dueDate', label: '截止日期（可选）', kind: 'date', empty: '未设置',
        get: function (n) { return n.dueDate || ''; },
        set: function (n, v) { n.dueDate = String(v || ''); }
      }
    ];
  }
  if (t === 'note') {
    return [
      titleField,
      priorityField,
      {
        key: 'content', label: '内容', kind: 'textarea', placeholder: '记下来…',
        get: function (n) { return n.content || ''; },
        set: function (n, v) { n.content = String(v); }
      },
      {
        key: 'color', label: '颜色', kind: 'color', options: G.NOTE_COLORS,
        get: function (n) { return n.color || G.NOTE_COLORS[0].value; },
        set: function (n, v) { if (!G.isHexColor(v)) return false; n.color = v; }
      }
    ];
  }
  // 自定义节点：标题 / 重要程度 / 备注 / 颜色 / 图标 均可编辑
  return [
    titleField,
    priorityField,
    noteField,
    {
      key: 'color', label: '颜色', kind: 'color', options: G.CUSTOM_COLORS,
      get: function (n) { return n.color || G.CUSTOM_COLORS[0].value; },
      set: function (n, v) { if (!G.isHexColor(v)) return false; n.color = v; }
    },
    {
      key: 'icon', label: '图标', kind: 'icon', options: G.CUSTOM_ICONS,
      get: function (n) { return n.icon || G.CUSTOM_ICONS[0]; },
      set: function (n, v) { if (G.CUSTOM_ICONS.indexOf(v) === -1) return false; n.icon = v; },
      format: function (v) { return v; }
    }
  ];
};

G.updateDrawerHeader = function updateDrawerHeader(node) {
  G.drawerDot.style.background = G.nodeTypeColor(node);
  G.drawerTypeLabel.textContent = G.nodeTypeLabel(node);
  G.drawerEditBtn.style.display = '';
  G.drawerEditBtn.textContent = G.drawerEditAll ? '完成' : '编辑';
  G.drawerEditBtn.classList.toggle('active', G.drawerEditAll);
  G.updateDrawerHint();
};

G.updateDrawerHint = function updateDrawerHint() {
  G.drawerHint.textContent = G.isDrawerEditing() ? '修改会立即保存 · Esc 退出编辑' : '点击字段即可修改，失焦或 Enter 保存';
};

G.renderDrawer = function renderDrawer() {
  var node = G.getNode(G.drawerNodeId);
  if (!node) { G.closeDrawer(); return; }
  G.updateDrawerHeader(node);
  G.drawerBody.innerHTML = '';
  var fields = G.getDrawerFields(node);
  fields.forEach(function (f) {
    var editing = G.drawerEditAll || !!G.drawerFieldEdit[f.key];
    G.drawerBody.appendChild(G.createFieldRow(f, node, editing));
  });
  G.drawerBody.appendChild(G.buildDrawerLinkage(node));
};

/* ---------- 抽屉只读联动摘要 ---------- */
G.dlinkRow = function dlinkRow(k, v) {
  var row = document.createElement('div');
  row.className = 'dlinkage-row';
  var kEl = document.createElement('span');
  kEl.className = 'dlinkage-k';
  kEl.textContent = k;
  var vEl = document.createElement('span');
  vEl.className = 'dlinkage-v';
  vEl.textContent = v;
  row.appendChild(kEl);
  row.appendChild(vEl);
  return row;
};

G.namesOf = function namesOf(list) {
  return list.map(function (n) { return n.title; }).join('、');
};

G.buildDrawerLinkage = function buildDrawerLinkage(node) {
  var sec = document.createElement('div');
  sec.className = 'dlinkage';
  var title = document.createElement('div');
  title.className = 'dlinkage-title';
  var tText = document.createElement('span');
  tText.textContent = '联动摘要';
  var badge = document.createElement('span');
  badge.className = 'dlinkage-badge';
  badge.textContent = '只读 · 自动计算';
  title.appendChild(tText);
  title.appendChild(badge);
  sec.appendChild(title);

  var lk = G.computeLinkage(node);
  var noteText = '';

  if (node.type === 'project') {
    var pinfo = G.computeProjectProgress(node);
    sec.appendChild(G.dlinkRow('关联任务', lk.taskTotal > 0 ? (lk.taskDone + ' / ' + lk.taskTotal + ' 已完成') : '未关联任务'));
    sec.appendChild(G.dlinkRow('支撑日常', lk.supportRoutineCount + ' 个'));
    sec.appendChild(G.dlinkRow('风险便签', lk.influenceNoteCount + ' 条' + (lk.highRiskNoteCount > 0 ? '（高优 ' + lk.highRiskNoteCount + ' 条）' : '')));
    if (lk.overdueTaskCount > 0) sec.appendChild(G.dlinkRow('逾期任务', lk.overdueTaskCount + ' 个（' + G.namesOf(lk.overdueTasks) + '）'));
    if (lk.highOpenTaskCount > 0) sec.appendChild(G.dlinkRow('高优未完成任务', lk.highOpenTaskCount + ' 个'));
    sec.appendChild(G.dlinkRow('完成建议', G.projectSuggestsDone(node, lk) ? '可标记完成（不会自动改状态）' : '暂无'));
    noteText = pinfo.mode === 'manual'
      ? '口径：手动模式不改写进度，仍统计直接关联任务（去重）；支撑日常与风险便签不计入百分比。'
      : '口径：自动进度 = 已完成直接关联任务 ÷ 全部直接关联任务（去重，语义为推进/归属或未设置）；仅统计一跳、不递归，不自动修改项目状态。';
  } else if (node.type === 'goal') {
    sec.appendChild(G.dlinkRow('关联项目进度', lk.linkedProjectCount > 0 ? (lk.goalAvgProgress + '%（' + lk.goalProjectsDone + '/' + lk.linkedProjectCount + ' 个已完成）') : '未关联项目'));
    sec.appendChild(G.dlinkRow('支撑日常', lk.supportRoutineCount + ' 个'));
    sec.appendChild(G.dlinkRow('风险便签', lk.influenceNoteCount + ' 条' + (lk.highRiskNoteCount > 0 ? '（高优 ' + lk.highRiskNoteCount + ' 条）' : '')));
    if (lk.overdueProjectCount > 0) sec.appendChild(G.dlinkRow('逾期项目', lk.overdueProjectCount + ' 个（' + G.namesOf(lk.overdueProjects) + '）'));
    sec.appendChild(G.dlinkRow('达成建议', G.goalSuggestsDone(node, lk) ? '可标记达成（不会自动改状态）' : '暂无'));
    noteText = '口径：取直接关联项目（语义为推进/归属）的当前进度平均值；只读项目汇总，不向下统计任务，不自动修改目标状态。';
  } else if (node.type === 'routine') {
    sec.appendChild(G.dlinkRow('支撑项目/目标', lk.supportTargetCount + ' 个' + (lk.supportTargetCount > 0 ? '（' + G.namesOf(lk.supportTargets) + '）' : '')));
    if (lk.influenceNoteCount > 0) sec.appendChild(G.dlinkRow('风险便签', lk.influenceNoteCount + ' 条'));
    noteText = '口径：统计以「支撑」语义直接相连的项目/目标（出入边均计、去重）；不参与任何父级百分比。';
  } else if (node.type === 'note') {
    sec.appendChild(G.dlinkRow('关联节点', lk.neighborCount + ' 个'));
    sec.appendChild(G.dlinkRow('风险提示', node.priority === 'high' ? '高重要 · 语义为「影响」时目标节点显示风险提示' : '语义为「影响」时计入目标节点风险提示'));
    noteText = '口径：便签不作为父节点计算，不参与进度汇总；仅统计直接关联数量。';
  } else if (node.type === 'task') {
    sec.appendChild(G.dlinkRow('关联项目', lk.taskProjectCount > 0 ? (lk.taskProjectCount + ' 个（' + G.namesOf(lk.taskProjects) + '）') : '未关联项目'));
    sec.appendChild(G.dlinkRow('完成反哺', lk.taskProjectCount > 0 ? '完成状态计入关联项目的自动进度' : '以推进/归属或未设置语义连线后计入项目进度'));
    if (lk.influenceNoteCount > 0) sec.appendChild(G.dlinkRow('风险便签', lk.influenceNoteCount + ' 条'));
    noteText = '口径：任务为叶子节点，不聚合子节点；若已逾期且未完成，关联项目显示「含逾期任务」。';
  } else {
    sec.appendChild(G.dlinkRow('关联数量', lk.neighborCount + ' 个'));
    if (lk.influenceNoteCount > 0) sec.appendChild(G.dlinkRow('风险便签', lk.influenceNoteCount + ' 条'));
    noteText = '口径：自定义节点仅显示直接关联数量，不参与自动计算。';
  }

  var note = document.createElement('div');
  note.className = 'dlinkage-note';
  note.textContent = noteText;
  sec.appendChild(note);
  return sec;
};

/* 只替换抽屉中的只读联动摘要区块，不触碰任何字段控件与输入焦点 */
G.syncDrawerLinkage = function syncDrawerLinkage(node) {
  if (!G.drawer.classList.contains('is-open')) return;
  if (!node || G.drawerNodeId !== node.id) return;
  if (G.drawer.dataset.type === 'multi') return;
  var sec = G.drawerBody.querySelector('.dlinkage');
  var next = G.buildDrawerLinkage(node);
  if (sec && sec.parentNode) sec.parentNode.replaceChild(next, sec);
  else G.drawerBody.appendChild(next);
};

G.createFieldRow = function createFieldRow(f, node, editing) {
  var row = document.createElement('div');
  row.className = 'dfield' + (editing ? ' is-editing' : '');
  row.dataset.field = f.key;
  var label = document.createElement('div');
  label.className = 'dfield-label';
  label.textContent = f.label;
  row.appendChild(label);
  row.appendChild(editing ? G.buildFieldControl(f, node) : G.buildFieldView(f, node));
  return row;
};

G.buildFieldView = function buildFieldView(f, node) {
  var view = document.createElement('div');
  view.className = 'dfield-view';
  G.renderFieldView(view, f, node);
  var readOnly = !!(f.readOnly || f.kind === 'readonly');
  view.title = readOnly ? '自动模式下由关联任务完成比例计算' : '点击编辑';
  if (readOnly) view.classList.add('is-readonly');
  view.addEventListener('click', function (e) {
    e.stopPropagation();
    if (readOnly) return;
    G.enterFieldEdit(f.key);
  });
  return view;
};

// 切换同类型节点：只更新字段视图文本，不重建抽屉列表
G.syncDrawerFieldViews = function syncDrawerFieldViews(node) {
  var fields = G.getDrawerFields(node);
  var rows = G.drawerBody.querySelectorAll('.dfield');
  if (rows.length !== fields.length) { G.renderDrawer(); return; }
  for (var i = 0; i < fields.length; i++) {
    if (rows[i].dataset.field !== fields[i].key || rows[i].classList.contains('is-editing')) { G.renderDrawer(); return; }
  }
  fields.forEach(function (f, i) {
    var view = rows[i].querySelector('.dfield-view');
    if (!view) return;
    view.textContent = '';
    view.classList.remove('is-empty');
    G.renderFieldView(view, f, node);
  });
};

// 只刷新项目进度字段行，不重建整个抽屉，避免打断其他字段输入
G.syncProjectDrawerProgress = function syncProjectDrawerProgress(project) {
  if (!project || G.drawerNodeId !== project.id || !G.drawer.classList.contains('is-open')) return;
  var row = G.drawerBody.querySelector('.dfield[data-field="progress"]');
  if (!row) return;
  var f = G.projectProgressFieldFor(project);
  var editing = row.classList.contains('is-editing');
  var cur = row.querySelector('.dfield-view, .dinput, .dcolor-swatches, .dicon-swatches, .dfreq-wrap');
  if (f.kind === 'readonly') {
    if (G.drawerEditAll) {
      var staticEl = row.querySelector('.dinput-static');
      if (staticEl) {
        staticEl.textContent = f.format(f.get(project), project);
      } else if (cur && cur.parentNode === row) {
        row.replaceChild(G.buildFieldControl(f, project), cur);
      } else {
        row.appendChild(G.buildFieldControl(f, project));
      }
      row.classList.add('is-editing');
      return;
    }
    if (cur && cur.parentNode === row) {
      row.replaceChild(G.buildFieldView(f, project), cur);
    } else {
      row.appendChild(G.buildFieldView(f, project));
    }
    row.classList.remove('is-editing');
    delete G.drawerFieldEdit.progress;
    G.updateDrawerHint();
    return;
  }
  if (editing) {
    if (cur && cur.classList.contains('dinput-static')) {
      row.replaceChild(G.buildFieldControl(f, project), cur);
    } else if (!cur || cur.tagName !== 'INPUT') {
      if (cur && cur.parentNode === row) row.replaceChild(G.buildFieldControl(f, project), cur);
      else row.appendChild(G.buildFieldControl(f, project));
    }
    var inp = row.querySelector('input');
    if (inp && document.activeElement !== inp) inp.value = String(G.clampProgress(project.progress));
  } else if (cur && cur.parentNode === row) {
    row.replaceChild(G.buildFieldView(f, project), cur);
  } else {
    row.appendChild(G.buildFieldView(f, project));
  }
};

// 进入单字段编辑：只替换该字段视图为输入控件
G.enterFieldEdit = function enterFieldEdit(key) {
  var node = G.getNode(G.drawerNodeId);
  if (!node) return;
  var row = G.drawerBody.querySelector('[data-field="' + key + '"]');
  if (!row || row.classList.contains('is-editing')) return;
  var f = null;
  G.getDrawerFields(node).forEach(function (x) { if (x.key === key) f = x; });
  if (!f || f.readOnly || f.kind === 'readonly') return;
  G.drawerFieldEdit[key] = true;
  var view = row.querySelector('.dfield-view');
  var ctrl = G.buildFieldControl(f, node);
  if (view && view.parentNode === row) row.replaceChild(ctrl, view); else row.appendChild(ctrl);
  row.classList.add('is-editing');
  G.updateDrawerHint();
  G.focusFieldControl(key);
};

// 退出编辑（Esc / 点画布）：各字段原地还原为只读视图
G.exitDrawerEditing = function exitDrawerEditing() {
  var node = G.getNode(G.drawerNodeId);
  if (!node || !G.isDrawerEditing()) return;
  G.drawerEditAll = false;
  G.drawerFieldEdit = {};
  var fields = G.getDrawerFields(node);
  fields.forEach(function (f) {
    var row = G.drawerBody.querySelector('[data-field="' + f.key + '"]');
    if (!row || !row.classList.contains('is-editing')) return;
    var cur = row.querySelector('.dinput, .dcolor-swatches, .dicon-swatches, .dfreq-wrap');
    var view = G.buildFieldView(f, node);
    if (cur && cur.parentNode === row) row.replaceChild(view, cur); else row.appendChild(view);
    row.classList.remove('is-editing');
  });
  G.updateDrawerHeader(node);
};

// 失焦保存：焦点离开某字段的编辑控件后，该字段原地还原为只读视图（数据已在输入时写回）
G.onDrawerBodyFocusOut = function onDrawerBodyFocusOut() {
  setTimeout(G.flushDrawerFieldBlur, 0);
};

G.flushDrawerFieldBlur = function flushDrawerFieldBlur() {
  if (!G.drawerNodeId) return;
  var node = G.getNode(G.drawerNodeId);
  if (!node) return;
  var keys = Object.keys(G.drawerFieldEdit);
  if (!keys.length) return;
  var active = document.activeElement;
  var fields = G.getDrawerFields(node);
  var changed = false;
  keys.forEach(function (key) {
    var row = G.drawerBody.querySelector('[data-field="' + key + '"]');
    if (!row || !row.classList.contains('is-editing')) { delete G.drawerFieldEdit[key]; return; }
    if (active && row.contains(active)) return;
    var f = null;
    for (var i = 0; i < fields.length; i++) if (fields[i].key === key) f = fields[i];
    var cur = row.querySelector('.dinput, .dcolor-swatches, .dicon-swatches, .dfreq-wrap');
    delete G.drawerFieldEdit[key];
    if (f && cur) {
      var view = G.buildFieldView(f, node);
      row.replaceChild(view, cur);
    }
    row.classList.remove('is-editing');
    changed = true;
  });
  if (changed) G.updateDrawerHint();
};

// 「编辑 / 完成」：原地切换全部字段的只读与输入形态
G.setDrawerEditAll = function setDrawerEditAll(on) {
  var node = G.getNode(G.drawerNodeId);
  if (!node) return;
  G.drawerEditAll = !!on;
  G.drawerFieldEdit = {};
  var fields = G.getDrawerFields(node);
  fields.forEach(function (f) {
    var row = G.drawerBody.querySelector('[data-field="' + f.key + '"]');
    if (!row) return;
    var cur = row.querySelector('.dfield-view') || row.querySelector('.dinput, .dcolor-swatches, .dicon-swatches, .dfreq-wrap');
    var next = G.drawerEditAll ? G.buildFieldControl(f, node) : G.buildFieldView(f, node);
    if (cur && cur.parentNode === row) row.replaceChild(next, cur); else row.appendChild(next);
    row.classList.toggle('is-editing', G.drawerEditAll);
  });
  G.updateDrawerHeader(node);
  if (G.drawerEditAll && fields.length) G.focusFieldControl(fields[0].key);
};

G.renderFieldView = function renderFieldView(viewEl, f, node) {
  var val = f.get(node);
  if (f.kind === 'icon') {
    var chip = document.createElement('span');
    chip.className = 'node-icon-chip';
    chip.textContent = val;
    viewEl.appendChild(chip);
    viewEl.appendChild(document.createTextNode('图标'));
    return;
  }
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
};

G.buildFieldControl = function buildFieldControl(f, node) {
  var val = f.get(node);
  if (f.kind === 'readonly') {
    var st = document.createElement('div');
    st.className = 'dinput dinput-static';
    st.setAttribute('data-edit-field', f.key);
    st.setAttribute('data-no-canvas-event', 'true');
    st.textContent = f.format ? f.format(val, node) : String(val);
    return st;
  }
  if (f.kind === 'text' || f.kind === 'number' || f.kind === 'date') {
    var input = document.createElement('input');
    input.className = 'dinput';
    input.setAttribute('data-edit-field', f.key);
    input.setAttribute('data-no-canvas-event', 'true');
    input.type = f.kind === 'date' ? 'date' : (f.kind === 'number' ? 'number' : 'text');
    if (f.kind === 'number') { input.min = '0'; input.max = '100'; input.step = '1'; }
    if (f.placeholder) input.placeholder = f.placeholder;
    input.value = (val === null || val === undefined) ? '' : String(val);
    input.addEventListener('input', function () {
      if (f.kind === 'number') {
        if (input.value === '') return;
        var num = parseFloat(input.value);
        if (!isFinite(num)) return;
        G.applyFieldChange(node, f, num);
      } else {
        G.applyFieldChange(node, f, input.value);
      }
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        input.blur();
      }
    });
    return input;
  }
  if (f.kind === 'textarea') {
    var ta = document.createElement('textarea');
    ta.className = 'dinput dtextarea';
    ta.setAttribute('data-edit-field', f.key);
    ta.setAttribute('data-no-canvas-event', 'true');
    ta.rows = 3;
    if (f.placeholder) ta.placeholder = f.placeholder;
    ta.value = (val === null || val === undefined) ? '' : String(val);
    ta.addEventListener('input', function () { G.applyFieldChange(node, f, ta.value); });
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        e.stopPropagation();
        ta.blur();
      }
    });
    return ta;
  }
  if (f.kind === 'select') {
    var sel = document.createElement('select');
    sel.className = 'dinput dselect';
    sel.setAttribute('data-edit-field', f.key);
    sel.setAttribute('data-no-canvas-event', 'true');
    f.options.forEach(function (opt) {
      var o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      sel.appendChild(o);
    });
    sel.value = val;
    sel.addEventListener('change', function () { G.applyFieldChange(node, f, sel.value); });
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
        G.applyFieldChange(node, f, opt.value);
        var sibs = wrap.querySelectorAll('.dcolor');
        for (var i = 0; i < sibs.length; i++) sibs[i].classList.toggle('is-active', sibs[i] === b);
      });
      wrap.appendChild(b);
    });
    return wrap;
  }
  if (f.kind === 'icon') {
    var iwrap = document.createElement('div');
    iwrap.className = 'dicon-swatches';
    f.options.forEach(function (ic) {
      var ib = document.createElement('button');
      ib.type = 'button';
      ib.className = 'dicon' + (val === ic ? ' is-active' : '');
      ib.textContent = ic;
      ib.dataset.icon = ic;
      ib.addEventListener('click', function () {
        G.applyFieldChange(node, f, ic);
        var sibs = iwrap.querySelectorAll('.dicon');
        for (var i = 0; i < sibs.length; i++) sibs[i].classList.toggle('is-active', sibs[i] === ib);
      });
      iwrap.appendChild(ib);
    });
    return iwrap;
  }
  if (f.kind === 'freq') {
    var fwrap = document.createElement('div');
    fwrap.className = 'dfreq-wrap';
    var modeSel = document.createElement('select');
    modeSel.className = 'dinput';
    modeSel.setAttribute('data-edit-field', f.key);
    modeSel.setAttribute('data-no-canvas-event', 'true');
    [['daily', '每天'], ['weekly', '每周 N 次'], ['custom', '自定义']].forEach(function (pair) {
      var o = document.createElement('option');
      o.value = pair[0];
      o.textContent = pair[1];
      modeSel.appendChild(o);
    });
    modeSel.value = node.freqMode || 'daily';
    modeSel.addEventListener('change', function () {
      node.freqMode = modeSel.value;
      G.save();
      G.updateNodeCardSummary(node);
      G.updateEdgesOf(node.id);
      // 仅重建该字段的输入控件，不整块重渲染抽屉
      var rebuilt = G.buildFieldControl(f, node);
      if (fwrap.parentNode) fwrap.parentNode.replaceChild(rebuilt, fwrap);
      G.focusFieldControl(f.key);
    });
    fwrap.appendChild(modeSel);
    if ((node.freqMode || 'daily') === 'weekly') {
      var cnt = document.createElement('input');
      cnt.type = 'number';
      cnt.min = '1';
      cnt.max = '99';
      cnt.step = '1';
      cnt.className = 'dinput';
      cnt.setAttribute('data-edit-field', f.key);
      cnt.setAttribute('data-no-canvas-event', 'true');
      cnt.value = String(node.freqCount || 3);
      cnt.addEventListener('input', function () {
        var v = parseInt(cnt.value, 10);
        if (!isFinite(v) || v < 1) return;
        node.freqCount = Math.min(99, v);
        G.save();
        G.updateNodeCardSummary(node);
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
      ctxt.setAttribute('data-edit-field', f.key);
      ctxt.setAttribute('data-no-canvas-event', 'true');
      ctxt.placeholder = '例如：每两周一次';
      ctxt.value = node.freqCustom || '';
      ctxt.addEventListener('input', function () {
        node.freqCustom = ctxt.value;
        G.save();
        G.updateNodeCardSummary(node);
      });
      fwrap.appendChild(ctxt);
    }
    return fwrap;
  }
  return document.createTextNode('');
};

G.applyFieldChange = function applyFieldChange(node, f, value) {
  var ok = f.set(node, value);
  if (ok === false) return;
  if (f.key === 'title') {
    var nel = G.nodeEls.get(node.id);
    var t = nel && nel.querySelector('.node-title');
    if (t && t.textContent !== node.title) t.textContent = node.title;
  }
  G.save();
  // 全量联动重算：所有卡片摘要、连线语义视觉、抽屉只读摘要；不重建抽屉字段控件，避免打断输入
  G.refreshLinkageAll();
  if (G.drawerNodeId === node.id) G.updateDrawerHeader(node);
};

G.focusFieldControl = function focusFieldControl(key) {
  var row = G.drawerBody.querySelector('[data-field="' + key + '"]');
  if (!row) return;
  var c = row.querySelector('input, textarea, select, button');
  if (c) { try { c.focus(); } catch (e) {} }
};

G.refreshDrawerTitle = function refreshDrawerTitle(node) {
  if (G.drawerNodeId !== node.id) return;
  if (G.drawerEditAll || G.drawerFieldEdit.title) {
    var inp = G.drawerBody.querySelector('[data-field="title"] input');
    if (inp && document.activeElement !== inp) inp.value = node.title;
    return;
  }
  var view = G.drawerBody.querySelector('[data-field="title"] .dfield-view');
  if (view) {
    view.textContent = node.title;
    view.classList.remove('is-empty');
  }
};

/* ---------- 卡片标题编辑 ---------- */
G.enterEdit = function enterEdit(nodeId) {
  if (G.menu) G.closeMenu();
  var node = G.getNode(nodeId);
  var el = G.nodeEls.get(nodeId);
  if (!node || !el) return;
  if (G.editingId && G.editingId !== nodeId) G.exitEdit(true);
  G.editingId = nodeId;
  var titleEl = el.querySelector('.node-title');
  if (!titleEl) return;
  titleEl.contentEditable = 'true';
  titleEl.classList.add('is-editing');
  titleEl.setAttribute('data-no-canvas-event', 'true');
  titleEl.setAttribute('data-edit-field', 'title');
  G.selectOnly(nodeId);
  if (G.drawer.dataset.type === 'multi' && G.drawer.classList.contains('is-open')) G.openDrawer(nodeId);
  try {
    titleEl.focus();
    var range = document.createRange();
    range.selectNodeContents(titleEl);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  } catch (err) {}
};

G.exitEdit = function exitEdit(commit) {
  if (!G.editingId) return;
  var id = G.editingId;
  G.editingId = null;
  var node = G.getNode(id);
  var el = G.nodeEls.get(id);
  if (!el) return;
  var titleEl = el.querySelector('.node-title');
  if (!titleEl) return;
  var oldTitle = node ? node.title : titleEl.textContent;
  var nextTitle = String(titleEl.textContent || '').replace(/\s+/g, ' ').trim();
  titleEl.contentEditable = 'false';
  titleEl.classList.remove('is-editing');
  titleEl.removeAttribute('data-no-canvas-event');
  titleEl.removeAttribute('data-edit-field');
  if (commit && node && nextTitle && nextTitle !== node.title) {
    node.title = nextTitle;
    titleEl.textContent = nextTitle;
    G.updateEdgesOf(id);
    G.save();
  } else {
    titleEl.textContent = oldTitle;
  }
  if (node) G.refreshDrawerTitle(node);
};

G.onTitleFocusOut = function onTitleFocusOut(e) {
  var titleEl = e.target.closest ? e.target.closest('.node-title') : null;
  if (!titleEl) return;
  var nodeEl = titleEl.closest('.node');
  if (!nodeEl) return;
  if (G.editingId === nodeEl.dataset.id) G.exitEdit(true);
};

G.onTitleKeyDown = function onTitleKeyDown(e) {
  var titleEl = e.target.closest ? e.target.closest('.node-title') : null;
  if (!titleEl) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    e.stopPropagation();
    G.exitEdit(true);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    G.exitEdit(false);
  }
};

/* 画布内输入控件 / contenteditable 的按键不冒泡到全局快捷键 */
G.onCanvasInputKeyGuard = function onCanvasInputKeyGuard(e) {
  if (G.isNoCanvasInputTarget(e.target)) e.stopPropagation();
};

/* ---------- 卡片进度条点击 ---------- */
G.onCanvasMouseUpForProgress = function onCanvasMouseUpForProgress(e) {
  if (G.isNoCanvasInputTarget(e.target)) return;
  if (G.inDrawerTarget(e.target)) return;
  if (Date.now() < G.modalDismissGuardUntil) return;
  if (G.boxSelecting) return;
  if (G.linking || G.panning || (G.draggingId && G.dragMoved)) return;
  var bar = e.target.closest ? e.target.closest('.node-progress') : null;
  if (!bar) return;
  var nodeEl = bar.closest('.node');
  var node = nodeEl && G.getNode(nodeEl.dataset.id);
  if (!node || node.type !== 'project') return;
  if (G.projectProgressMode(node) !== 'manual') return;
  var next = G.clampProgress(node.progress) + 25;
  node.progress = next > 100 ? 0 : next;
  G.refreshLinkageAll();
  G.save();
};
