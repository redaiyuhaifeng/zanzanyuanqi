import { memo, useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { usePreview } from '../context/PreviewContext'
import { mountCanvas } from '../canvas/engine'
import { createCanvasStore } from '../canvas/storage'
import { CANVAS_SHELL_HTML } from '../canvas/shell'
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
  const { user } = useAuth()
  const { isPreview, showPreviewGate } = usePreview()
  const userId = user?.id ?? null
  const [phase, setPhase] = useState('loading')
  const [errorText, setErrorText] = useState('')
  const [attempt, setAttempt] = useState(0)
  const engineRef = useRef(null)

  useEffect(() => {
    if (!userId) return undefined
    let cancelled = false
    let engine = null
    setPhase('loading')
    setErrorText('')

    if (isPreview) {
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
  }, [userId, attempt, isPreview])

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
      {phase === 'ready' && isPreview ? (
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
