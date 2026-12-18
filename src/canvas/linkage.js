import { G } from './shared.js'

/* 直接关联任务（无向、去重）：语义为推进/归属（advance）或未设置时按关联处理，供项目自动进度使用 */
G.linkedProjectTasks = function linkedProjectTasks(projectId) {
  var seen = {};
  var tasks = [];
  G.state.edges.forEach(function (edge) {
    if (!edge) return;
    var otherId = edge.from === projectId ? edge.to : (edge.to === projectId ? edge.from : null);
    if (!otherId || seen[otherId]) return;
    var task = G.getNode(otherId);
    if (!task || task.type !== 'task') return;
    if (!(G.isEdgeUnset(edge) || G.edgeRelationKey(edge) === 'advance')) return;
    seen[otherId] = true;
    tasks.push(task);
  });
  return tasks;
};

G.computeProjectProgress = function computeProjectProgress(project) {
  var mode = G.projectProgressMode(project);
  var tasks = G.linkedProjectTasks(project.id);
  var total = tasks.length;
  var done = 0;
  tasks.forEach(function (t) { if (t.status === 'done') done += 1; });
  if (mode === 'manual') {
    var mp = G.clampProgress(project.progress);
    return { mode: 'manual', progress: mp, total: total, done: done, hasTasks: total > 0, text: '进度 ' + mp + '%（手动）' };
  }
  if (total > 0) {
    var p = Math.round(done / total * 100);
    return { mode: 'auto', progress: p, total: total, done: done, hasTasks: true, text: '进度 ' + p + '%（' + done + '/' + total + ' 任务）' };
  }
  return { mode: 'auto', progress: G.clampProgress(project.progress), total: 0, done: 0, hasTasks: false, text: '未关联任务' };
};

G.projectProgressBarTitle = function projectProgressBarTitle(info) {
  if (info.mode === 'manual') return '点击调整进度';
  return info.hasTasks ? '按关联任务完成比例自动计算' : '未关联任务';
};

G.recalculateProjectNode = function recalculateProjectNode(project) {
  if (!project || project.type !== 'project' || G.projectProgressMode(project) !== 'auto') return false;
  var info = G.computeProjectProgress(project);
  if (!info.hasTasks) return false;
  if (project.progress !== info.progress) { project.progress = info.progress; return true; }
  return false;
};

G.recalculateAllProjects = function recalculateAllProjects() {
  G.state.nodes.forEach(function (n) {
    if (n && n.type === 'project') G.recalculateProjectNode(n);
  });
};

/*
 * 单节点联动统计（只统计直接关联一跳，不递归跨层）：
 *  - project：关联任务（推进/归属或未设置，去重）、支撑日常（支撑）、影响便签（影响）、逾期任务、高优未完成任务
 *  - goal：关联项目（推进/归属，读取项目当前进度求平均）、支撑日常、影响便签、逾期项目
 *  - routine：支撑的项目/目标（支撑，出入边均计，去重）
 *  - note / custom：直接关联数量；任意节点均可被「影响」语义的便签标记风险
 */
