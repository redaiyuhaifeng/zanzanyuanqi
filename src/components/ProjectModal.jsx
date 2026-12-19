import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { BOX_TYPES, PROJECT_DURATIONS, boxTypeOfDays, durationOf } from '../lib/constants'
import { addDaysKey, daysUntil } from '../lib/dates'
import { getTodayAiUsage, suggestProjectWbs } from '../lib/api'
import { AI_FEATURE, aiLimitOf, isGuardian } from '../lib/membership'
import { suggestWbs } from '../lib/wbs'
import BoxIcon from './BoxIcon'

// 很淡的纸张底纹：两团暖色晕染 + 发丝级的横线
const PAPER = {
  backgroundColor: '#fffdf7',
  backgroundImage:
    'radial-gradient(circle at 12% 8%, rgba(214, 178, 138, 0.13), transparent 42%), radial-gradient(circle at 88% 92%, rgba(245, 158, 66, 0.1), transparent 46%), repeating-linear-gradient(0deg, rgba(122, 106, 96, 0.028) 0 1px, transparent 1px 30px)',
}

const LINE_INPUT =
  'w-full border-0 border-b border-line bg-transparent px-1 pb-2 pt-1 text-lg text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-sun'

let seed = 0
const nextKey = () => {
  seed += 1
  return `step-${Date.now()}-${seed}`
}

const DEPTH_MARK = { 0: '▸', 1: '•', 2: '·' }

