import { useCallback, useEffect, useState } from 'react'
import CardFace from '../components/CardFace'
import GachaModal from '../components/GachaModal'
import Toast from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import {
  claimMilestoneTicket,
  listCheckins,
  listGachaRecords,
  listTasks,
  useRareTicket,
} from '../lib/api'
import { SERIES, TOTAL_CARDS, cardsOfSeries } from '../data/cards'
import { currentStreak, weekDoneCount } from '../lib/stats'
import { backgroundUrl } from '../lib/assets'

export default function Collection() {
  const { user, profile, refreshProfile } = useAuth()
  const [records, setRecords] = useState([])
  const [checkins, setCheckins] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(null)
  const [gacha, setGacha] = useState({ open: false, result: null })
  const [flash, setFlash] = useState('')

  const load = useCallback(async () => {
    const [nextRecords, nextCheckins, nextTasks] = await Promise.all([
      listGachaRecords(),
      listCheckins(),
      listTasks(),
    ])
    setRecords(nextRecords)
    setCheckins(nextCheckins)
    setTasks(nextTasks)
  }, [])

  useEffect(() => {
    load()
      .catch((err) => setFlash(err.message))
      .finally(() => setLoading(false))
  }, [load])

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(''), 2600)
    return () => clearTimeout(timer)
  }, [flash])

  const owned = new Set(records.map((record) => record.card_id))
  const collected = owned.size
  const tickets = profile?.rare_tickets ?? 0
  const streak = currentStreak(checkins)
  const doneThisWeek = weekDoneCount(tasks)
  const eligible = streak >= 7 || doneThisWeek >= 5
  const percent = Math.round((collected / TOTAL_CARDS) * 100)

  async function handleClaim() {
    if (!user || busy) return
    setBusy('claim')
    try {
      const result = await claimMilestoneTicket(user.id)
      setFlash(result.message)
      await Promise.all([load(), refreshProfile()])
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusy(null)
    }
  }

  async function handleTicket() {
    if (!user || busy) return
    setBusy('ticket')
    try {
      const result = await useRareTicket(user.id)
      setGacha({ open: true, result })
      await Promise.all([load(), refreshProfile()])
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${backgroundUrl('图鉴.jpg')})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-gradient-to-b from-cream/65 via-cream/60 to-cream/75"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <div className="animate-rise space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">图鉴</h1>
        <p className="mt-1 text-sm text-ink-soft">
          获得的卡会亮起来，没获得的先留着位置，慢慢来。
        </p>
      </header>

      <section className="rounded-3xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-ink-soft">已收集</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">
              {collected}
              <span className="ml-1 text-base font-normal text-ink-soft">/ {TOTAL_CARDS}</span>
            </p>
          </div>
          <p className="rounded-full bg-sun-soft px-3 py-1 text-xs text-ink-soft">
            稀有券 {tickets} 张
          </p>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-sun transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleClaim}
            disabled={Boolean(busy) || !eligible}
            className="rounded-xl bg-ink px-4 py-2 text-sm text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === 'claim' ? '领取中…' : '领取本周稀有券'}
          </button>
          <button
            type="button"
            onClick={handleTicket}
            disabled={Boolean(busy) || tickets === 0}
            className="rounded-xl border border-line bg-white px-4 py-2 text-sm text-ink transition-colors hover:border-sun disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === 'ticket' ? '开盒中…' : '用稀有券开盒'}
          </button>
          <p className="text-xs text-ink-soft">
            连续打卡 {streak}/7 天 · 本周完成 {doneThisWeek}/5 件，达成任一即可领券
          </p>
        </div>
      </section>

      {SERIES.map((series) => {
        const cards = cardsOfSeries(series.key)
        const seriesOwned = cards.filter((card) => owned.has(card.id)).length

        return (
          <section key={series.key} className="rounded-3xl border border-line bg-white p-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-medium">{series.name}</h2>
                <p className="mt-1 text-xs text-ink-soft">{series.desc}</p>
              </div>
              <p className="text-xs text-ink-soft">
                {seriesOwned} / {cards.length}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {cards.map((card) => (
                <CardFace key={card.id} card={card} owned={owned.has(card.id)} size="sm" />
              ))}
            </div>
          </section>
        )
      })}

      {loading && <p className="text-sm text-ink-soft">正在读取图鉴…</p>}

      <GachaModal
        open={gacha.open}
        result={gacha.result}
        onClose={() => setGacha({ open: false, result: null })}
      />
      <Toast text={flash} />
      </div>
    </>
  )
}
