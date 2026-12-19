import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getTodayAiUsage, getTodayBonusClaimed } from '../lib/api'
import {
  GUARDIAN_BENEFITS,
  aiLimitOf,
  isGuardian,
  sourceLabel,
  tierLabel,
} from '../lib/membership'

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export default function MembershipCenter() {
  const { user, profile } = useAuth()
  const guardian = isGuardian(profile)
  const limit = aiLimitOf(profile)

  const [aiUsed, setAiUsed] = useState(null)
  const [bonusClaimed, setBonusClaimed] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return undefined
    }
    let cancelled = false
    setLoading(true)
    Promise.all([
      getTodayAiUsage(user.id).catch(() => null),
      getTodayBonusClaimed(user.id).catch(() => null),
    ])
      .then(([used, claimed]) => {
        if (cancelled) return
        setAiUsed(typeof used === 'number' ? used : null)
        setBonusClaimed(claimed === null ? null : Boolean(claimed))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user, profile])

  const remaining = aiUsed === null ? null : Math.max(0, limit - aiUsed)

  const benefitStatus = {
    canvas: guardian ? '已开启' : '未开启',
    daily_bonus: guardian
      ? loading
        ? '读取中…'
        : bonusClaimed === null
          ? '—'
          : bonusClaimed
            ? '今日已领取'
            : '今日可领取'
      : '未开启',
    ai_quota: loading
      ? '读取中…'
      : remaining === null
        ? '—'
        : `今日剩余 ${remaining}/${limit}`,
    lifetime: guardian ? '已生效 · 长期有效' : '开通后长期有效',
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-medium">会员中心</h2>
            <p className="mt-1 text-xs text-ink-soft">
              买断制会员，一次开通长期有效，不自动过期、不自动续费。
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
              guardian
                ? 'bg-sun-soft/80 text-[#a3611c] ring-1 ring-[#f4dfc6]'
                : 'bg-cream text-ink-soft ring-1 ring-line'
            }`}
          >
            {guardian ? '✦' : '☀'} {tierLabel(profile)}
          </span>
        </div>

        {guardian ? (
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5 rounded-2xl bg-cream/70 px-4 py-3 text-xs text-ink-soft">
            <span>
              身份：<span className="font-medium text-ink">元气守护者</span>
            </span>
            <span>
              开通时间：
              <span className="text-ink">{formatDate(profile?.membership_activated_at)}</span>
            </span>
            <span>
              来源：
              <span className="text-ink">{sourceLabel(profile?.membership_source)}</span>
            </span>
            <span>
              有效期：<span className="text-ink">长期有效</span>
            </span>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-cream/70 px-4 py-3 text-xs leading-relaxed text-ink-soft">
            元气守护者采用买断制，一次开通长期有效。当前由管理员线下手动开通：完成线下付款后联系管理员，由管理员在后台为你开通，刷新页面即可生效。
          </div>
        )}

        <div className="mt-5">
          <h3 className="text-sm font-medium">买断权益清单</h3>
          <ul className="mt-3 space-y-2.5">
            {GUARDIAN_BENEFITS.map((item) => (
              <li
                key={item.key}
                className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-line/70 bg-[#fffdf7] px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{item.desc}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] tabular-nums ${
                    guardian
                      ? 'bg-mint/10 text-mint'
                      : 'bg-cream text-ink-soft ring-1 ring-line'
                  }`}
                >
                  {benefitStatus[item.key]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}
