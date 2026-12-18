// 预览模式演示数据：全部在内存里生成，不读不写 Supabase。
// 名称/日期随当前时间变化，仅用于展示页面最新功能。
import { CARDS } from '../data/cards'
import { BADGES, FIGURE_SERIES, collectionPoints } from '../data/collection'

export const PREVIEW_USER_ID = 'preview-user'

function dateKey(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function iso(offsetDays = 0, hour = 10) {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}

function stamp(index) {
  return new Date(Date.now() - index * 60000).toISOString()
}

export function previewProfile() {
  return {
    id: PREVIEW_USER_ID,
    nickname: '预览访客',
    energy: 10,
    rare_tickets: 1,
    collection_level: 5,
    last_ticket_week: null,
    created_at: iso(-20),
  }
}

export function previewGoals() {
  return []
}

export function previewTasks() {
  return [
    {
      id: 'demo-task-1',
      user_id: PREVIEW_USER_ID,
      name: '提交英语作业',
      type: 'light',
      energy_value: 2,
      category: 'study',
      urgency: 'mid',
      note: '',
      assignee: '',
      deliverable: '',
      due_date: dateKey(0),
      status: 'todo',
      is_done: false,
      done_at: null,
      created_at: stamp(30),
    },
  ]
}

export function previewTaskSteps() {
  return []
}

export function previewDayCheckins() {
  const rows = [
    { day: dateKey(0), type: 'study', label: null, note: '背完 50 个单词' },
    { day: dateKey(-1), type: 'move', label: null, note: '晚饭后散步 20 分钟' },
    { day: dateKey(-2), type: 'relax', label: null, note: '看了一部喜欢的电影' },
    { day: dateKey(-3), type: 'shop', label: null, note: '补齐宿舍生活用品' },
    { day: dateKey(-5), type: 'custom', label: '手作', note: '拼完一小盒积木' },
    { day: dateKey(-6), type: 'study', label: null, note: '复习了一章专业课' },
    { day: dateKey(-8), type: 'move', label: null, note: '操场慢跑 15 分钟' },
  ]
  return rows.sort((a, b) => (a.day < b.day ? -1 : 1))
}

export function previewGachaRecords() {
  return []
}

export function previewCollectionRecords() {
  const records = []
  // 预览只给少量展品：两张普通卡牌、一枚徽章、一个手办，避免一次渲染全部藏品
  CARDS.filter((card) => (card.quality || 'normal') === 'normal')
    .slice(0, 2)
    .forEach((card, index) => {
      records.push({
        id: `demo-record-card-${index}`,
        user_id: PREVIEW_USER_ID,
        item_type: 'card',
        item_id: card.id,
        quality: 'normal',
        points: collectionPoints('card', 'normal', false),
        is_duplicate: false,
        source: 'gacha',
        created_at: stamp(index + 1),
      })
    })
  BADGES.slice(0, 1).forEach((badge, index) => {
    records.push({
      id: `demo-record-badge-${index}`,
      user_id: PREVIEW_USER_ID,
      item_type: 'badge',
      item_id: badge.id,
      quality: badge.quality || 'normal',
      points: collectionPoints('badge', badge.quality || 'normal', false),
      is_duplicate: false,
      source: 'gacha',
      created_at: stamp(index + 30),
    })
  })
  FIGURE_SERIES.items.slice(0, 1).forEach((figure, index) => {
    records.push({
      id: `demo-record-figure-${index}`,
      user_id: PREVIEW_USER_ID,
      item_type: 'figure',
      item_id: figure.id,
      quality: 'normal',
      points: collectionPoints('figure', 'normal', false),
      is_duplicate: false,
      source: 'gacha',
      created_at: stamp(index + 50),
    })
  })
  return records
}

export function previewShopItems() {
  return [
    {
      id: 'demo-shop-1',
      user_id: PREVIEW_USER_ID,
      kind: 'card',
      status: 'unopened',
      created_at: iso(-1),
    },
    {
      id: 'demo-shop-2',
      user_id: PREVIEW_USER_ID,
      kind: 'bag',
      status: 'unopened',
      created_at: iso(-2),
    },
  ]
}

export function previewCheckins() {
  return []
}

export function previewEnergyLedger() {
  const rows = [
    { delta: 1, reason: 'checkin', note: '每日打卡', created_at: iso(0, 8) },
    { delta: 1, reason: 'checkin', note: '晨间背单词 15 分钟', created_at: iso(0, 9) },
    { delta: 15, reason: 'reward', note: '九宫格完成', created_at: iso(-1, 20) },
    { delta: -18, reason: 'gacha', note: '购买随机盲卡', created_at: iso(-1, 21) },
    { delta: 1, reason: 'checkin', note: '每日打卡', created_at: iso(-1, 8) },
    { delta: 1, reason: 'checkin', note: '喝够 6 杯水', created_at: iso(-1, 9) },
    { delta: 66, reason: 'reward', note: '收藏等级升到 Lv.2', created_at: iso(-3, 19) },
    { delta: 1, reason: 'reward', note: '完成子任务：导出第一章思维导图', created_at: iso(-4, 15) },
    { delta: -58, reason: 'gacha', note: '购买随机盲袋', created_at: iso(-4, 16) },
  ]
  return rows
    .map((row, index) => ({ id: `demo-ledger-${index}`, user_id: PREVIEW_USER_ID, ...row }))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
}

export function previewRoutines() {
  return [
    { id: 'demo-routine-1', user_id: PREVIEW_USER_ID, name: '晨间背单词 15 分钟', is_habit: true, created_at: iso(-15) },
    { id: 'demo-routine-2', user_id: PREVIEW_USER_ID, name: '喝够 6 杯水', is_habit: true, created_at: iso(-12) },
    { id: 'demo-routine-3', user_id: PREVIEW_USER_ID, name: '整理桌面', is_habit: true, created_at: iso(-9) },
    { id: 'demo-routine-4', user_id: PREVIEW_USER_ID, name: '读完《人类简史》第一章', is_habit: false, created_at: iso(-5) },
    { id: 'demo-routine-5', user_id: PREVIEW_USER_ID, name: '去图书馆借两本书', is_habit: false, created_at: iso(-8) },
  ]
}

export function previewRoutineLogs() {
  return [
    {
      id: 'demo-routine-log-1',
      user_id: PREVIEW_USER_ID,
      routine_id: 'demo-routine-1',
      day: dateKey(0),
      energy_awarded: 1,
      done_at: iso(0, 8),
    },
    {
      id: 'demo-routine-log-2',
      user_id: PREVIEW_USER_ID,
      routine_id: 'demo-routine-5',
      day: dateKey(-1),
      energy_awarded: 1,
      done_at: iso(-1, 16),
    },
  ]
}

export function previewProjects() {
  return [
    {
      id: 'demo-project-1',
      user_id: PREVIEW_USER_ID,
      name: '期末复习计划',
      duration: 'month',
      due_date: dateKey(12),
      box_type: 'bag',
      status: 'active',
      proof_note: null,
      completed_at: null,
      created_at: iso(-6),
    },
    {
      id: 'demo-project-2',
      user_id: PREVIEW_USER_ID,
      name: '读完《人类简史》',
      duration: 'week',
      due_date: dateKey(5),
      box_type: 'card',
      status: 'active',
      proof_note: null,
      completed_at: null,
      created_at: iso(-3),
    },
    {
      id: 'demo-project-3',
      user_id: PREVIEW_USER_ID,
      name: '课程小组展示',
      duration: 'week',
      due_date: dateKey(-1),
      box_type: 'card',
      status: 'done',
      proof_note: '完成 12 页展示并顺利答辩',
      completed_at: iso(-2),
      created_at: iso(-12),
    },
  ]
}

export function previewProject(projectId) {
  return previewProjects().find((project) => project.id === projectId) || null
}

export function previewProjectSteps() {
  const step = (id, projectId, name, depth, done, sort, createdAt) => ({
    id,
    user_id: PREVIEW_USER_ID,
    project_id: projectId,
    name,
    depth,
    done,
    sort_order: sort,
    created_at: createdAt,
  })
  return [
    // 期末复习计划
    step('demo-step-1', 'demo-project-1', '梳理重点', 0, false, 0, iso(-5)),
    step('demo-step-2', 'demo-project-1', '整理笔记', 1, false, 1, iso(-5)),
    step('demo-step-3', 'demo-project-1', '导出第一章思维导图', 2, true, 2, iso(-5)),
    step('demo-step-4', 'demo-project-1', '标出易错公式', 2, false, 3, iso(-5)),
    step('demo-step-5', 'demo-project-1', '刷题巩固', 1, false, 4, iso(-5)),
    step('demo-step-6', 'demo-project-1', '完成两套课后题', 2, false, 5, iso(-5)),
    step('demo-step-7', 'demo-project-1', '模拟冲刺', 0, false, 6, iso(-4)),
    step('demo-step-8', 'demo-project-1', '整卷模拟', 1, false, 7, iso(-4)),
    step('demo-step-9', 'demo-project-1', '限时完成一套真题', 2, false, 8, iso(-4)),
    step('demo-step-10', 'demo-project-1', '复盘错题', 2, false, 9, iso(-4)),
    // 读完《人类简史》
    step('demo-step-11', 'demo-project-2', '读完第一部分', 0, false, 0, iso(-2)),
    step('demo-step-12', 'demo-project-2', '第一至三章', 1, false, 1, iso(-2)),
    step('demo-step-13', 'demo-project-2', '读完第一章并写三句话摘要', 2, true, 2, iso(-2)),
    step('demo-step-14', 'demo-project-2', '读完第二章', 2, false, 3, iso(-2)),
    // 课程小组展示（已完成）
    step('demo-step-15', 'demo-project-3', '准备阶段', 0, true, 0, iso(-10)),
    step('demo-step-16', 'demo-project-3', '整理展示内容', 1, true, 1, iso(-10)),
    step('demo-step-17', 'demo-project-3', '完成展示初稿', 2, true, 2, iso(-10)),
    step('demo-step-18', 'demo-project-3', '完成展示终稿', 2, true, 3, iso(-10)),
  ]
}

export function previewProjectStepsOf(projectId) {
  return previewProjectSteps().filter((step) => step.project_id === projectId)
}

export function previewExploreState() {
  const today = dateKey(0)
  const cells = [
    '背 30 个单词',
    '整理书桌',
    '喝够 6 杯水',
    '散步 20 分钟',
    '读一章书',
    '写三件小确幸',
    '提前预习一节课',
    '拉伸 10 分钟',
    '早睡半小时',
  ]
  const tasks = [
    { id: 'study-1', domain: '学习进修', text: '专注学习或阅读 25 分钟，期间不碰手机', done: true },
    { id: 'life-1', domain: '生活自理', text: '整理床铺并把桌面收拾干净', done: true },
    { id: 'health-1', domain: '运动健康', text: '喝够 6 杯水', done: false },
    { id: 'mood-1', domain: '情绪能量', text: '写下今天的三件小确幸', done: false },
    { id: 'campus-1', domain: '人际校园', text: '给家人或老朋友发一条问候消息', done: false },
  ]
  return {
    today,
    grids: [
      {
        id: 'demo-grid-1',
        user_id: PREVIEW_USER_ID,
        day: today,
        cells,
        display_cells: cells,
        mode: 'normal',
        revealed: [],
        done: [0, 1, 2],
        reward: 15,
        rewarded: false,
        status: 'active',
        created_at: stamp(5),
      },
    ],
    lottery: {
      id: 'demo-lottery-1',
      user_id: PREVIEW_USER_ID,
      day: today,
      ticket_no: 2,
      tasks,
      lucky_numbers: [3, 7, 11, 14, 17, 5, 9, 7, 18, 2],
      scratched: false,
      rewarded: false,
      reward_energy: 0,
      reward_multiplier: 1,
      status: 'active',
      created_at: stamp(4),
    },
  }
}

export function previewCanvasData() {
  const now = Date.now()
  const customType = {
    id: 'demo-ct-1',
    name: '复盘',
    color: '#6faa7f',
    icon: '✿',
    createdAt: now + 9,
  }
  const nodes = [
    {
      id: 'demo-node-goal',
      type: 'goal',
      title: '本学期绩点 3.5+',
      priority: 'high',
      x: 70,
      y: 130,
      createdAt: now,
      status: 'doing',
      motivation: '给自己多一个选择',
      dueDate: dateKey(30),
    },
    {
      id: 'demo-node-project',
      type: 'project',
      title: '期末复习计划',
      priority: 'high',
      x: 360,
      y: 110,
      createdAt: now + 1,
      status: 'doing',
      progressMode: 'auto',
      progress: 40,
      dueDate: dateKey(12),
      nextStep: '整理第一章脑图',
      note: '按科目逐章推进',
    },
    {
      id: 'demo-node-task',
      type: 'task',
      title: '整理第一章脑图',
      priority: 'medium',
      x: 660,
      y: 70,
      createdAt: now + 2,
      status: 'todo',
      dueDate: dateKey(2),
      note: '标出易错公式',
    },
    {
      id: 'demo-node-routine',
      type: 'routine',
      title: '晨间背单词 15 分钟',
      priority: null,
      x: 660,
      y: 230,
      createdAt: now + 3,
      freqMode: 'daily',
      freqCount: 3,
      freqCustom: '',
      done: false,
      note: '起床后第一件事',
    },
    {
      id: 'demo-node-note',
      type: 'note',
      title: '灵感便签',
      priority: null,
      x: 360,
      y: 340,
      createdAt: now + 4,
      content: '把大目标拆成今天就能做的一小步。',
      color: '#fff9e8',
    },
    {
      id: 'demo-node-custom',
      type: 'custom',
      title: '每周复盘',
      priority: null,
      x: 960,
      y: 150,
      createdAt: now + 5,
      customName: '复盘',
      color: customType.color,
      icon: customType.icon,
      note: '周日晚 8 点回顾本周',
    },
  ]
  const edges = [
    { id: 'demo-edge-1', from: 'demo-node-goal', to: 'demo-node-project', relation: 'advance', createdAt: now + 6 },
    { id: 'demo-edge-2', from: 'demo-node-project', to: 'demo-node-task', relation: 'advance', createdAt: now + 7 },
    { id: 'demo-edge-3', from: 'demo-node-routine', to: 'demo-node-project', relation: 'support', createdAt: now + 8 },
  ]
  return {
    nodes,
    edges,
    customTypes: [customType],
    view: { x: 0, y: 0, scale: 0.9 },
  }
}
