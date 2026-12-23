// Supabase Edge Function：管理员用户管理后台
// 部署名必须是 admin-users。
// 校验：请求头里的登录用户必须在 profiles.role === 'admin'，否则 401 / 403。
// 边界：只返回会员管理需要的最小字段，不读取/返回用户待办、便签、画布等内容。
// 所有读取与开通/收回/备注操作都走这里，前端不得直接改 membership_* 字段。
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || ''
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || ''
const SERVICE_KEY =
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SECRET_KEY') || ''

// 规则数值对照（修改需同步）：免费 AI 1 次/天、守护者 AI 5 次/天、加成类型 checkin
// 对应位置：src/lib/membership.js、supabase/functions/wbs-suggest/index.ts、supabase/schema.sql（save_day_checkin）
const AI_FEATURE = 'wbs_suggest'
const BONUS_TYPE = 'checkin'
const FREE_AI_LIMIT = 1
const GUARDIAN_AI_LIMIT = 5

const PROFILE_FIELDS =
  'id, nickname, role, energy, membership_tier, membership_type, membership_activated_at, membership_source, membership_note, created_at'

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function fail(message, status = 400) {
  return json({ error: message }, status)
}

function clipText(value, max = 500) {
  if (value === null || value === undefined) return null
  const text = String(value).trim()
  if (!text) return null
  return text.length > max ? text.slice(0, max) : text
}

function isUuid(value) {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  )
}

// 自然日按北京时间计算，与打卡加成 / AI 计数保持一致
function todayShanghai() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const pick = (type) => parts.find((part) => part.type === type)?.value || ''
  return `${pick('year')}-${pick('month')}-${pick('day')}`
}

function aiLimitOf(tier) {
  return tier === 'guardian' ? GUARDIAN_AI_LIMIT : FREE_AI_LIMIT
}

function publicProfile(row) {
  if (!row) return null
  return {
    id: row.id,
    nickname: row.nickname || '元气同学',
    membership_tier: row.membership_tier || 'free',
    membership_type: row.membership_type || 'none',
    membership_activated_at: row.membership_activated_at || null,
    membership_source: row.membership_source || null,
    membership_note: row.membership_note || null,
  }
}

function normalizeUserRow(profile, authUser) {
  const email = authUser?.email || ''
  const createdAt = authUser?.created_at || profile?.created_at || null
  return {
    id: authUser?.id || profile?.id || '',
    nickname: profile?.nickname || (email ? email.split('@')[0] : '元气同学'),
    email,
    created_at: createdAt,
    energy: profile?.energy ?? 0,
    membership_tier: profile?.membership_tier || 'free',
    membership_type: profile?.membership_type || 'none',
    membership_activated_at: profile?.membership_activated_at || null,
    membership_source: profile?.membership_source || null,
    membership_note: profile?.membership_note || null,
    role: profile?.role || 'user',
  }
}

async function listAllAuthUsers(admin) {
  const users = []
  const perPage = 200
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage })
    if (error) throw error
    const batch = data?.users || []
    users.push(...batch)
    if (batch.length < perPage) break
  }
  return users
}

async function loadUsageSummary(admin, userIds, today) {
  const bonusClaimed = new Set()
  const aiUsed = new Map()
  if (!userIds.length) return { bonusClaimed, aiUsed }

  const [bonusRes, aiRes] = await Promise.all([
    admin
      .from('daily_bonus_claims')
      .select('user_id')
      .eq('date', today)
      .eq('bonus_type', BONUS_TYPE)
      .in('user_id', userIds),
    admin
      .from('ai_usage')
      .select('user_id, count')
      .eq('date', today)
      .eq('feature', AI_FEATURE)
      .in('user_id', userIds),
  ])
  if (bonusRes.error) throw bonusRes.error
  if (aiRes.error) throw aiRes.error
  ;(bonusRes.data || []).forEach((row) => bonusClaimed.add(row.user_id))
  ;(aiRes.data || []).forEach((row) => aiUsed.set(row.user_id, row.count || 0))
  return { bonusClaimed, aiUsed }
}

