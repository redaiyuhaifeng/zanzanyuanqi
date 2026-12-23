import { supabase } from './supabase'

// 所有后台操作统一走 admin-users Edge Function，函数内再校验 role === 'admin'
async function callAdmin(action, payload = {}) {
  if (!supabase) throw new Error('Supabase 未配置')
  const { data, error } = await supabase.functions.invoke('admin-users', {
    body: { action, ...payload },
  })

  if (error) {
    const response = error?.context
    let detail = ''
    if (response) {
      try {
        const body = await response.clone().json()
        detail = body?.error || ''
      } catch {
        try {
          detail = (await response.clone().text()).slice(0, 160)
        } catch {
          detail = ''
        }
      }
    }
    const status = response?.status ?? null
    const message =
      detail ||
      (status === 404 || /Failed to send|not found/i.test(error.message || '')
        ? '后台云函数还没部署（admin-users），请先在 Supabase 部署'
        : error.message || '后台请求失败')
    const err = new Error(message)
    err.status = status
    throw err
  }

  if (data?.error) {
    const err = new Error(data.error)
    err.code = data.code || null
    throw err
  }
  return data
}

export function adminListUsers({ q = '', page = 1, pageSize = 10 } = {}) {
  return callAdmin('list', { q, page, pageSize })
}

export function adminGetUserDetail(userId) {
  return callAdmin('detail', { userId })
}

export function adminOpenMembership(userId, note = '') {
  return callAdmin('open', { userId, note })
}

export function adminRevokeMembership(userId, note = '') {
  return callAdmin('revoke', { userId, note })
}

export function adminUpdateNote(userId, note = '') {
  return callAdmin('note', { userId, note })
}

export function adminGrantEnergy(userId, amount, note = '') {
  return callAdmin('grant_energy', { userId, amount, note })
}

export function adminListAudit({ userId = null, page = 1, pageSize = 20 } = {}) {
  return callAdmin('audit', { userId, page, pageSize })
}
