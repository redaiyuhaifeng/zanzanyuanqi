export default function Hut() {
  return (
    <div className="animate-rise space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">元气小屋</h1>
        <p className="mt-1 text-sm text-ink-soft">
          把收集到的卡摆在墙上，看看这学期攒下了多少瞬间。
        </p>
      </header>

      <div className="rounded-3xl border border-line bg-gradient-to-b from-white to-sun-soft/40 p-8">
        <div className="grid min-h-[260px] grid-cols-3 gap-4 md:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="grid aspect-square place-items-center rounded-2xl border border-dashed border-line/90 bg-white/50 text-2xl text-line"
            >
              +
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-ink-soft">
          墙上还空着。完成一次重事件，就能挂上第一张卡。
        </p>
      </div>
    </div>
  )
}
