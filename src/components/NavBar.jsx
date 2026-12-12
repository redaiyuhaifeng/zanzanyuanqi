import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const items = [
  { to: '/', label: '今日', end: true },
  { to: '/todo', label: '待办' },
  { to: '/goals', label: '目标' },
  { to: '/gacha', label: '盲盒' },
  { to: '/collection', label: '图鉴' },
  { to: '/hut', label: '小屋' },
  { to: '/stats', label: '我的' },
]

export default function NavBar() {
  const { profile, user, signOut } = useAuth()
  const name = profile?.nickname || user?.email || '同学'

  // 只有页面滚动后才给导航加底色，避免常驻一条带状区域
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className="sticky top-0 z-30">
      {/* 底色单独一层淡入淡出，切换页面时不会出现闪白的硬边 */}
      <div
        aria-hidden
        className={[
          'pointer-events-none absolute inset-0 bg-cream/85 backdrop-blur transition-opacity duration-300 ease-out',
          scrolled ? 'opacity-100' : 'opacity-0',
        ].join(' ')}
      />

      <div className="relative mx-auto flex w-full max-w-5xl items-center gap-6 px-5 py-3">
        <Link to="/" className="flex shrink-0 items-center gap-2">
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
                  isActive
                    ? 'bg-sun-soft font-medium text-ink'
                    : 'text-ink-soft hover:bg-white/70 hover:text-ink',
                ].join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden max-w-[10rem] truncate text-sm text-ink-soft md:inline">
            {name}
          </span>
          <button
            type="button"
            onClick={() => signOut().catch((error) => console.error(error.message))}
            className="rounded-full border border-line/70 bg-white/90 px-3.5 py-1.5 text-sm text-ink-soft transition-colors duration-200 hover:text-ink"
          >
            退出
          </button>
        </div>
      </div>
    </header>
  )
}