function usageFields(row, bonusClaimed, aiUsed) {
  const isMember = row.membership_tier === 'guardian'
  const limit = aiLimitOf(row.membership_tier)
  const used = aiUsed.get(row.id) || 0
  return {
    today_bonus_claimed: bonusClaimed.has(row.id),
    today_ai_used: used,
    today_ai_limit: limit,
    today_ai_remaining: Math.max(0, limit - used),
  }
}

async function handleList(admin, payload) {
  const q = String(payload?.q || '').trim().toLowerCase()
  const page = Math.max(1, Math.floor(Number(payload?.page) || 1))
  const pageSize = Math.min(50, Math.max(1, Math.floor(Number(payload?.pageSize) || 10)))
  const today = todayShanghai()

  const [authUsers, profilesRes] = await Promise.all([
    listAllAuthUsers(admin),
    admin.from('profiles').select(PROFILE_FIELDS),
  ])
  if (profilesRes.error) throw profilesRes.error

  const profileMap = new Map()
  ;(profilesRes.data || []).forEach((row) => profileMap.set(row.id, row))

  let rows = authUsers.map((authUser) =>
    normalizeUserRow(profileMap.get(authUser.id), authUser),
  )

  if (q) {
    rows = rows.filter((row) => {
      const nickname = (row.nickname || '').toLowerCase()
      const email = (row.email || '').toLowerCase()
      return nickname.includes(q) || email.includes(q)
    })
  }

  rows.sort((a, b) => {
    const timeA = a.created_at ? Date.parse(a.created_at) : 0
    const timeB = b.created_at ? Date.parse(b.created_at) : 0
    return timeB - timeA
  })

  const total = rows.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * pageSize
  const pageRows = rows.slice(start, start + pageSize)
  const ids = pageRows.map((row) => row.id)

  const { bonusClaimed, aiUsed } = await loadUsageSummary(admin, ids, today)

  return {
    items: pageRows.map((row) => {
      return {
        id: row.id,
        nickname: row.nickname,
        email: row.email,
        created_at: row.created_at,
        energy: row.energy,
        membership_tier: row.membership_tier,
        membership_type: row.membership_type,
        membership_activated_at: row.membership_activated_at,
        membership_source: row.membership_source,
        membership_note: row.membership_note,
        ...usageFields(row, bonusClaimed, aiUsed),
      }
    }),
    total,
    page: safePage,
    pageSize,
    totalPages,
    today,
  }
}

