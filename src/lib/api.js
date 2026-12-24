import { supabase } from './supabase'
import { IS_PREVIEW_SNAPSHOT, blockPreviewAction, isPreviewActive } from './preview'
import {
  previewProfile,
  previewDayCheckins,
  previewCollectionRecords,
  previewShopItems,
  previewEnergyLedger,
  previewRoutines,
  previewRoutineLogs,
  previewProjects,
  previewProject,
  previewProjectSteps,
  previewProjectStepsOf,
} from './previewData'
import { drawShopItem } from './gacha'
import {
  MONTH_CARD_MILESTONES,
  PROJECT_MAX_FILE_SIZE,
  ROUTINE_ENERGY,
  ROUTINE_ENERGY_LIMIT,
} from './constants'
import { currentPhaseNameOf } from './wbs'
import { AI_FEATURE, CHECKIN_BONUS_TYPE, todayShanghaiKey } from './membership'
import { collectionLevel, collectionPoints, LEVEL_REWARD_ENERGY, SHOP_GOODS } from '../data/collection'

export async function getProfile(userId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewProfile()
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
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewProfile()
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
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase
    .from('profiles')
    .update({ nickname })
    .eq('id', userId)
    .select()
    .single()

  if (error) throw error
  return data
}

// ---------------- 每日打卡（手账日历） ----------------

// 只取日历要用的字段，按日期升序；RLS 保证只拿到自己的
export async function listDayCheckins() {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewDayCheckins()
  const { data, error } = await supabase
    .from('day_checkins')
    .select('day, type, label, note')
    .order('day', { ascending: true })

  if (error) throw error
  return data ?? []
}

// 一天只允许一条：已存在就覆盖（不再加元气）；首次打卡才 +1 元气并记流水。
// 会员当天首次打卡额外 +5（写 daily_bonus_claims），全部由服务端函数原子校验发放。
export async function saveDayCheckin(userId, { day, type, label, note }) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase.rpc('save_day_checkin', {
    p_day: day,
    p_type: type,
    p_label: label || null,
    p_note: note || null,
  })

  if (error) {
    if (error.code === 'PGRST202' || /save_day_checkin/i.test(error.message || '')) {
      throw new Error('打卡服务暂时不可用，请稍后再试')
    }
    throw error
  }

  const row = Array.isArray(data) ? data[0] : data
  if (!row) throw new Error('打卡没有返回结果')

  const baseGained = Number(row.base_gained) || 0
  const bonusGained = Number(row.bonus_gained) || 0
  return {
    created: Boolean(row.created),
    baseGained,
    bonusGained,
    energyGained: baseGained + bonusGained,
    energy: Number(row.energy) || 0,
    bonusClaimed: Boolean(row.bonus_claimed),
  }
}

// 会员补签：只能补本月已过去且未打卡的日子，每月 5 次（不结转），+1 元气。
// 会员身份、次数、日期全部由服务端函数校验发放。
export async function backfillDayCheckin(userId, { day, type, label, note }) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase.rpc('backfill_day_checkin', {
    p_day: day,
    p_type: type,
    p_label: label || null,
    p_note: note || null,
  })

  if (error) {
    if (error.code === 'PGRST202' || /backfill_day_checkin/i.test(error.message || '')) {
      throw new Error('补签服务暂时不可用，请稍后再试')
    }
    throw error
  }

  const row = Array.isArray(data) ? data[0] : data
  if (!row) throw new Error('补签没有返回结果')

  const baseGained = Number(row.base_gained) || 0
  return {
    created: Boolean(row.created),
    baseGained,
    energy: Number(row.energy) || 0,
    used: Number(row.used) || 0,
    remaining: Number(row.remaining) || 0,
  }
}

// 本月已用补签次数（按北京时间自然月）
export async function listMonthMakeupDays(month = todayShanghaiKey().slice(0, 7)) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return []
  const { data, error } = await supabase
    .from('checkin_makeups')
    .select('day')
    .eq('month', month)
  if (error) {
    if (error.code === '42P01' || /relation .* does not exist/i.test(error.message || '')) {
      return []
    }
    throw error
  }
  return (data ?? []).map((row) => row.day)
}

