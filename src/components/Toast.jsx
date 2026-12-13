export default function Toast({ text }) {
  if (!text) return null

  return (
    <div className="pointer-events-none fixed bottom-8 left-1/2 z-[70] -translate-x-1/2 animate-pop rounded-full bg-ink px-4 py-2 text-sm text-white shadow-lg">
      {text}
    </div>
  )
}
