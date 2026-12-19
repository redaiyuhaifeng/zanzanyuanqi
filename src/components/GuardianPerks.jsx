import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { listMemberBenefits } from '../lib/api'
import { isGuardian } from '../lib/membership'

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
}

// 收藏页 / 我的页共用的「守护者专属」分区：展示已获得的不定期福利
export default function GuardianPerks({ compact = false }) {
  const { user, profile } = useAuth()
  const guardian = isGuardian(profile)
  const [benefits, setBenefits] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return undefined
    }
    let cancelled = false
    setLoading(true)
    listMemberBenefits()
      .then((rows) => {
        if (!cancelled) setBenefits(Array.isArray(rows) ? rows : [])
      })
      .catch(() => {
        if (!cancelled) setBenefits([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user, profile])

  return (
    <section
      className={
        compact
          ? 'rounded-3xl border border-line bg-white p-6'
          : 'rounded-[22px] border border-white/70 bg-white/65 p-4 shadow-[0_18px_30px_-28px_rgba(90,66,45,0.9)] backdrop-blur-sm sm:p-5'
      }
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className={compact ? 'font-medium' : 'text-[15px] font-medium text-ink'}>守护者专属</h2>
        <p className="text-[11px] text-ink-soft">不定期发放，不承诺固定频率</p>
      </div>

      {loading ? (
        <p className="mt-3 text-xs text-ink-soft">正在读取专属福利…</p>
      ) : benefits.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-line bg-cream/50 px-4 py-5 text-center text-xs leading-relaxed text-ink-soft">
          {guardian
            ? '还没有已获得的专属福利。不定期的小惊喜（徽章 / 卡背 / 主题 / 周报等）会出现在这里。'
            : '守护者专属福利会不定期发放，已获得的徽章 / 卡背 / 主题 / 周报等会展示在这里。'}
        </p>
      ) : (
        <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {benefits.map((benefit) => {
            const title =
              benefit?.meta?.title || benefit?.meta?.name || benefit?.benefit_key || '专属福利'
            const desc = benefit?.meta?.desc || benefit?.meta?.description || ''
            const category = benefit?.meta?.category || benefit?.meta?.type || ''
            const grantedAt = formatDate(benefit.granted_at)
            return (
              <li
                key={benefit.benefit_key}
                className="rounded-2xl border border-line/70 bg-[#fffdf7] px-4 py-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-ink">
                    {title}
                    {category && (
                      <span className="ml-2 rounded-full bg-sun-soft/70 px-2 py-0.5 text-[10px] font-normal text-[#a3611c]">
                        {category}
                      </span>
                    )}
                  </p>
                  {grantedAt && <span className="shrink-0 text-[11px] text-ink-soft">{grantedAt}</span>}
                </div>
                {desc && <p className="mt-1 text-xs leading-relaxed text-ink-soft">{desc}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
