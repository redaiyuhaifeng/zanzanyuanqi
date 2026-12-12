const stats = [
  { label: '本周完成', value: '—' },
  { label: '总元气', value: '—' },
  { label: '连续打卡', value: '—' },
  { label: '已收集卡牌', value: '—' },
]

export default function Stats() {
  return (
    <div className="animate-rise space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">我的</h1>
        <p className="mt-1 text-sm text-ink-soft">
          只和自己比。数字变小了也不代表你退步了。
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-3xl border border-line bg-white p-5">
            <p className="text-xs text-ink-soft">{s.label}</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-dashed border-line bg-white/60 p-10 text-center">
        <p className="text-sm text-ink-soft">
          统计接入后，这里会画出你这周的小趋势。
        </p>
      </div>
    </div>
  )
}
