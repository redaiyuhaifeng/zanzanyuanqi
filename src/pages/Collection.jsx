export default function Collection() {
  return (
    <div className="animate-rise space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">图鉴</h1>
        <p className="mt-1 text-sm text-ink-soft">
          获得的卡会亮起来，没获得的先留着位置，慢慢来。
        </p>
      </header>

      <div className="rounded-3xl border border-line bg-white p-6">
        <div className="grid grid-cols-4 gap-3 md:grid-cols-8">
          {Array.from({ length: 16 }).map((_, i) => (
            <div
              key={i}
              className="grid aspect-[3/4] place-items-center rounded-xl border border-dashed border-line bg-cream text-lg text-line"
            >
              ?
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-ink-soft">
          卡片配置文件接入后，这里会显示两个系列的 20 张卡。
        </p>
      </div>
    </div>
  )
}
