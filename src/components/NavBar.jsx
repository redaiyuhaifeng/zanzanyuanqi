import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { isGuardian } from '../lib/membership'
import { IS_PREVIEW_SNAPSHOT, leavePreviewToLogin } from '../lib/preview'

const items = [
  { to: '/', label: '今日', end: true },
  { to: '/todo', label: '打卡' },
  { to: '/goals', label: '待办' },
  { to: '/collection', label: '收藏' },
  { to: '/explore', label: '探索' },
  { to: '/canvas', label: '画布' },
  { to: '/stats', label: '我的' },
]

// 导航文字压在任何画面上都能读清，但只留极轻的一层光晕
const NAV_TEXT = 'text-[#4a3427] [text-shadow:0_1px_8px_rgba(255,255,255,0.55)]'

export default function NavBar() {
  const { profile, user, signOut, isPreview, exitPreview } = useAuth()
  const { pathname } = useLocation()
  const name = isPreview ? '预览访客' : profile?.nickname || user?.email || '同学'
  const guardian = isGuardian(profile)

  const [scrolled, setScrolled] = useState(false)
  const [lockOpen, setLockOpen] = useState(false)
  const navItems =
    profile?.role === 'admin' && !isPreview
      ? [...items, { to: '/admin', label: '管理' }]
      : items

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // 封面页始终不铺底色，图一路顶到屏幕最上沿
  const isCover = pathname === '/'
  const showBg = scrolled && !isCover

  return (
    <>
      <header data-preview-allow className="sticky top-0 z-30">
      {/* 底色是一段向下淡出的渐变，没有硬边，也不会像贴纸一样横切画面 */}
      <div
        aria-hidden
        className={[
          'pointer-events-none absolute inset-x-0 top-0 h-[calc(100%_+_18px)]',
          'bg-gradient-to-b from-cream/95 via-cream/80 to-cream/0',
          'transition-opacity duration-300 ease-out',
          showBg ? 'opacity-100' : 'opacity-0',
        ].join(' ')}
      />

      <div className="relative mx-auto flex w-full max-w-5xl items-center gap-6 px-5 py-3">
        <Link to="/" className={`flex shrink-0 items-center gap-2 ${NAV_TEXT}`}>
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-sun text-base text-white shadow-sm">
            ☀
          </span>
          <span className="text-[17px] font-semibold tracking-tight">攒攒元气</span>
        </Link>

        <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const lockedCanvas = item.to === '/canvas' && !isPreview && !guardian
            const navClass = (isActive) =>
              [
                'shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-all duration-200',
                NAV_TEXT,
                isActive
                  ? 'bg-white/40 font-medium'
                  : 'opacity-80 hover:bg-white/30 hover:opacity-100',
              ].join(' ')

            if (lockedCanvas) {
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => setLockOpen(true)}
                  aria-label="画布为守护者权益（点击了解）"
                  className={`${navClass(false)} inline-flex items-center gap-1`}
                >
                  {item.label}
                  <span aria-hidden className="text-[11px] leading-none">
                    🔒
                  </span>
                </button>
              )
            }

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => navClass(isActive)}
              >
                {item.label}
              </NavLink>
            )
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <span className={`hidden max-w-[10rem] truncate text-sm md:inline ${NAV_TEXT} opacity-75`}>
            {name}
          </span>
          <button
            type="button"
            onClick={() => {
              if (isPreview) {
                if (IS_PREVIEW_SNAPSHOT) {
                  leavePreviewToLogin('signin')
                  return
                }
                exitPreview()
                return
              }
              signOut().catch((error) => console.error(error.message))
            }}
            className={[
              'shrink-0 text-sm underline-offset-4 transition-colors duration-200',
              'hover:text-[#3e2b23] hover:underline',
              NAV_TEXT,
              'opacity-75',
            ].join(' ')}
          >
            {isPreview ? '退出预览' : '退出'}
          </button>
        </div>
      </div>
    </header>

      {lockOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="画布为守护者权益"
          className="fixed inset-0 z-[90] grid place-items-center px-4"
        >
          <div
            aria-hidden
            onClick={() => setLockOpen(false)}
            className="absolute inset-0 bg-[#3a2e28]/35 backdrop-blur-[2px]"
          />
          <div className="animate-pop relative w-full max-w-sm rounded-[24px] border border-line/70 bg-[#fffdf7] p-6 text-center shadow-[0_26px_50px_-26px_rgba(58,46,40,0.45),0_2px_0_#f0e3d6]">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-sun-soft text-xl">
              🔒
            </span>
            <h2 className="mt-4 text-base font-semibold">画布为守护者权益</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              自由生活画布仅对元气守护者开放。你之前保存的画布数据会一直保留，开通后即可恢复查看和编辑。
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setLockOpen(false)}
                className="flex-1 rounded-2xl border border-line px-4 py-2.5 text-sm text-ink-soft transition hover:bg-cream"
              >
                知道啦
              </button>
              <Link
                to="/stats"
                onClick={() => setLockOpen(false)}
                className="flex-1 rounded-2xl bg-sun py-2.5 text-center text-sm font-medium text-white transition hover:brightness-[1.03]"
              >
                了解会员中心
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
