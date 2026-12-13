import { useCallback, useEffect, useState } from 'react'
import CardFace from '../components/CardFace'
import GachaModal from '../components/GachaModal'
import Toast from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { listGachaRecords, spendEnergyForGacha, useRareTicket } from '../lib/api'
import { ENERGY_THRESHOLD, PITY_EVERY } from '../lib/constants'
import { drawsUntilPity } from '../lib/gacha'
import { getCard } from '../data/cards'
import { backgroundUrl } from '../lib/assets'

export default function Gacha() {
  const { user, profile, refreshProfile } = useAuth()
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(null)
  const [gacha, setGacha] = useState({ open: false, result: null })
  const [flash, setFlash] = useState('')

  const loadRecords = useCallback(async () => {
    const next = await listGachaRecords()
    setRecords(next)
  }, [])

  useEffect(() => {
    loadRecords()
      .catch((err) => setFlash(err.message))
      .finally(() => setLoading(false))
  }, [loadRecords])

  useEffect(() => {
    if (!flash) return
    const timer = setTimeout(() => setFlash(''), 2400)
    return () => clearTimeout(timer)
  }, [flash])

  const energy = profile?.energy ?? 0
  const tickets = profile?.rare_tickets ?? 0
  const ready = Math.floor(energy / ENERGY_THRESHOLD)
  const untilPity = drawsUntilPity(records.length)

  async function handleOpen(kind) {
    if (!user || busy) return
    setBusy(kind)
    try {
      const result =
        kind === 'energy'
          ? await spendEnergyForGacha(user.id)
          : await useRareTicket(user.id)

      setGacha({ open: true, result })
      await Promise.all([loadRecords(), refreshProfile()])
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
          backgroundImage: `url(${backgroundUrl('盲盒.jpg')})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-gradient-to-b from-cream/65 via-cream/60 to-cream/75"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <div className="animate-rise space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">盲盒</h1>
        <p className="mt-1 text-sm text-ink-soft">
          盲盒是给自己的庆祝，不是抽卡消费。攒够了就来开一个。
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="rounded-3xl border border-line bg-white p-6">
          <p className="text-sm text-ink-soft">普通开盒</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{ready} 次</p>
          <p className="mt-2 text-xs text-ink-soft">
            {ready > 0
              ? `元气 ${energy} 点，可兑换 ${ready} 次`
              : `元气 ${energy} / ${ENERGY_THRESHOLD}，再攒 ${ENERGY_THRESHOLD - energy} 点就能开`}
          </p>
          <button
            type="button"
            onClick={() => handleOpen('energy')}
            disabled={ready === 0 || Boolean(busy)}
            className="mt-4 w-full rounded-xl bg-sun py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === 'energy' ? '开盒中…' : `用 ${ENERGY_THRESHOLD} 点元气开盒`}
          </button>
        </section>

        <section className="rounded-3xl border border-line bg-white p-6">
          <p className="text-sm text-ink-soft">稀有券</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{tickets} 张</p>
          <p className="mt-2 text-xs text-ink-soft">
            连续打卡或周完成达标可得，开盒必出稀有及以上。
          </p>
          <button
            type="button"
            onClick={() => handleOpen('ticket')}
            disabled={tickets === 0 || Boolean(busy)}
            className="mt-4 w-full rounded-xl border border-line bg-white py-2 text-sm font-medium text-ink transition-colors hover:border-sun disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === 'ticket' ? '开盒中…' : '用稀有券开盒'}
          </button>
        </section>

        <section className="rounded-3xl border border-line bg-white p-6">
          <p className="text-sm text-ink-soft">重事件</p>
          <p className="mt-2 text-2xl font-semibold">即开</p>
          <p className="mt-2 text-xs text-ink-soft">
            去今日页点完成，立刻开盒，不消耗元气。
          </p>
          <div className="mt-4 rounded-xl bg-cream px-3 py-2 text-center text-xs text-ink-soft">
            已开 {records.length} 次 · 再开 {untilPity} 次必出稀有
          </div>
        </section>
      </div>

      <section className="rounded-3xl border border-line bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-medium">开盒记录</h2>
          <span className="text-xs text-ink-soft">
            每 {PITY_EVERY} 次保底 1 个稀有
          </span>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-ink-soft">正在读取…</p>
        ) : records.length === 0 ? (
          <div className="mt-6 flex flex-col items-center gap-3 py-8 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cream text-xl">
              🎰
            </span>
            <p className="text-sm text-ink-soft">
              还没有开过盒。先去完成一个重事件，或者把元气攒到 10 点。
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {records.slice(0, 12).map((record) => {
              const card = getCard(record.card_id)
              if (!card) return null
              return <CardFace key={record.id} card={card} size="sm" />
            })}
          </div>
        )}
      </section>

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
