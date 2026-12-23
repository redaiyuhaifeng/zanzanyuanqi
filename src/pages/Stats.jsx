import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import GuideModal from '../components/GuideModal'
import EnergyPurchaseModal from '../components/EnergyPurchaseModal'
import MembershipCenter from '../components/MembershipCenter'
import UnopenedPanel from '../components/UnopenedPanel'
import {
  listCollectionRecords,
  listDayCheckins,
  listEnergyLedger,
  listProjects,
  listRoutineLogs,
  listRoutines,
  listShopItems,
  updateNickname,
} from '../lib/api'
import { totalEnergyEarned } from '../lib/stats'
import { INNER_BACKGROUND_URL } from '../lib/assets'
import { CACHE_KEYS, hasCache, peekCache, refreshCache, setCache } from '../lib/cache'
import { CARDS } from '../data/cards'
import { BADGES, FIGURE_SERIES, LEVEL_TITLE, collectionLevel } from '../data/collection'

const CARD_IDS = new Set(CARDS.map((card) => card.id))
const BADGE_IDS = new Set(BADGES.map((badge) => badge.id))
const FIGURE_IDS = new Set(FIGURE_SERIES.items.map((figure) => figure.id))

const STATS_CACHE_KEYS = [
  CACHE_KEYS.dayCheckins,
  CACHE_KEYS.energyLedger,
  CACHE_KEYS.routines,
  CACHE_KEYS.routineLogs,
  CACHE_KEYS.projects,
  CACHE_KEYS.collectionRecords,
  CACHE_KEYS.shopItems,
]

function JourneyIcon({ type }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: 'h-[17px] w-[17px]',
    'aria-hidden': true,
  }

  if (type === 'project') {
    return (
      <svg {...common}>
        <path d="M6 21V4" />
        <path d="M6 5.5h10.5l-2 3.25 2 3.25H6" />
      </svg>
    )
  }
  if (type === 'badge') {
    return (
      <svg {...common}>
        <circle cx="12" cy="9.5" r="5" />
        <path d="M9.2 13.9 7.5 21l4.5-2.4L16.5 21l-1.7-7.1" />
      </svg>
    )
  }
  if (type === 'figure') {
    return (
      <svg {...common}>
        <path d="M7 4h10l3 5-8 11L4 9z" />
        <path d="M4 9h16" />
        <path d="M9.5 4 12 20M14.5 4 12 20" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <rect x="6" y="4" width="12" height="16" rx="2.5" />
      <path d="m12 8.8 1.2 2.4 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" />
    </svg>
  )
}

