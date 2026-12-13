import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import TaskNote from '../components/TaskNote'
import TaskDetail from '../components/TaskDetail'
import TaskDrawer from '../components/TaskDrawer'
import ConfirmDialog from '../components/ConfirmDialog'
import GachaModal from '../components/GachaModal'
import Toast from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import {
  completeTask,
  createTask,
  deleteTask,
  listGoals,
  listTaskSteps,
  listTasks,
  openGacha,
  replaceTaskSteps,
  updateTask,
  updateTaskStep,
} from '../lib/api'
import { TASK_TYPES, getType } from '../lib/constants'
import { backgroundUrl } from '../lib/assets'
import { BOARD_EXTRAS_KEY, BOARD_TASKS_KEY, dueOf, loadBoardExtras, loadBoardTasks } from '../lib/board'
import { toKey } from '../lib/checkin'

const todayLabel = new Date().toLocaleDateString('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

// 老数据可能缺字段，给个默认值，页面不至于空着
function normalize(task) {
  const next = {
    category: 'other',
    urgency: 'mid',
    note: '',
    assignee: '',
    deliverable: '',
    status: 'todo',
    ...task,
    subtasks: Array.isArray(task.subtasks) ? task.subtasks : [],
  }
  if (next.is_done) next.status = 'done'
  return next
}

function Lane({ title, hint, count, children }) {
  return (
    <section className="rounded-[18px] border border-dashed border-[#e7d7c2] bg-[#fffdf7]/70 p-3.5 backdrop-blur-[2px]">
      <header className="flex items-center justify-between px-1">
        <h2 className="text-sm font-medium">
          {title}
          <span className="ml-1.5 text-[11px] tabular-nums text-ink-soft">{count}</span>
        </h2>
        <span className="text-[11px] text-ink-soft">{hint}</span>
      </header>
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  )
}

export default function Goals() {
  const { user, refreshProfile } = useAuth()

  const [goals, setGoals] = useState([])
  const [dbTasks, setDbTasks] = useState([])
  // 只在「本地旧数据搬进数据库」时还会用到，搬完就是空的
  const [localTasks, setLocalTasks] = useState(loadBoardTasks)
  const [extras, setExtras] = useState(loadBoardExtras)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [busyId, setBusyId] = useState(null)

  const [editor, setEditor] = useState({ open: false, task: null })
  const [detailId, setDetailId] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [gacha, setGacha] = useState({ open: false, result: null })
  const migratedRef = useRef(false)

  const refresh = useCallback(async () => {
    const [nextGoals, nextTasks, nextSteps] = await Promise.all([
      listGoals(),
      listTasks(),
      listTaskSteps(),
    ])

    setGoals(nextGoals)
    setDbTasks(
      nextTasks.map((task) => ({
        ...task,
        subtasks: nextSteps
          .filter((step) => step.task_id === task.id)
          .map((step) => ({ id: step.id, name: step.name, done: step.done })),
      })),
    )
  }, [])

  useEffect(() => {
    refresh()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [refresh])

  // 本地暂存只在搬库失败时才会继续存在，留着让页面正常显示
  useEffect(() => {
    try {
      localStorage.setItem(BOARD_TASKS_KEY, JSON.stringify(localTasks))
    } catch {
      // 浏览器禁用本地存储时页面照常能用
    }
  }, [localTasks])

  useEffect(() => {
    try {
      localStorage.setItem(BOARD_EXTRAS_KEY, JSON.stringify(extras))
    } catch {
      // 同上
    }
  }, [extras])

  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 2400)
    return () => clearTimeout(timer)
  }, [flash])

  const tasks = useMemo(
    () =>
      [...localTasks, ...dbTasks].map((task) =>
        normalize({ ...task, ...(extras[task.id] || {}) }),
      ),
    [localTasks, dbTasks, extras],
  )

  const goalTitle = (goalId) => goals.find((goal) => goal.id === goalId)?.title || ''
  const todo = tasks.filter((task) => !task.is_done && task.status !== 'doing')
  const doing = tasks.filter((task) => !task.is_done && task.status === 'doing')
  const done = tasks.filter((task) => task.is_done)
  const doneToday = done.filter(
    (task) => task.done_at && new Date(task.done_at) >= startOfToday(),
  ).length
  const heavyPending = tasks.filter((task) => !task.is_done && task.type === 'heavy').length
  const todayKey = toKey(new Date())
  const todayDue = tasks.filter(
    (task) => !task.is_done && dueOf(task, extras) === todayKey,
  ).length

  const energyLine = TASK_TYPES.map((item) =>
    item.key === 'heavy' ? `${item.label}完成即开盒` : `${item.label} +${item.energy}`,
  ).join(' · ')

  const detailTask = detailId ? tasks.find((task) => task.id === detailId) : null

  function patchExtras(id, patch) {
    setExtras((prev) => ({ ...prev, [id]: { ...(prev[id] || {}), ...patch } }))
  }

  // 一次性把浏览器里攒的待办搬进数据库：先建任务，再写子任务，最后清本地
  useEffect(() => {
    if (loading || migratedRef.current || !user) return
    if (localTasks.length === 0 && Object.keys(extras).length === 0) return

    migratedRef.current = true
    const localIds = new Set(localTasks.map((task) => task.id))

    ;(async () => {
      let moved = 0
      try {
        for (const item of localTasks) {
          const extra = extras[item.id] || {}
          const created = await createTask(user.id, {
            name: item.name,
            type: item.type,
            energyValue: item.energy_value,
            category: extra.category,
            urgency: extra.urgency,
            note: extra.note,
            assignee: extra.assignee,
            deliverable: extra.deliverable,
            dueDate: extra.due_date || null,
            status: item.is_done ? 'done' : extra.status,
            isDone: Boolean(item.is_done),
            doneAt: item.done_at || null,
          })

          if (Array.isArray(extra.subtasks) && extra.subtasks.length > 0) {
            await replaceTaskSteps(user.id, created.id, extra.subtasks)
          }

          // 搬完一条就从本地删一条，中途失败重试也不会重复建
          setLocalTasks((prev) => prev.filter((entry) => entry.id !== item.id))
          setExtras((prev) => {
            const next = { ...prev }
            delete next[item.id]
            return next
          })
          moved += 1
        }

        for (const [id, patch] of Object.entries(extras)) {
          if (localIds.has(id)) continue
          const task = dbTasks.find((item) => item.id === id)
          if (!task) continue

          await updateTask(id, {
            category: patch.category,
            urgency: patch.urgency,
            note: patch.note,
            assignee: patch.assignee,
            deliverable: patch.deliverable,
            dueDate: patch.due_date,
            status: task.is_done ? 'done' : patch.status,
          })

          if (Array.isArray(patch.subtasks)) {
            await replaceTaskSteps(user.id, id, patch.subtasks)
          }

          setExtras((prev) => {
            const next = { ...prev }
            delete next[id]
            return next
          })
        }

        setLocalTasks([])
        setExtras({})
        await refresh()
        setFlash(moved > 0 ? `本地待办已搬进数据库，共 ${moved} 条` : '待办补充信息已同步到数据库')
      } catch (err) {
        migratedRef.current = false
        setFlash(`搬库没完成：${err.message}`)
      }
    })()
  }, [loading, user, localTasks, extras, dbTasks, refresh])

  async function handleCreate(payload) {
    if (!user) {
      setFlash('登录状态失效了，刷新一下再试')
      return
    }

    setBusyId('new')
    try {
      const created = await createTask(user.id, {
        name: payload.name,
        type: payload.type,
        energyValue: getType(payload.type).energy,
        category: payload.category,
        urgency: payload.urgency,
        note: payload.note,
        assignee: payload.assignee,
        deliverable: payload.deliverable,
        dueDate: payload.dueDate || null,
        status: 'todo',
      })

      if (payload.subtasks.length > 0) {
        await replaceTaskSteps(user.id, created.id, payload.subtasks)
      }

      setEditor({ open: false, task: null })
      await refresh()
      setFlash('贴好了，先做第一步吧')
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function handleUpdate(task, payload) {
    setBusyId(task.id)
    try {
      if (task.local) {
        setLocalTasks((prev) =>
          prev.map((item) =>
            item.id === task.id
              ? {
                  ...item,
                  name: payload.name,
                  type: payload.type,
                  energy_value: getType(payload.type).energy,
                }
              : item,
          ),
        )
        patchExtras(task.id, {
          category: payload.category,
          urgency: payload.urgency,
          note: payload.note,
          assignee: payload.assignee,
          deliverable: payload.deliverable,
          subtasks: payload.subtasks,
          due_date: payload.dueDate || null,
        })
      } else {
        await updateTask(task.id, {
          name: payload.name,
          type: payload.type,
          energyValue: getType(payload.type).energy,
          category: payload.category,
          urgency: payload.urgency,
          note: payload.note,
          assignee: payload.assignee,
          deliverable: payload.deliverable,
          dueDate: payload.dueDate || null,
        })
        await replaceTaskSteps(user.id, task.id, payload.subtasks)
        await refresh()
      }

      setEditor({ open: false, task: null })
      setDetailId(null)
      setFlash('改好了')
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(task) {
    setConfirm(null)
    setDetailId(null)
    try {
      if (task.local) {
        setLocalTasks((prev) => prev.filter((item) => item.id !== task.id))
      } else {
        await deleteTask(task.id)
        await refresh()
      }
      setExtras((prev) => {
        const next = { ...prev }
        delete next[task.id]
        return next
      })
      setFlash('撕掉了')
    } catch (err) {
      setFlash(err.message)
    }
  }

  async function finish(task) {
    if (!user) {
      setFlash('登录状态失效了，刷新一下再试')
      return
    }

    setBusyId(task.id)
    try {
      if (task.local) {
        setLocalTasks((prev) =>
          prev.map((item) =>
            item.id === task.id
              ? { ...item, is_done: true, done_at: new Date().toISOString() }
              : item,
          ),
        )
        patchExtras(task.id, { status: 'done' })
        setFlash('完成啦，这条还在本地，接库后会一起搬过去')
      } else {
        const { energyGained, needsGacha } = await completeTask(user.id, task)

        if (needsGacha) {
          const result = await openGacha(user.id, 'heavy')
          setGacha({ open: true, result })
        } else if (energyGained > 0) {
          setFlash(`元气 +${energyGained}`)
        } else {
          setFlash('完成啦')
        }

        await refresh()
        await refreshProfile()
      }
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
      setDetailId(null)
      setConfirm(null)
    }
  }

  function handleComplete(task) {
    if (task.is_done || busyId) return

    if (task.type === 'heavy') {
      const subtasks = task.subtasks || []
      const left = subtasks.filter((item) => !item.done).length
      if (left > 0) {
        setFlash(`还有 ${left} 个子任务没勾完，先把它们做完`)
        return
      }
      setDetailId(null)
      setConfirm({ kind: 'heavy', task })
      return
    }

    finish(task)
  }

  async function handleStatus(task, status) {
    if (status === 'done') {
      handleComplete(task)
      return
    }

    if (task.is_done) {
      if (!task.local) return
      setLocalTasks((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, is_done: false, done_at: null } : item,
        ),
      )
      patchExtras(task.id, { status })
      setFlash('撤回完成，接着做吧')
      return
    }

    if (task.local) {
      patchExtras(task.id, { status })
      return
    }

    setBusyId(task.id)
    try {
      await updateTask(task.id, { status })
      await refresh()
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function handleToggleSubtask(task, item) {
    if (task.is_done || busyId) return

    const nextDone = !item.done
    const next = (task.subtasks || []).map((step) =>
      step.id === item.id ? { ...step, done: nextDone } : step,
    )

    if (task.local) {
      patchExtras(task.id, { subtasks: next })
    } else {
      setDbTasks((prev) =>
        prev.map((entry) => (entry.id === task.id ? { ...entry, subtasks: next } : entry)),
      )
      try {
        await updateTaskStep(item.id, nextDone)
      } catch (err) {
        setFlash(err.message)
        await refresh()
        return
      }
    }

    if (task.type === 'heavy' && next.length > 0 && next.every((step) => step.done)) {
      setDetailId(null)
      setConfirm({ kind: 'heavy', task: { ...task, subtasks: next } })
    }
  }

  async function handleAssign(task, day) {
    if (task.local) {
      patchExtras(task.id, { due_date: day })
      return
    }

    try {
      await updateTask(task.id, { dueDate: day })
      await refresh()
    } catch (err) {
      setFlash(err.message)
    }
  }

  return (
    <>
      {/* 背景层：整屏铺开，必须在 animate-rise 容器外，否则 fixed 会跟着容器定位 */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${backgroundUrl('待办.jpg')})`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-gradient-to-b from-cream/70 via-cream/62 to-cream/78"
        style={{ right: 'var(--lock-gutter, 0px)' }}
      />

      <header className="animate-rise flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink-soft">{todayLabel}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">待办</h1>
          <p className="mt-1 text-sm text-ink-soft">把大事拆成能动手的小步，一张一张贴上去。</p>
        </div>
        <button
          type="button"
          onClick={() => setEditor({ open: true, task: null })}
          className="rounded-full bg-sun px-5 py-2.5 text-sm font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03]"
        >
          ＋ 新建待办
        </button>
      </header>

      {error && (
        <p className="animate-rise mt-4 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">{error}</p>
      )}

      <div className="animate-rise mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        {/* 左：任务看板 */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Lane title="待办" hint="还没开始" count={todo.length}>
            {loading ? (
              <p className="px-1 text-xs text-ink-soft">正在读取…</p>
            ) : todo.length === 0 ? (
              <p className="rounded-[10px] bg-white/55 px-3 py-7 text-center text-[11px] leading-relaxed text-ink-soft">
                还没有待办。点右上角「新建待办」，先贴一张便利贴上去。
              </p>
            ) : (
              todo.map((task) => (
                <TaskNote
                  key={task.id}
                  task={task}
                  goalTitle={goalTitle(task.goal_id)}
                  busy={busyId === task.id}
                  onOpen={() => setDetailId(task.id)}
                  onComplete={() => handleComplete(task)}
                />
              ))
            )}
          </Lane>

          <Lane title="进行中" hint="正在啃" count={doing.length}>
            {doing.length === 0 ? (
              <p className="rounded-[10px] bg-white/55 px-3 py-7 text-center text-[11px] leading-relaxed text-ink-soft">
                还没有进行中的事。点开一张便利贴，把状态改成「进行中」。
              </p>
            ) : (
              doing.map((task) => (
                <TaskNote
                  key={task.id}
                  task={task}
                  goalTitle={goalTitle(task.goal_id)}
                  busy={busyId === task.id}
                  onOpen={() => setDetailId(task.id)}
                  onComplete={() => handleComplete(task)}
                />
              ))
            )}
          </Lane>

          <Lane title="已完成" hint="翻过去的一页" count={done.length}>
            {loading ? (
              <p className="px-1 text-xs text-ink-soft">正在读取…</p>
            ) : done.length === 0 ? (
              <p className="rounded-[10px] bg-white/55 px-3 py-7 text-center text-[11px] leading-relaxed text-ink-soft">
                还没有完成的事。做完一件，它会挪到这一栏。
              </p>
            ) : (
              done.map((task) => (
                <TaskNote
                  key={task.id}
                  task={task}
                  goalTitle={goalTitle(task.goal_id)}
                  busy={busyId === task.id}
                  onOpen={() => setDetailId(task.id)}
                />
              ))
            )}
          </Lane>
        </div>

        {/* 右：概览与快捷入口 */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className="rounded-[20px] bg-[#fffdf7]/88 p-4 shadow-[0_20px_44px_-34px_rgba(122,106,96,0.6)] ring-1 ring-white/70 backdrop-blur-[3px]">
            <p className="text-[11px] tracking-[0.2em] text-ink-soft">今日概览</p>
            <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl bg-white/70 py-2">
                <dt className="text-[11px] text-ink-soft">今日待办</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{todayDue}</dd>
              </div>
              <div className="rounded-xl bg-white/70 py-2">
                <dt className="text-[11px] text-ink-soft">进行中</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{doing.length}</dd>
              </div>
              <div className="rounded-xl bg-white/70 py-2">
                <dt className="text-[11px] text-ink-soft">今日完成</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{doneToday}</dd>
              </div>
            </dl>
            <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
              全部待办 <span className="tabular-nums text-ink">{todo.length + doing.length}</span> 件，
              其中重事件 <span className="tabular-nums text-ink">{heavyPending}</span> 件，完成即开盒。
            </p>
          </section>

          <section className="rounded-[20px] bg-[#fffdf7]/88 p-4 shadow-[0_20px_44px_-34px_rgba(122,106,96,0.6)] ring-1 ring-white/70 backdrop-blur-[3px]">
            <p className="text-[11px] tracking-[0.2em] text-ink-soft">快速跳转</p>
            <div className="mt-2 space-y-1.5">
              <Link
                to="/todo"
                className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 text-sm transition hover:bg-white"
              >
                <span>打开打卡日历</span>
                <span className="text-ink-soft">→</span>
              </Link>
              <Link
                to="/gacha"
                className="flex items-center justify-between rounded-xl bg-white/70 px-3 py-2 text-sm transition hover:bg-white"
              >
                <span>去开盲盒</span>
                <span className="text-ink-soft">→</span>
              </Link>
            </div>
          </section>

          <section className="rounded-[20px] border border-dashed border-[#e7d7c2] px-4 py-3 text-[11px] leading-relaxed text-ink-soft">
            {energyLine}。
            <br />
            点卡片看详情、勾子任务；重事件要等子任务全勾完才能完成。待办存在数据库里，换设备登录同一个账号也能看到。
          </section>
        </aside>
      </div>

      <TaskDrawer
        open={editor.open}
        initial={editor.task}
        busy={busyId === 'new' || (editor.task ? busyId === editor.task.id : false)}
        onClose={() => setEditor({ open: false, task: null })}
        onSubmit={(payload) =>
          editor.task ? handleUpdate(editor.task, payload) : handleCreate(payload)
        }
      />

      {detailTask && (
        <TaskDetail
          task={detailTask}
          goalTitle={goalTitle(detailTask.goal_id)}
          busy={busyId === detailTask.id}
          onClose={() => setDetailId(null)}
          onEdit={() => {
            setEditor({ open: true, task: detailTask })
            setDetailId(null)
          }}
          onDelete={() => {
            setDetailId(null)
            setConfirm({ kind: 'delete', task: detailTask })
          }}
          onComplete={() => handleComplete(detailTask)}
          onStatus={(status) => handleStatus(detailTask, status)}
          onToggleSubtask={(item) => handleToggleSubtask(detailTask, item)}
          onAssign={(day) => handleAssign(detailTask, day)}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        tone={confirm?.kind === 'delete' ? 'berry' : 'sun'}
        title={confirm?.kind === 'delete' ? '要撕掉这张便利贴吗？' : '大项目搞定啦！'}
        body={
          confirm?.kind === 'delete'
            ? `「${confirm?.task?.name || ''}」删除后找不回来。`
            : '准备开启你的专属盲盒！'
        }
        confirmLabel={confirm?.kind === 'delete' ? '删除' : '开盲盒'}
        cancelLabel={confirm?.kind === 'delete' ? '算了' : '再等等'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (!confirm) return
          if (confirm.kind === 'delete') handleDelete(confirm.task)
          else finish(confirm.task)
        }}
      />

      <GachaModal
        open={gacha.open}
        result={gacha.result}
        onClose={() => setGacha({ open: false, result: null })}
      />

      <Toast text={flash} />
    </>
  )
}
