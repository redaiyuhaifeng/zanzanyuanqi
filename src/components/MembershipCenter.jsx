import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  getTodayAiUsage,
  getTodayBonusClaimed,
  getTodayGridCount,
  getTodayLotteryRefreshes,
  listMonthMakeupDays,
} from '../lib/api'
import {
  GRID_FREE_DAILY_LIMIT,
  GRID_GUARDIAN_DAILY_LIMIT,
  GUARDIAN_BENEFITS,
  LOTTERY_REFRESH_COST,
  LOTTERY_REFRESH_LIMIT,
  MAKEUP_MONTHLY_LIMIT,
  aiLimitOf,
  isGuardian,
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
  const [makeupUsed, setMakeupUsed] = useState(null)
  const [gridCount, setGridCount] = useState(null)
  const [refreshUsed, setRefreshUsed] = useState(null)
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
      listMonthMakeupDays()
        .then((days) => days.length)
        .catch(() => null),
      getTodayGridCount().catch(() => null),
      getTodayLotteryRefreshes().catch(() => null),
    ])
      .then(([used, claimed, makeup, grids, refreshes]) => {
        if (cancelled) return
        setAiUsed(typeof used === 'number' ? used : null)
        setBonusClaimed(claimed === null ? null : Boolean(claimed))
        setMakeupUsed(typeof makeup === 'number' ? makeup : null)
        setGridCount(typeof grids === 'number' ? grids : null)
        setRefreshUsed(typeof refreshes === 'number' ? refreshes : null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user, profile])

  const remaining = aiUsed === null ? null : Math.max(0, limit - aiUsed)
  const makeupRemaining =
    makeupUsed === null ? null : Math.max(0, MAKEUP_MONTHLY_LIMIT - makeupUsed)
  const gridRemaining =
    gridCount === null ? null : Math.max(0, GRID_GUARDIAN_DAILY_LIMIT - gridCount)
  const refreshRemaining =
    refreshUsed === null ? null : Math.max(0, LOTTERY_REFRESH_LIMIT - refreshUsed)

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
    makeup: guardian
      ? loading
        ? '读取中…'
        : makeupRemaining === null
          ? '—'
          : `本月剩余 ${makeupRemaining}/${MAKEUP_MONTHLY_LIMIT}`
      : '未开启',
    grid_limit: guardian
      ? loading
        ? '读取中…'
        : gridRemaining === null
          ? '—'
          : `今日剩余 ${gridRemaining}/${GRID_GUARDIAN_DAILY_LIMIT}`
      : `每日 ${GRID_FREE_DAILY_LIMIT} 次`,
    lottery_refresh: guardian
      ? loading
        ? '读取中…'
        : refreshRemaining === null
          ? '—'
          : `今日剩余 ${refreshRemaining}/${LOTTERY_REFRESH_LIMIT}`
      : `${LOTTERY_REFRESH_COST} 元气/次`,
    lifetime: guardian ? '已生效' : '长期有效',
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-medium">会员中心</h2>
            {guardian && (
              <p className="mt-1 text-xs text-ink-soft">
                {formatDate(profile?.membership_activated_at)} 开通 · 长期有效
              </p>
            )}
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

        {!guardian && (
          <p className="mt-4 rounded-2xl bg-cream/70 px-4 py-2.5 text-xs text-ink-soft">
            元气守护者长期有效，联系管理员即可开通。
          </p>
        )}

        <ul className="mt-4 space-y-2.5">
          {GUARDIAN_BENEFITS.map((item) => (
            <li
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-[#fffdf7] px-4 py-3"
            >
              <p className="text-sm font-medium text-ink">{item.title}</p>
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
      </section>
    </div>
  )
}
