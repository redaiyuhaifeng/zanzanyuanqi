import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'
import Toast from '../components/Toast'
import {
  adminGetUserDetail,
  adminGrantEnergy,
  adminListAudit,
  adminListUsers,
  adminOpenMembership,
  adminRevokeMembership,
  adminUpdateNote,
} from '../lib/admin'
import { isGuardian, sourceLabel, tierLabel } from '../lib/membership'
import { INNER_BACKGROUND_URL } from '../lib/assets'

const ACTION_LABELS = {
  open: '开通会员',
  revoke: '取消会员',
  note: '写备注',
  grant_energy: '发放元气',
}

function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function TierBadge({ tier }) {
  const guardian = tier === 'guardian'
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${
        guardian
          ? 'bg-sun-soft/80 text-[#a3611c] ring-1 ring-[#f4dfc6]'
          : 'bg-cream text-ink-soft ring-1 ring-line'
      }`}
    >
      {guardian ? '✦' : '☀'} {tierLabel(tier)}
    </span>
  )
}

function Forbidden() {
  return (
    <div className="mx-auto w-full max-w-2xl py-16">
      <div className="rounded-[28px] border border-line bg-white p-8 text-center shadow-[0_20px_44px_-32px_rgba(122,106,96,0.55)]">
        <p className="text-sm tracking-[0.24em] text-ink-soft">403</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">无权访问</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          用户管理后台仅管理员可用。
        </p>
      </div>
    </div>
  )
}

function ActionDialog({ mode, detail, busy, error, onClose, onConfirm }) {
  const [note, setNote] = useState('')
  const [amount, setAmount] = useState('')

  useEffect(() => {
    setNote('')
    setAmount('')
  }, [mode, detail?.user?.id])

  if (!mode) return null

  const nickname = detail?.user?.nickname || detail?.user?.email || '该用户'

  if (mode === 'open') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="开通买断制会员"
        className="fixed inset-0 z-[85] grid place-items-center px-4"
      >
        <div aria-hidden onClick={busy ? undefined : onClose} className="absolute inset-0 bg-[#3a2e28]/35 backdrop-blur-[2px]" />
        <div className="animate-pop relative w-full max-w-md rounded-[24px] border border-line bg-[#fffdf7] p-6 shadow-[0_26px_50px_-26px_rgba(58,46,40,0.45),0_2px_0_#f0e3d6]">
          <h2 className="text-base font-semibold">开通买断制会员</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            将为 <span className="font-medium text-ink">{nickname}</span> 开通元气守护者（买断制 · 长期有效）。
            一次开通长期有效，不自动过期、不自动续费。
          </p>
          <label className="mt-4 block">
            <span className="text-xs text-ink-soft">备注（选填）</span>
            <input
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
              placeholder="如：线下转账 2026-12-19"
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
            />
          </label>
          {error && (
            <p className="mt-3 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
          )}
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-2xl border border-line px-4 py-2.5 text-sm text-ink-soft transition hover:bg-cream disabled:opacity-50"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => onConfirm(note)}
              disabled={busy}
              className="flex-1 rounded-2xl bg-sun py-2.5 text-sm font-medium text-white transition hover:brightness-[1.03] disabled:opacity-60"
            >
              {busy ? '正在开通…' : '确认开通买断制会员'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (mode === 'grant') {
    const parsed = Number(amount)
    const valid = amount.trim() !== '' && Number.isInteger(parsed) && parsed >= 1 && parsed <= 99999
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="发放元气"
        className="fixed inset-0 z-[85] grid place-items-center px-4"
      >
        <div
          aria-hidden
          onClick={busy ? undefined : onClose}
          className="absolute inset-0 bg-[#3a2e28]/35 backdrop-blur-[2px]"
        />
        <div className="animate-pop relative w-full max-w-md rounded-[24px] border border-line bg-[#fffdf7] p-6 shadow-[0_26px_50px_-26px_rgba(58,46,40,0.45),0_2px_0_#f0e3d6]">
          <h2 className="text-base font-semibold">发放元气</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            给 <span className="font-medium text-ink">{nickname}</span> 发放元气（当前余额{' '}
            <span className="font-medium tabular-nums text-ink">{detail?.user?.energy ?? 0}</span>）。
          </p>
          <label className="mt-4 block">
            <span className="text-xs text-ink-soft">发放数量（1～99999 的整数）</span>
            <input
              type="number"
              min={1}
              max={99999}
              step={1}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="输入要发放的元气数量"
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
            />
          </label>
          <label className="mt-3 block">
            <span className="text-xs text-ink-soft">备注（选填）</span>
            <input
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
              placeholder="如：购买 6 元档（60 + 赠 8）"
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
            />
          </label>
          {error && (
            <p className="mt-3 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
          )}
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="rounded-2xl border border-line px-4 py-2.5 text-sm text-ink-soft transition hover:bg-cream disabled:opacity-50"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => valid && onConfirm({ amount: parsed, note })}
              disabled={busy || !valid}
              className="flex-1 rounded-2xl bg-sun py-2.5 text-sm font-medium text-white transition hover:brightness-[1.03] disabled:opacity-60"
            >
              {busy ? '正在发放…' : '确认发放'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <ConfirmDialog
        open={mode === 'revoke1'}
        title="取消会员"
        body={`将收回 ${nickname} 的元气守护者权益（画布、打卡加成、小元帮我拆次数等）。是否继续？`}
        confirmLabel="继续"
        cancelLabel="再想想"
        tone="berry"
        onConfirm={() => onConfirm('next')}
        onClose={onClose}
      />
      <ConfirmDialog
        open={mode === 'revoke2'}
        title="再次确认取消会员"
        body={`再次确认：取消 ${nickname} 的守护者会员吗？取消后权益收回，用户的所有数据（待办、打卡、画布等）都会保留，不会被删除。`}
        confirmLabel={busy ? '正在取消…' : '确认取消'}
        cancelLabel="再想想"
        tone="berry"
        onConfirm={() => {
          if (!busy) onConfirm('revoke')
        }}
        onClose={() => {
          if (!busy) onClose()
        }}
      />
    </>
  )
}

function DetailModal({ userId, onClose, onChanged }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [dialog, setDialog] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [noteBusy, setNoteBusy] = useState(false)
  const [noteMsg, setNoteMsg] = useState('')

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminGetUserDetail(userId)
      setDetail(data)
      setNoteDraft(data?.user?.membership_note || '')
    } catch (err) {
      setError(err.message || '读取用户详情失败')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !dialog && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialog, busy, onClose])

  async function handleDialogConfirm(value) {
    if (dialog === 'revoke1') {
      setDialog('revoke2')
      return
    }
    if (dialog === 'revoke2') {
      if (busy) return
      setBusy(true)
      setActionError('')
      try {
        await adminRevokeMembership(userId, '')
        setDialog(null)
        await loadDetail()
        onChanged('已取消该用户的元气守护者会员，数据全部保留')
      } catch (err) {
        setDialog(null)
        setActionError(err.message || '取消会员失败')
      } finally {
        setBusy(false)
      }
      return
    }
    if (dialog === 'open') {
      if (busy) return
      setBusy(true)
      setActionError('')
      try {
        await adminOpenMembership(userId, value)
        setDialog(null)
        await loadDetail()
        onChanged('已开通买断制会员')
      } catch (err) {
        setDialog(null)
        setActionError(err.message || '开通会员失败')
      } finally {
        setBusy(false)
      }
      return
    }
    if (dialog === 'grant') {
      if (busy) return
      setBusy(true)
      setActionError('')
      try {
        await adminGrantEnergy(userId, value.amount, value.note)
        setDialog(null)
        await loadDetail()
        onChanged(`已向该用户发放 ${value.amount} 元气`)
      } catch (err) {
        setDialog(null)
        setActionError(err.message || '发放元气失败')
      } finally {
        setBusy(false)
      }
    }
  }

  async function handleSaveNote(event) {
    event.preventDefault()
    if (noteBusy) return
    setNoteBusy(true)
    setNoteMsg('')
    setActionError('')
    try {
      await adminUpdateNote(userId, noteDraft)
      await loadDetail()
      setNoteMsg('备注已保存')
      onChanged('备注已保存')
    } catch (err) {
      setActionError(err.message || '保存备注失败')
    } finally {
      setNoteBusy(false)
    }
  }

  const user = detail?.user
  const usage = detail?.usage
  const guardian = isGuardian(user)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="用户详情"
      className="fixed inset-0 z-[70] overflow-y-auto bg-ink/25 px-4 py-6 backdrop-blur-[2px] sm:py-10"
    >
      <div
        onClick={onClose}
        aria-hidden
        className="absolute inset-0"
      />
      <div className="animate-pop relative mx-auto w-full max-w-2xl rounded-[26px] border border-line bg-[#fffdf7] p-6 shadow-[0_30px_60px_-30px_rgba(88,70,58,0.5)] sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm tracking-[0.24em] text-ink-soft">USER · 用户详情</p>
            <h2 className="mt-1 truncate text-xl font-semibold tracking-tight">
              {user?.nickname || '用户详情'}
            </h2>
            {user && <p className="mt-0.5 truncate text-xs text-ink-soft">{user.email}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="shrink-0 rounded-full px-3 py-1.5 text-lg text-ink-soft transition hover:bg-cream hover:text-ink"
          >
            ×
          </button>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-ink-soft">正在读取用户详情…</p>
        ) : error ? (
          <div className="mt-5 rounded-2xl bg-berry/10 px-4 py-3 text-xs text-berry">
            <p>{error}</p>
            <button
              type="button"
              onClick={loadDetail}
              className="mt-2 rounded-full bg-white px-3 py-1 text-ink-soft ring-1 ring-line"
            >
              重试
            </button>
          </div>
        ) : detail ? (
          <>
            <div className="mt-5 grid gap-3 rounded-2xl border border-line bg-white p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-ink-soft">用户名</p>
                <p className="mt-1 font-medium">{user.nickname}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">邮箱</p>
                <p className="mt-1 break-all">{user.email || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">注册时间</p>
                <p className="mt-1">{formatDateTime(user.created_at)}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">会员状态</p>
                <p className="mt-1">
                  <TierBadge tier={user.membership_tier} />
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">会员类型</p>
                <p className="mt-1">
                  {user.membership_type === 'lifetime' ? '买断制 · 长期有效' : '无'}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">开通时间</p>
                <p className="mt-1">{formatDateTime(user.membership_activated_at)}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">来源</p>
                <p className="mt-1">{sourceLabel(user.membership_source)}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">备注</p>
                <p className="mt-1 break-words">{user.membership_note || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-ink-soft">当前元气</p>
                <p className="mt-1 font-medium tabular-nums">{user.energy ?? 0}</p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-line bg-white p-4">
              <h3 className="text-sm font-medium">权益使用摘要</h3>
              <div className="mt-3 grid gap-2 text-xs text-ink-soft sm:grid-cols-2">
                <p>
                  今日打卡加成：
                  <span className="font-medium text-ink">
                    {usage?.today_bonus_claimed
                      ? '已领取 +5'
                      : guardian
                        ? '今日未领取'
                        : '未开启（免费无加成）'}
                  </span>
                </p>
                <p>
                  小元帮我拆：
                  <span className="font-medium text-ink">
                    今日已用 {usage?.today_ai_used ?? 0}/{usage?.today_ai_limit ?? 1} · 剩余{' '}
                    {usage?.today_ai_remaining ?? 0}
                  </span>
                </p>
                <p>
                  画布权限：
                  <span className="font-medium text-ink">
                    {usage?.canvas_enabled ? '已开启' : '未开启'}
                  </span>
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveNote} className="mt-4 rounded-2xl border border-line bg-white p-4">
              <label className="block">
                <span className="text-sm font-medium">管理员备注</span>
                <textarea
                  value={noteDraft}
                  onChange={(event) => {
                    setNoteDraft(event.target.value)
                    setNoteMsg('')
                  }}
                  rows={2}
                  maxLength={500}
                  placeholder="写一条备注，如：线下转账 2026-12-19"
                  className="mt-2 w-full resize-none rounded-xl border border-line bg-cream/60 px-3 py-2 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
                />
              </label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={noteBusy}
                  className="rounded-xl bg-ink px-4 py-2 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  {noteBusy ? '保存中…' : '保存备注'}
                </button>
                {noteMsg && <span className="text-xs text-mint">{noteMsg}</span>}
              </div>
            </form>

            {actionError && (
              <p className="mt-3 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{actionError}</p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {guardian ? (
                <button
                  type="button"
                  onClick={() => {
                    setActionError('')
                    setDialog('revoke1')
                  }}
                  disabled={busy}
                  className="rounded-xl bg-berry px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  取消会员
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setActionError('')
                    setDialog('open')
                  }}
                  disabled={busy || !detail.has_profile}
                  className="rounded-xl bg-sun px-4 py-2.5 text-sm font-medium text-white transition hover:brightness-[1.03] disabled:opacity-50"
                >
                  开通会员
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActionError('')
                  setDialog('grant')
                }}
                disabled={busy || !detail.has_profile}
                className="rounded-xl border border-[#f0cfa4] bg-sun-soft/70 px-4 py-2.5 text-sm font-medium text-[#a3611c] transition hover:bg-sun-soft disabled:opacity-50"
              >
                发放元气
              </button>
              {!detail.has_profile && (
                <span className="self-center text-xs text-ink-soft">
                  该用户还没有个人资料，需先登录一次
                </span>
              )}
            </div>

            <details className="mt-5 rounded-2xl border border-line bg-cream/50 p-4">
              <summary className="cursor-pointer select-none text-sm font-medium">
                审计记录（{detail.audits?.length ?? 0}）
              </summary>
              <div className="mt-3">
                {!detail.audits?.length ? (
                  <p className="text-xs text-ink-soft">暂无审计记录。</p>
                ) : (
                  <ul className="space-y-2">
                    {detail.audits.map((audit) => (
                      <li
                        key={audit.id}
                        className="rounded-xl bg-white px-3 py-2.5 text-xs ring-1 ring-line"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-ink">
                            {ACTION_LABELS[audit.action] || audit.action}
                          </span>
                          <span className="text-ink-soft">{formatDateTime(audit.created_at)}</span>
                        </div>
                        <p className="mt-1 text-ink-soft">
                          {audit.action === 'grant_energy'
                            ? audit.note || '管理员发放元气'
                            : `来源：${sourceLabel(audit.source)}${audit.note ? ` · 备注：${audit.note}` : ''}`}
                        </p>
                        {audit.operator && (
                          <p className="mt-0.5 break-all text-[11px] text-ink-soft/80">
                            操作人：{audit.operator}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>
          </>
        ) : null}
      </div>

      <ActionDialog
        mode={dialog}
        detail={detail}
        busy={busy}
        error={actionError}
        onClose={() => {
          if (!busy) {
            setDialog(null)
            setActionError('')
          }
        }}
        onConfirm={handleDialogConfirm}
      />
    </div>
  )
}

function AdminPanel() {
  const [qInput, setQInput] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [listData, setListData] = useState({
    items: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 1,
    today: '',
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [flash, setFlash] = useState('')

  const [auditOpen, setAuditOpen] = useState(false)
  const [auditLoading, setAuditLoading] = useState(false)
  const [auditError, setAuditError] = useState('')
  const [auditData, setAuditData] = useState({ items: [], total: 0 })

  const loadList = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminListUsers({ q: query, page, pageSize: 10 })
      setListData(data)
    } catch (err) {
      setError(err.message || '读取用户列表失败')
    } finally {
      setLoading(false)
    }
  }, [query, page])

  useEffect(() => {
    loadList()
  }, [loadList])

  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 2600)
    return () => clearTimeout(timer)
  }, [flash])

  const loadAudit = useCallback(async () => {
    setAuditLoading(true)
    setAuditError('')
    try {
      const data = await adminListAudit({ page: 1, pageSize: 20 })
      setAuditData(data)
    } catch (err) {
      setAuditError(err.message || '读取审计记录失败')
    } finally {
      setAuditLoading(false)
    }
  }, [])

  function handleSearch(event) {
    event.preventDefault()
    const next = qInput.trim()
    if (page === 1 && next === query) {
      loadList()
      return
    }
    setPage(1)
    setQuery(next)
  }

  function handleClearSearch() {
    setQInput('')
    setPage(1)
    setQuery('')
  }

  function toggleAudit() {
    if (auditOpen) {
      setAuditOpen(false)
      return
    }
    setAuditOpen(true)
    loadAudit()
  }

  const pageNum = listData.page || 1
  const totalPages = listData.totalPages || 1

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${INNER_BACKGROUND_URL})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-gradient-to-b from-cream/65 via-cream/60 to-cream/75"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <div className="animate-rise space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm text-ink-soft">ADMIN · 仅管理员可见</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">用户管理</h1>
          </div>
          <p className="text-xs text-ink-soft">
            只展示会员管理需要的最小信息，不读取用户待办、便签、画布内容
          </p>
        </header>

        <section className="rounded-3xl border border-line bg-white p-5 sm:p-6">
          <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={qInput}
              onChange={(event) => setQInput(event.target.value)}
              maxLength={100}
              placeholder="按用户名或邮箱搜索"
              className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 py-2 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
            />
            <button
              type="submit"
              className="rounded-xl bg-sun px-4 py-2 text-sm font-medium text-white transition hover:brightness-[1.03]"
            >
              搜索
            </button>
            {(query || qInput) && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="rounded-xl border border-line px-4 py-2 text-sm text-ink-soft transition hover:bg-cream"
              >
                清空
              </button>
            )}
          </form>

          {error && (
            <p className="mt-4 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
          )}

          {loading ? (
            <p className="py-10 text-center text-sm text-ink-soft">正在读取用户列表…</p>
          ) : listData.items.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-soft">没有找到符合条件的用户。</p>
          ) : (
            <div className="mt-5 overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="bg-cream/70 text-xs text-ink-soft">
                  <tr>
                    <th className="px-4 py-3 font-medium">用户名</th>
                    <th className="px-4 py-3 font-medium">邮箱</th>
                    <th className="px-4 py-3 font-medium">注册时间</th>
                    <th className="px-4 py-3 font-medium">会员状态</th>
                    <th className="px-4 py-3 font-medium">开通时间</th>
                    <th className="px-4 py-3 font-medium">来源</th>
                    <th className="px-4 py-3 font-medium">今日打卡加成</th>
                    <th className="px-4 py-3 font-medium">今日 AI 已用</th>
                    <th className="px-4 py-3 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {listData.items.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedId(row.id)}
                      className="cursor-pointer border-t border-line/70 transition hover:bg-cream/50"
                    >
                      <td className="px-4 py-3 font-medium">{row.nickname}</td>
                      <td className="px-4 py-3 break-all text-ink-soft">{row.email || '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {formatDateTime(row.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <TierBadge tier={row.membership_tier} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {formatDateTime(row.membership_activated_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {row.membership_source ? sourceLabel(row.membership_source) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {row.today_bonus_claimed ? '已领' : '未领'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-soft">
                        {row.today_ai_used}/{row.today_ai_limit}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            setSelectedId(row.id)
                          }}
                          className="rounded-full border border-line px-3 py-1 text-xs text-ink-soft transition hover:bg-cream hover:text-ink"
                        >
                          详情
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-soft">
            <span>
              第 {pageNum} / {totalPages} 页 · 共 {listData.total ?? 0} 位用户
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={loading || pageNum <= 1}
                className="rounded-full border border-line px-3 py-1.5 transition hover:bg-cream disabled:opacity-40"
              >
                上一页
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={loading || pageNum >= totalPages}
                className="rounded-full border border-line px-3 py-1.5 transition hover:bg-cream disabled:opacity-40"
              >
                下一页
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-medium">审计记录</h2>
              <p className="mt-0.5 text-xs text-ink-soft">开通 / 取消 / 备注操作按时间倒序，最近 20 条</p>
            </div>
            <button
              type="button"
              onClick={toggleAudit}
              className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft transition hover:bg-cream hover:text-ink"
            >
              {auditOpen ? '收起' : '查看全局审计'}
            </button>
          </div>

          {auditOpen && (
            <div className="mt-4">
              {auditLoading ? (
                <p className="py-4 text-center text-xs text-ink-soft">正在读取审计记录…</p>
              ) : auditError ? (
                <p className="rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{auditError}</p>
              ) : auditData.items.length === 0 ? (
                <p className="py-4 text-center text-xs text-ink-soft">暂无审计记录。</p>
              ) : (
                <ul className="space-y-2">
                  {auditData.items.map((audit) => (
                    <li
                      key={audit.id}
                      className="rounded-xl bg-cream/50 px-3 py-2.5 text-xs ring-1 ring-line"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-ink">
                          {ACTION_LABELS[audit.action] || audit.action} ·{' '}
                          {audit.user_nickname || audit.user_id}
                        </span>
                        <span className="text-ink-soft">{formatDateTime(audit.created_at)}</span>
                      </div>
                      <p className="mt-1 text-ink-soft">
                        {audit.action === 'grant_energy'
                          ? audit.note || '管理员发放元气'
                          : `来源：${sourceLabel(audit.source)}${audit.note ? ` · 备注：${audit.note}` : ''}`}
                        {audit.operator_nickname
                          ? ` · 操作人：${audit.operator_nickname}`
                          : audit.operator
                            ? ` · 操作人：${audit.operator}`
                            : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {!auditLoading && !auditError && auditData.total > 20 && (
                <p className="mt-2 text-[11px] text-ink-soft">共 {auditData.total} 条，仅显示最近 20 条。</p>
              )}
            </div>
          )}
        </section>
      </div>

      {selectedId && (
        <DetailModal
          userId={selectedId}
          onClose={() => setSelectedId(null)}
          onChanged={(message) => {
            if (message) setFlash(message)
            loadList()
            if (auditOpen) loadAudit()
          }}
        />
      )}

      <Toast text={flash} />
    </>
  )
}

export default function Admin() {
  const { profile, profileLoading } = useAuth()
  if (profileLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl py-16 text-center text-sm text-ink-soft">
        正在验证管理员身份…
      </div>
    )
  }
  if (profile?.role !== 'admin') return <Forbidden />
  return <AdminPanel />
}