async function handleDetail(admin, payload) {
  const userId = payload?.userId
  if (!isUuid(userId)) return fail('用户 ID 不正确', 400)

  const today = todayShanghai()
  const [profileRes, authRes, auditsRes] = await Promise.all([
    admin.from('profiles').select(PROFILE_FIELDS).eq('id', userId).maybeSingle(),
    admin.auth.admin.getUserById(userId),
    admin
      .from('membership_audit')
      .select('id, action, operator, source, note, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
  ])

  if (profileRes.error) throw profileRes.error
  if (authRes.error) throw authRes.error
  if (auditsRes.error) throw auditsRes.error

  const authUser = authRes.data?.user || null
  const profile = profileRes.data || null
  if (!profile && !authUser) return fail('找不到这个用户', 404)

  const row = normalizeUserRow(profile, authUser)
  const { bonusClaimed, aiUsed } = await loadUsageSummary(admin, [userId], today)
  const isMember = row.membership_tier === 'guardian'

  return {
    user: {
      id: row.id,
      nickname: row.nickname,
      email: row.email,
      created_at: row.created_at,
      energy: row.energy,
      membership_tier: row.membership_tier,
      membership_type: row.membership_type,
      membership_activated_at: row.membership_activated_at,
      membership_source: row.membership_source,
      membership_note: row.membership_note,
    },
    has_profile: Boolean(profile),
    usage: {
      ...usageFields(row, bonusClaimed, aiUsed),
      canvas_enabled: isMember,
    },
    audits: auditsRes.data || [],
  }
}

async function handleOpen(admin, payload, operatorId) {
  const userId = payload?.userId
  if (!isUuid(userId)) return fail('用户 ID 不正确', 400)
  const note = clipText(payload?.note, 500)

  const { data: target, error: targetError } = await admin
    .from('profiles')
    .select('id, membership_tier, membership_type, membership_activated_at, membership_source, membership_note')
    .eq('id', userId)
    .maybeSingle()
  if (targetError) throw targetError
  if (!target) return fail('该用户还没有个人资料，请让对方先登录一次', 404)
  if (target.membership_tier === 'guardian') return fail('该用户已经是元气守护者', 409)

  const nowIso = new Date().toISOString()
  const next = {
    membership_tier: 'guardian',
    membership_type: 'lifetime',
    membership_activated_at: nowIso,
    membership_source: 'manual',
    membership_note: note,
  }

  const { data: updated, error: updateError } = await admin
    .from('profiles')
    .update(next)
    .eq('id', userId)
    .select(PROFILE_FIELDS)
    .single()
  if (updateError) throw updateError

  const { error: auditError } = await admin.from('membership_audit').insert({
    user_id: userId,
    action: 'open',
    operator: operatorId,
    source: 'manual',
    note,
  })
  if (auditError) {
    // 审计写入失败时回滚会员状态，避免出现无记录的开通
    await admin
      .from('profiles')
      .update({
        membership_tier: target.membership_tier,
        membership_type: target.membership_type,
        membership_activated_at: target.membership_activated_at,
        membership_source: target.membership_source,
        membership_note: target.membership_note,
      })
      .eq('id', userId)
    throw auditError
  }

  return { profile: publicProfile(updated) }
}

async function handleRevoke(admin, payload, operatorId) {
  const userId = payload?.userId
  if (!isUuid(userId)) return fail('用户 ID 不正确', 400)
  const note = clipText(payload?.note, 500)

  const { data: target, error: targetError } = await admin
    .from('profiles')
    .select('id, membership_tier, membership_type, membership_activated_at, membership_source, membership_note')
    .eq('id', userId)
    .maybeSingle()
  if (targetError) throw targetError
  if (!target) return fail('找不到这个用户', 404)
  if (target.membership_tier !== 'guardian') return fail('该用户当前不是元气守护者', 409)

  const { data: updated, error: updateError } = await admin
    .from('profiles')
    .update({
      membership_tier: 'free',
      membership_type: 'none',
      membership_activated_at: null,
      membership_source: null,
    })
    .eq('id', userId)
    .select(PROFILE_FIELDS)
    .single()
  if (updateError) throw updateError

  const { error: auditError } = await admin.from('membership_audit').insert({
    user_id: userId,
    action: 'revoke',
    operator: operatorId,
    source: 'manual',
    note,
  })
  if (auditError) {
    await admin
      .from('profiles')
      .update({
        membership_tier: target.membership_tier,
        membership_type: target.membership_type,
        membership_activated_at: target.membership_activated_at,
        membership_source: target.membership_source,
      })
      .eq('id', userId)
    throw auditError
  }

  return { profile: publicProfile(updated) }
}

async function handleNote(admin, payload, operatorId) {
  const userId = payload?.userId
  if (!isUuid(userId)) return fail('用户 ID 不正确', 400)
  const note = clipText(payload?.note, 500)

  const { data: target, error: targetError } = await admin
    .from('profiles')
    .select('id, membership_note')
    .eq('id', userId)
    .maybeSingle()
  if (targetError) throw targetError
  if (!target) return fail('找不到这个用户', 404)

  const { data: updated, error: updateError } = await admin
    .from('profiles')
    .update({ membership_note: note })
    .eq('id', userId)
    .select(PROFILE_FIELDS)
    .single()
  if (updateError) throw updateError

  const { error: auditError } = await admin.from('membership_audit').insert({
    user_id: userId,
    action: 'note',
    operator: operatorId,
    source: 'manual',
    note,
  })
  if (auditError) {
    await admin.from('profiles').update({ membership_note: target.membership_note }).eq('id', userId)
    throw auditError
  }

  return { profile: publicProfile(updated) }
}

async function handleGrantEnergy(admin, payload, operatorId) {
  const userId = payload?.userId
  if (!isUuid(userId)) return fail('用户 ID 不正确', 400)
  const amount = Number(payload?.amount)
  if (!Number.isInteger(amount) || amount <= 0 || amount > 99999) {
    return fail('发放数量需为 1～99999 的整数', 400)
  }
  const note = clipText(payload?.note, 200)

  const { data, error } = await admin.rpc('admin_grant_energy', {
    p_user_id: userId,
    p_amount: amount,
    p_operator: operatorId,
    p_note: note,
  })
  if (error) {
    if (
      error.code === 'PGRST202' ||
      /Could not find the function|function .* does not exist/i.test(error.message || '')
    ) {
      return fail('数据库发放功能还没准备好：请先在 Supabase SQL Editor 运行 energy-grants.sql', 500)
    }
    throw error
  }

  return { energy: data, amount }
}

async function handleAudit(admin, payload) {
  const userId = payload?.userId
  if (userId && !isUuid(userId)) return fail('用户 ID 不正确', 400)
  const page = Math.max(1, Math.floor(Number(payload?.page) || 1))
  const pageSize = Math.min(50, Math.max(1, Math.floor(Number(payload?.pageSize) || 20)))
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let query = admin
    .from('membership_audit')
    .select('id, user_id, action, operator, source, note, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)
  if (userId) query = query.eq('user_id', userId)

  const { data, error, count } = await query
  if (error) throw error

  const rows = data || []
  const ids = [...new Set(rows.flatMap((row) => [row.user_id, row.operator]).filter(Boolean))]
  let nameMap = new Map()
  if (ids.length) {
    const namesRes = await admin.from('profiles').select('id, nickname').in('id', ids)
    if (namesRes.error) throw namesRes.error
    nameMap = new Map((namesRes.data || []).map((row) => [row.id, row.nickname]))
  }

  const total = count ?? rows.length
  return {
    items: rows.map((row) => ({
      ...row,
      user_nickname: nameMap.get(row.user_id) || null,
      operator_nickname: row.operator ? nameMap.get(row.operator) || null : null,
    })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  }
}

Deno.serve(async (req) => {
  try {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
    if (req.method !== 'POST') return fail('只接受 POST', 405)

    const authorization = req.headers.get('Authorization') || ''
    if (!authorization.startsWith('Bearer ')) return fail('请先登录', 401)
    if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY) {
      console.error('admin_users_missing_env')
      return fail('云端缺少 Supabase 环境配置', 500)
    }

    // 用调用者自己的 token 校验身份与 role，前端无法伪造管理员
    const caller = createClient(SUPABASE_URL, ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authorization } },
    })
    const {
      data: { user },
      error: userError,
    } = await caller.auth.getUser()
    if (userError || !user) return fail('登录状态失效，请重新登录', 401)

    const { data: callerProfile, error: roleError } = await caller
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()
    if (roleError) {
      console.error('admin_users_role_error', roleError.message, roleError.code || '')
      return fail('无法校验管理员身份', 500)
    }
    if (callerProfile?.role !== 'admin') return fail('无权访问：仅管理员可用', 403)

    let payload = {}
    try {
      payload = await req.json()
    } catch {
      return fail('请求格式不对', 400)
    }
    if (!payload || typeof payload !== 'object') return fail('请求格式不对', 400)

    const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const action = String(payload.action || 'list')
    if (action === 'list') return json(await handleList(admin, payload))
    if (action === 'detail') return json(await handleDetail(admin, payload))
    if (action === 'open') return json(await handleOpen(admin, payload, user.id))
    if (action === 'revoke') return json(await handleRevoke(admin, payload, user.id))
    if (action === 'note') return json(await handleNote(admin, payload, user.id))
    if (action === 'grant_energy') return json(await handleGrantEnergy(admin, payload, user.id))
    if (action === 'audit') return json(await handleAudit(admin, payload))

    return fail('不支持的操作', 400)
  } catch (err) {
    console.error('admin_users_failed', err?.message || err, err?.code || '')
    const message = err?.code === '42P01' || /relation .* does not exist/i.test(err?.message || '')
      ? '数据表还没准备好：请在 Supabase 重新运行 supabase/schema.sql'
      : err?.message || '服务器错误'
    return fail(message, 500)
  }
})
