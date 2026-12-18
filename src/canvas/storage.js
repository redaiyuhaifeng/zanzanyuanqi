// 画布云端存储层：Supabase 读写 + 防抖批量保存
// 所有查询与删除都显式带 user_id 过滤，并依赖表的 RLS（user_id = auth.uid()）双重隔离。
import { supabase } from '../lib/supabase'

const SAVE_DEBOUNCE_MS = 400
const SCALE_MIN = 0.4
const SCALE_MAX = 2
const TABLES = {
  nodes: 'canvas_nodes',
  edges: 'canvas_edges',
  customTypes: 'canvas_custom_types',
  view: 'user_canvas_view',
}

function num(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function toIso(value, fallbackIso) {
  if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString()
  if (typeof value === 'string' && value) {
    const parsed = Date.parse(value)
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString()
  }
  return fallbackIso
}

function parseMs(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value) {
    const parsed = Date.parse(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

function clampView(view) {
  return {
    x: num(view && view.x, 0),
    y: num(view && view.y, 0),
    scale: Math.max(SCALE_MIN, Math.min(SCALE_MAX, num(view && view.scale, 1))),
  }
}

function validString(value) {
  return typeof value === 'string' && value ? value : null
}

// 节点 state -> canvas_nodes 行（text 列：便签存 content，项目存 nextStep）
function nodeToRow(node, userId, nowIso) {
  const type = node.type === 'wish' ? 'goal' : node.type
  const isProject = type === 'project'
  const isRoutine = type === 'routine'
  const status =
    type === 'project' || type === 'task' || type === 'goal'
      ? typeof node.status === 'string' && node.status
        ? node.status
        : type === 'goal'
          ? 'want'
          : 'todo'
      : isRoutine
        ? node.done
          ? 'done'
          : 'todo'
        : null

  let progress = null
  if (isProject) progress = Math.max(0, Math.min(100, Math.round(num(node.progress, 0))))

  let text = null
  if (type === 'note') text = typeof node.content === 'string' ? node.content : ''
  else if (isProject) text = typeof node.nextStep === 'string' ? node.nextStep : ''

  const row = {
    id: node.id,
    user_id: userId,
    type,
    title: typeof node.title === 'string' ? node.title : '',
    note: typeof node.note === 'string' ? node.note : null,
    status,
    progress,
    progress_mode: isProject ? (node.progressMode === 'manual' ? 'manual' : 'auto') : null,
    priority: typeof node.priority === 'string' && node.priority ? node.priority : null,
    due_date:
      type === 'project' || type === 'task' || type === 'goal'
        ? validString(node.dueDate)
        : null,
    freq_mode: isRoutine ? node.freqMode || 'daily' : null,
    freq_count: isRoutine ? Math.round(num(node.freqCount, 3)) : null,
    freq_custom: isRoutine && typeof node.freqCustom === 'string' ? node.freqCustom : null,
    motivation: type === 'goal' ? (typeof node.motivation === 'string' ? node.motivation : '') : null,
    time_range: validString(node.timeRange),
    text,
    color: validString(node.color),
    icon: type === 'custom' ? validString(node.icon) : null,
    custom_name:
      type === 'custom'
        ? typeof node.customName === 'string' && node.customName
          ? node.customName
          : '自定义'
        : null,
    x: num(node.x, 0),
    y: num(node.y, 0),
    created_at: toIso(node.createdAt, nowIso),
    updated_at: nowIso,
  }
  return row
}

function rowToRawNode(row) {
  const type = row.type === 'wish' ? 'goal' : row.type
  const base = {
    id: row.id,
    type,
    title: row.title || '',
    priority: validString(row.priority),
    x: num(row.x, 0),
    y: num(row.y, 0),
    createdAt: parseMs(row.created_at, Date.now()),
  }
  if (type === 'project') {
    Object.assign(base, {
      status: row.status || 'todo',
      progressMode: row.progress_mode === 'manual' ? 'manual' : 'auto',
      progress: num(row.progress, 0),
      dueDate: row.due_date || '',
      nextStep: row.text || '',
      note: row.note || '',
    })
  } else if (type === 'task') {
    Object.assign(base, {
      status: row.status || 'todo',
      dueDate: row.due_date || '',
      note: row.note || '',
    })
  } else if (type === 'routine') {
    Object.assign(base, {
      freqMode: row.freq_mode || 'daily',
      freqCount: num(row.freq_count, 3),
      freqCustom: row.freq_custom || '',
      done: row.status === 'done',
      note: row.note || '',
    })
  } else if (type === 'goal') {
    Object.assign(base, {
      status: row.status || 'want',
      motivation: row.motivation || '',
      dueDate: row.due_date || '',
      timeRange: row.time_range || '',
    })
  } else if (type === 'note') {
    Object.assign(base, {
      content: row.text || '',
      color: validString(row.color) || undefined,
    })
  } else if (type === 'custom') {
    Object.assign(base, {
      customName: row.custom_name || '自定义',
      color: validString(row.color) || undefined,
      icon: row.icon || undefined,
      note: row.note || '',
    })
  }
  return base
}

function edgeToRow(edge, userId, nowIso) {
  return {
    id: edge.id,
    user_id: userId,
    from_node_id: edge.from,
    to_node_id: edge.to,
    relation: typeof edge.relation === 'string' && edge.relation ? edge.relation : null,
    created_at: toIso(edge.createdAt, nowIso),
  }
}

function rowToRawEdge(row) {
  return {
    id: row.id,
    from: row.from_node_id,
    to: row.to_node_id,
    relation: row.relation || undefined,
    createdAt: parseMs(row.created_at, undefined),
  }
}

function customTypeToRow(customType, userId, nowIso, index) {
  return {
    id: customType.id,
    user_id: userId,
    name: customType.name,
    color: validString(customType.color),
    icon: validString(customType.icon),
    created_at: toIso(customType.createdAt, nowIso) || new Date(Date.parse(nowIso) + index).toISOString(),
  }
}

function rowToRawCustomType(row) {
  return {
    id: row.id,
    name: row.name,
    color: validString(row.color) || undefined,
    icon: row.icon || undefined,
    createdAt: parseMs(row.created_at, Date.now()),
  }
}

function buildSnapshot(userId, state) {
  const nowIso = new Date().toISOString()
  const nodes = (state.nodes || []).filter((node) => node && typeof node.id === 'string').map((node) => nodeToRow(node, userId, nowIso))
  const edges = (state.edges || []).filter((edge) => edge && typeof edge.id === 'string').map((edge) => edgeToRow(edge, userId, nowIso))
  const customTypes = (state.customTypes || []).filter((ct) => ct && typeof ct.name === 'string').map((ct, index) => customTypeToRow(ct, userId, nowIso, index))
  const view = clampView(state.view)
  return { nodes, edges, customTypes, view, savedAt: nowIso }
}

// 批量写入：先补节点再补连线，先删连线再删节点，避免外键约束冲突
async function persistSnapshot(userId, snapshot, lastIds) {
  if (!userId) throw new Error('缺少用户信息')
  if (!supabase) throw new Error('Supabase 未配置')

  const current = {
    nodes: new Set(snapshot.nodes.map((row) => row.id)),
    edges: new Set(snapshot.edges.map((row) => row.id)),
    customTypes: new Set(snapshot.customTypes.map((row) => row.id)),
  }
  const removedNodeIds = [...lastIds.nodes].filter((id) => !current.nodes.has(id))
  const removedEdgeIds = [...lastIds.edges].filter((id) => !current.edges.has(id))
  const removedTypeIds = [...lastIds.customTypes].filter((id) => !current.customTypes.has(id))

  if (snapshot.nodes.length) {
    const { error } = await supabase.from(TABLES.nodes).upsert(snapshot.nodes, { onConflict: 'user_id,id' })
    if (error) throw error
  }

  if (removedEdgeIds.length) {
    const { error } = await supabase
      .from(TABLES.edges)
      .delete()
      .eq('user_id', userId)
      .in('id', removedEdgeIds)
    if (error) throw error
  }

  if (snapshot.edges.length) {
    const { error } = await supabase.from(TABLES.edges).upsert(snapshot.edges, { onConflict: 'user_id,id' })
    if (error) throw error
  }

  if (removedNodeIds.length) {
    const { error } = await supabase
      .from(TABLES.nodes)
      .delete()
      .eq('user_id', userId)
      .in('id', removedNodeIds)
    if (error) throw error
  }

  if (snapshot.customTypes.length) {
    const { error } = await supabase
      .from(TABLES.customTypes)
      .upsert(snapshot.customTypes, { onConflict: 'user_id,id' })
    if (error) throw error
  }

  if (removedTypeIds.length) {
    const { error } = await supabase
      .from(TABLES.customTypes)
      .delete()
      .eq('user_id', userId)
      .in('id', removedTypeIds)
    if (error) throw error
  }

  const { error: viewError } = await supabase
    .from(TABLES.view)
    .upsert(
      {
        user_id: userId,
        x: snapshot.view.x,
        y: snapshot.view.y,
        scale: snapshot.view.scale,
        updated_at: snapshot.savedAt,
      },
      { onConflict: 'user_id' },
    )
  if (viewError) throw viewError

  lastIds.nodes = current.nodes
  lastIds.edges = current.edges
  lastIds.customTypes = current.customTypes
}

export function createCanvasStore(userId, { onError } = {}) {
  let timer = 0
  let pendingState = null
  let queue = Promise.resolve()
  let disposed = false
  const lastIds = { nodes: new Set(), edges: new Set(), customTypes: new Set() }

  async function load() {
    if (!userId) throw new Error('缺少用户信息')
    if (!supabase) throw new Error('Supabase 未配置')

    const [nodesRes, edgesRes, typesRes, viewRes] = await Promise.all([
      supabase
        .from(TABLES.nodes)
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from(TABLES.edges)
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from(TABLES.customTypes)
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from(TABLES.view)
        .select('x, y, scale')
        .eq('user_id', userId)
        .maybeSingle(),
    ])

    if (nodesRes.error) throw nodesRes.error
    if (edgesRes.error) throw edgesRes.error
    if (typesRes.error) throw typesRes.error
    if (viewRes.error) throw viewRes.error

    const nodeRows = nodesRes.data ?? []
    const edgeRows = edgesRes.data ?? []
    const typeRows = typesRes.data ?? []

    lastIds.nodes = new Set(nodeRows.map((row) => row.id))
    lastIds.edges = new Set(edgeRows.map((row) => row.id))
    lastIds.customTypes = new Set(typeRows.map((row) => row.id))

    return {
      nodes: nodeRows.map(rowToRawNode),
      edges: edgeRows.map(rowToRawEdge),
      customTypes: typeRows.map(rowToRawCustomType),
      view: viewRes.data
        ? clampView(viewRes.data)
        : { x: 0, y: 0, scale: 1 },
    }
  }

  function scheduleSave(state) {
    if (!userId || disposed) return
    pendingState = state
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = 0
      flush()
    }, SAVE_DEBOUNCE_MS)
  }

  function flush() {
    if (timer) {
      clearTimeout(timer)
      timer = 0
    }
    if (!pendingState) return queue
    const stateForRetry = pendingState
    pendingState = null

    let snapshot
    try {
      snapshot = buildSnapshot(userId, stateForRetry)
    } catch (error) {
      pendingState = stateForRetry
      if (onError) onError(error)
      return queue
    }

    queue = queue
      .then(() => persistSnapshot(userId, snapshot, lastIds))
      .catch((error) => {
        // 保存失败：不改动画布状态，保留待重试引用，下次保存 / 离开页面时再试
        if (!pendingState) pendingState = stateForRetry
        if (onError) onError(error)
      })
    return queue
  }

  function dispose() {
    disposed = true
  }

  return {
    load,
    scheduleSave,
    flush,
    dispose,
  }
}
