import { Suspense, lazy, useEffect, useRef } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import NavBar from './components/NavBar'
import { useAuth } from './context/AuthContext'
import { usePreview } from './context/PreviewContext'
import { warmUpApp } from './lib/preload'
import Login from './pages/Login'
import Today from './pages/Today'

// 首屏只加载登录与封面；其余模块进入时再按需下载对应代码
const Todo = lazy(() => import('./pages/Todo'))
const Goals = lazy(() => import('./pages/Goals'))
const Showroom = lazy(() => import('./pages/Showroom'))
const Explore = lazy(() => import('./pages/Explore'))
const Stats = lazy(() => import('./pages/Stats'))
const Canvas = lazy(() => import('./pages/Canvas'))
const Admin = lazy(() => import('./pages/Admin'))

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center">
      <div className="flex flex-col items-center gap-3">
        <span className="grid h-12 w-12 animate-float place-items-center rounded-2xl bg-sun text-xl text-white">
          ☀
        </span>
        <p className="text-sm text-ink-soft">正在唤醒元气…</p>
      </div>
    </div>
  )
}

function PageLoading() {
  return (
    <div className="grid min-h-[55vh] place-items-center">
      <div className="flex flex-col items-center gap-2">
        <span className="grid h-10 w-10 animate-float place-items-center rounded-2xl bg-sun text-lg text-white">
          ☀
        </span>
        <p className="text-xs text-ink-soft">正在加载…</p>
      </div>
    </div>
  )
}

function ProtectedLayout() {
  const { session } = useAuth()
  const { isPreview } = usePreview()
  const { pathname } = useLocation()
  const warmedUserRef = useRef(null)
  const isCanvas = pathname === '/canvas'
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/')

  // 登录后提前预加载背景、收藏资源与各模块数据，切页时直接命中缓存
  useEffect(() => {
    if (!session?.user) {
      warmedUserRef.current = null
      return
    }
    // 画布是独立模块，进入画布不触发待办 / 日历等主站数据加载
    if (isCanvas) return
    // 管理员后台同样不预热主站数据
    if (isAdmin) return
    if (warmedUserRef.current === session.user.id) return
    warmedUserRef.current = session.user.id
    warmUpApp()
  }, [session, isCanvas, isAdmin])

  if (!session && !isPreview) return <Navigate to="/login" replace />

  // 封面页铺满整屏，不套统一的内边距容器，避免出现多余边框
  const bare = pathname === '/'
  // 探索页手账本需要更宽的画布
  const wide = pathname.startsWith('/explore')
  const fullBleed = bare || isCanvas

  return (
    <>
      <NavBar />
      {fullBleed ? (
        <main className="w-full">
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
      ) : (
        <main
          className={`mx-auto w-full px-5 pb-24 pt-8 ${
            wide ? 'max-w-[1240px]' : 'max-w-5xl'
          }`}
        >
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
      )}
    </>
  )
}

function ConfigNotice() {
  return (
    <div className="grid min-h-screen place-items-center px-5">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-7">
        <h1 className="text-lg font-semibold">还差一步：连接 Supabase</h1>
        <ol className="mt-4 space-y-2 text-sm leading-relaxed text-ink-soft">
          <li>1. 在 supabase.com 新建一个免费项目。</li>
          <li>2. 打开 SQL Editor，粘贴 supabase/schema.sql 并运行。</li>
          <li>3. 复制项目 URL 和 anon public key 到 .env.local。</li>
          <li>4. 重启 npm run dev。</li>
        </ol>
        <p className="mt-4 rounded-xl bg-sun-soft px-3 py-2 text-xs text-ink">
          只需要 anon public key。service_role key 不要填、不要外传。
        </p>
      </div>
    </div>
  )
}

// 切换页面时把滚动位置归零，避免从滚动过的栏目进来时先看到错位再弹回
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export default function App() {
  const { session, loading, configured } = useAuth()

  if (!configured) return <ConfigNotice />
  if (loading) return <Splash />

  return (
    // 不再给这层加 bg-cream：它会盖在页面级 -z-10 背景层上面，导致背景图看不见
    <div className="min-h-screen text-ink">
      <ScrollToTop />
      <Routes>
        <Route
          path="/login"
          element={session ? <Navigate to="/" replace /> : <Login />}
        />

        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Today />} />
          <Route path="/todo" element={<Todo />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/collection" element={<Showroom />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/canvas" element={<Canvas />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/admin" element={<Admin />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
