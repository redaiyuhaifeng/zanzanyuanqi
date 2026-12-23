import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { listPendingEnergyGrants, markEnergyGrantsNotified } from '../lib/api'
import { isPreviewActive } from '../lib/preview'

// 管理员发放元气后：用户登录进网站时若有未读发放记录，弹一次合计到账提示；
// 点「收下啦」后写入已通知时间，之后打开不再弹。
export default function EnergyGrantPopup() {
  const { user, refreshProfile } = useAuth()
  const [total, setTotal] = useState(0)
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    const uid = user?.id
    if (!uid || isPreviewActive()) return undefined

    let cancelled = false
    listPendingEnergyGrants()
      .then((rows) => {
        if (cancelled || !Array.isArray(rows) || rows.length === 0) return
        const sum = rows.reduce((acc, row) => acc + (Number(row.amount) || 0), 0)
        if (sum <= 0) return
        setTotal(sum)
        setOpen(true)
        refreshProfile().catch(() => {})
      })
      .catch(() => {
        // 数据库脚本尚未执行时静默跳过，不影响正常使用
      })

    return () => {
      cancelled = true
    }
  }, [user?.id, refreshProfile])

  const onClose = useCallback(async () => {
    setOpen(false)
    setClosing(true)
    try {
      await markEnergyGrantsNotified()
    } catch {
      // 标记失败时本次不再弹出；下次登录若仍未标记会再次提醒，避免漏发通知
    } finally {
      setClosing(false)
    }
  }, [])

  useEffect(() => {
    if (!open) return undefined

    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open || !user) return null

  return (
    <div className="fixed inset-0 z-[95] grid place-items-center p-4">
      <div
        aria-hidden
        className="absolute inset-0 bg-[#3a2e28]/40 backdrop-blur-[3px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="元气到账通知"
        className="animate-pop relative w-full max-w-[380px] overflow-hidden rounded-[28px] border border-[#f4d5a6] bg-[#fffdf7] px-6 pb-6 pt-8 text-center shadow-[0_32px_64px_-28px_rgba(58,46,40,0.55)]"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-[#ffd27d]/35 blur-3xl"
        />

        <div className="relative">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-[#ffd98e] to-[#f5a53f] text-[30px] text-white shadow-[0_12px_24px_-10px_rgba(240,160,50,0.85)] ring-4 ring-[#fff3dc]">
            ☀
          </div>
          <h2 className="mt-4 text-lg font-semibold tracking-tight text-ink">元气到账啦</h2>

          <p className="mt-4 flex items-baseline justify-center gap-1.5">
            <span className="bg-gradient-to-r from-[#e2832f] via-[#f0a83e] to-[#d95c5c] bg-clip-text text-5xl font-semibold tabular-nums text-transparent">
              +{total}
            </span>
            <span className="text-base font-medium text-[#b0682c]">元气</span>
          </p>
          <p className="mt-2 text-xs text-ink-soft">管理员为你发放的元气已到账</p>

          <button
            type="button"
            onClick={onClose}
            disabled={closing}
            className="mt-6 w-full rounded-2xl bg-sun py-2.5 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.95)] transition hover:brightness-[1.03] active:scale-[0.99] disabled:opacity-60"
          >
            {closing ? '正在收下…' : '收下啦'}
          </button>
        </div>
      </div>
    </div>
  )
}
