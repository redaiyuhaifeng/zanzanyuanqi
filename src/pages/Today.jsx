import { Link } from 'react-router-dom'

const today = new Date().toLocaleDateString('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

export default function Today() {
  return (
    <div className="animate-rise space-y-6">
      <header>
        <p className="text-sm text-ink-soft">{today}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          今天也攒一点点元气
        </h1>
      </header>

      <section className="rounded-3xl border border-line bg-white p-6 shadow-[0_2px_0_#f0e3d6]">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm text-ink-soft">当前元气</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">
              0
              <span className="ml-1 text-base font-normal text-ink-soft">/ 10</span>
            </p>
          </div>
          <span className="rounded-full bg-sun-soft px-3 py-1 text-xs text-ink-soft">
            满 10 点兑换一次普通盲盒
          </span>
        </div>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-line">
          <div className="h-full w-0 rounded-full bg-sun transition-[width] duration-500" />
        </div>
        <p className="mt-3 text-xs text-ink-soft">
          断签不扣元气，明天回来照样能接上。
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl border border-line bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">今日事件</h2>
            <Link to="/goals" className="text-sm text-ink-soft hover:text-ink">
              去拆解 →
            </Link>
          </div>
          <div className="mt-8 flex flex-col items-center gap-3 py-8 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cream text-xl">
              🌱
            </span>
            <p className="text-sm text-ink-soft">
              还没有事件。先去「目标」里拆出第一个小事件吧。
            </p>
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-white p-6">
          <h2 className="font-medium">最近获得</h2>
          <div className="mt-8 flex flex-col items-center gap-3 py-8 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cream text-xl">
              🎁
            </span>
            <p className="text-sm text-ink-soft">
              完成重事件会立刻开出一个盲盒。
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