// 今日九宫格已创建张数（含放弃的）
export async function getTodayGridCount() {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return 0
  const { data, error } = await supabase
    .from('explore_grids')
    .select('id')
    .eq('day', todayShanghaiKey())
  if (error) {
    if (error.code === '42P01' || /relation .* does not exist/i.test(error.message || '')) {
      return 0
    }
    throw error
  }
  return (data ?? []).length
}

// 今日彩票已用刷新次数
export async function getTodayLotteryRefreshes() {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return 0
  const { data, error } = await supabase
    .from('explore_lotteries')
    .select('refreshes_used')
    .eq('day', todayShanghaiKey())
    .maybeSingle()
  if (error) {
    if (
      error.code === '42P01' ||
      error.code === '42703' ||
      /relation .* does not exist|column .* does not exist/i.test(error.message || '')
    ) {
      return 0
    }
    throw error
  }
  return Number(data?.refreshes_used) || 0
}

// ---------------- 会员权益计数（仅展示用，最终以后端为准） ----------------

export async function getTodayAiUsage(userId, feature = AI_FEATURE) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return 0
  const { data, error } = await supabase
    .from('ai_usage')
    .select('count')
    .eq('user_id', userId)
    .eq('date', todayShanghaiKey())
    .eq('feature', feature)
    .maybeSingle()

  if (error) {
    if (error.code === '42P01' || /does not exist/i.test(error.message || '')) return 0
    throw error
  }
  return data?.count ?? 0
}

export async function getTodayBonusClaimed(userId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return false
  const { data, error } = await supabase
    .from('daily_bonus_claims')
    .select('date')
    .eq('user_id', userId)
    .eq('date', todayShanghaiKey())
    .eq('bonus_type', CHECKIN_BONUS_TYPE)
    .maybeSingle()

  if (error) {
    if (error.code === '42P01' || /does not exist/i.test(error.message || '')) return false
    throw error
  }
  return Boolean(data)
}

function monthDaysOf(month) {
  const [year, monthIndex] = month.split('-').map(Number)
  if (!year || !monthIndex) return 0
  return new Date(year, monthIndex, 0).getDate()
}

// 月度打卡节点奖励：当月打卡到 7/14/21/28 天各发一张盲卡，满当月天数发盲袋。
// 用 checkin_month_rewards 主键去重，重复调用不会重复发；奖励直接放进待拆。
export async function syncMonthCheckinRewards(userId, month, monthCount) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return { granted: [], items: [] }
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
      throw new Error('签到奖励暂时发放失败，请稍后再试')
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

// ---------------- 收藏 / 开盒记录 ----------------

