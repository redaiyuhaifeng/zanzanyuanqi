import { useEffect, useRef, useState } from 'react'
import {
  removeUploadedDeliverable,
  uploadProjectDeliverableFile,
} from '../lib/api'
import { projectRewardOf, PROJECT_MAX_FILE_SIZE } from '../lib/constants'
import { useAuth } from '../context/AuthContext'

function formatSize(size) {
  if (!size) return ''
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

export default function SettlementModal({ open, project, onClose, onSubmit }) {
  const { user } = useAuth()
  const [note, setNote] = useState('')
  const [file, setFile] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)
  // 上传成功但结算失败时复用同一个已传文件，重试不重复上传
  const uploadedRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setNote('')
    setFile(null)
    setError('')
    setSubmitting(false)
    uploadedRef.current = null
  }, [open, project?.id])

  if (!open || !project) return null

  const reward = projectRewardOf(project.duration)
  const trimmedNote = note.trim()
  const noteTooShort = Boolean(trimmedNote) && trimmedNote.length < 20

  async function discardUploaded() {
    const cached = uploadedRef.current
    uploadedRef.current = null
    if (cached?.info?.filePath) {
      try {
        await removeUploadedDeliverable(cached.info.filePath)
      } catch {
        // 清理失败不影响关闭弹窗
      }
    }
  }

  async function handleClose() {
    if (submitting) return
    onClose?.()
    discardUploaded()
  }

  function handleFileChange(event) {
    const picked = event.target.files?.[0]
    event.target.value = ''
    if (!picked) return
    if (picked.size > PROJECT_MAX_FILE_SIZE) {
      setError('文件有点大，单个文件请控制在 5MB 以内哦')
      return
    }
    discardUploaded()
    setFile(picked)
    setError('')
  }

  function handleRemoveFile() {
    if (submitting) return
    setFile(null)
    setError('')
    discardUploaded()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    if (noteTooShort) {
      setError('文字总结再写满 20 个字吧；只想交文件的话，把文字框清空也可以')
      return
    }
    if (!trimmedNote && !file) {
      setError('先写一段 20 字以上的总结，或上传一份文件再提交哦')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      let uploadedFile = null
      if (file) {
        if (uploadedRef.current?.file === file) {
          uploadedFile = uploadedRef.current.info
        } else {
          const info = await uploadProjectDeliverableFile(user?.id || project.user_id, project.id, file)
          uploadedRef.current = { file, info }
          uploadedFile = info
        }
      }

      const result = await onSubmit({ note: trimmedNote, file: null, uploadedFile })
      if (result && result.ok === false) {
        setError(result.message || '结算暂时没成功，稍后再试一下吧')
      } else {
        uploadedRef.current = null
      }
    } catch (err) {
      setError(err?.message || '结算暂时没成功，稍后再试一下吧')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="项目结算"
      onClick={handleClose}
      className="fixed inset-0 z-[70] overflow-y-auto bg-ink/30 px-4 py-8 backdrop-blur-[2px]"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        className="animate-pop mx-auto w-full max-w-lg rounded-[24px] bg-[#fffdf7] p-6 shadow-[0_30px_60px_-30px_rgba(88,70,58,0.5)] ring-1 ring-white/70"
      >
        <p className="text-sm tracking-[0.2em] text-ink-soft">项目结算</p>
        <h2 className="mt-1 text-2xl font-semibold leading-snug">{project.name}</h2>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-sun-soft px-3 py-1 text-sm font-medium text-[#a3611c]">
            ☀ 结算奖励 +{reward} 元气
          </span>
          <span className="text-xs text-ink-soft">成功后直接加进余额，每项目仅一次</span>
        </div>

        {project.deliverable_hint && (
          <div className="mt-4 rounded-xl bg-[#fbf3e6] px-4 py-2.5 text-sm leading-relaxed text-[#7a6450]">
            交付物参考：{project.deliverable_hint}
          </div>
        )}

        <label className="mt-5 block">
          <span className="text-base font-medium">文字总结</span>
          <span className="ml-1.5 text-sm text-ink-soft">选填，写的话需满 20 字</span>
          <textarea
            autoFocus
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="我完成了什么、有哪些收获或结果（与下方文件二选一，也可以都交）"
            className="mt-2 w-full resize-none rounded-xl border border-line bg-white px-4 py-3 text-base leading-relaxed outline-none transition focus:border-sun"
          />
          <span className={`mt-1 block text-right text-xs tabular-nums ${noteTooShort ? 'text-berry' : 'text-ink-soft'}`}>
            {trimmedNote.length} 字{trimmedNote && noteTooShort ? '（还差 ' + (20 - trimmedNote.length) + ' 字）' : ''}
          </span>
        </label>

        <div className="mt-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-base font-medium">
              交付文件<span className="ml-1 text-sm font-normal text-ink-soft">（选填，≤5MB）</span>
            </span>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={submitting}
              className="rounded-lg border border-line px-3 py-1.5 text-sm text-ink transition hover:border-sun/60 disabled:opacity-50"
            >
              {file ? '换一个文件' : '选择文件'}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            onChange={handleFileChange}
            className="hidden"
          />

          {file ? (
            <div className="mt-2.5 flex items-center gap-3 rounded-xl bg-[#f7efe2] px-3.5 py-3">
              <span aria-hidden className="text-xl">📎</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                <p className="text-xs text-ink-soft">{formatSize(file.size)}</p>
              </div>
              <button
                type="button"
                onClick={handleRemoveFile}
                disabled={submitting}
                className="shrink-0 rounded-lg px-2 py-1 text-sm text-ink-soft transition hover:text-berry disabled:opacity-50"
              >
                移除
              </button>
            </div>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              支持笔记文档、截图、压缩包等文件；文字总结和文件至少交一项。
            </p>
          )}
        </div>

        <p className="mt-4 text-xs leading-relaxed text-ink-soft">
          结算需满足：任务 100% 完成 · 项目创建满 1 小时 · 今日项目结算元气不超过 50。若未通过，内容和已上传文件都会保留，不会扣元气。
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-berry/8 px-3.5 py-2.5 text-sm leading-relaxed text-berry">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="flex-1 rounded-xl border border-line py-3 text-base text-ink-soft transition hover:bg-cream disabled:opacity-50"
          >
            再等等
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 rounded-xl bg-berry py-3 text-base font-medium text-white transition hover:brightness-[1.03] disabled:opacity-45"
          >
            {submitting ? '提交中…' : `提交结算 · 领 ${reward} 元气`}
          </button>
        </div>
      </form>
    </div>
  )
}
