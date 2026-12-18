import { supabase } from './supabase'
import { blockPreviewAction, isPreviewActive } from './preview'
import * as previewData from './previewData'
import { drawCard, drawShopItem } from './gacha'
import {
  BOX_TYPES,
  CHECKIN_ENERGY,
  ENERGY_THRESHOLD,
  MONTH_CARD_MILESTONES,
  PROJECT_STEP_ENERGY,
  ROUTINE_ENERGY,
  ROUTINE_ENERGY_LIMIT,
} from './constants'
import { currentStreak, isoWeekKey, weekDoneCount } from './stats'
import { collectionLevel, collectionPoints, LEVEL_REWARD_ENERGY, SHOP_GOODS } from '../data/collection'

export async function getProfile(userId) {
  if (isPreviewActive()) return previewData.previewProfile()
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
  if (isPreviewActive()) return previewData.previewProfile()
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
  if (isPreviewActive()) return blockPreviewAction()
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
  if (isPreviewActive()) return previewData.previewGoals()
  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function createGoal(userId, { title, type }) {
  if (isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase
    .from('goals')
    .insert({ user_id: userId, title, type })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteGoal(goalId) {
  if (isPreviewActive()) return blockPreviewAction()
  const { error } = await supabase.from('goals').delete().eq('id', goalId)
  if (error) throw error
}

// ---------------- 事件（任务） ----------------

export async function listTasks() {
  if (isPreviewActive()) return previewData.previewTasks()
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
  if (isPreviewActive()) return blockPreviewAction()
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
  if (isPreviewActive()) return blockPreviewAction()
  const { error } = await supabase.from('tasks').delete().eq('id', taskId)
  if (error) throw error
}

// 只改传进来的字段：改名 / 轻重 / 元气 / 分类 / 紧急 / 备注 / 交付物 / 日期 / 状态
export async function updateTask(taskId, patch) {
  if (isPreviewActive()) return blockPreviewAction()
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
  if (isPreviewActive()) return previewData.previewTaskSteps()
  const { data, error } = await supabase
    .from('task_steps')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) throw error
  return data ?? []
}

// 编辑时整组覆盖：先删后插，顺序按下标写进 sort_order
export async function replaceTaskSteps(userId, taskId, steps) {
  if (isPreviewActive()) return blockPreviewAction()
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
  if (isPreviewActive()) return blockPreviewAction()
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
  if (isPreviewActive()) return blockPreviewAction()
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
  if (isPreviewActive()) return previewData.previewDayCheckins()
  const { data, error } = await supabase
    .from('day_checkins')
    .select('day, type, label, note')
    .order('day', { ascending: true })

  if (error) throw error
  return data ?? []
}

// 一天只允许一条：已存在就覆盖（不再加元气），首次打卡才 +1 元气并记流水
export async function saveDayCheckin(userId, { day, type, label, note }) {
  if (isPreviewActive()) return blockPreviewAction()
  const [existingResult, profile] = await Promise.all([
    supabase
      .from('day_checkins')
      .select('day')
      .eq('user_id', userId)
      .eq('day', day)
      .maybeSingle(),
    getProfile(userId),
  ])

  if (existingResult.error) throw existingResult.error

  const payload = { type, label: label || null, note: note || null }

  if (existingResult.data) {
    const { error } = await supabase
      .from('day_checkins')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('day', day)

    if (error) throw error
    return { created: false, energyGained: 0, energy: profile?.energy ?? 0 }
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

  // 和完成事件一样：先记元气流水，再更新元气总量（两步互不依赖，并行发）
  const energy = (profile?.energy ?? 0) + CHECKIN_ENERGY
  const [ledgerResult, profileResult] = await Promise.all([
    supabase.from('energy_ledger').insert({
      user_id: userId,
      delta: CHECKIN_ENERGY,
      reason: 'checkin',
      note: '每日打卡',
    }),
    supabase
      .from('profiles')
      .update({ energy })
      .eq('id', userId),
  ])
  if (ledgerResult.error) throw ledgerResult.error
  if (profileResult.error) throw profileResult.error

  return { created: true, energyGained: CHECKIN_ENERGY, energy }
}

function monthDaysOf(month) {
  const [year, monthIndex] = month.split('-').map(Number)
  if (!year || !monthIndex) return 0
  return new Date(year, monthIndex, 0).getDate()
}

// 月度打卡节点奖励：当月打卡到 7/14/21/28 天各发一张盲卡，满当月天数发盲袋。
// 用 checkin_month_rewards 主键去重，重复调用不会重复发；奖励直接放进待拆。
export async function syncMonthCheckinRewards(userId, month, monthCount) {
  if (isPreviewActive()) return { granted: [], items: [] }
  if (!month || !Number.isFinite(monthCount)) return { granted: [], items: [] }
  const monthDays = monthDaysOf(month)
  if (!monthDays) return { granted: [], items: [] }

  const reached = []
  MONTH_CARD_MILESTONES.filter((day) => day < monthDays && monthCount >= day).forEach((day) => {
    reached.push({ month, milestone: `day-${day}`, kind: 'card' })
  })
  if (monthCount >= monthDays) reached.push({ month, milestone: 'full', kind: 'bag' })
  if (reached.length === 0) return { granted: [], items: [] }

  const { data: claimed, error: claimError } = await supabase
    .from('checkin_month_rewards')
    .upsert(
      reached.map((item) => ({ user_id: userId, ...item })),
      { onConflict: 'user_id,month,milestone', ignoreDuplicates: true },
    )
    .select('month, milestone, kind')
  if (claimError) {
    if (claimError.code === '42P01' || /relation .* does not exist/i.test(claimError.message || '')) {
      throw new Error('月度签到奖励还差一张表：请在 Supabase → SQL Editor 里重新运行 supabase/schema.sql（可重复执行）')
    }
    throw claimError
  }
  if (!claimed || claimed.length === 0) return { granted: [], items: [] }

  const { data: items, error: itemError } = await supabase
    .from('shop_items')
    .insert(claimed.map((row) => ({ user_id: userId, kind: row.kind })))
    .select('*')
  if (itemError) {
    await supabase
      .from('checkin_month_rewards')
      .delete()
      .eq('user_id', userId)
      .eq('month', month)
      .in('milestone', claimed.map((row) => row.milestone))
    throw itemError
  }

  return { granted: claimed.map((row) => row.kind), items: items ?? [] }
}

// ---------------- 开盒 ----------------

export async function listGachaRecords(limit = null) {
  if (isPreviewActive()) return previewData.previewGachaRecords()
  let query = supabase
    .from('gacha_records')
    .select('*')
    .order('created_at', { ascending: false })

  if (limit) query = query.limit(limit)

  const { data, error } = await query
  if (error) throw error
  return data ?? []
}

// 收藏获得记录（积分按记录累加）
export async function listCollectionRecords() {
  if (isPreviewActive()) return previewData.previewCollectionRecords()
  const { data, error } = await supabase
    .from('collection_records')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

// 收藏积分跨过整百：按跨过的级数补发 66 元气/级，并记下已结算等级
async function settleLevelReward(userId, totalPoints) {
  const level = collectionLevel(totalPoints)
  const profile = await getProfile(userId)
  const settledLevel = profile?.collection_level ?? 1
  if (level <= settledLevel) return 0

  const energyReward = (level - settledLevel) * LEVEL_REWARD_ENERGY

  const { error: ledgerError } = await supabase.from('energy_ledger').insert({
    user_id: userId,
    delta: energyReward,
    reason: 'reward',
    note: `收藏等级升到 Lv.${level}`,
  })
  if (ledgerError) throw ledgerError

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ energy: (profile?.energy ?? 0) + energyReward, collection_level: level })
    .eq('id', userId)
  if (profileError) throw profileError

  return energyReward
}

// 记一件展品：首次按品质给分、重复减半；跨过整百积分自动升一级并发 66 元气
async function recordCollectionItem(userId, { itemType, itemId, quality = 'normal', source = 'gacha' }, previousRecords = null) {
  const previous = previousRecords ?? (await listCollectionRecords())
  const isDuplicate = previous.some(
    (record) => record.item_type === itemType && record.item_id === itemId,
  )
  const points = collectionPoints(itemType, quality, isDuplicate)

  const { error: insertError } = await supabase.from('collection_records').insert({
    user_id: userId,
    item_type: itemType,
    item_id: itemId,
    quality,
    points,
    is_duplicate: isDuplicate,
    source,
  })
  if (insertError) throw insertError

  const totalPoints = previous.reduce((sum, record) => sum + (record.points || 0), 0) + points
  const level = collectionLevel(totalPoints)
  const energyReward = await settleLevelReward(userId, totalPoints)

  return { points, isDuplicate, totalPoints, level, energyReward }
}

// 抽一张卡并入库；source: heavy / energy / ticket / project
export async function openGacha(userId, source = 'energy', { forceRare = false } = {}) {
  if (isPreviewActive()) return blockPreviewAction()
  const [records, owned] = await Promise.all([
    listGachaRecords(),
    listCollectionRecords(),
  ])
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

  const collection = await recordCollectionItem(
    userId,
    {
      itemType: 'card',
      itemId: result.card.id,
      quality: result.card.quality || 'normal',
      source,
    },
    owned,
  )

  return { ...result, collection }
}

// 用 10 点元气兑换一次普通开盒
export async function spendEnergyForGacha(userId) {
  if (isPreviewActive()) return blockPreviewAction()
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
  if (isPreviewActive()) return blockPreviewAction()
  const profile = await getProfile(userId)
  if (!profile || profile.rare_tickets < 1) throw new Error('还没有稀有券')

  const { error } = await supabase
    .from('profiles')
    .update({ rare_tickets: profile.rare_tickets - 1 })
    .eq('id', userId)
  if (error) throw error

  return openGacha(userId, 'ticket', { forceRare: true })
}

// ---------------- 店铺 ----------------

// 待拆物品（未拆开的，按购买先后）
export async function listShopItems() {
  if (isPreviewActive()) return previewData.previewShopItems()
  const { data, error } = await supabase
    .from('shop_items')
    .select('*')
    .eq('status', 'unopened')
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

// 用元气买一个商品，先放进待拆，不立刻抽
export async function buyShopItem(userId, kind, count = 1) {
  if (isPreviewActive()) return blockPreviewAction()
  const goods = SHOP_GOODS.find((item) => item.kind === kind)
  if (!goods) throw new Error('找不到这个商品')

  const amount = Math.max(1, Math.floor(count))
  const totalPrice = goods.price * amount

  const profile = await getProfile(userId)
  if (!profile) throw new Error('找不到个人信息')
  const energy = profile.energy ?? 0
  if (energy < totalPrice) {
    throw new Error(`元气不足，无法购买（还差 ${totalPrice - energy} 元气）`)
  }

  const nextEnergy = energy - totalPrice
  const rows = Array.from({ length: amount }, () => ({ user_id: userId, kind }))
  const [profileResult, ledgerResult, itemResult] = await Promise.all([
    supabase
      .from('profiles')
      .update({ energy: nextEnergy })
      .eq('id', userId),
    supabase.from('energy_ledger').insert({
      user_id: userId,
      delta: -totalPrice,
      reason: 'gacha',
      note: amount > 1 ? `购买${goods.label}×${amount}` : `购买${goods.label}`,
    }),
    supabase.from('shop_items').insert(rows).select('*'),
  ])
  if (profileResult.error) throw profileResult.error
  if (ledgerResult.error) throw ledgerResult.error
  if (itemResult.error) throw itemResult.error

  return { energy: nextEnergy, count: amount, items: itemResult.data ?? [] }
}

// 拆开 count 个同一种待拆物品：每个独立按概率抽，结果进收藏并计积分
export async function openShopItems(userId, kind, count = 1) {
  if (isPreviewActive()) return blockPreviewAction()
  const goods = SHOP_GOODS.find((item) => item.kind === kind)
  if (!goods) throw new Error('找不到这个商品')

  const amount = Math.max(1, Math.floor(count))
  const [allUnopened, previous, profile] = await Promise.all([
    listShopItems(),
    listCollectionRecords(),
    getProfile(userId),
  ])
  const unopened = allUnopened.filter((item) => item.kind === kind)
  if (unopened.length < amount) throw new Error('待拆数量不够')

  const batch = unopened.slice(0, amount)
  const owned = new Set(previous.map((record) => record.item_id))

  const collectionRows = []
  const gachaRows = []
  const results = []
  let totalPoints = previous.reduce((sum, record) => sum + (record.points || 0), 0)

  for (let i = 0; i < amount; i += 1) {
    const drawn = drawShopItem(kind, owned)
    const isDuplicate = owned.has(drawn.itemId)
    owned.add(drawn.itemId)

    const points = collectionPoints(drawn.itemType, drawn.quality, isDuplicate)
    totalPoints += points

    collectionRows.push({
      user_id: userId,
      item_type: drawn.itemType,
      item_id: drawn.itemId,
      quality: drawn.quality,
      points,
      is_duplicate: isDuplicate,
      source: 'shop',
    })

    if (drawn.itemType === 'card') {
      gachaRows.push({
        user_id: userId,
        card_id: drawn.itemId,
        rarity: drawn.card.rarity,
        source: 'energy',
      })
    }

    results.push({ ...drawn, points, isDuplicate })
  }

  const now = new Date().toISOString()
  const level = collectionLevel(totalPoints)
  const settledLevel = profile?.collection_level ?? 1
  const energyReward = level > settledLevel ? (level - settledLevel) * LEVEL_REWARD_ENERGY : 0
  const nextEnergy = (profile?.energy ?? 0) + energyReward

  const writes = [
    supabase
      .from('shop_items')
      .update({ status: 'opened', opened_at: now })
      .in('id', batch.map((item) => item.id)),
    supabase.from('collection_records').insert(collectionRows),
  ]
  if (gachaRows.length > 0) {
    writes.push(supabase.from('gacha_records').insert(gachaRows))
  }
  if (energyReward > 0) {
    writes.push(
      supabase.from('energy_ledger').insert({
        user_id: userId,
        delta: energyReward,
        reason: 'reward',
        note: `收藏等级升到 Lv.${level}`,
      }),
    )
    writes.push(
      supabase
        .from('profiles')
        .update({ energy: nextEnergy, collection_level: level })
        .eq('id', userId),
    )
  }

  const writeResults = await Promise.all(writes)
  const failed = writeResults.find((result) => result.error)
  if (failed) throw failed.error

  return {
    items: results,
    pointsGained: results.reduce((sum, item) => sum + item.points, 0),
    totalPoints,
    level,
    energyReward,
    energy: nextEnergy,
  }
}

// ---------------- 统计与里程碑 ----------------

export async function listCheckins() {
  if (isPreviewActive()) return previewData.previewCheckins()
  const { data, error } = await supabase
    .from('checkins')
    .select('*')
    .order('done_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function listEnergyLedger() {
  if (isPreviewActive()) return previewData.previewEnergyLedger()
  const { data, error } = await supabase
    .from('energy_ledger')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

// 里程碑奖励：连续打卡 ≥ 7 天，或本周完成 ≥ 5 件，每周最多领 1 张稀有券
export async function claimMilestoneTicket(userId) {
  if (isPreviewActive()) return blockPreviewAction()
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

// ---------------- 日常任务 ----------------

// 记元气流水 + 更新总量，日常与项目子任务共用
async function awardEnergy(userId, amount, reason, note) {
  const [ledgerResult, profile] = await Promise.all([
    supabase.from('energy_ledger').insert({
      user_id: userId,
      delta: amount,
      reason,
      note,
    }),
    getProfile(userId),
  ])
  if (ledgerResult.error) throw ledgerResult.error

  const energy = (profile?.energy ?? 0) + amount
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ energy })
    .eq('id', userId)
  if (profileError) throw profileError

  return energy
}

export async function listRoutines() {
  if (isPreviewActive()) return previewData.previewRoutines()
  const { data, error } = await supabase
    .from('routines')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function createRoutine(userId, { name, isHabit = false }) {
  if (isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase
    .from('routines')
    .insert({ user_id: userId, name, is_habit: isHabit })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateRoutine(routineId, patch) {
  if (isPreviewActive()) return blockPreviewAction()
  const columns = { name: patch.name, is_habit: patch.isHabit }
  Object.keys(columns).forEach((key) => {
    if (columns[key] === undefined) delete columns[key]
  })

  const { error } = await supabase.from('routines').update(columns).eq('id', routineId)
  if (error) throw error
}

export async function deleteRoutine(routineId) {
  if (isPreviewActive()) return blockPreviewAction()
  const { error } = await supabase.from('routines').delete().eq('id', routineId)
  if (error) throw error
}

// 日常的全部完成记录（每人数据量很小，一次取回，页面自己算今天 / 历史）
export async function listRoutineLogs() {
  if (isPreviewActive()) return previewData.previewRoutineLogs()
  const { data, error } = await supabase
    .from('routine_logs')
    .select('routine_id, day, energy_awarded, done_at')
    .order('day', { ascending: false })

  if (error) throw error
  return data ?? []
}

// 勾一个日常：当天没记录就插入；当天前 5 个各 +1 元气，第 6 个起只打勾
export async function completeRoutine(userId, routine, day) {
  if (isPreviewActive()) return blockPreviewAction()
  const [existingResult, countResult, profile] = await Promise.all([
    supabase
      .from('routine_logs')
      .select('id')
      .eq('routine_id', routine.id)
      .eq('day', day)
      .maybeSingle(),
    supabase
      .from('routine_logs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('day', day)
      .gt('energy_awarded', 0),
    getProfile(userId),
  ])

  if (existingResult.error) throw existingResult.error
  if (countResult.error) throw countResult.error
  if (existingResult.data) return { energyGained: 0, capped: false, repeated: true }

  const gained = (countResult.count ?? 0) < ROUTINE_ENERGY_LIMIT ? ROUTINE_ENERGY : 0

  const { error: insertError } = await supabase.from('routine_logs').insert({
    user_id: userId,
    routine_id: routine.id,
    day,
    energy_awarded: gained,
  })

  if (insertError) {
    // 两个页面同时点，唯一键会拦下第二条，当作已经完成
    if (insertError.code === '23505') return { energyGained: 0, capped: false, repeated: true }
    throw insertError
  }

  let energy = profile?.energy ?? 0
  if (gained > 0) {
    energy += gained
    const [ledgerResult, profileResult] = await Promise.all([
      supabase.from('energy_ledger').insert({
        user_id: userId,
        delta: gained,
        reason: 'checkin',
        note: routine.name,
      }),
      supabase
        .from('profiles')
        .update({ energy })
        .eq('id', userId),
    ])
    if (ledgerResult.error) throw ledgerResult.error
    if (profileResult.error) throw profileResult.error
  }

  return { energyGained: gained, capped: gained === 0, repeated: false, energy }
}

// ---------------- 项目 ----------------

// 列表不带 proof_image：成果图可能几十 KB，只在打开详情时取
export async function listProjects() {
  if (isPreviewActive()) return previewData.previewProjects()
  const { data, error } = await supabase
    .from('projects')
    .select('id, user_id, name, duration, due_date, box_type, status, proof_note, completed_at, created_at')
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function getProject(projectId) {
  if (isPreviewActive()) return previewData.previewProject(projectId)
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function createProject(userId, { name, duration, dueDate, boxType }) {
  if (isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase
    .from('projects')
    .insert({
      user_id: userId,
      name,
      duration,
      due_date: dueDate,
      box_type: boxType,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateProject(projectId, patch) {
  if (isPreviewActive()) return blockPreviewAction()
  const columns = { name: patch.name, duration: patch.duration, due_date: patch.dueDate }
  Object.keys(columns).forEach((key) => {
    if (columns[key] === undefined) delete columns[key]
  })

  const { error } = await supabase.from('projects').update(columns).eq('id', projectId)
  if (error) throw error
}

export async function deleteProject(projectId) {
  if (isPreviewActive()) return blockPreviewAction()
  const { error } = await supabase.from('projects').delete().eq('id', projectId)
  if (error) throw error
}

export async function listProjectSteps() {
  if (isPreviewActive()) return previewData.previewProjectSteps()
  const { data, error } = await supabase
    .from('project_steps')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function listProjectStepsOf(projectId) {
  if (isPreviewActive()) return previewData.previewProjectStepsOf(projectId)
  const { data, error } = await supabase
    .from('project_steps')
    .select('*')
    .eq('project_id', projectId)
    .order('sort_order', { ascending: true })

  if (error) throw error
  return data ?? []
}

// 子任务顺序重排：只在「按位置插入」后调用，把整组的 sort_order 重新写成 0..n
export async function updateProjectStepOrder(orderedIds) {
  if (isPreviewActive()) return blockPreviewAction()
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from('project_steps').update({ sort_order: index }).eq('id', id),
    ),
  )

  const failed = results.find((result) => result.error)
  if (failed) throw failed.error
}

// 父级联动：第三层全勾 → 第二层自动打勾；第二层全勾 → 第一层自动打勾。
// 父级打勾不给元气，元气只在第三层勾选时发。
export async function syncProjectParents(projectId) {
  if (isPreviewActive()) return blockPreviewAction()
  const steps = await listProjectStepsOf(projectId)
  const updates = []

  let i = 0
  while (i < steps.length) {
    if (steps[i].depth !== 0) {
      i += 1
      continue
    }

    const phase = steps[i]
    const tasks = []
    let j = i + 1

    while (j < steps.length && steps[j].depth !== 0) {
      if (steps[j].depth === 1) {
        const task = steps[j]
        const leaves = []
        let k = j + 1

        while (k < steps.length && steps[k].depth > 1) {
          leaves.push(steps[k])
          k += 1
        }

        tasks.push({ task, leaves })
        j = k
      } else {
        j += 1
      }
    }

    tasks.forEach(({ task, leaves }) => {
      const done = leaves.length > 0 && leaves.every((leaf) => leaf.done)
      if (Boolean(task.done) !== done) updates.push({ id: task.id, done })
    })

    const phaseDone = tasks.length > 0 && tasks.every(({ leaves }) => leaves.length > 0 && leaves.every((leaf) => leaf.done))
    if (Boolean(phase.done) !== phaseDone) updates.push({ id: phase.id, done: phaseDone })

    i = j
  }

  const results = await Promise.all(
    updates.map((item) =>
      supabase.from('project_steps').update({ done: item.done }).eq('id', item.id),
    ),
  )

  const failed = results.find((result) => result.error)
  if (failed) throw failed.error

  return updates.length
}

export async function addProjectStep(userId, projectId, name, sortOrder = 0, depth = 0) {
  if (isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase
    .from('project_steps')
    .insert({
      user_id: userId,
      project_id: projectId,
      name,
      sort_order: sortOrder,
      depth,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

// 新建项目时一次性写入前置拆解的三层 WBS
export async function addProjectSteps(userId, projectId, steps) {
  if (isPreviewActive()) return blockPreviewAction()
  if (!steps || steps.length === 0) return []

  const { data, error } = await supabase
    .from('project_steps')
    .insert(
      steps.map((step, index) => ({
        user_id: userId,
        project_id: projectId,
        name: step.name,
        depth: step.depth || 0,
        sort_order: index,
      })),
    )
    .select()

  if (error) throw error
  return data ?? []
}

export async function deleteProjectStep(stepId) {
  if (isPreviewActive()) return blockPreviewAction()
  const { error } = await supabase.from('project_steps').delete().eq('id', stepId)
  if (error) throw error
}

// 勾子任务：只有从「未完成」改成完成才给元气，重复点不加
export async function completeProjectStep(userId, step) {
  if (isPreviewActive()) return blockPreviewAction()
  const { data: updated, error } = await supabase
    .from('project_steps')
    .update({ done: true })
    .eq('id', step.id)
    .eq('done', false)
    .select('id')

  if (error) throw error
  if (!updated || updated.length === 0) return { energyGained: 0 }

  const [energy] = await Promise.all([
    awardEnergy(userId, PROJECT_STEP_ENERGY, 'reward', step.name),
    syncProjectParents(step.project_id),
  ])
  return { energyGained: PROJECT_STEP_ENERGY, energy }
}

// 结算手账：写成果说明（可选成果图），项目才真正完成，对应盲卡/盲袋/盲盒放进「我的 · 待拆」
export async function settleProject(userId, project, { note, image }) {
  if (isPreviewActive()) return blockPreviewAction()
  const { data: updated, error } = await supabase
    .from('projects')
    .update({
      status: 'done',
      proof_note: note,
      proof_image: image || null,
      completed_at: new Date().toISOString(),
    })
    .eq('id', project.id)
    .eq('status', 'active')
    .select('id')

  if (error) throw error
  if (!updated || updated.length === 0) throw new Error('这个项目已经完成过了')

  const kind = BOX_TYPES[project.box_type] ? project.box_type : 'card'
  const { data: item, error: itemError } = await supabase
    .from('shop_items')
    .insert({ user_id: userId, kind })
    .select('*')
    .single()
  if (itemError) throw itemError

  return { item, kind, label: BOX_TYPES[kind].label }
}

// AI 拆解：只把用户写的 prompt 发上去；返回 { ok: true, steps } 或 { ok: false, reason }
export async function suggestProjectWbs(prompt, name = '') {
  if (isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase.functions.invoke('wbs-suggest', {
    body: { prompt, name },
  })

  if (error) {
    // supabase-js 只会给一句「non-2xx」，这里把云函数返回的原因和状态码读出来
    const response = error?.context
    let detail = ''
    if (response) {
      try {
        const payload = await response.clone().json()
        detail = payload?.error || payload?.reason || ''
      } catch {
        try {
          detail = (await response.clone().text()).slice(0, 120)
        } catch {
          detail = ''
        }
      }
    }
    const parts = [detail, response?.status ? `HTTP ${response.status}` : ''].filter(Boolean)
    throw new Error(parts.join(' · ') || error.message || 'AI 请求失败')
  }
  if (!data) throw new Error('AI 没给出结果')
  return data
}