// 收藏获得记录（积分按记录累加）
export async function listCollectionRecords() {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewCollectionRecords()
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

// ---------------- 店铺 ----------------

// 待拆物品（未拆开的，按购买先后）
export async function listShopItems() {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewShopItems()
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
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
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
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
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

export async function listEnergyLedger() {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewEnergyLedger()
  const { data, error } = await supabase
    .from('energy_ledger')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

// 查询本人还没弹过窗提醒的元气发放记录（用户在 RLS 下只能读到自己的）
export async function listPendingEnergyGrants() {
  if (IS_PREVIEW_SNAPSHOT || isPreviewActive()) return []
  const { data, error } = await supabase
    .from('energy_grants')
    .select('id, amount')
    .is('notified_at', null)

  if (error) throw error
  return data ?? []
}

// 用户点「收下啦」后标记已读，之后不再弹窗
export async function markEnergyGrantsNotified() {
  if (IS_PREVIEW_SNAPSHOT || isPreviewActive()) return
  const { error } = await supabase.rpc('mark_energy_grants_notified')
  if (error) throw error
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
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewRoutines()
  const { data, error } = await supabase
    .from('routines')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function createRoutine(userId, { name, isHabit = false }) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase
    .from('routines')
    .insert({ user_id: userId, name, is_habit: isHabit })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateRoutine(routineId, patch) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const columns = { name: patch.name, is_habit: patch.isHabit }
  Object.keys(columns).forEach((key) => {
    if (columns[key] === undefined) delete columns[key]
  })

  const { error } = await supabase.from('routines').update(columns).eq('id', routineId)
  if (error) throw error
}

export async function deleteRoutine(routineId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { error } = await supabase.from('routines').delete().eq('id', routineId)
  if (error) throw error
}

// 日常的全部完成记录（每人数据量很小，一次取回，页面自己算今天 / 历史）
export async function listRoutineLogs() {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewRoutineLogs()
  const { data, error } = await supabase
    .from('routine_logs')
    .select('routine_id, day, energy_awarded, done_at')
    .order('day', { ascending: false })

  if (error) throw error
  return data ?? []
}

// 勾一个日常：当天没记录就插入；当天前 5 个各 +1 元气，第 6 个起只打勾
export async function completeRoutine(userId, routine, day) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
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
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewProjects()
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function getProject(projectId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewProject(projectId)
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function createProject(
  userId,
  {
    name,
    duration,
    dueDate,
    boxType = 'card',
    templateKey,
    currentPhase,
    deliverableRequired,
    deliverableHint,
  },
) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const row = {
    user_id: userId,
    name,
    duration,
    due_date: dueDate,
    box_type: boxType || 'card',
  }
  if (templateKey !== undefined) row.template_key = templateKey
  if (currentPhase !== undefined) row.current_phase = currentPhase
  if (deliverableRequired !== undefined) row.deliverable_required = deliverableRequired
  if (deliverableHint !== undefined) row.deliverable_hint = deliverableHint

  const { data, error } = await supabase.from('projects').insert(row).select().single()

  if (error) throw error
  return data
}

export async function deleteProject(projectId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { error } = await supabase.from('projects').delete().eq('id', projectId)
  if (error) throw error
}

export async function listProjectSteps() {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewProjectSteps()
  const { data, error } = await supabase
    .from('project_steps')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function listProjectStepsOf(projectId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewProjectStepsOf(projectId)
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
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from('project_steps').update({ sort_order: index }).eq('id', id),
    ),
  )

  const failed = results.find((result) => result.error)
  if (failed) throw failed.error
}

// 父级联动：第三层全勾 → 第二层自动打勾；第二层全勾 → 第一层自动打勾。
// 勾选子任务本身不再发元气，元气只在最终结算时按体量发放。
export async function syncProjectParents(projectId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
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

export async function addProjectStep(
  userId,
  projectId,
  name,
  sortOrder = 0,
  depth = 0,
  extra = {},
) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const row = {
    user_id: userId,
    project_id: projectId,
    name,
    sort_order: sortOrder,
    depth,
  }
  if (extra.phase !== undefined) row.phase = extra.phase
  if (extra.milestone !== undefined) row.milestone = extra.milestone

  const { data, error } = await supabase.from('project_steps').insert(row).select().single()

  if (error) throw error
  return data
}

// 新建项目时一次性写入拆解好的步骤（支持 phase / milestone 字段）
export async function addProjectSteps(userId, projectId, steps) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  if (!steps || steps.length === 0) return []

  const { data, error } = await supabase
    .from('project_steps')
    .insert(
      steps.map((step, index) => {
        const row = {
          user_id: userId,
          project_id: projectId,
          name: step.name,
          depth: step.depth || 0,
          sort_order: index,
        }
        if (step.phase !== undefined) row.phase = step.phase
        if (step.milestone !== undefined) row.milestone = step.milestone
        return row
      }),
    )
    .select()

  if (error) throw error
  return data ?? []
}

export async function deleteProjectStep(stepId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { error } = await supabase.from('project_steps').delete().eq('id', stepId)
  if (error) throw error
}

// 同步项目当前阶段（普通用户只有 current_phase 这一列的更新权限）
export async function syncProjectCurrentPhase(projectId) {
  const steps = await listProjectStepsOf(projectId)
  const currentPhase = currentPhaseNameOf(steps, '')
  const { error } = await supabase
    .from('projects')
    .update({ current_phase: currentPhase || null })
    .eq('id', projectId)
  if (error) throw error
  return currentPhase
}

// 勾子任务：只标记完成并联动父级，不再发 +1 元气（奖励统一走最终结算）
export async function completeProjectStep(userId, step) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { data: updated, error } = await supabase
    .from('project_steps')
    .update({ done: true })
    .eq('id', step.id)
    .eq('done', false)
    .select('id')

  if (error) throw error
  if (!updated || updated.length === 0) return { energyGained: 0 }

  await syncProjectParents(step.project_id)
  await syncProjectCurrentPhase(step.project_id).catch(() => {})
  return { energyGained: 0 }
}

// ---------------- 项目交付物与结算（全部走服务端 RPC 校验） ----------------

