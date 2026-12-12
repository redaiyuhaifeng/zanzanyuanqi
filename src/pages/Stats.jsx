import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  listCheckins,
  listEnergyLedger,
  listGachaRecords,
  listTasks,
} from '../lib/api'
import {
  currentStreak,
  totalEnergyEarned,
  uniqueOwnedCount,
  weekDoneCount,
  weekSeries,
} from '../lib/stats'
import { TOTAL_CARDS } from '../data/cards'

export default function Stats() {
  const { profile } = useAuth()
  const [tasks, setTasks] = useState([])
  const [checkins, setCheckins] = useState([])
  const [ledger, setLedger] = useState([])
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [nextTasks, nextCheckins, nextLedger, nextRecords] = await Promise.all([
      listTasks(),
      listCheckins(),
      listEnergyLedger(),
      listGachaRecords(),
    ])
    setTasks(nextTasks)
    setCheckins(nextCheckins)
    setLedger(nextLedger)
    setRecords(nextRecords)
  }, [])

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [load])

  const doneThisWeek = weekDoneCount(tasks)
  const earned = totalEnergyEarned(ledger)
  const streak = currentStreak(checkins)
  const owned = uniqueOwnedCount(records)
  const series = weekSeries(tasks)
  const maxCount = Math.max(1, ...series.map((item) => item.count))

  const cards = [
    { label: '本周完成', value: doneThisWeek, unit: '件' },
    { label: '累计元气', value: earned, unit: '点' },
    { label: '连续打卡', value: streak, unit: '天' },
    { label: '已收集卡牌', value: owned, unit: `/ ${TOTAL_CARDS}` },
  ]

  return (
    <div className="animate-rise space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">我的</h1>
        <p className="mt-1 text-sm text-ink-soft">
          只和自己比。数字变小了也不代表你退步了。
        </p>
      </header>

      {error && (
        <p className="rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
      )}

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

      <section className="rounded-3xl border border-line bg-white p-6">
        <div className="flex items-end justify-between">
          <h2 className="font-medium">本周节奏</h2>
          <p className="text-xs text-ink-soft">当前元气 {profile?.energy ?? 0} 点</p>
        </div>

        <div className="mt-6 flex h-40 items-end gap-2">
          {series.map((item) => {
            const height = item.count === 0 ? 4 : Math.round((item.count / maxCount) * 100)
            return (
              <div key={item.key} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-full w-full items-end">
                  <div
                    className={[
                      'w-full rounded-t-lg transition-[height] duration-500',
                      item.count > 0 ? 'bg-sun' : 'bg-line',
                    ].join(' ')}
                    style={{ height: `${height}%` }}
                    title={`${item.label} ${item.count} 件`}
                  />
                </div>
                <span className="text-[11px] text-ink-soft">{item.label}</span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-white p-6">
        <h2 className="font-medium">小提示</h2>
        <ul className="mt-3 space-y-2 text-sm text-ink-soft">
          <li>· 累计元气只算攒到的，不含开盒时花掉的，所以它不会倒退。</li>
          <li>· 断签不扣元气，连续天数是从最近一次打卡往前数的。</li>
          <li>· 已收集 {owned} / {TOTAL_CARDS} 张，重复的卡不会重复计数。</li>
        </ul>
      </section>
    </div>
  )
}