G.computeLinkage = function computeLinkage(node) {
  var res = {
    node: node,
    neighbors: [], neighborCount: 0,
    tasks: [], taskTotal: 0, taskDone: 0,
    supportRoutines: [], supportRoutineCount: 0,
    influenceNotes: [], influenceNoteCount: 0, highRiskNoteCount: 0,
    linkedProjects: [], linkedProjectCount: 0, goalAvgProgress: 0, goalProjectsDone: 0, goalAllProjectsDone: false,
    overdueProjects: [], overdueProjectCount: 0,
    overdueTasks: [], overdueTaskCount: 0,
    highOpenTasks: [], highOpenTaskCount: 0,
    supportTargets: [], supportTargetCount: 0,
    taskProjects: [], taskProjectCount: 0
  };
  if (!node) return res;
  var type = node.type;
  var seenNb = {}, seenTask = {}, seenRoutine = {}, seenNote = {}, seenProj = {}, seenTarget = {}, seenOverdueTask = {}, seenHighTask = {}, seenOverdueProj = {}, seenTaskProj = {};
  G.state.edges.forEach(function (edge) {
    if (!edge) return;
    var otherId = edge.from === node.id ? edge.to : (edge.to === node.id ? edge.from : null);
    if (!otherId) return;
    var other = G.getNode(otherId);
    if (!other) return;
    var rel = G.edgeRelationKey(edge);
    var unset = G.isEdgeUnset(edge);
    if (!seenNb[otherId]) { seenNb[otherId] = true; res.neighbors.push(other); }
    if (other.type === 'note' && rel === 'influence' && !unset && !seenNote[otherId]) {
      seenNote[otherId] = true;
      res.influenceNotes.push(other);
    }
    if (type === 'project') {
      if (other.type === 'task' && (unset || rel === 'advance') && !seenTask[otherId]) {
        seenTask[otherId] = true;
        res.tasks.push(other);
        if (other.status === 'done') {
          res.taskDone += 1;
        } else {
          if (G.isNodeOverdue(other) && !seenOverdueTask[otherId]) { seenOverdueTask[otherId] = true; res.overdueTasks.push(other); }
          if (other.priority === 'high' && !seenHighTask[otherId]) { seenHighTask[otherId] = true; res.highOpenTasks.push(other); }
        }
      }
      if (other.type === 'routine' && rel === 'support' && !unset && !seenRoutine[otherId]) {
        seenRoutine[otherId] = true;
        res.supportRoutines.push(other);
      }
    } else if (type === 'goal') {
      if (other.type === 'project' && rel === 'advance' && !unset && !seenProj[otherId]) {
        seenProj[otherId] = true;
        res.linkedProjects.push(other);
        if (other.status === 'done') res.goalProjectsDone += 1;
        if (G.isNodeOverdue(other) && !seenOverdueProj[otherId]) { seenOverdueProj[otherId] = true; res.overdueProjects.push(other); }
      }
      if (other.type === 'routine' && rel === 'support' && !unset && !seenRoutine[otherId]) {
        seenRoutine[otherId] = true;
        res.supportRoutines.push(other);
      }
    } else if (type === 'routine') {
      if ((other.type === 'project' || other.type === 'goal') && rel === 'support' && !unset && !seenTarget[otherId]) {
        seenTarget[otherId] = true;
        res.supportTargets.push(other);
      }
    } else if (type === 'task') {
      if (other.type === 'project' && (unset || rel === 'advance') && !seenTaskProj[otherId]) {
        seenTaskProj[otherId] = true;
        res.taskProjects.push(other);
      }
    }
  });
  res.neighborCount = res.neighbors.length;
  res.taskTotal = res.tasks.length;
  res.supportRoutineCount = res.supportRoutines.length;
  res.influenceNoteCount = res.influenceNotes.length;
  res.influenceNotes.forEach(function (n) { if (n.priority === 'high') res.highRiskNoteCount += 1; });
  res.linkedProjectCount = res.linkedProjects.length;
  res.overdueProjectCount = res.overdueProjects.length;
  res.overdueTaskCount = res.overdueTasks.length;
  res.highOpenTaskCount = res.highOpenTasks.length;
  res.supportTargetCount = res.supportTargets.length;
  res.taskProjectCount = res.taskProjects.length;
  if (res.linkedProjectCount > 0) {
    var sum = 0;
    res.linkedProjects.forEach(function (p) { sum += G.computeProjectProgress(p).progress; });
    res.goalAvgProgress = Math.round(sum / res.linkedProjectCount);
    res.goalAllProjectsDone = res.goalProjectsDone === res.linkedProjectCount;
  }
  return res;
};

G.projectSuggestsDone = function projectSuggestsDone(project, lk) {
  lk = lk || G.computeLinkage(project);
  return lk.taskTotal > 0 && lk.taskDone === lk.taskTotal && project.status !== 'done';
};
G.goalSuggestsDone = function goalSuggestsDone(goal, lk) {
  lk = lk || G.computeLinkage(goal);
  return lk.linkedProjectCount > 0 && lk.goalAllProjectsDone && goal.status !== 'done';
};
G.riskHintText = function riskHintText(node, lk) {
  var parts = [];
  if (node.type === 'project' && lk.overdueTaskCount > 0) parts.push('含逾期任务');
  if (node.type === 'goal' && lk.overdueProjectCount > 0) parts.push('含逾期项目');
  if (lk.influenceNoteCount > 0) parts.push('风险便签 ' + lk.influenceNoteCount + ' 条');
  return parts.join(' · ');
};