function friendlyProjectDbError(error, fallback = '操作暂时没成功，稍后再试一下吧') {
  const msg = error?.message || ''
  if (
    error?.code === 'PGRST202' ||
    error?.code === '42703' ||
    error?.code === '42P01' ||
    /could not find the function|does not exist/i.test(msg)
  ) {
    return new Error('项目结算的数据库脚本还没运行：请先在 Supabase 执行 project-reward.sql')
  }
  return new Error(msg || fallback)
}

// 上传交付文件到私有存储桶（≤5MB），路径按本人用户 ID 开头隔离
export async function uploadProjectDeliverableFile(userId, projectId, file) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  if (!file) throw new Error('请先选择一个文件')
  if (file.size > PROJECT_MAX_FILE_SIZE) {
    throw new Error('文件有点大，单个文件请控制在 5MB 以内哦')
  }
  const rawExt = (file.name || '').split('.').pop() || 'bin'
  const ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'bin'
  const path = `${userId}/${projectId}/${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage.from('project-deliverables').upload(path, file, {
    upsert: false,
    contentType: file.type || undefined,
  })
  if (error) {
    throw friendlyProjectDbError(error, '文件上传没成功，请换个网络再试一次')
  }
  return { filePath: path, fileName: file.name || '交付文件', size: file.size, type: file.type }
}

export async function removeUploadedDeliverable(filePath) {
  if (!filePath) return
  await supabase.storage.from('project-deliverables').remove([filePath])
}

// 提交交付物并结算：成功后服务端一次性写入交付物、流水、已完成状态与元气
export async function settleProject(userId, project, { note, file, uploadedFile } = {}) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()

  let fileInfo = uploadedFile || null
  if (!fileInfo && file) {
    fileInfo = await uploadProjectDeliverableFile(userId, project.id, file)
  }

  const { data, error } = await supabase.rpc('settle_project_complete', {
    p_project_id: project.id,
    p_text: note ? note.trim() : null,
    p_file_path: fileInfo?.filePath || null,
    p_file_name: fileInfo?.fileName || null,
  })
  if (error) throw friendlyProjectDbError(error, '结算暂时没成功，请稍后再试')
  return data
}

export async function listProjectDeliverables(projectId) {
  const { data, error } = await supabase
    .from('project_deliverables')
    .select('id, project_id, type, content, file_path, created_at')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data ?? []
}

// 私有桶文件生成 1 小时有效的签名查看链接
export async function getDeliverableSignedUrl(filePath) {
  const { data, error } = await supabase.storage
    .from('project-deliverables')
    .createSignedUrl(filePath, 3600)
  if (error) throw error
  return data?.signedUrl || ''
}

// 已发放过的项目结算元气流水（用于卡片展示真实到账奖励）
export async function listProjectRewardRecords() {
  const { data, error } = await supabase
    .from('energy_ledger')
    .select('ref_id, delta, created_at')
    .eq('source', 'project_complete')
  if (error) {
    if (error.code === '42703' || /does not exist/i.test(error.message || '')) return []
    throw error
  }
  return data ?? []
}

// AI 拆解：只把用户写的 prompt 发上去；返回 { ok: true, steps, quota } 或 { ok: false, reason }
export async function suggestProjectWbs(prompt, name = '') {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase.functions.invoke('wbs-suggest', {
    body: { prompt, name },
  })

  if (error) {
    // supabase-js 只会给一句「non-2xx」，这里把云函数返回的原因、状态码与额度字段读出来
    const response = error?.context
    let payload = null
    let detail = ''
    if (response) {
      try {
        payload = await response.clone().json()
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
    const err = new Error(parts.join(' · ') || error.message || 'AI 请求失败')
    err.status = response?.status ?? null
    err.code = payload?.code || null
    err.limit = payload?.limit ?? null
    err.used = payload?.used ?? null
    err.remaining = payload?.remaining ?? null
    err.isMember = payload?.isMember ?? null
    throw err
  }
  if (!data) throw new Error('AI 没给出结果')
  if (data?.error) {
    const err = new Error(data.error)
    err.code = data.code || null
    err.limit = data.limit ?? null
    err.used = data.used ?? null
    err.remaining = data.remaining ?? null
    err.isMember = data.isMember ?? null
    throw err
  }
  return data
}
