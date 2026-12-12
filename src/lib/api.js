import { supabase } from './supabase'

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
