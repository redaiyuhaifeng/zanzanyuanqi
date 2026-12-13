import { supabase } from './supabase'
import { drawCard } from './gacha'
import { CHECKIN_ENERGY, ENERGY_THRESHOLD } from './constants'
import { currentStreak, isoWeekKey, weekDoneCount } from './stats'

export async function getProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error
  return data
}

// 正常情况下由数据库触发器创建；这里做一次兜底，避免触发器未装时白屏
export async function ensureProfile(user) {
  const existing = await getProfile(user.id)
  if (existing) return existing

  const nickname = (user.email || '元气同学').split('@')[0]
  const { data, error } = await supabase
    .from('profiles')
    .insert({ id: user.id, nickname })
    .select()
    .single()

  if (error) throw error
  return data
}

// 改用户名：只改动 nickname，其它字段不碰
export async function updateNickname(userId, nickname) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ nickname })
    .eq('id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

// ---------------- 目标 ----------------

export async function listGoals() {
  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function createGoal(userId, { title, type }) {
  const { data, error } = await supabase
    .from('goals')
    .insert({ user_id: userId, title, type })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteGoal(goalId) {
  const { error } = await supabase.from('goals').delete().eq('id', goalId)
  if (error) throw error
}

// ---------------- 事件（任务） ----------------

export async function listTasks() {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function createTask(
  userId,
  {
    goalId = null,
    name,
    type,
    energyValue,
    category = 'other',
    urgency = 'mid',
    note = '',
    assignee = '',
    deliverable = '',
    dueDate = null,
    status = 'todo',
    isDone = false,
    doneAt = null,
  },
) {
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      goal_id: goalId,
      name,
      type,
      energy_value: energyValue,
      category,
      urgency,
      note,
      assignee,
      deliverable,
      due_date: dueDate,
      status,
      is_done: isDone,
      done_at: doneAt,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteTask(taskId) {
  const { error } = await supabase.from('tasks').delete().eq('id', taskId)
  if (error) throw error
}

// 只改传进来的字段：改名 / 轻重 / 元气 / 分类 / 紧急 / 备注 / 交付物 / 日期 / 状态
export async function updateTask(taskId, patch) {
  const columns = {
    name: patch.name,
    type: patch.type,
    energy_value: patch.energyValue,
    category: patch.category,
    urgency: patch.urgency,
    note: patch.note,
    assignee: patch.assignee,
    deliverable: patch.deliverable,
    due_date: patch.dueDate,
    status: patch.status,
  }

  Object.keys(columns).forEach((key) => {
    if (columns[key] === undefined) delete columns[key]
  })

  const { error } = await supabase.from('tasks').update(columns).eq('id', taskId)
  if (error) throw error
}

// ---------------- 子任务（WBS） ----------------

export async function listTaskSteps() {
  const { data, error } = await supabase
    .from('task_steps')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) throw error
  return data ?? []
}

// 编辑时整组覆盖：先删后插，顺序按下标写进 sort_order
export async function replaceTaskSteps(userId, taskId, steps) {
  const { error: clearError } = await supabase
    .from('task_steps')
    .delete()
    .eq('task_id', taskId)

  if (clearError) throw clearError
  if (!steps.length) return []

  const { data, error } = await supabase
    .from('task_steps')
    .insert(
      steps.map((step, index) => ({
        user_id: userId,
        task_id: taskId,
        name: step.name,
        done: Boolean(step.done),
        sort_order: index,
      })),
    )
    .select()

  if (error) throw error
  return data ?? []
}

export async function updateTaskStep(stepId, done) {
  const { error } = await supabase
    .from('task_steps')
    .update({ done })
    .eq('id', stepId)

  if (error) throw error
}

// ---------------- 打卡 ----------------

// 完成一个事件：写任务状态、打卡流水、元气流水、更新元气
// 重事件不产生元气，返回 needsGacha 让页面立刻开盒
export async function completeTask(userId, task) {
  const now = new Date().toISOString()

  const { data: updated, error: taskError } = await supabase
    .from('tasks')
    .update({ is_done: true, done_at: now, status: 'done' })
    .eq('id', task.id)
    .eq('is_done', false)
    .select('id')

  if (taskError) throw taskError
  if (!updated || updated.length === 0) throw new Error('这个事件已经完成过了')

  const { error: checkinError } = await supabase
    .from('checkins')
    .insert({ user_id: userId, task_id: task.id })

  if (checkinError) throw checkinError

  const energyGained = task.type === 'heavy' ? 0 : task.energy_value || 0
  let energy = null

  if (energyGained > 0) {
    const profile = await getProfile(userId)
    energy = (profile?.energy ?? 0) + energyGained

    const { error: ledgerError } = await supabase.from('energy_ledger').insert({
      user_id: userId,
      delta: energyGained,
      reason: 'checkin',
      note: task.name,
    })
    if (ledgerError) throw ledgerError

    const { error: profileError } = await supabase
      .from('profiles')
      .update({ energy })
      .eq('id', userId)
    if (profileError) throw profileError
  }

  return { energy, energyGained, needsGacha: task.type === 'heavy' }
}

// ---------------- 每日打卡（手账日历） ----------------

// 只取日历要用的字段，按日期升序；RLS 保证只拿到自己的
export async function listDayCheckins() {
  const { data, error } = await supabase
    .from('day_checkins')
    .select('day, type, label, note')
    .order('day', { ascending: true })

  if (error) throw error
  return data ?? []
}

// 一天只允许一条：已存在就覆盖（不再加元气），首次打卡才 +1 元气并记流水
export async function saveDayCheckin(userId, { day, type, label, note }) {
  const { data: existing, error: findError } = await supabase
    .from('day_checkins')
    .select('day')
    .eq('user_id', userId)
    .eq('day', day)
    .maybeSingle()

  if (findError) throw findError

  const payload = { type, label: label || null, note: note || null }

  if (existing) {
    const { error } = await supabase
      .from('day_checkins')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('day', day)

    if (error) throw error
    return { created: false, energyGained: 0 }
  }

  const { error: insertError } = await supabase
    .from('day_checkins')
    .insert({
      user_id: userId,
      day,
      ...payload,
      energy_awarded: CHECKIN_ENERGY,
    })

  if (insertError) throw insertError

  // 和完成事件一样：先记元气流水，再更新元气总量
  const profile = await getProfile(userId)
  const energy = (profile?.energy ?? 0) + CHECKIN_ENERGY

  const { error: ledgerError } = await supabase.from('energy_ledger').insert({
    user_id: userId,
    delta: CHECKIN_ENERGY,
    reason: 'checkin',
    note: '每日打卡',
  })
  if (ledgerError) throw ledgerError

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ energy })
    .eq('id', userId)
  if (profileError) throw profileError

  return { created: true, energyGained: 2, energy }
}

// ---------------- 开盒 ----------------

export async function listGachaRecords(limit = null) {
  let query = supabase
    .from('gacha_records')
    .select('*')
    .order('created_at', { ascending: false })

  if (limit) query = query.limit(limit)

  const { data, error } = await query
  if (error) throw error
  return data ?? []
}

// 抽一张卡并入库；source: heavy / energy / ticket
export async function openGacha(userId, source = 'energy', { forceRare = false } = {}) {
  const records = await listGachaRecords()
  const ownedIds = records.map((record) => record.card_id)

  const result = drawCard({
    ownedIds,
    openedCount: records.length,
    forceRare,
  })

  const { error } = await supabase.from('gacha_records').insert({
    user_id: userId,
    card_id: result.card.id,
    rarity: result.rarity,
    source,
  })

  if (error) throw error
  return result
}

// 用 10 点元气兑换一次普通开盒
export async function spendEnergyForGacha(userId) {
  const profile = await getProfile(userId)
  if (!profile) throw new Error('找不到个人信息')

  if (profile.energy < ENERGY_THRESHOLD) {
    throw new Error(`元气还差 ${ENERGY_THRESHOLD - profile.energy} 点`)
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ energy: profile.energy - ENERGY_THRESHOLD })
    .eq('id', userId)
  if (profileError) throw profileError

  const { error: ledgerError } = await supabase.from('energy_ledger').insert({
    user_id: userId,
    delta: -ENERGY_THRESHOLD,
    reason: 'gacha',
    note: '兑换一次普通开盒',
  })
  if (ledgerError) throw ledgerError

  return openGacha(userId, 'energy')
}

// 消耗一张稀有券，必出稀有及以上
export async function useRareTicket(userId) {
  const profile = await getProfile(userId)
  if (!profile || profile.rare_tickets < 1) throw new Error('还没有稀有券')

  const { error } = await supabase
    .from('profiles')
    .update({ rare_tickets: profile.rare_tickets - 1 })
    .eq('id', userId)
  if (error) throw error

  return openGacha(userId, 'ticket', { forceRare: true })
}

// ---------------- 统计与里程碑 ----------------

export async function listCheckins() {
  const { data, error } = await supabase
    .from('checkins')
    .select('*')
    .order('done_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function listEnergyLedger() {
  const { data, error } = await supabase
    .from('energy_ledger')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

// 里程碑奖励：连续打卡 ≥ 7 天，或本周完成 ≥ 5 件，每周最多领 1 张稀有券
export async function claimMilestoneTicket(userId) {
  const [profile, checkins, tasks] = await Promise.all([
    getProfile(userId),
    listCheckins(),
    listTasks(),
  ])

  if (!profile) throw new Error('找不到个人信息')

  const weekKey = isoWeekKey()
  if (profile.last_ticket_week === weekKey) {
    return { granted: false, message: '本周已经领过一张稀有券了，下周再来。' }
  }

  const streak = currentStreak(checkins)
  const doneThisWeek = weekDoneCount(tasks)

  if (streak < 7 && doneThisWeek < 5) {
    return {
      granted: false,
      message: `连续打卡 ${streak}/7 天，或本周完成 ${doneThisWeek}/5 件，达成任一项就送券。`,
    }
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      rare_tickets: (profile.rare_tickets ?? 0) + 1,
      last_ticket_week: weekKey,
    })
    .eq('id', userId)

  if (error) {
    if (error.code === '42703') {
      throw new Error('数据库还差一列：请在 Supabase SQL Editor 里运行 schema.sql 中的补列语句')
    }
    throw error
  }

  return { granted: true, message: '稀有券 +1，可以在图鉴页直接开盒。' }
}
