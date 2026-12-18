import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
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

  const [scrolled, setScrolled] = useState(false)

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
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  'shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-all duration-200',
                  NAV_TEXT,
                  isActive
                    ? 'bg-white/40 font-medium'
                    : 'opacity-80 hover:bg-white/30 hover:opacity-100',
                ].join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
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
  )
}
