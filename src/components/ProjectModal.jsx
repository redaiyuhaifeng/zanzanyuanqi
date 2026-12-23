import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { PROJECT_DURATIONS, durationOf, projectRewardOf } from '../lib/constants'
import { addDaysKey, daysUntil } from '../lib/dates'
import { getTodayAiUsage, suggestProjectWbs } from '../lib/api'
import { AI_FEATURE, aiLimitOf, isGuardian } from '../lib/membership'
import { suggestWbs } from '../lib/wbs'
import projectTemplates from '../data/projectTemplates.json'

// 很淡的纸张底纹：两团暖色晕染 + 发丝级的横线
const PAPER = {
  backgroundColor: '#fffdf7',
  backgroundImage:
    'radial-gradient(circle at 12% 8%, rgba(214, 178, 138, 0.13), transparent 42%), radial-gradient(circle at 88% 92%, rgba(245, 158, 66, 0.1), transparent 46%), repeating-linear-gradient(0deg, rgba(122, 106, 96, 0.028) 0 1px, transparent 1px 30px)',
}

const LINE_INPUT =
  'w-full border-0 border-b border-line bg-transparent px-1 pb-2 pt-1 text-lg text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-sun'

const MODES = [
  { key: 'template', label: '从模板创建', icon: '📋', desc: '四六级 / 考研阶段清单，可勾选' },
  { key: 'ai', label: 'AI 帮我拆', icon: '✨', desc: '告诉小元目标，智能拆三层步骤' },
  { key: 'blank', label: '空白项目', icon: '📄', desc: '先立契约，阶段任务慢慢加' },
]

let seed = 0
const nextKey = () => {
  seed += 1
  return `step-${Date.now()}-${seed}`
}

const DEPTH_MARK = { 0: '▸', 1: '•', 2: '·' }

function allTemplateChecks(template) {
  const phaseChecked = {}
  const taskChecked = {}
  const routineChecked = {}
  template.phases.forEach((phase, pi) => {
    phaseChecked[pi] = true
    phase.tasks.forEach((_, ti) => {
      taskChecked[`${pi}-${ti}`] = true
    })
  })
  template.routines.forEach((_, ri) => {
    routineChecked[ri] = true
  })
  return { phaseChecked, taskChecked, routineChecked }
}

