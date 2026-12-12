export default function Gacha() {
  return (
    <div className="animate-rise space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">盲盒</h1>
        <p className="mt-1 text-sm text-ink-soft">
          盲盒是给自己的庆祝，不是抽卡消费。攒够了就来开一个。
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-line bg-white p-6">
          <p className="text-sm text-ink-soft">普通开盒</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">0 次</p>
          <p className="mt-2 text-xs text-ink-soft">元气满 10 点可兑换</p>
        </div>
        <div className="rounded-3xl border border-line bg-white p-6">
          <p className="text-sm text-ink-soft">稀有券</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">0 张</p>
          <p className="mt-2 text-xs text-ink-soft">连续打卡或周完成达标可得</p>
        </div>
        <div className="rounded-3xl border border-line bg-white p-6">
          <p className="text-sm text-ink-soft">重事件</p>
          <p className="mt-2 text-2xl font-semibold">即开</p>
          <p className="mt-2 text-xs text-ink-soft">完成即获得一次开盒机会</p>
        </div>
      </div>

      <div className="rounded-3xl border border-dashed border-line bg-white/60 p-12 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-cream text-xl">
          🎰
        </span>
        <p className="mt-3 text-sm text-ink-soft">
          开盒动画与抽卡逻辑将在第 4 步接入。
        </p>
      </div>
    </div>
  )
}
