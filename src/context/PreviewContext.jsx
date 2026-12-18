import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { clearCache } from '../lib/cache'
import {
  IS_PREVIEW_SNAPSHOT,
  isPreviewActive,
  leavePreviewToLogin,
  registerPreviewGate,
  setPreviewActive,
} from '../lib/preview'

const PreviewContext = createContext(null)

const INTERACTIVE_SELECTOR =
  'button, a[href], input, textarea, select, label, [role="button"], [role="tab"], [role="checkbox"], [role="switch"]'

export function PreviewProvider({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [preview, setPreview] = useState(() => isPreviewActive())
  const [gateOpen, setGateOpen] = useState(false)

  useEffect(() => registerPreviewGate(() => setGateOpen(true)), [])

  const enterPreview = useCallback(() => {
    clearCache()
    setPreviewActive(true)
    setPreview(true)
  }, [])

  const exitPreview = useCallback(() => {
    setPreviewActive(false)
    setPreview(false)
    setGateOpen(false)
    clearCache()
  }, [])

  const showPreviewGate = useCallback(() => setGateOpen(true), [])

  // 预览模式全局拦截：除导航、标签切换、查看详情等标记放行的浏览操作外，
  // 其余按钮/表单/输入一律拦下并弹出注册提示，保证不产生真实数据。
  useEffect(() => {
    if (!preview || location.pathname === '/login') return undefined

    const onClickCapture = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      const interactive = target.closest(INTERACTIVE_SELECTOR)
      if (!interactive) return
      if (interactive.closest('[data-preview-allow]')) return
      if (interactive.matches('a[href]')) return
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      showPreviewGate()
    }

    const onSubmitCapture = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest('[data-preview-allow]')) return
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      showPreviewGate()
    }

    document.addEventListener('click', onClickCapture, true)
    document.addEventListener('submit', onSubmitCapture, true)
    return () => {
      document.removeEventListener('click', onClickCapture, true)
      document.removeEventListener('submit', onSubmitCapture, true)
    }
  }, [preview, location.pathname, showPreviewGate])

  useEffect(() => {
    if (!gateOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setGateOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gateOpen])

  const value = {
    isPreview: preview,
    enterPreview,
    exitPreview,
    showPreviewGate,
  }

  useEffect(() => {
    if (preview && location.pathname === '/login' && location.state?.exitPreview) {
      exitPreview()
    }
  }, [preview, location.pathname, location.state, exitPreview])

  const goRegister = (mode) => {
    setGateOpen(false)
    if (IS_PREVIEW_SNAPSHOT) {
      leavePreviewToLogin(mode)
      return
    }
    navigate(mode === 'signin' ? '/login' : '/login?mode=signup', {
      replace: true,
      state: { exitPreview: true },
    })
  }

  return (
    <PreviewContext.Provider value={value}>
      {children}
      {preview && gateOpen ? (
        <div
          data-preview-allow
          className="fixed inset-0 z-[120] grid place-items-center p-4"
        >
          <div
            onClick={() => setGateOpen(false)}
            aria-hidden
            className="absolute inset-0 bg-[#3a2e28]/45 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="注册后可以体验完整功能哦"
            className="relative w-full max-w-[340px] animate-pop rounded-[26px] border border-white/70 bg-[#fffdf7] p-6 text-center shadow-[0_28px_54px_-30px_rgba(58,46,40,0.6),0_2px_0_#f0e3d6]"
          >
            <button
              type="button"
              onClick={() => setGateOpen(false)}
              aria-label="关闭"
              className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-lg leading-none text-ink-soft transition-colors hover:bg-cream hover:text-ink"
            >
              ×
            </button>
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-sun-soft text-xl">
              ✨
            </span>
            <h2 className="mt-4 text-lg font-semibold tracking-tight">
              注册后可以体验完整功能哦
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-soft">
              现在看到的是只读预览，不会保存任何数据。注册账号后，就能创建待办、打卡、收藏展品和使用画布。
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => goRegister('signup')}
                className="w-full rounded-xl bg-sun py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                去注册
              </button>
              <button
                type="button"
                onClick={() => setGateOpen(false)}
                className="w-full rounded-xl py-2 text-sm text-ink-soft transition-colors hover:bg-cream hover:text-ink"
              >
                继续看看
              </button>
            </div>
            <button
              type="button"
              onClick={() => goRegister('signin')}
              className="mt-3 text-xs text-ink-soft underline-offset-4 hover:text-ink hover:underline"
            >
              已有账号？去登录
            </button>
          </div>
        </div>
      ) : null}
    </PreviewContext.Provider>
  )
}

export function usePreview() {
  const ctx = useContext(PreviewContext)
  if (!ctx) throw new Error('usePreview 必须在 PreviewProvider 内使用')
  return ctx
}
