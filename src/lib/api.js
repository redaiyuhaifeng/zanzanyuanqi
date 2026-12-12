import { supabase } from './supabase'
import { drawCard } from './gacha'
import { ENERGY_THRESHOLD } from './constants'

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

export async function createTask(userId, { goalId, name, type, energyValue }) {
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      goal_id: goalId,
      name,
      type,
      energy_value: energyValue,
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

// ---------------- 打卡 ----------------

// 完成一个事件：写任务状态、打卡流水、元气流水、更新元气
// 重事件不产生元气，返回 needsGacha 让页面立刻开盒
export async function completeTask(userId, task) {
  const now = new Date().toISOString()

  const { data: updated, error: taskError } = await supabase
    .from('tasks')
    .update({ is_done: true, done_at: now })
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
