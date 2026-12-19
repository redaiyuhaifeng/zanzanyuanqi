import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getTodayAiUsage, getTodayBonusClaimed, listMemberBenefits } from '../lib/api'
import {
  GUARDIAN_BENEFITS,
  aiLimitOf,
  isGuardian,
  sourceLabel,
  tierLabel,
} from '../lib/membership'

function formatTime(value) {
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
  const [benefits, setBenefits] = useState([])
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
      listMemberBenefits().catch(() => []),
    ])
      .then(([used, claimed, rows]) => {
        if (cancelled) return
        setAiUsed(typeof used === 'number' ? used : null)
        setBonusClaimed(claimed === null ? null : Boolean(claimed))
        setBenefits(Array.isArray(rows) ? rows : [])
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
    perks: loading ? '读取中…' : `已获得 ${benefits.length} 项`,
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

      <section className="rounded-3xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-medium">守护者专属</h2>
          <p className="text-xs text-ink-soft">不定期发放，具体以实际为准</p>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">
          专属徽章、卡背、主题、周报等福利会不定期出现在这里，不承诺固定频率。
        </p>

        {benefits.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-cream/50 px-4 py-7 text-center">
            <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-sun-soft text-base">
              🎁
            </span>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              {guardian
                ? '还没有已获得的专属福利，不定期的小惊喜会出现在这里。'
                : '拥有守护者身份后，已获得的专属福利会展示在这里。'}
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {benefits.map((benefit) => {
              const title =
                benefit?.meta?.title || benefit?.meta?.name || benefit?.benefit_key || '专属福利'
              const desc = benefit?.meta?.desc || benefit?.meta?.description || ''
              const category = benefit?.meta?.category || benefit?.meta?.type || ''
              return (
                <li
                  key={benefit.benefit_key}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-line/70 bg-[#fffdf7] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                      {title}
                      {category && (
                        <span className="ml-2 rounded-full bg-sun-soft/70 px-2 py-0.5 text-[10px] text-[#a3611c]">
                          {category}
                        </span>
                      )}
                    </p>
                    {desc && <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{desc}</p>}
                  </div>
                  <span className="shrink-0 text-[11px] text-ink-soft">
                    {formatTime(benefit.granted_at)}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
