import { supabase } from './supabase'
import { getProfile } from './api'
import { gridDailyLimitOf } from './membership'
import { IS_PREVIEW_SNAPSHOT, blockPreviewAction, isPreviewActive } from './preview'
import { previewExploreState } from './previewData'
import { toKey } from './checkin'
import {
  GRID_CELL_MAX,
  GRID_CELLS,
  GRID_REWARD,
  GRID_SCRATCH_OPEN_LIMIT,
  LOTTERY_BASE_REWARD,
  countLuckyHits,
  drawLotteryTasks,
  drawLuckyNumbers,
  luckyMultiplier,
  shuffleGridCells,
} from '../data/explore'

function todayKey() {
  return toKey(new Date())
}

export function exploreErrorMessage(error) {
  const message = error?.message || '操作失败，请稍后再试'
  if (error?.code === '42P01' || /relation .* does not exist/i.test(message)) {
    return '探索功能暂时不可用，请稍后再试'
  }
  return message
}

async function awardEnergy(userId, amount, note) {
  const [ledgerResult, profile] = await Promise.all([
    supabase.from('energy_ledger').insert({
      user_id: userId,
      delta: amount,
      reason: 'reward',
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

// 前一天没做完的九宫格 / 彩票零点后自动作废
async function expireStale(today) {
  const [gridResult, lotteryResult] = await Promise.all([
    supabase
      .from('explore_grids')
      .update({ status: 'expired' })
      .eq('status', 'active')
      .lt('day', today),
    supabase
      .from('explore_lotteries')
      .update({ status: 'expired' })
      .eq('status', 'active')
      .lt('day', today),
  ])
  if (gridResult.error) throw gridResult.error
  if (lotteryResult.error) throw lotteryResult.error
}

export async function loadExploreState() {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return previewExploreState()
  const today = todayKey()

  // 把「今天的记录」和「之前还没作废的进行中记录」一次读出来：
  // 只有确实存在过期记录时才写库作废，平时打开探索页不再白跑两条更新
  const [gridResult, lotteryResult] = await Promise.all([
    supabase
      .from('explore_grids')
      .select('*')
      .or(`day.eq.${today},and(status.eq.active,day.lt.${today})`)
      .order('created_at', { ascending: true }),
    supabase
      .from('explore_lotteries')
      .select('*')
      .or(`day.eq.${today},and(status.eq.active,day.lt.${today})`),
  ])
  if (gridResult.error) throw gridResult.error
  if (lotteryResult.error) throw lotteryResult.error

  const gridRows = gridResult.data ?? []
  const grids = gridRows.filter((row) => row.day === today)
  const staleGridIds = gridRows
    .filter((row) => row.day < today && row.status === 'active')
    .map((row) => row.id)

  const lotteryRows = lotteryResult.data ?? []
  const lottery = lotteryRows.find((row) => row.day === today) ?? null
  const staleLotteryIds = lotteryRows
    .filter((row) => row.day < today && row.status === 'active')
    .map((row) => row.id)

  if (staleGridIds.length > 0 || staleLotteryIds.length > 0) {
    const writes = []
    if (staleGridIds.length > 0) {
      writes.push(
        supabase.from('explore_grids').update({ status: 'expired' }).in('id', staleGridIds),
      )
    }
    if (staleLotteryIds.length > 0) {
      writes.push(
        supabase.from('explore_lotteries').update({ status: 'expired' }).in('id', staleLotteryIds),
      )
    }
    const results = await Promise.all(writes)
    const failed = results.find((result) => result.error)
    if (failed) throw failed.error
  }

  return { today, grids, lottery }
}

// ---------------- 九宫格 ----------------

async function getGrid(gridId) {
  const { data, error } = await supabase
    .from('explore_grids')
    .select('*')
    .eq('id', gridId)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('找不到这张九宫格')
  return data
}

export async function createGrid(userId, cells, scratch = false) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const today = todayKey()
  await expireStale(today)

  const cleaned = cells.map((cell) => cell.trim())
  if (cleaned.length !== GRID_CELLS || cleaned.some((cell) => !cell)) {
    throw new Error('请先把九格都填满')
  }
  if (cleaned.some((cell) => cell.length > GRID_CELL_MAX)) {
    throw new Error(`每格最多 ${GRID_CELL_MAX} 个字`)
  }
  if (new Set(cleaned).size !== cleaned.length) {
    throw new Error('九格内容不能相同')
  }

  const { data: existing, error: listError } = await supabase
    .from('explore_grids')
    .select('id, status')
    .eq('day', today)
  if (listError) throw listError

  const rows = existing ?? []
  if (rows.some((row) => row.status === 'active')) {
    throw new Error('还有一张九宫格没做完，先完成或放弃它')
  }
  const profile = await getProfile(userId)
  const limit = gridDailyLimitOf(profile)
  if (rows.length >= limit) {
    throw new Error(
      limit > 1 ? '今天已经做满两次九宫格了' : '今天已经做完一次九宫格了',
    )
  }

  const { data, error } = await supabase
    .from('explore_grids')
    .insert({
      user_id: userId,
      day: today,
      cells: cleaned,
      display_cells: scratch ? shuffleGridCells(cleaned) : cleaned,
      mode: scratch ? 'scratch' : 'normal',
      revealed: [],
      done: [],
      reward: GRID_REWARD,
      rewarded: false,
      status: 'active',
    })
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function abandonGrid(gridId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase
    .from('explore_grids')
    .update({ status: 'abandoned', abandoned_at: new Date().toISOString() })
    .eq('id', gridId)
    .eq('status', 'active')
    .select('*')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('这张九宫格已经结束了')
  return data
}

// 刮开一格：只有刮刮乐模式，且同时最多两格处于「已刮开未打勾」
export async function revealGridCell(gridId, index) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const grid = await getGrid(gridId)
  if (grid.status !== 'active') throw new Error('这张九宫格已经结束了')
  if (grid.mode !== 'scratch') return grid

  const revealed = Array.isArray(grid.revealed) ? grid.revealed : []
  const done = Array.isArray(grid.done) ? grid.done : []
  if (revealed.includes(index)) return grid

  const openCount = revealed.filter((i) => !done.includes(i)).length
  if (openCount >= GRID_SCRATCH_OPEN_LIMIT) {
    throw new Error('先把已刮开的格子打勾，才能继续刮开下一格')
  }

  const nextRevealed = [...revealed, index].sort((a, b) => a - b)
  const { data, error } = await supabase
    .from('explore_grids')
    .update({ revealed: nextRevealed })
    .eq('id', gridId)
    .eq('status', 'active')
    .select('*')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('这张九宫格状态已变化，请刷新后再试')
  return data
}

// 打勾：普通模式可取消；刮刮乐只能勾已刮开的格子且不能取消
export async function checkGridCell(userId, gridId, index) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const grid = await getGrid(gridId)
  if (grid.status !== 'active') throw new Error('这张九宫格已经结束了')

  const revealed = Array.isArray(grid.revealed) ? grid.revealed : []
  const done = Array.isArray(grid.done) ? grid.done : []
  let nextDone

  if (grid.mode === 'scratch') {
    if (!revealed.includes(index)) throw new Error('刮开后才能打勾')
    if (done.includes(index)) return { grid, energyReward: 0 }
    nextDone = [...done, index].sort((a, b) => a - b)
  } else if (done.includes(index)) {
    nextDone = done.filter((item) => item !== index)
  } else {
    nextDone = [...done, index].sort((a, b) => a - b)
  }

  const finishing = nextDone.length === GRID_CELLS
  const patch = finishing
    ? {
        done: nextDone,
        status: 'done',
        completed_at: new Date().toISOString(),
        rewarded: true,
      }
    : { done: nextDone }

  let updateQuery = supabase
    .from('explore_grids')
    .update(patch)
    .eq('id', gridId)
    .eq('status', 'active')
  if (finishing && !grid.rewarded) updateQuery = updateQuery.eq('rewarded', false)

  const { data: updated, error } = await updateQuery.select('*').maybeSingle()
  if (error) throw error
  if (!updated) throw new Error('这张九宫格状态已变化，请刷新后再试')
  if (!finishing) return { grid: updated, energyReward: 0, energy: null }
  if (grid.rewarded) return { grid: updated, energyReward: 0, energy: null }

  const amount = updated.reward || GRID_REWARD
  const energy = await awardEnergy(userId, amount, '九宫格完成')
  return { grid: updated, energyReward: amount, energy }
}

// ---------------- 任意彩票 ----------------

async function getLottery(lotteryId) {
  const { data, error } = await supabase
    .from('explore_lotteries')
    .select('*')
    .eq('id', lotteryId)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('找不到这张彩票')
  return data
}

export async function createLottery(userId, ticketNo) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const today = todayKey()
  await expireStale(today)

  const { data: existing, error: findError } = await supabase
    .from('explore_lotteries')
    .select('id')
    .eq('day', today)
    .maybeSingle()
  if (findError) throw findError
  if (existing) throw new Error('今天已经玩过一次任意彩票了')

  const { data, error } = await supabase
    .from('explore_lotteries')
    .insert({
      user_id: userId,
      day: today,
      ticket_no: ticketNo,
      tasks: drawLotteryTasks(),
      lucky_numbers: drawLuckyNumbers(),
      status: 'active',
    })
    .select('*')
    .single()
  if (error) {
    if (error.code === '23505') throw new Error('今天已经玩过一次任意彩票了')
    throw error
  }
  return data
}

export async function completeLotteryTask(lotteryId, taskId) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const lottery = await getLottery(lotteryId)
  if (lottery.status !== 'active') throw new Error('这张彩票已经结束了')

  const tasks = Array.isArray(lottery.tasks) ? lottery.tasks : []
  const target = tasks.find((task) => task.id === taskId)
  if (!target) throw new Error('找不到这个任务')
  if (target.done) return lottery

  const nextTasks = tasks.map((task) =>
    task.id === taskId ? { ...task, done: true } : task,
  )
  const { data: updated, error } = await supabase
    .from('explore_lotteries')
    .update({ tasks: nextTasks })
    .eq('id', lotteryId)
    .eq('status', 'active')
    .select('*')
    .maybeSingle()
  if (error) throw error
  if (!updated) throw new Error('这张彩票状态已变化，请刷新后再试')
  return updated
}

export async function settleLottery(userId, lotteryId) {  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const lottery = await getLottery(lotteryId)
  const storedHits = countLuckyHits(lottery.lucky_numbers || [])

  if (lottery.scratched || lottery.status === 'done') {
    return {
      lottery,
      energyReward: lottery.reward_energy || 0,
      multiplier: lottery.reward_multiplier || luckyMultiplier(storedHits),
      hits: storedHits,
      energy: null,
    }
  }
  if (lottery.status !== 'active') throw new Error('这张彩票已经结束了')

  const tasks = Array.isArray(lottery.tasks) ? lottery.tasks : []
  if (tasks.length === 0 || tasks.some((task) => !task.done)) {
    throw new Error('先完成全部任务，再刮开奖励区')
  }

  const numbers = Array.isArray(lottery.lucky_numbers)
    ? lottery.lucky_numbers.map(Number)
    : []
  const hits = countLuckyHits(numbers)
  const multiplier = luckyMultiplier(hits)
  const reward = LOTTERY_BASE_REWARD * multiplier

  const { data: updated, error } = await supabase
    .from('explore_lotteries')
    .update({
      scratched: true,
      rewarded: true,
      status: 'done',
      completed_at: new Date().toISOString(),
      reward_multiplier: multiplier,
      reward_energy: reward,
    })
    .eq('id', lotteryId)
    .eq('status', 'active')
    .eq('rewarded', false)
    .select('*')
    .maybeSingle()
  if (error) throw error

  if (!updated) {
    const current = await getLottery(lotteryId)
    if (!current.scratched) throw new Error('这张彩票状态已变化，请刷新后再试')
    return {
      lottery: current,
      energyReward: current.reward_energy || 0,
      multiplier: current.reward_multiplier || luckyMultiplier(storedHits),
      hits: storedHits,
      energy: null,
    }
  }

  const energy = await awardEnergy(userId, reward, '任意彩票奖励')
  return { lottery: updated, energyReward: reward, multiplier, hits, energy }
}

// 刷新某条彩票任务：扣元气（会员免费）、计次数、替换任务由服务端一次完成
export async function refreshLotteryTask(lotteryId, taskId, newTask) {
  if (IS_PREVIEW_SNAPSHOT && isPreviewActive()) return blockPreviewAction()
  const { data, error } = await supabase.rpc('refresh_lottery_task', {
    p_lottery_id: lotteryId,
    p_task_id: taskId,
    p_new_task: newTask,
  })
  if (error) {
    if (error.code === 'PGRST202' || /refresh_lottery_task/i.test(error.message || '')) {
      throw new Error('刷新服务暂时不可用，请稍后再试')
    }
    throw error
  }
  const row = Array.isArray(data) ? data[0] : data
  if (!row || !row.lottery) throw new Error('刷新没有返回结果')
  return {
    lottery: row.lottery,
    energy: typeof row.energy === 'number' ? row.energy : null,
    cost: Number(row.cost) || 0,
    remaining: Number(row.remaining),
  }
}
