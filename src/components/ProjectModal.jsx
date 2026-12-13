import { useEffect, useRef, useState } from 'react'
import { BOX_TYPES, PROJECT_DURATIONS, boxTypeOfDays, durationOf } from '../lib/constants'
import { addDaysKey, daysUntil } from '../lib/dates'
import { suggestProjectWbs } from '../lib/api'
import { suggestWbs, hasChildlessTask } from '../lib/wbs'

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

// 删某一层时，把它下面的子节点一起删掉
function removeWithChildren(list, key) {
  const index = list.findIndex((item) => item.key === key)
  if (index < 0) return list

  const depth = list[index].depth
  let end = index + 1
  while (end < list.length && list[end].depth > depth) end += 1

  return [...list.slice(0, index), ...list.slice(end)]
}

export default function ProjectModal({ open, busy, activeCount, limit, onClose, onSubmit }) {
  const [name, setName] = useState('')
  const [duration, setDuration] = useState('week')
  const [due, setDue] = useState(addDaysKey(7))
  const [prompt, setPrompt] = useState('')
  const [steps, setSteps] = useState([])
  const [suggestion, setSuggestion] = useState([])
  const [stepInput, setStepInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [sourceNote, setSourceNote] = useState('')
  const [notice, setNotice] = useState('')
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
    setStepInput('')
    setAiLoading(false)
    setSourceNote('')
    setNotice('')
  }, [open])

  if (!open) return null

  const days = daysUntil(due)
  const boxKey = boxTypeOfDays(days ?? 0)
  const box = BOX_TYPES[boxKey]
  const durationMeta = durationOf(duration)
  const full = activeCount >= limit
  const filledSteps = steps.filter((step) => step.name.trim())
  const missing = !name.trim()
    ? '先给项目起个名字'
    : !due
      ? '选一个截止日期'
      : filledSteps.length === 0
        ? '至少拆出一步，项目才有起点'
        : hasChildlessTask(filledSteps)
          ? '有任务还没有子任务，给它加一条'
          : ''
  const canSubmit = !missing && !busy && !full

  function handleManualAdd() {
    const trimmed = stepInput.trim()
    if (!trimmed) return

    // 默认挂在最后一个任务下面当子任务；一个任务都没有时，就先加一个任务
    let lastTask = -1
    steps.forEach((step, index) => {
      if (step.depth === 1) lastTask = index
    })

    if (lastTask < 0) {
      setSteps((prev) => [...prev, { key: nextKey(), name: trimmed, depth: 1 }])
    } else {
      let end = lastTask + 1
      while (end < steps.length && steps[end].depth > 1) end += 1
      setSteps((prev) => [
        ...prev.slice(0, end),
        { key: nextKey(), name: trimmed, depth: 2 },
        ...prev.slice(end),
      ])
    }

    setStepInput('')
  }

  function updateStep(key, value) {
    setSteps((prev) => prev.map((item) => (item.key === key ? { ...item, name: value } : item)))
  }

  // 只调一次 AI：拿回 JSON 后先放进预览，同步时不再请求
  async function handleSuggest() {
    if (aiGuard.current) return

    const text = prompt.trim()
    if (text.length < 4) {
      setNotice('再多写一点：要交付什么、给谁看、大概多长时间。')
      return
    }

    aiGuard.current = true
    setAiLoading(true)
    setSourceNote('')

    try {
      const result = await Promise.race([
        suggestProjectWbs(text),
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('AI 超时')), 15000)
        }),
      ])

      if (result?.ok === false) {
        // AI 明确说拆不了：弹窗，让用户改 prompt 再试，不浪费一次本地兜底
        setNotice(result.reason || '这段描述还拆不开，再多写一点。')
        setSuggestion([])
        return
      }

      if (!Array.isArray(result?.steps) || result.steps.length === 0) {
        throw new Error('AI 没给出结果')
      }

      setSuggestion(result.steps.map((item) => ({ key: nextKey(), name: item.name, depth: item.depth })))
      setSourceNote('AI 拆好了 · 点 ✕ 删掉不合适的，再一键同步')
    } catch (err) {
      const fallback = suggestWbs(name.trim() || '这个项目', text)
      setSuggestion(
        fallback.map((item) => ({ key: nextKey(), name: item.name, depth: item.depth })),
      )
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
      steps: filledSteps.map((step) => ({ name: step.name.trim(), depth: step.depth })),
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
              onChange={(event) => setDue(event.target.value)}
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
            <div className="animate-glow grid h-20 w-20 shrink-0 place-items-center rounded-[20px] bg-white/85 text-[46px] shadow-[inset_0_-6px_14px_rgba(245,158,66,0.15)]">
              {box.icon}
            </div>
            <div className="min-w-0">
              <p className="text-sm text-ink-soft">完成并提交成果，带走它！</p>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">{box.label}</p>
              <p className="mt-1 text-sm text-ink-soft">
                {durationMeta.label} · 按今天算 {days ?? 0} 天 · ≤7 天盲卡 / ≤60 天盲袋 / 更长盲盒
              </p>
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
            <span className="text-sm text-ink-soft">
              只把这段描述发给 AI 用来拆解，每次约 0.0015 元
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
                  onClick={() =>
                    setSteps(suggestion.map((item) => ({ key: nextKey(), ...item })))
                  }
                  className="rounded-full bg-ink px-4 py-1.5 text-sm text-white transition hover:opacity-90"
                >
                  一键同步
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
                    <button
                      type="button"
                      onClick={() => setSuggestion((prev) => removeWithChildren(prev, item.key))}
                      aria-label="删掉这一步"
                      className="shrink-0 rounded px-1.5 text-sm text-ink-soft transition hover:text-berry"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
              {steps.length > 0 && (
                <p className="mt-2 text-xs text-ink-soft">同步会替换下面已有的清单</p>
              )}
            </div>
          )}

          <div className="mt-4">
            <p className="text-sm tracking-wider text-ink-soft">
              你的清单 <span className="normal-case tracking-normal">（点字就能改）</span>
            </p>
            <p className="mt-0.5 text-xs text-ink-soft">只有最里层的子任务能勾选，上层会自动打勾。</p>

            {steps.length > 0 ? (
              <ul className="mt-1.5 space-y-1">
                {steps.map((step) => (
                  <li
                    key={step.key}
                    className="flex items-start gap-2 rounded-lg px-1 py-1.5"
                    style={{ marginLeft: step.depth * 16 }}
                  >
                    <span aria-hidden className="mt-0.5 shrink-0 text-xs text-ink-soft">
                      {DEPTH_MARK[step.depth]}
                    </span>
                    <input
                      value={step.name}
                      onChange={(event) => updateStep(step.key, event.target.value)}
                      maxLength={60}
                      aria-label="修改这一步"
                      className={`min-w-0 flex-1 border-0 bg-transparent p-0 text-sm leading-snug text-ink outline-none ${
                        step.depth === 0 ? 'font-medium' : ''
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setSteps((prev) => removeWithChildren(prev, step.key))}
                      aria-label="删掉这一步"
                      className="shrink-0 rounded px-1.5 text-sm text-ink-soft transition hover:text-berry"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 rounded-xl bg-[#fbf3e6] px-3.5 py-2.5 text-sm leading-relaxed text-[#7a6450]">
                还没拆。写好上面的描述点「小元帮我拆」，也可以自己加。
              </p>
            )}

            <div className="mt-2 flex items-end gap-2">
              <input
                value={stepInput}
                onChange={(event) => setStepInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    handleManualAdd()
                  }
                }}
                maxLength={60}
                placeholder="自己加一条子任务，回车就加上"
                className={`${LINE_INPUT} flex-1 text-base`}
              />
              <button
                type="button"
                onClick={handleManualAdd}
                disabled={!stepInput.trim()}
                className="shrink-0 rounded-lg border border-line px-3 py-1.5 text-sm text-ink transition hover:border-sun/60 disabled:opacity-45"
              >
                添加
              </button>
            </div>
          </div>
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
            <p className="text-3xl">🌱</p>
            <p className="mt-2 text-lg font-semibold">小元这次拆不动</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{notice}</p>
            <p className="mt-1 text-sm text-ink-soft">改一改上面那段描述，再点「小元帮我拆」。</p>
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
