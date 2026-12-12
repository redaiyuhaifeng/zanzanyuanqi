import { Link, NavLink, useLocation } from 'react-router-dom'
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
  const { pathname } = useLocation()
  const name = profile?.nickname || user?.email || '同学'

  // 封面页的图要铺到屏幕最顶端，导航浮在图上，不加底色和分割线
  const overlay = pathname === '/'

  return (
    <header
      className={[
        'sticky top-0 z-30 border-b transition-colors duration-200',
        overlay
          ? 'border-transparent bg-transparent'
          : 'border-line/80 bg-cream/85 backdrop-blur',
      ].join(' ')}
    >
      <div className="mx-auto flex w-full max-w-5xl items-center gap-6 px-5 py-3">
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
                  'shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors',
                  isActive
                    ? 'bg-sun-soft font-medium text-ink'
                    : 'text-ink-soft hover:bg-white hover:text-ink',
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
            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm text-ink-soft hover:text-ink"
          >
            退出
          </button>
        </div>
      </div>
    </header>
  )
}
