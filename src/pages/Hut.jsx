import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CardFace from '../components/CardFace'
import { useAuth } from '../context/AuthContext'
import { listGachaRecords } from '../lib/api'
import { getCard } from '../data/cards'
import { backgroundUrl } from '../lib/assets'

export default function Hut() {
  const { profile } = useAuth()
  const [ownedCards, setOwnedCards] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const records = await listGachaRecords()
    const seen = new Set()
    const cards = []

    records.forEach((record) => {
      if (seen.has(record.card_id)) return
      const card = getCard(record.card_id)
      if (!card) return
      seen.add(record.card_id)
      cards.push(card)
    })

    setOwnedCards(cards)
  }, [])

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [load])

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${backgroundUrl('小屋.jpg')})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-gradient-to-b from-cream/65 via-cream/60 to-cream/75"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <div className="animate-rise space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">元气小屋</h1>
        <p className="mt-1 text-sm text-ink-soft">
          把收集到的卡摆在墙上，看看这学期攒下了多少瞬间。
        </p>
      </header>

      {error && (
        <p className="rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
      )}

      <section className="rounded-3xl border border-line bg-gradient-to-b from-white to-sun-soft/50 p-6 md:p-8">
        <div className="flex items-end justify-between">
          <p className="text-sm text-ink-soft">
            {profile?.nickname ? `${profile.nickname} 的墙` : '我的墙'}
          </p>
          <p className="text-xs text-ink-soft">已挂 {ownedCards.length} 张</p>
        </div>

        {loading ? (
          <p className="mt-8 text-sm text-ink-soft">正在布置小屋…</p>
        ) : ownedCards.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-4 py-10 text-center">
            <div className="grid grid-cols-3 gap-3 opacity-60">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="grid aspect-[3/4] w-14 place-items-center rounded-lg border border-dashed border-line bg-white/70 text-line"
                >
                  +
                </div>
              ))}
            </div>
            <p className="text-sm text-ink-soft">
              墙上还空着。完成一次重事件，就能挂上第一张卡。
            </p>
            <Link
              to="/todo"
              className="rounded-full bg-sun px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              去待办看看
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6 rounded-2xl border border-line/80 bg-white/50 p-4">
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {ownedCards.map((card) => (
                  <CardFace key={card.id} card={card} size="sm" />
                ))}

                {Array.from({
                  length: Math.max(0, 6 - (ownedCards.length % 6)),
                }).map((_, index) => (
                  <div
                    key={`empty-${index}`}
                    className="grid aspect-[3/4] place-items-center rounded-2xl border border-dashed border-line/80 bg-white/40 text-line"
                  >
                    +
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-5 text-center text-xs text-ink-soft">
              再开几个盒，墙就会慢慢满起来。不着急。
            </p>
          </>
        )}
      </section>
      </div>
    </>
  )
}