export default function ProjectModal({
  open,
  busy,
  activeCount,
  limit,
  routineRemaining = 10,
  onClose,
  onSubmit,
}) {
  const { user, profile } = useAuth()
  const [mode, setMode] = useState('template')
  const [templateKey, setTemplateKey] = useState('cet')
  const [phaseChecked, setPhaseChecked] = useState({})
  const [taskChecked, setTaskChecked] = useState({})
  const [routineChecked, setRoutineChecked] = useState({})
  const [name, setName] = useState('')
  const [duration, setDuration] = useState('month')
  const [due, setDue] = useState(addDaysKey(30))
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

  function applyTemplate(template) {
    const checks = allTemplateChecks(template)
    setTemplateKey(template.key)
    setPhaseChecked(checks.phaseChecked)
    setTaskChecked(checks.taskChecked)
    setRoutineChecked(checks.routineChecked)
    setName(template.name)
    setDuration(template.cycle)
    setDue(addDaysKey(durationOf(template.cycle).days))
  }

  useEffect(() => {
    if (!open) return
    setMode('template')
    applyTemplate(projectTemplates[0])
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
  const durationMeta = durationOf(duration)
  const reward = projectRewardOf(duration)
  const maxDue = addDaysKey(durationMeta.days)
  const full = activeCount >= limit
  const guardian = isGuardian(profile)
  const quotaLimit = quota?.limit ?? aiLimitOf(profile)
  const quotaRemaining = quota
    ? Math.max(0, quota.remaining ?? quotaLimit - (quota.used ?? 0))
    : quotaLimit

  const template = projectTemplates.find((item) => item.key === templateKey) || null
  const templateSteps = []
  const activeTemplatePhases = []

  if (template) {
    template.phases.forEach((phase, pi) => {
      if (!phaseChecked[pi]) return
      const chosenTasks = phase.tasks.filter((_, ti) => taskChecked[`${pi}-${ti}`])
      activeTemplatePhases.push({ name: phase.name, tasks: chosenTasks })
      templateSteps.push({ name: phase.name, depth: 0, phase: phase.name, milestone: phase.milestone })
      chosenTasks.forEach((taskName) => {
        templateSteps.push({ name: taskName, depth: 2, phase: phase.name })
      })
    })
  }
  const templateTaskCount = templateSteps.filter((item) => item.depth === 2).length
  const chosenRoutines = template
    ? template.routines.filter((_, ri) => routineChecked[ri])
    : []

  const missing = !name.trim()
    ? '先给项目起个名字'
    : !due
      ? '选一个截止日期'
      : mode === 'template'
        ? activeTemplatePhases.length === 0
          ? '至少勾选 1 个阶段（或切到「空白项目」从零开始）'
          : templateTaskCount === 0
            ? '至少勾选 1 条任务（或切到「空白项目」从零开始）'
            : ''
        : mode === 'ai' && steps.length === 0
          ? '先点「小元帮我拆」，再点「一键同步」'
          : ''
  const canSubmit = !missing && !busy && !full

  function handleDueChange(value) {
    setDue(value && value > maxDue ? maxDue : value)
  }

  function togglePhase(pi) {
    const nextValue = !phaseChecked[pi]
    setPhaseChecked((prev) => ({ ...prev, [pi]: nextValue }))
    // 勾选回阶段时把该阶段任务也默认勾上，方便一键恢复
    if (nextValue && template) {
      const patch = {}
      template.phases[pi].tasks.forEach((_, ti) => {
        patch[`${pi}-${ti}`] = true
      })
      setTaskChecked((prev) => ({ ...prev, ...patch }))
    }
  }

  function toggleTask(key) {
    setTaskChecked((prev) => ({ ...prev, [key]: !prev[key] }))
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

    if (mode === 'template' && template) {
      onSubmit({
        name: name.trim(),
        duration,
        dueDate: due,
        boxType: 'card',
        templateKey: template.key,
        currentPhase: activeTemplatePhases[0]?.name || '',
        deliverableHint: template.deliverableHint,
        steps: templateSteps,
        routines: chosenRoutines,
      })
      return
    }

    onSubmit({
      name: name.trim(),
      duration,
      dueDate: due,
      boxType: 'card',
      steps:
        mode === 'ai'
          ? steps.map((step) => ({ name: step.name.trim(), depth: step.depth }))
          : [],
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
              正在进行的项目 {activeCount}/{limit} 个 · 完成结算领元气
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

        {/* 三入口选择 */}
        <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
          {MODES.map((item) => {
            const active = mode === item.key
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setMode(item.key)}
                aria-pressed={active}
                className={`rounded-2xl px-3 py-3 text-left transition ${
                  active
                    ? 'bg-[#fff1da] ring-2 ring-sun'
                    : 'bg-white/60 ring-1 ring-line hover:bg-white/90'
                }`}
              >
                <span className="block whitespace-nowrap text-sm font-semibold text-ink sm:text-base">
                  <span aria-hidden className="mr-1 hidden sm:inline">{item.icon}</span>
                  {item.label}
                </span>
                <span className="mt-1 hidden text-xs leading-snug text-ink-soft sm:block">
                  {item.desc}
                </span>
              </button>
            )
          })}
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm tracking-wider text-ink-soft">体量分类（决定结算奖励）</span>
            {mode === 'template' && <span className="whitespace-nowrap text-xs text-ink-soft">模板默认值，可改</span>}
          </div>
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
                    className={`mt-0.5 block text-[11px] sm:text-xs ${active ? 'text-white/85' : 'text-ink-soft'}`}
                  >
                    {item.hint} · +{item.reward}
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

        {/* 元气奖励预告 */}
        <div
          key={duration}
          className="animate-pop relative mt-6 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#fff7e9] via-[#fff0d6] to-[#ffe3bd] p-4 ring-1 ring-sun/30"
        >
          <div className="relative flex items-center gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ffd978] to-[#f59e42] text-3xl shadow-[0_10px_20px_-10px_rgba(245,158,66,0.8)]">
              <span aria-hidden>☀</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm text-ink-soft">完成任务并提交交付物结算后，直接加进余额</p>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                +{reward} <span className="text-lg font-medium">元气</span>
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                不再发盲盒 · 满 1 小时可结算 · 每日结算上限 50 元气
              </p>
            </div>
          </div>
        </div>

        {/* 入口一：从模板创建 */}
        {mode === 'template' && (
          <div className="mt-7">
            <h3 className="text-xl font-semibold">选择内置模板</h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {projectTemplates.map((item) => {
                const active = templateKey === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => applyTemplate(item)}
                    aria-pressed={active}
                    className={`rounded-2xl p-3.5 text-left transition ${
                      active
                        ? 'bg-sun-soft ring-2 ring-sun'
                        : 'bg-white/70 ring-1 ring-line hover:bg-white'
                    }`}
                  >
                    <p className="text-base font-semibold text-ink">
                      {item.key === 'cet' ? '🎧 ' : '📚 '}
                      {item.name}
                    </p>
                    <p className="mt-1 text-xs text-ink-soft">
                      {durationOf(item.cycle).label} · {item.phases.length} 阶段 ·{' '}
                      {item.phases.reduce((sum, p) => sum + p.tasks.length, 0)} 条任务
                    </p>
                  </button>
                )
              })}
            </div>

            {template && (
              <div className="mt-4 space-y-3">
                {template.phases.map((phase, pi) => {
                  const pOn = Boolean(phaseChecked[pi])
                  const selectedCount = phase.tasks.filter(
                    (_, ti) => pOn && taskChecked[`${pi}-${ti}`],
                  ).length

                  return (
                    <div
                      key={phase.name}
                      className={`rounded-[18px] p-3.5 ring-1 transition ${
                        pOn ? 'bg-white/80 ring-[#eedcc7]' : 'bg-white/40 ring-line/70 opacity-70'
                      }`}
                    >
                      <label className="flex cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={pOn}
                          onChange={() => togglePhase(pi)}
                          className="mt-1 h-4 w-4 shrink-0 accent-[#f59e42]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-base font-semibold text-ink">
                              阶段 {pi + 1} · {phase.name}
                            </p>
                            <span className="text-xs tabular-nums text-ink-soft">
                              {selectedCount}/{phase.tasks.length} 条任务
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#a3611c]">里程碑：{phase.milestone}</p>
                        </div>
                      </label>

                      <ul className="mt-2.5 space-y-1.5 pl-7">
                        {phase.tasks.map((taskName, ti) => {
                          const tOn = Boolean(taskChecked[`${pi}-${ti}`])
                          return (
                            <li key={taskName}>
                              <label
                                className={`flex items-start gap-2 text-sm leading-snug ${
                                  pOn && tOn ? 'text-ink' : 'text-ink-soft'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  disabled={!pOn}
                                  checked={pOn && tOn}
                                  onChange={() => toggleTask(`${pi}-${ti}`)}
                                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#f59e42]"
                                />
                                <span className="min-w-0 flex-1">{taskName}</span>
                              </label>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  )
                })}

                {/* 配套习惯日常 */}
                <div className="rounded-[18px] bg-[#f4f8f3] p-4 ring-1 ring-mint/25">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-base font-semibold text-ink">🌱 配套习惯日常</p>
                    <span className="text-xs text-ink-soft">
                      已勾 {chosenRoutines.length} / {template.routines.length} 条
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    勾选后会建成「习惯日常」，在「日常事务」里每天打卡。当前剩余日常名额 {routineRemaining} 个，勾多了只跳过超出的，不影响建项目。
                  </p>
                  <ul className="mt-2.5 space-y-2">
                    {template.routines.map((routineName, ri) => (
                      <li key={routineName}>
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                          <input
                            type="checkbox"
                            checked={Boolean(routineChecked[ri])}
                            onChange={() =>
                              setRoutineChecked((prev) => ({ ...prev, [ri]: !prev[ri] }))
                            }
                            className="h-4 w-4 shrink-0 accent-[#5d9c82]"
                          />
                          <span className="min-w-0 flex-1">{routineName}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-[#fbf3e6] px-4 py-3 text-xs leading-relaxed text-[#7a6450]">
                  📎 交付物参考：{template.deliverableHint}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 入口二：AI 小元帮我拆 */}
        {mode === 'ai' && (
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
        )}

        {/* 入口三：空白项目 */}
        {mode === 'blank' && (
          <div className="mt-7 rounded-[18px] bg-white/75 px-4 py-4 text-sm leading-relaxed text-ink-soft ring-1 ring-line">
            <p className="text-base font-semibold text-ink">📄 空白项目，自己掌控节奏</p>
            <p className="mt-1.5">
              点「立下目标契约」后直接创建空项目，可以先不写任务；进入项目详情后自己「添加阶段」和阶段内的「任务」，按两层结构推进。
            </p>
          </div>
        )}

        <p className="mt-5 rounded-[16px] bg-[#fbf3e6]/90 px-4 py-3 text-sm leading-relaxed text-[#7a6450]">
          📎 结算需 100% 完成、项目创建满 1 小时，并提交一份文字总结（≥20 字）或文件（≤5MB，至少一项）。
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
              {busy ? '正在立契约…' : `立下契约（结算领 +${reward}）`}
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
