import { useEffect, useRef, useState } from 'react'
import { BOX_TYPES } from '../lib/constants'
import { compressImage } from '../lib/image'
import BoxIcon from './BoxIcon'

export default function SettlementModal({ open, project, busy, onClose, onSubmit }) {
  const [note, setNote] = useState('')
  const [image, setImage] = useState('')
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setNote('')
    setImage('')
    setError('')
    setWorking(false)
  }, [open, project?.id])

  if (!open || !project) return null

  const box = BOX_TYPES[project.box_type] || BOX_TYPES.card

  async function handleFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('只能传图片，换一张试试')
      return
    }

    setWorking(true)
    setError('')
    try {
      const dataUrl = await compressImage(file)
      setImage(dataUrl)
    } catch (err) {
      setError(err.message)
    } finally {
      setWorking(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!note.trim() || busy || working) return
    onSubmit({ note: note.trim(), image })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="结算手账"
      onClick={() => {
        if (!busy) onClose?.()
      }}
      className="fixed inset-0 z-[60] overflow-y-auto bg-ink/30 px-4 py-10 backdrop-blur-[2px]"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        className="animate-pop mx-auto w-full max-w-lg rounded-[24px] bg-[#fffdf7] p-6 shadow-[0_30px_60px_-30px_rgba(88,70,58,0.5)] ring-1 ring-white/70"
      >
        <p className="text-sm tracking-[0.2em] text-ink-soft">结算手账</p>
        <h2 className="mt-1 text-2xl font-semibold leading-snug">{project.name}</h2>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-berry/8 px-3 py-1 text-sm text-berry">
          <BoxIcon type={project.box_type} size={18} /> 结算后{box.label}放入「我的 · 待拆」
        </p>

        <label className="mt-5 block">
          <span className="text-base font-medium">成果说明（必填）</span>
          <span className="ml-1 text-sm text-ink-soft">我完成了什么</span>
          <textarea
            autoFocus
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="写清楚做出了什么、做到什么程度，给自己留个证据。"
            className="mt-2 w-full resize-none rounded-xl border border-line bg-white px-4 py-3 text-base leading-relaxed outline-none transition focus:border-sun"
          />
        </label>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-base font-medium">
              成果截图<span className="ml-1 text-sm text-ink-soft">（可选）</span>
            </span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={working || busy}
              className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink transition hover:border-sun/60 disabled:opacity-50"
            >
              {working ? '压缩中…' : image ? '换一张' : '选图片'}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />

          {image ? (
            <div className="mt-2.5">
              <img
                src={image}
                alt="成果预览"
                className="max-h-56 w-full rounded-[16px] object-contain ring-1 ring-line"
              />
              <button
                type="button"
                onClick={() => setImage('')}
                className="mt-2 text-sm text-ink-soft transition hover:text-berry"
              >
                移除这张图
              </button>
            </div>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              图会压缩后跟账号一起存好，手机上也能看到。
            </p>
          )}
        </div>

        {error && <p className="mt-3 text-sm text-berry">{error}</p>}

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 rounded-xl border border-line py-3 text-base text-ink-soft transition hover:bg-cream disabled:opacity-50"
          >
            再等等
          </button>
          <button
            type="submit"
            disabled={!note.trim() || busy || working}
            className="flex-1 rounded-xl bg-berry py-3 text-base font-medium text-white transition hover:brightness-[1.03] disabled:opacity-45"
          >
            {busy ? '提交中…' : '提交，结算！'}
          </button>
        </div>
      </form>
    </div>
  )
}