export default function ProjectModal({ open, busy, activeCount, limit, onClose, onSubmit }) {
  const { user, profile } = useAuth()
  const [name, setName] = useState('')
  const [duration, setDuration] = useState('week')
  const [due, setDue] = useState(addDaysKey(7))
  const [prompt, setPrompt] = useState('')
  const [steps, setSteps] = useState([])
  const [suggestion, setSuggestion] = useState([])
  const [synced, setSynced] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [sourceNote, setSourceNote] = useState('')
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('fail')
  const [quota, setQuota] = useState(null)
  const [quotaLoading, setQuotaLoading] = useState(false)
  // 防连点：同一时刻只允许一次 AI 请求，避免重复花钱
  const aiGuard = useRef(false)

  useEffect(() => {
    if (!open) return
    setName('')
    setDuration('week')
    setDue(addDaysKey(7))
    setPrompt('')
    setSteps([])
    setSuggestion([])
    setSynced(false)
    setAiLoading(false)
    setSourceNote('')
    setNotice('')
    setNoticeType('fail')
  }, [open])

  // 今日「小元帮我拆」剩余次数：免费 1 次/天，守护者 5 次/天（展示用，最终由云函数校验）
  useEffect(() => {
    if (!open || !user) {
      setQuota(null)
      return undefined
    }
    let cancelled = false
    const guardian = isGuardian(profile)
    const limit = aiLimitOf(profile)
    setQuotaLoading(true)
    getTodayAiUsage(user.id, AI_FEATURE)
      .then((used) => {
        if (cancelled) return
        setQuota({
          limit,
          used,
          remaining: Math.max(0, limit - used),
          isMember: guardian,
        })
      })
      .catch(() => {
        if (cancelled) return
        setQuota({ limit, used: 0, remaining: limit, isMember: guardian })
      })
      .finally(() => {
        if (!cancelled) setQuotaLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, user, profile])

  if (!open) return null

  const days = daysUntil(due)
  const boxKey = boxTypeOfDays(days ?? 0)
  const box = BOX_TYPES[boxKey]
  const durationMeta = durationOf(duration)
  const maxDue = addDaysKey(durationMeta.days)
  const full = activeCount >= limit
  const missing = !name.trim()
    ? '先给项目起个名字'
    : !due
      ? '选一个截止日期'
      : steps.length === 0
        ? '先点「小元帮我拆」再立契约'
        : ''
  const canSubmit = !missing && !busy && !full
  const guardian = isGuardian(profile)
  const quotaLimit = quota?.limit ?? aiLimitOf(profile)
  const quotaRemaining = quota
    ? Math.max(0, quota.remaining ?? quotaLimit - (quota.used ?? 0))
    : quotaLimit

  function handleDueChange(value) {
    setDue(value && value > maxDue ? maxDue : value)
  }

  function quotaTipText(isMember, limitValue) {
    return isMember
      ? `今天找小元拆的 ${limitValue} 次已经用完啦，明天再来～`
      : '今天的拆解次数用完啦，明天再和小元一起拆～'
  }

  // 只调一次 AI：拿回 JSON 后先放进预览，同步时不再请求
  async function handleSuggest() {
    if (aiGuard.current) return

    const text = prompt.trim()
    if (text.length < 4) {
      setNoticeType('fail')
      setNotice('再多写一点：要交付什么、给谁看、大概多长时间。')
      return
    }

    if (quota && quota.remaining <= 0) {
      setNoticeType('quota')
      setNotice(quotaTipText(quota.isMember ?? guardian, quota.limit ?? quotaLimit))
      return
    }

    aiGuard.current = true
    setAiLoading(true)
    setSourceNote('')

    try {
      const result = await Promise.race([
        suggestProjectWbs(text, name.trim()),
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('AI 超时')), 25000)
        }),
      ])

      if (result?.quota) {
        setQuota(result.quota)
      } else if (result?.ok !== false && user) {
        const currentLimit = quota?.limit ?? quotaLimit
        getTodayAiUsage(user.id, AI_FEATURE)
          .then((used) => {
            setQuota({
              limit: currentLimit,
              used,
              remaining: Math.max(0, currentLimit - used),
              isMember: guardian,
            })
          })
          .catch(() => {})
      }

      if (result?.ok === false) {
        // AI 明确说拆不了：弹窗，让用户改 prompt 再试，不浪费一次本地兜底
        setNoticeType('fail')
        setNotice(result.reason || '这段描述还拆不开，再多写一点。')
        setSuggestion([])
        return
      }

      if (!Array.isArray(result?.steps) || result.steps.length === 0) {
        throw new Error('AI 没给出结果')
      }

      setSuggestion(result.steps.map((item) => ({ key: nextKey(), name: item.name, depth: item.depth })))
      setSteps([])
      setSynced(false)
    } catch (err) {
      if (err?.code === 'AI_QUOTA_EXCEEDED') {
        const nextLimit = err.limit ?? quotaLimit
        const isMember = err.isMember ?? guardian
        setQuota({
          limit: nextLimit,
          used: err.used ?? nextLimit,
          remaining: 0,
          isMember,
        })
        setSuggestion([])
        setSteps([])
        setSynced(false)
        setNoticeType('quota')
        setNotice(quotaTipText(isMember, nextLimit))
        return
      }

      if (err?.code === 'AI_RATE_LIMITED') {
        setSourceNote('慢一点，小元还在想上一条～')
        return
      }

      const fallback = suggestWbs(name.trim() || '这个项目', text)
      setSuggestion(
        fallback.map((item) => ({ key: nextKey(), name: item.name, depth: item.depth })),
      )
      setSteps([])
      setSynced(false)
      const reason = /fetch|Failed to send|network/i.test(err.message || '')
        ? '云函数还没部署或网络不通'
        : err.message
      setSourceNote(`AI 暂时没接上（${reason}），已用本地拆解兜底`)
    } finally {
      aiGuard.current = false
      setAiLoading(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!canSubmit) return
    onSubmit({
      name: name.trim(),
      duration,
      dueDate: due,
      boxType: boxTypeOfDays(days ?? 0),
      steps: steps.map((step) => ({ name: step.name.trim(), depth: step.depth })),
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="新建项目"
      onClick={onClose}
      className="fixed inset-0 z-[60] overflow-y-auto bg-ink/25 px-4 py-6 backdrop-blur-[2px] sm:py-10"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        style={PAPER}
        className="animate-pop mx-auto w-full max-w-2xl rounded-[26px] p-6 shadow-[0_30px_60px_-30px_rgba(88,70,58,0.5)] ring-1 ring-white/70 sm:p-8"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm tracking-[0.24em] text-ink-soft">PROJECT · 项目契约</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              立一份新的目标契约
            </h2>
            <p className="mt-1.5 text-sm text-ink-soft">
              正在进行的项目 {activeCount}/{limit} 个 · 先拆开，再动手
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="shrink-0 rounded-full px-3 py-1.5 text-lg text-ink-soft transition hover:bg-cream hover:text-ink"
          >
            ×
          </button>
        </div>

        <label className="mt-6 block">
          <span className="text-sm tracking-wider text-ink-soft">目标名称</span>
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={60}
            placeholder="比如：做完毕业设计初稿"
            className={LINE_INPUT}
          />
        </label>

        <div className="mt-6">
          <span className="text-sm tracking-wider text-ink-soft">时长分类</span>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {PROJECT_DURATIONS.map((item) => {
              const active = duration === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setDuration(item.key)
                    setDue(addDaysKey(durationOf(item.key).days))
                  }}
                  aria-pressed={active}
                  className={`relative rounded-t-[14px] rounded-b-[6px] px-2 pb-3 pt-4 text-center transition ${
                    active
                      ? 'bg-sun text-white shadow-[0_14px_22px_-16px_rgba(245,158,66,0.95)]'
                      : 'bg-white/55 text-ink-soft ring-1 ring-line hover:text-ink'
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden
                      className="absolute -top-2.5 left-1/2 h-5 w-12 -translate-x-1/2 -rotate-2 rounded-[2px] bg-[#ffe3b8]/85 shadow-[0_2px_6px_-3px_rgba(122,106,96,0.6)]"
                    />
                  )}
                  <span className="block text-base font-medium">{item.label}</span>
                  <span
                    className={`mt-0.5 block text-xs ${active ? 'text-white/85' : 'text-ink-soft'}`}
                  >
                    {item.hint}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <label className="mt-6 block">
          <span className="text-sm tracking-wider text-ink-soft">截止日期</span>
          <div className="flex items-end gap-3">
            <input
              type="date"
              value={due}
              max={maxDue}
              onChange={(event) => handleDueChange(event.target.value)}
              className={`${LINE_INPUT} flex-1`}
            />
            <span className="shrink-0 pb-2 text-sm text-ink-soft">
              还有 <span className="tabular-nums text-ink">{days ?? 0}</span> 天
            </span>
          </div>
        </label>

        {/* 奖励掉落预告 */}
        <div
          key={boxKey}
          className="animate-pop relative mt-6 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#fff7e9] via-[#fff0d6] to-[#ffe3bd] p-4 ring-1 ring-sun/30"
        >
          <span
            aria-hidden
            className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/55 blur-2xl"
          />
          <span aria-hidden className="animate-float absolute right-5 top-3 text-sm">
            ✨
          </span>
          <span
            aria-hidden
            className="animate-float absolute right-14 bottom-4 text-xs"
            style={{ animationDelay: '1.4s' }}
          >
            ✦
          </span>

          <div className="relative flex items-center gap-4">
            <div className="animate-glow grid h-20 w-20 shrink-0 place-items-center rounded-[20px] bg-white/85 shadow-[inset_0_-6px_14px_rgba(245,158,66,0.15)]">
              <BoxIcon type={boxKey} size={64} />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-ink-soft">完成并提交结算手账，放进「我的 · 待拆」</p>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">{box.label}</p>
            </div>
          </div>
        </div>

        {/* 项目拆分 */}
        <div className="mt-7">
          <h3 className="text-xl font-semibold">项目拆分</h3>

          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={3}
            maxLength={500}
            placeholder="写下你要做的事，越具体越好。比如：月底前写完一篇能投稿的课程论文，要收 30 份问卷、做数据分析。"
            className="mt-2 w-full resize-none border-0 border-b border-line bg-transparent px-1 pb-2 pt-1 text-base leading-relaxed outline-none transition placeholder:text-ink-soft/60 focus:border-sun"
          />

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSuggest}
              disabled={aiLoading}
              className="rounded-full bg-sun px-4 py-2 text-sm font-medium text-white transition hover:brightness-[1.03] disabled:opacity-60"
            >
              {aiLoading ? '小元正在拆…' : '✨ 小元帮我拆'}
            </button>
            <span className="text-sm text-ink-soft tabular-nums">
              {quotaLoading && !quota
                ? '正在读取今日次数…'
                : `今日剩余次数：${quotaRemaining}/${quotaLimit}`}
            </span>
          </div>

          {sourceNote && <p className="mt-2 text-sm text-ink-soft">{sourceNote}</p>}

          {suggestion.length > 0 && (
            <div className="animate-fade mt-3 rounded-[16px] bg-white/70 p-3 ring-1 ring-line">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-ink-soft">
                  拆好了：阶段 {suggestion.filter((s) => s.depth === 0).length} · 任务{' '}
                  {suggestion.filter((s) => s.depth === 1).length} · 子任务{' '}
                  {suggestion.filter((s) => s.depth === 2).length}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSteps(suggestion.map((item) => ({ key: nextKey(), ...item })))
                    setSynced(true)
                  }}
                  disabled={synced}
                  className={`rounded-full px-4 py-1.5 text-sm transition ${
                    synced ? 'bg-mint/15 text-mint' : 'bg-ink text-white hover:opacity-90'
                  }`}
                >
                  {synced ? '已同步' : '一键同步'}
                </button>
              </div>

              <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto pr-1">
                {suggestion.map((item) => (
                  <li
                    key={item.key}
                    className={`flex items-start gap-2 text-sm leading-snug ${
                      item.depth === 0
                        ? 'mt-1.5 font-medium text-ink'
                        : item.depth === 2
                          ? 'text-ink-soft'
                          : 'text-ink'
                    }`}
                    style={{ paddingLeft: item.depth * 16 }}
                  >
                    <span aria-hidden className="mt-0.5 shrink-0 text-xs text-ink-soft">
                      {DEPTH_MARK[item.depth]}
                    </span>
                    <span className="min-w-0 flex-1">{item.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <p className="mt-5 rounded-[16px] bg-[#fbf3e6]/90 px-4 py-3 text-sm leading-relaxed text-[#7a6450]">
          📎 小元想看到真实的努力，完成项目时记得带上你的成果证明来见我哦！
        </p>

        {full && (
          <p className="mt-4 rounded-xl bg-berry/10 px-4 py-3 text-sm text-berry">
            最多同时进行 {limit} 个项目，先结算或删掉一个再来。
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2 border-t border-dashed border-line pt-4 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-line px-6 py-3 text-base text-ink-soft transition hover:bg-cream sm:w-32"
          >
            取消
          </button>
          <div className="flex flex-1 flex-col gap-1.5">
            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full rounded-xl bg-sun py-3.5 text-base font-semibold text-white shadow-[0_14px_24px_-18px_rgba(245,158,66,0.95)] transition hover:brightness-[1.03] disabled:opacity-45"
            >
              {busy ? '正在立契约…' : '立下目标契约'}
            </button>
            {missing && <p className="text-center text-xs text-ink-soft">{missing}</p>}
          </div>
        </div>
      </form>

      {notice && (
        <div
          role="alertdialog"
          aria-modal="true"
          onClick={(event) => {
            event.stopPropagation()
            setNotice('')
          }}
          className="fixed inset-0 z-[75] grid place-items-center bg-ink/35 px-5"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="animate-pop w-full max-w-sm rounded-[22px] bg-[#fffdf7] p-6 text-center shadow-xl ring-1 ring-white/70"
          >
            <p className="text-3xl">{noticeType === 'quota' ? '🌙' : '🌱'}</p>
            <p className="mt-2 text-lg font-semibold">
              {noticeType === 'quota' ? '今天的次数用完啦' : '小元这次拆不动'}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{notice}</p>
            {noticeType !== 'quota' && (
              <p className="mt-1 text-sm text-ink-soft">改一改上面那段描述，再点「小元帮我拆」。</p>
            )}
            <button
              type="button"
              onClick={() => setNotice('')}
              className="mt-5 w-full rounded-xl bg-sun py-2.5 text-base font-medium text-white transition hover:brightness-[1.03]"
            >
              知道了
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