function JourneyBoard({
  loading,
  routineDone,
  habitDone,
  doneProjects,
  cardsOwned,
  badgesOwned,
  figuresOwned,
}) {
  const hasRoutine = routineDone > 0
  const hasProject = doneProjects > 0
  const collection = [
    {
      key: 'card',
      label: '卡牌',
      unit: '张',
      value: cardsOwned,
      text: 'text-[#c96a20]',
      ring: 'ring-[#f4dcc0]',
      border: 'border-[#f3e1cb]',
      bg: 'bg-gradient-to-br from-[#fff3e2] to-white',
    },
    {
      key: 'badge',
      label: '徽章',
      unit: '枚',
      value: badgesOwned,
      text: 'text-[#c2506a]',
      ring: 'ring-[#f3d8de]',
      border: 'border-[#f2dde1]',
      bg: 'bg-gradient-to-br from-[#fff0f2] to-white',
    },
    {
      key: 'figure',
      label: '手办',
      unit: '个',
      value: figuresOwned,
      text: 'text-[#3f8f76]',
      ring: 'ring-[#d6ebe3]',
      border: 'border-[#d9ebe4]',
      bg: 'bg-gradient-to-br from-[#ecf7f2] to-white',
    },
  ].filter((item) => item.value > 0)
  const hasAny = hasRoutine || hasProject || collection.length > 0

  return (
    <section className="relative overflow-hidden rounded-3xl border border-line bg-white p-5 sm:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-sun-soft/70 blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-[#ffe8d4]/60 blur-2xl"
      />

      <div className="relative">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-medium">元气旅程</h2>
            <p className="mt-1 text-xs text-ink-soft">每一步都算数，攒下的都会留在这里。</p>
          </div>
          {hasAny && !loading && (
            <span className="rounded-full bg-sun-soft/70 px-3 py-1 text-[11px] font-medium text-[#a3611c]">
              持续累积中
            </span>
          )}
        </div>

        {loading ? (
          <p className="py-10 text-center text-xs text-ink-soft">正在读取旅程…</p>
        ) : !hasAny ? (
          <div className="mt-5 flex flex-col items-center gap-2 rounded-[22px] border border-dashed border-line bg-cream/50 px-5 py-9 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-sun-soft text-lg">
              🌱
            </span>
            <p className="text-xs leading-relaxed text-ink-soft">
              旅程刚刚启程。完成一次日常、结项一个项目，或获得第一件藏品后，这里会为你记下足迹。
            </p>
          </div>
        ) : (
          <>
            {(hasRoutine || hasProject) && (
              <div className={`mt-5 grid gap-3 ${hasRoutine && hasProject ? 'sm:grid-cols-5' : ''}`}>
                {hasRoutine && (
                  <div
                    className={`relative overflow-hidden rounded-[24px] border border-[#f6dfc2] bg-gradient-to-br from-[#fff1dc] via-[#fff8ee] to-white p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] ${
                      hasProject ? 'sm:col-span-3' : ''
                    }`}
                  >
                    <svg
                      aria-hidden
                      viewBox="0 0 120 120"
                      className="pointer-events-none absolute -right-4 -top-5 h-32 w-32 text-sun/30"
                    >
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeDasharray="4 7"
                      />
                      <circle cx="60" cy="14" r="4" fill="currentColor" />
                      <circle cx="102" cy="86" r="3" fill="currentColor" opacity="0.7" />
                    </svg>

                    <p className="text-xs text-ink-soft">累计完成日常</p>
                    <p className="mt-2 flex items-baseline gap-1.5">
                      <span className="bg-gradient-to-br from-[#e07c22] to-sun bg-clip-text text-5xl font-semibold leading-none tracking-tight text-transparent tabular-nums sm:text-6xl">
                        {routineDone}
                      </span>
                      <span className="text-sm text-ink-soft">次</span>
                    </p>

                    {habitDone > 0 && (
                      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs text-ink-soft ring-1 ring-[#f4e2cb]">
                        <span aria-hidden className="text-sun">
                          ✦
                        </span>
                        其中习惯日常
                        <span className="font-semibold tabular-nums text-ink">{habitDone}</span>
                        次
                      </p>
                    )}
                  </div>
                )}

                {hasProject && (
                  <div
                    className={`relative overflow-hidden rounded-[24px] border border-[#d6ebe3] bg-gradient-to-br from-[#eaf6f1] via-[#f7fcf9] to-white p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] ${
                      hasRoutine ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-ink-soft">累计完成项目</p>
                      <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/80 text-[#3f8f76] ring-1 ring-[#d6ebe3]">
                        <JourneyIcon type="project" />
                      </span>
                    </div>
                    <p className="mt-3 flex items-baseline gap-1.5">
                      <span className="text-4xl font-semibold leading-none tracking-tight text-[#3f8f76] tabular-nums sm:text-5xl">
                        {doneProjects}
                      </span>
                      <span className="text-sm text-ink-soft">项</span>
                    </p>
                    <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
                      每一次交付，都算一项成果。
                    </p>
                  </div>
                )}
              </div>
            )}

            {collection.length > 0 && (
              <div className="mt-5">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-medium text-ink-soft">收藏足迹</p>
                  <span
                    aria-hidden
                    className="h-px flex-1 bg-gradient-to-r from-line to-transparent"
                  />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:gap-3">
                  {collection.map((item) => (
                    <div
                      key={item.key}
                      className={`relative overflow-hidden rounded-[20px] border ${item.border} ${item.bg} p-3.5`}
                    >
                      <div
                        className={`grid h-8 w-8 place-items-center rounded-xl bg-white/80 ring-1 ${item.ring} ${item.text}`}
                      >
                        <JourneyIcon type={item.key} />
                      </div>
                      <p className="mt-3 text-[11px] text-ink-soft">{item.label}</p>
                      <p className="mt-0.5 flex items-baseline gap-1">
                        <span className={`text-2xl font-semibold tabular-nums sm:text-3xl ${item.text}`}>
                          {item.value}
                        </span>
                        <span className="text-[11px] text-ink-soft">{item.unit}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export default function Stats() {
  const { profile, user, refreshProfile, patchProfile } = useAuth()
  const [dayCheckins, setDayCheckins] = useState(() => peekCache(CACHE_KEYS.dayCheckins) ?? [])
  const [ledger, setLedger] = useState(() => peekCache(CACHE_KEYS.energyLedger) ?? [])
  const [routines, setRoutines] = useState(() => peekCache(CACHE_KEYS.routines) ?? [])
  const [routineLogs, setRoutineLogs] = useState(() => peekCache(CACHE_KEYS.routineLogs) ?? [])
  const [projects, setProjects] = useState(() => peekCache(CACHE_KEYS.projects) ?? [])
  const [records, setRecords] = useState(() => peekCache(CACHE_KEYS.collectionRecords) ?? [])
  const [shopItems, setShopItems] = useState(() => peekCache(CACHE_KEYS.shopItems) ?? [])
  const [loading, setLoading] = useState(() =>
    STATS_CACHE_KEYS.some((key) => !hasCache(key)),
  )
  const hydratedRef = useRef(!STATS_CACHE_KEYS.some((key) => !hasCache(key)))
  const statsMutationRef = useRef(0)
  const [error, setError] = useState('')
  const [guideOpen, setGuideOpen] = useState(false)
  const [purchaseOpen, setPurchaseOpen] = useState(false)

  const [name, setName] = useState('')
  const [namePending, setNamePending] = useState(false)
  const [nameMsg, setNameMsg] = useState('')
  const [nameErr, setNameErr] = useState('')

  // 默认就是登录账号（邮箱前缀），改过之后显示改后的
  useEffect(() => {
    setName(profile?.nickname ?? '')
  }, [profile?.nickname])

  async function handleSaveName(event) {
    event.preventDefault()
    if (!user || namePending) return

    const next = name.trim().replace(/\s+/g, ' ')
    setNameErr('')
    setNameMsg('')

    if (!next) {
      setNameErr('用户名不能为空。')
      return
    }
    if (next.length > 16) {
      setNameErr('用户名最多 16 个字。')
      return
    }
    if (next === profile?.nickname) {
      setNameMsg('和现在一样，不用再保存。')
      return
    }

    setNamePending(true)
    try {
      await updateNickname(user.id, next)
      await refreshProfile()
      setNameMsg('已保存，之后都用这个称呼。')
    } catch (err) {
      setNameErr(err.message)
    } finally {
      setNamePending(false)
    }
  }

  const load = useCallback(async () => {
    const mutationToken = statsMutationRef.current
    const [
      nextDayCheckins,
      nextLedger,
      nextRoutines,
      nextRoutineLogs,
      nextProjects,
      nextRecords,
      nextShopItems,
    ] = await Promise.all([
      refreshCache(CACHE_KEYS.dayCheckins, listDayCheckins),
      refreshCache(CACHE_KEYS.energyLedger, listEnergyLedger),
      refreshCache(CACHE_KEYS.routines, listRoutines),
      refreshCache(CACHE_KEYS.routineLogs, listRoutineLogs),
      refreshCache(CACHE_KEYS.projects, listProjects),
      refreshCache(CACHE_KEYS.collectionRecords, listCollectionRecords),
      refreshCache(CACHE_KEYS.shopItems, listShopItems),
    ])
    // 刷新期间刚拆过待拆物品，别用旧列表盖掉最新结果
    if (statsMutationRef.current !== mutationToken) return
    setDayCheckins(nextDayCheckins)
    setLedger(nextLedger)
    setRoutines(nextRoutines)
    setRoutineLogs(nextRoutineLogs)
    setProjects(nextProjects)
    setRecords(nextRecords)
    setShopItems(nextShopItems)
  }, [])

  const handleOpened = useCallback(
    ({ kind, count, result }) => {
      statsMutationRef.current += 1
      if (kind && count > 0) {
        const cached = peekCache(CACHE_KEYS.shopItems)
        const base = Array.isArray(cached) ? cached : shopItems
        let removed = 0
        const next = base.filter((item) => {
          if (item.kind === kind && removed < count) {
            removed += 1
            return false
          }
          return true
        })
        setCache(CACHE_KEYS.shopItems, next)
        setShopItems(next)
      }
      if (result && typeof result.energy === 'number') {
        patchProfile({ energy: result.energy, collection_level: result.level })
      } else {
        refreshProfile().catch(() => {})
      }
      // 收藏记录与元气流水在后台补拉，用于统计与旅程看板，不阻塞结果弹窗
      refreshCache(CACHE_KEYS.collectionRecords, listCollectionRecords)
        .then((records) => setRecords(records))
        .catch(() => {})
      refreshCache(CACHE_KEYS.energyLedger, listEnergyLedger)
        .then((rows) => setLedger(rows))
        .catch(() => {})
    },
    [patchProfile, refreshProfile, shopItems],
  )

  useEffect(() => {
    load()
      .catch((err) => {
        if (!hydratedRef.current) setError(err.message)
      })
      .finally(() => setLoading(false))
  }, [load])

  const habitIds = useMemo(
    () => new Set(routines.filter((routine) => routine.is_habit).map((routine) => routine.id)),
    [routines],
  )
  const habitDone = useMemo(
    () => routineLogs.filter((log) => habitIds.has(log.routine_id)).length,
    [routineLogs, habitIds],
  )
  const doneProjects = useMemo(
    () => projects.filter((project) => project.status === 'done').length,
    [projects],
  )
  const owned = useMemo(() => {
    const cards = new Set()
    const badges = new Set()
    const figures = new Set()
    records.forEach((record) => {
      if (record.item_type === 'card' && CARD_IDS.has(record.item_id)) cards.add(record.item_id)
      if (record.item_type === 'badge' && BADGE_IDS.has(record.item_id)) badges.add(record.item_id)
      if (record.item_type === 'figure' && FIGURE_IDS.has(record.item_id)) figures.add(record.item_id)
    })
    return { cards: cards.size, badges: badges.size, figures: figures.size }
  }, [records])

  const totalPoints = useMemo(
    () => records.reduce((sum, record) => sum + (record.points || 0), 0),
    [records],
  )
  const level = collectionLevel(totalPoints)

  const cards = [
    { label: '累计打卡', value: dayCheckins.length, unit: '天' },
    { label: '累计元气', value: totalEnergyEarned(ledger), unit: '点' },
    { label: '当前元气', value: profile?.energy ?? 0, unit: '点' },
    { label: '收藏等级', value: `Lv.${level}`, unit: LEVEL_TITLE },
  ]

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
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">我的</h1>
          <button
            type="button"
            data-preview-allow
            onClick={() => setPurchaseOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#f6b352] to-[#f39c3d] px-3.5 py-1.5 text-xs font-medium text-white shadow-[0_8px_18px_-10px_rgba(240,155,50,0.9)] transition hover:brightness-[1.04] active:scale-[0.98]"
          >
            <span aria-hidden>☀</span>
            元气购买
          </button>
        </header>

        <section className="rounded-3xl border border-line bg-white p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-medium">用户名</h2>
            <p className="text-xs text-ink-soft">默认取登录账号，改完全站都这样称呼你</p>
          </div>

          <form onSubmit={handleSaveName} className="mt-4 flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={name}
              maxLength={16}
              onChange={(event) => {
                setName(event.target.value)
                setNameErr('')
                setNameMsg('')
              }}
              placeholder="取一个你喜欢的名字"
              className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 py-2 text-sm text-ink outline-none transition-colors placeholder:text-ink-soft/60 focus:border-sun"
            />
            <button
              type="submit"
              disabled={namePending || !name.trim() || name.trim() === (profile?.nickname ?? '')}
              className="rounded-xl bg-sun px-4 py-2 text-sm font-medium text-white transition-opacity duration-200 hover:opacity-90 disabled:opacity-40"
            >
              {namePending ? '保存中…' : '保存'}
            </button>
          </form>

          {(nameErr || nameMsg) && (
            <p className={`mt-2 text-xs ${nameErr ? 'text-berry' : 'text-mint'}`}>
              {nameErr || nameMsg}
            </p>
          )}
        </section>

        {error && (
          <p className="rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
        )}

        <MembershipCenter />

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {cards.map((item) => (
            <div key={item.label} className="rounded-3xl border border-line bg-white p-5">
              <p className="text-xs text-ink-soft">{item.label}</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">
                {loading ? '—' : item.value}
                <span className="ml-1 text-xs font-normal text-ink-soft">{item.unit}</span>
              </p>
            </div>
          ))}
        </div>

        <UnopenedPanel
          items={shopItems}
          loading={loading}
          userId={user?.id}
          onOpened={handleOpened}
        />

        <JourneyBoard
          loading={loading}
          routineDone={routineLogs.length}
          habitDone={habitDone}
          doneProjects={doneProjects}
          cardsOwned={owned.cards}
          badgesOwned={owned.badges}
          figuresOwned={owned.figures}
        />
      </div>

      <button
        type="button"
        data-preview-allow
        onClick={() => setGuideOpen(true)}
        aria-label="打开使用指南"
        className="group fixed bottom-6 right-5 z-40 flex items-center gap-2 rounded-full border border-white/80 bg-[#fffdf7]/95 px-4 py-2.5 text-sm font-medium text-ink shadow-[0_16px_30px_-16px_rgba(90,66,45,0.75),0_2px_0_#f0e3d6] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white active:translate-y-0 sm:right-7"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[17px] w-[17px] text-sun transition-transform duration-200 group-hover:scale-105"
          aria-hidden
        >
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
          <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" />
          <path d="M8.5 7.5h7M8.5 11h5" />
        </svg>
        指南
      </button>

      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <EnergyPurchaseModal open={purchaseOpen} onClose={() => setPurchaseOpen(false)} />
    </>
  )
}
