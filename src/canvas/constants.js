import { G } from './shared.js'

// ==================== ③ 状态模型 ====================
G.SCALE_MIN = 0.4;
G.SCALE_MAX = 2.0;
G.NODE_TYPES = ['project', 'task', 'routine', 'goal', 'note', 'custom'];
G.TYPE_LABEL = { project: '项目', task: '任务', routine: '日常', goal: '目标', note: '便签', custom: '自定义' };
G.DEFAULT_HEIGHT = 96;
G.COL_X = [80, 360, 640, 920, 1200];
G.COL_STEP = 280;
G.ROW_GAP = 40;
G.GRID = 24;
G.NEW_NODE_OFFSET = 20;
G.PASTE_OFFSET = 24;
G.DRAG_THRESHOLD = 3;
G.UNDO_MS = 5000;
G.MAX_CUSTOM_TYPES = 8;

/* 自定义类型可选颜色（预设 6 色）与图标 */
G.CUSTOM_COLORS = [
  { name: '珊瑚', value: '#e07a5f' },
  { name: '琥珀', value: '#e0a63c' },
  { name: '青竹', value: '#6faa7f' },
  { name: '湖蓝', value: '#4a90e2' },
  { name: '藤紫', value: '#8e6fd8' },
  { name: '卡其', value: '#c9a66b' }
];
G.CUSTOM_ICONS = ['★', '●', '▲', '◆', '✿', '☁'];

/* 便签底色 */
G.NOTE_COLORS = [
  { name: '米黄', value: '#fff9e8' },
  { name: '浅绿', value: '#eef7ea' },
  { name: '浅蓝', value: '#eaf3fc' },
  { name: '浅粉', value: '#fdeeee' }
];

/* 状态选项 */
G.PROJECT_STATUS = [
  { value: 'todo', label: '未开始' },
  { value: 'doing', label: '进行中' },
  { value: 'done', label: '已完成' }
];
G.TASK_STATUS = [
  { value: 'todo', label: '待办' },
  { value: 'done', label: '已完成' }
];
G.PROJECT_PROGRESS_MODES = [
  { value: 'auto', label: '自动' },
  { value: 'manual', label: '手动' }
];
G.GOAL_STATUS = [
  { value: 'want', label: '想达成' },
  { value: 'doing', label: '推进中' },
  { value: 'done', label: '已达成' }
];
G.ROUTINE_STATUS = [
  { value: 'todo', label: '待打卡' },
  { value: 'done', label: '已打卡' }
];

/* 重要程度：默认 null（未设置） */
G.PRIORITY_OPTIONS = [
  { value: '', label: '未设置（清除）' },
  { value: 'high', label: '高' },
  { value: 'medium', label: '中' },
  { value: 'low', label: '低' }
];
G.validPriority = function validPriority(v) { return v === 'high' || v === 'medium' || v === 'low'; };

/* 连线语义定义：五种统一语义；未设置时不写入 relation，计算与展示均按「相关」处理 */
G.RELATIONS = {
  advance: { label: '推进/归属', color: '#e07a2e', dash: '' },
  support: { label: '支撑', color: '#4f8a60', dash: '12 4' },
  influence: { label: '影响', color: '#8e6fd8', dash: '2 5' },
  reference: { label: '参考', color: '#9a8a78', dash: '7 5' },
  related: { label: '相关', color: '#b98f5d', dash: '7 5' }
};
G.RELATION_ORDER = ['advance', 'support', 'influence', 'reference', 'related'];

/* 旧语义标签兼容：推进 → 推进/归属（advance），其余保留；未知值视为未设置 */
G.normalizeRelation = function normalizeRelation(v) {
  if (typeof v !== 'string') return null;
  if (G.RELATIONS[v]) return v;
  if (v === '推进' || v === '归属' || v === '推进/归属') return 'advance';
  if (v === '支持' || v === '辅助') return 'support';
  if (v === '影响/风险') return 'influence';
  if (v === '相关' || v === '关联') return 'related';
  return null;
};
G.edgeRelationKey = function edgeRelationKey(edge) {
  if (!edge) return 'related';
  return typeof edge.relation === 'string' && G.RELATIONS[edge.relation] ? edge.relation : 'related';
};
G.isEdgeUnset = function isEdgeUnset(edge) {
  return !(edge && typeof edge.relation === 'string' && G.RELATIONS[edge.relation]);
};
/* 新建连线时的自然语义推断：任务↔项目、项目↔目标 → 推进/归属；日常↔项目/目标 → 支撑；其余保持未设置（相关） */
G.defaultRelationForPair = function defaultRelationForPair(a, b) {
  if (!a || !b) return null;
  var ta = a.type, tb = b.type;
  function isPair(x, y) { return (ta === x && tb === y) || (ta === y && tb === x); }
  if (isPair('task', 'project') || isPair('project', 'goal')) return 'advance';
  if (isPair('routine', 'project') || isPair('routine', 'goal')) return 'support';
  return null;
};
