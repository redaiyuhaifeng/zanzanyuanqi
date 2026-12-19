import { memo, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePreview } from '../context/PreviewContext'
import { mountCanvas } from '../canvas/engine'
import { createCanvasStore } from '../canvas/storage'
import { CANVAS_SHELL_HTML } from '../canvas/shell'
import { IS_PREVIEW_SNAPSHOT } from '../lib/preview'
import { isGuardian } from '../lib/membership'
import { previewCanvasData } from '../lib/previewData'

// 静态骨架只渲染一次，之后由画布引擎直接接管内部 DOM
const CanvasShell = memo(function CanvasShell() {
  return (
    <div
      className="canvas-shell-host"
      dangerouslySetInnerHTML={{ __html: CANVAS_SHELL_HTML }}
    />
  )
})

export default function Canvas() {
  const { user, profile, profileLoading } = useAuth()
  const { isPreview, showPreviewGate } = usePreview()
  const userId = user?.id ?? null
  const [phase, setPhase] = useState('loading')
  const [errorText, setErrorText] = useState('')
  const [attempt, setAttempt] = useState(0)
  const engineRef = useRef(null)
  const allowed = (IS_PREVIEW_SNAPSHOT && isPreview) || isGuardian(profile)

  useEffect(() => {
    if (!userId) return undefined
    if (!(IS_PREVIEW_SNAPSHOT && isPreview) && (profileLoading || !allowed)) return undefined
    let cancelled = false
    let engine = null
    setPhase('loading')
    setErrorText('')

    if (IS_PREVIEW_SNAPSHOT && isPreview) {
      // 预览画布：注入演示节点，存储层为空实现，不读写 Supabase
      const noopStore = { scheduleSave() {}, flush() {}, dispose() {} }
      engine = mountCanvas({ userId, store: noopStore, data: previewCanvasData() })
      engineRef.current = engine
      setPhase('ready')
      return () => {
        cancelled = true
        engineRef.current = null
        if (engine) engine.destroy()
      }
    }

    const store = createCanvasStore(userId, {
      onError(error) {
        console.error('画布保存失败：', error?.message || error)
        if (engine) engine.notifySaveError()
      },
    })

    store
      .load()
      .then((data) => {
        if (cancelled) return
        engine = mountCanvas({ userId, store, data })
        engineRef.current = engine
        setPhase('ready')
      })
      .catch((error) => {
        if (cancelled) return
        console.error('读取画布失败：', error)
        setErrorText(error?.message || '读取画布失败')
        setPhase('error')
      })

    return () => {
      cancelled = true
      engineRef.current = null
      if (engine) engine.destroy()
    }
  }, [userId, attempt, isPreview, profileLoading, allowed])

  if (!(IS_PREVIEW_SNAPSHOT && isPreview) && profileLoading) {
    return (
      <div id="canvas-page">
        <div className="canvas-status">
          <div className="canvas-status-card">正在确认画布权限…</div>
        </div>
      </div>
    )
  }

  if (!allowed) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-16">
        <div className="rounded-[28px] border border-line bg-white p-8 text-center shadow-[0_20px_44px_-32px_rgba(122,106,96,0.55)]">
          <p className="text-sm tracking-[0.24em] text-ink-soft">403 · 守护者权益</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">画布为守护者权益</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            自由生活画布仅对元气守护者开放。你之前保存的画布数据会一直保留，开通后即可恢复查看和编辑。
          </p>
          <Link
            to="/stats"
            className="mt-6 inline-block rounded-xl bg-sun px-5 py-2.5 text-sm font-medium text-white transition hover:brightness-[1.03]"
          >
            前往会员中心
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div id="canvas-page">
      <CanvasShell />
      {phase === 'loading' ? (
        <div className="canvas-status">
          <div className="canvas-status-card">正在读取画布…</div>
        </div>
      ) : null}
      {phase === 'error' ? (
        <div className="canvas-status">
          <div className="canvas-status-card">
            <span>画布读取失败：{errorText}</span>
            <button type="button" onClick={() => setAttempt((n) => n + 1)}>
              重试
            </button>
          </div>
        </div>
      ) : null}
      {phase === 'ready' && IS_PREVIEW_SNAPSHOT && isPreview ? (
        <div
          onClick={showPreviewGate}
          onDoubleClick={(event) => {
            event.preventDefault()
            showPreviewGate()
          }}
          onContextMenu={(event) => {
            event.preventDefault()
            showPreviewGate()
          }}
          className="canvas-preview-overlay"
        >
          <span>预览模式 · 点击任意位置了解如何开始使用</span>
        </div>
      ) : null}
    </div>
  )
}
