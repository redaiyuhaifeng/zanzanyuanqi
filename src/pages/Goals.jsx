export default function Goals() {
  return (
    <div className="animate-rise space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">目标</h1>
          <p className="mt-1 text-sm text-ink-soft">
            大目标拆小，小事件攒元气。重事件一完成，当场开盒。
          </p>
        </div>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-full bg-sun px-4 py-2 text-sm font-medium text-white opacity-60"
        >
          新建目标
        </button>
      </header>

      <div className="rounded-3xl border border-dashed border-line bg-white/60 p-12 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-cream text-xl">
          🎯
        </span>
        <p className="mt-3 text-sm text-ink-soft">
          这里会列出你的目标与事件。第 3 步接入后即可创建。
        </p>
      </div>
    </div>
  )
}
