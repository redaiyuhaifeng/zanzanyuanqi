import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import RoutineModal from '../components/RoutineModal'
import RoutineRow from '../components/RoutineRow'
import ProjectModal from '../components/ProjectModal'
import ProjectCard from '../components/ProjectCard'
import ProjectDetail from '../components/ProjectDetail'
import SettlementModal from '../components/SettlementModal'
import ConfirmDialog from '../components/ConfirmDialog'
import Toast from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import {
  addProjectStep,
  addProjectSteps,
  completeProjectStep,
  completeRoutine,
  createProject,
  createRoutine,
  deleteProject,
  deleteProjectStep,
  deleteRoutine,
  getDeliverableSignedUrl,
  getProject,
  listProjectDeliverables,
  listProjectRewardRecords,
  listProjectSteps,
  listProjects,
  listRoutineLogs,
  listRoutines,
  settleProject,
  syncProjectCurrentPhase,
  syncProjectParents,
  updateProjectStepOrder,
  updateRoutine,
} from '../lib/api'
import {
  PROJECT_LIMIT,
  projectRewardOf,
  ROUTINE_ENERGY,
  ROUTINE_ENERGY_LIMIT,
  ROUTINE_LIMIT,
} from '../lib/constants'
import { INNER_BACKGROUND_URL } from '../lib/assets'
import { toKey } from '../lib/checkin'
import { isPhaseModeProject, phaseGroupsOf, projectProgressOf } from '../lib/wbs'
import { CACHE_KEYS, hasCache, peekCache, refreshCache, setCache } from '../lib/cache'

const todayLabel = new Date().toLocaleDateString('zh-CN', {
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

const VIEWS = [
  { key: 'today', label: '今日待办', icon: '☀️' },
  { key: 'routines', label: '日常事务', icon: '🌱' },
  { key: 'projects', label: '我的项目', icon: '📦' },
]

function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

function ageReached(project) {
  if (!project?.created_at) return true
  return Date.now() - new Date(project.created_at).getTime() >= 60 * 60 * 1000
}

export default function Goals() {
  const { user, profile, refreshProfile, patchProfile } = useAuth()

  const [routines, setRoutines] = useState(() => peekCache(CACHE_KEYS.routines) ?? [])
  const [logs, setLogs] = useState(() => peekCache(CACHE_KEYS.routineLogs) ?? [])
  const [projects, setProjects] = useState(() => peekCache(CACHE_KEYS.projects) ?? [])
  const [steps, setSteps] = useState(() => peekCache(CACHE_KEYS.projectSteps) ?? [])

  const logsRef = useRef(logs)
  const stepsRef = useRef(steps)
  // 乐观更新后的后台写库队列：同一类操作按顺序落库，避免快速连点互相覆盖
  const queueRef = useRef(Promise.resolve())
  const localMutationRef = useRef(0)

  const applyLogs = useCallback((updater) => {
    const current = logsRef.current
    const next = typeof updater === 'function' ? updater(current) : updater
    localMutationRef.current += 1
    logsRef.current = next
    setLogs(next)
    setCache(CACHE_KEYS.routineLogs, next)
  }, [])

  const applySteps = useCallback((updater) => {
    const current = stepsRef.current
    const next = typeof updater === 'function' ? updater(current) : updater
    localMutationRef.current += 1
    stepsRef.current = next
    setSteps(next)
    setCache(CACHE_KEYS.projectSteps, next)
  }, [])

  const enqueue = useCallback((task) => {
    const run = queueRef.current.then(task, task)
    queueRef.current = run.then(
      () => {},
      () => {},
    )
    return run
  }, [])

  // 与 syncProjectParents 相同的父级联动规则，先在本地算出父子勾选状态
  function markStepDoneLocally(list, projectId, stepId) {
    const next = list.map((item) => (item.id === stepId ? { ...item, done: true } : item))
    const projectSteps = next.filter((item) => item.project_id === projectId)
    const patches = new Map()

    let i = 0
    while (i < projectSteps.length) {
      if ((projectSteps[i].depth || 0) !== 0) {
        i += 1
        continue
      }
      const phase = projectSteps[i]
      const tasks = []
      let j = i + 1
      while (j < projectSteps.length && (projectSteps[j].depth || 0) !== 0) {
        if ((projectSteps[j].depth || 0) === 1) {
          const task = projectSteps[j]
          const leaves = []
          let k = j + 1
          while (k < projectSteps.length && (projectSteps[k].depth || 0) > 1) {
            leaves.push(projectSteps[k])
            k += 1
          }
          tasks.push({ task, leaves })
          j = k
        } else {
          j += 1
        }
      }
      tasks.forEach(({ task, leaves }) => {
        const done = leaves.length > 0 && leaves.every((leaf) => leaf.done)
        if (Boolean(task.done) !== done) patches.set(task.id, done)
      })
      const phaseDone =
        tasks.length > 0 &&
        tasks.every(({ leaves }) => leaves.length > 0 && leaves.every((leaf) => leaf.done))
      if (Boolean(phase.done) !== phaseDone) patches.set(phase.id, phaseDone)
      i = j
    }

    if (patches.size === 0) return next
    return next.map((item) => (patches.has(item.id) ? { ...item, done: patches.get(item.id) } : item))
  }

  const [loading, setLoading] = useState(
    () =>
      !hasCache(CACHE_KEYS.routines) ||
      !hasCache(CACHE_KEYS.routineLogs) ||
      !hasCache(CACHE_KEYS.projects) ||
      !hasCache(CACHE_KEYS.projectSteps),
  )
  const hydratedRef = useRef(
    hasCache(CACHE_KEYS.routines) &&
      hasCache(CACHE_KEYS.routineLogs) &&
      hasCache(CACHE_KEYS.projects) &&
      hasCache(CACHE_KEYS.projectSteps),
  )
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [busyId, setBusyId] = useState(null)

  const [view, setView] = useState('today')
  const [showDone, setShowDone] = useState(false)

  const [routineEditor, setRoutineEditor] = useState({ open: false, routine: null })
  const [projectEditor, setProjectEditor] = useState(false)
  const [detail, setDetail] = useState(null)
  const [settle, setSettle] = useState({ open: false, project: null })
  const [confirm, setConfirm] = useState(null)
  const [deliverables, setDeliverables] = useState([])
  const [rewardMap, setRewardMap] = useState({})

  const refresh = useCallback(async () => {
    const mutationToken = localMutationRef.current
    const [nextRoutines, nextLogs, nextProjects, nextSteps, rewardRecords] = await Promise.all([
      refreshCache(CACHE_KEYS.routines, listRoutines),
      refreshCache(CACHE_KEYS.routineLogs, listRoutineLogs),
      refreshCache(CACHE_KEYS.projects, listProjects),
      refreshCache(CACHE_KEYS.projectSteps, listProjectSteps),
      listProjectRewardRecords().catch(() => []),
    ])

    setRoutines(nextRoutines)
    setProjects(nextProjects)
    const nextRewards = {}
    rewardRecords.forEach((row) => {
      if (row.ref_id) nextRewards[row.ref_id] = row.delta
    })
    setRewardMap(nextRewards)
    // 刷新期间本地刚勾过日常 / 子任务，忽略旧结果，避免盖回乐观状态
    if (localMutationRef.current === mutationToken) {
      logsRef.current = nextLogs
      setLogs(nextLogs)
      stepsRef.current = nextSteps
      setSteps(nextSteps)
    }
  }, [])

  useEffect(() => {
    refresh()
      .catch((err) => {
        if (!hydratedRef.current) setError(err.message)
      })
      .finally(() => setLoading(false))
  }, [refresh])

  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 2800)
    return () => clearTimeout(timer)
  }, [flash])

  // 后台刷新带回 current_phase 等最新字段时，同步到正打开的项目详情
  const detailId = detail?.id || ''
  useEffect(() => {
    if (!detailId) return
    setDetail((prev) => {
      if (!prev || prev.id !== detailId) return prev
      const fresh = projects.find((item) => item.id === detailId)
      return fresh ? { ...prev, ...fresh } : prev
    })
  }, [projects, detailId])

  const todayKey = toKey(new Date())

  const logOf = useCallback(
    (routineId) => logs.find((log) => log.routine_id === routineId && log.day === todayKey),
    [logs, todayKey],
  )
  const everDone = useCallback(
    (routineId) => logs.some((log) => log.routine_id === routineId),
    [logs],
  )

  const awardedToday = useMemo(
    () => logs.filter((log) => log.day === todayKey && log.energy_awarded > 0).length,
    [logs, todayKey],
  )

  const routinesTodo = routines.filter((routine) =>
    routine.is_habit ? !logOf(routine.id) : !everDone(routine.id),
  )
  const routinesActive = routines.filter((routine) => routine.is_habit || !everDone(routine.id))
  const routinesArchived = routines.filter((routine) => !routine.is_habit && everDone(routine.id))

  const activeProjects = projects.filter((project) => project.status === 'active')
  const doneProjects = projects.filter((project) => project.status === 'done')

  const doneRoutinesToday = routines.filter((routine) => Boolean(logOf(routine.id))).length
  const doneProjectsToday = doneProjects.filter(
    (project) => project.completed_at && new Date(project.completed_at) >= startOfToday(),
  ).length
  const todayDone = doneRoutinesToday + doneProjectsToday

  const stepsOf = (projectId) => steps.filter((step) => step.project_id === projectId)

  async function handleCreateRoutine(payload) {
    if (!user) {
      setFlash('登录状态失效了，刷新一下再试')
      return
    }
    if (routinesActive.length >= ROUTINE_LIMIT) {
      setFlash(`最多同时养 ${ROUTINE_LIMIT} 个日常，先删一个再加`)
      return
    }

    setBusyId('routine-new')
    try {
      await createRoutine(user.id, payload)
      setRoutineEditor({ open: false, routine: null })
      await refresh()
      setFlash(payload.isHabit ? '加好了，明天它还会在这儿等你' : '加好了')
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function handleUpdateRoutine(routine, payload) {
    setBusyId(routine.id)
    try {
      await updateRoutine(routine.id, payload)
      setRoutineEditor({ open: false, routine: null })
      await refresh()
      setFlash('改好了')
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function handleDeleteRoutine(routine) {
    setConfirm(null)
    try {
      await deleteRoutine(routine.id)
      await refresh()
      setFlash('删掉了')
    } catch (err) {
      setFlash(err.message)
    }
  }

  function handleCompleteRoutine(routine) {
    if (!user) {
      setFlash('登录状态失效了，刷新一下再试')
      return
    }
    const currentLogs = logsRef.current
    if (currentLogs.some((log) => log.routine_id === routine.id && log.day === todayKey)) return

    const awardedTodayNow = currentLogs.filter(
      (log) => log.day === todayKey && log.energy_awarded > 0,
    ).length
    const optimisticGained =
      awardedTodayNow < ROUTINE_ENERGY_LIMIT ? ROUTINE_ENERGY : 0
    const optimisticLog = {
      routine_id: routine.id,
      day: todayKey,
      energy_awarded: optimisticGained,
      done_at: new Date().toISOString(),
    }

    applyLogs((prev) => [...prev, optimisticLog])
    if (optimisticGained > 0) {
      patchProfile((prev) => ({ energy: (prev?.energy ?? 0) + optimisticGained }))
    }
    setFlash(optimisticGained > 0 ? '元气 +1' : '今日元气已满，但习惯还在发光哦～')

    enqueue(async () => {
      try {
        const { energyGained, capped, repeated } = await completeRoutine(
          user.id,
          routine,
          todayKey,
        )
        if (repeated) {
          if (optimisticGained > 0) {
            patchProfile((prev) => ({
              energy: Math.max(0, (prev?.energy ?? 0) - optimisticGained),
            }))
          }
          applyLogs((prev) =>
            prev.filter((log) => !(log.routine_id === routine.id && log.day === todayKey)),
          )
          refresh().catch(() => {})
          return
        }
        if (energyGained !== optimisticGained) {
          const delta = energyGained - optimisticGained
          if (delta !== 0) {
            patchProfile((prev) => ({ energy: Math.max(0, (prev?.energy ?? 0) + delta) }))
          }
          applyLogs((prev) =>
            prev.map((log) =>
              log.routine_id === routine.id && log.day === todayKey
                ? { ...log, energy_awarded: energyGained }
                : log,
            ),
          )
          setFlash(
            energyGained > 0 ? '元气 +1' : capped ? '今日元气已满，但习惯还在发光哦～' : '完成啦',
          )
        }
      } catch (err) {
        applyLogs((prev) =>
          prev.filter((log) => !(log.routine_id === routine.id && log.day === todayKey)),
        )
        if (optimisticGained > 0) {
          patchProfile((prev) => ({
            energy: Math.max(0, (prev?.energy ?? 0) - optimisticGained),
          }))
        }
        setFlash(err.message)
      }
    })
  }

  async function handleCreateProject(payload) {
    if (!user) {
      setFlash('登录状态失效了，刷新一下再试')
      return
    }
    if (activeProjects.length >= PROJECT_LIMIT) {
      setFlash(`最多同时进行 ${PROJECT_LIMIT} 个项目`)
      return
    }

    setBusyId('project-new')
    try {
      const created = await createProject(user.id, payload)
      if (payload.steps?.length) {
        await addProjectSteps(user.id, created.id, payload.steps)
      }
      if (created.current_phase === undefined || created.current_phase === null) {
        await syncProjectCurrentPhase(created.id).catch(() => {})
      }

      // 模板勾选的配套日常：按剩余名额建习惯日常，超额或失败跳过不影响已建好的项目
      const wantedRoutines = Array.isArray(payload.routines) ? payload.routines : []
      let addedRoutines = 0
      if (wantedRoutines.length > 0) {
        const slotsLeft = Math.max(0, ROUTINE_LIMIT - routinesActive.length)
        const toCreate = wantedRoutines.slice(0, slotsLeft)
        for (const routineName of toCreate) {
          try {
            await createRoutine(user.id, { name: routineName, isHabit: true })
            addedRoutines += 1
          } catch {
            // 单条失败跳过，继续建后面的
          }
        }
      }

      setProjectEditor(false)
      await refresh()
      const freshDetail = await getProject(created.id).catch(() => created)
      setDetail(freshDetail || created)
      setDeliverables([])

      const skippedRoutines = wantedRoutines.length - addedRoutines
      if (wantedRoutines.length === 0) {
        setFlash('契约立好了，从第一步开始吧')
      } else if (skippedRoutines > 0) {
        setFlash(
          `项目建好了！配套日常已加 ${addedRoutines} 个，${skippedRoutines} 个因名额已满（最多 ${ROUTINE_LIMIT} 个）未加，可在日常里手动补`,
        )
      } else {
        setFlash(`契约立好了，${addedRoutines} 个配套习惯日常也加好了`)
      }
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function openProject(project) {
    setDetail(project)
    setDeliverables([])
    try {
      const [full, items] = await Promise.all([
        getProject(project.id),
        listProjectDeliverables(project.id).catch(() => []),
      ])
      if (full) setDetail((prev) => (prev && prev.id === full.id ? { ...prev, ...full } : prev))
      setDeliverables(items)
    } catch (err) {
      setFlash(err.message)
    }
  }

  // 按位置插入：任务插在阶段末尾，子任务插在任务末尾，再整组重排 sort_order
  async function insertStep(project, anchorId, name, depth) {
    if (!user || !project) return

    setBusyId(project.id)
    try {
      const ordered = stepsOf(project.id)
      const anchorIndex = ordered.findIndex((item) => item.id === anchorId)
      const anchorDepth = depth === 1 ? 0 : 1

      let insertAt = ordered.length
      if (anchorIndex >= 0) {
        let cursor = anchorIndex + 1
        while (cursor < ordered.length && (ordered[cursor].depth || 0) > anchorDepth) cursor += 1
        insertAt = cursor
      }

      const created = await addProjectStep(user.id, project.id, name, 9999, depth)
      const ids = ordered.map((item) => item.id)
      ids.splice(insertAt, 0, created.id)

      await updateProjectStepOrder(ids)
      await syncProjectParents(project.id)
      await refresh()
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  // 阶段两层模式：在末尾新增一个阶段（depth=0，phase 存阶段标识）
  async function handleAddPhase(name) {
    if (!user || !detail) return
    setBusyId(detail.id)
    try {
      await addProjectStep(user.id, detail.id, name, 9999, 0, { phase: name })
      await syncProjectCurrentPhase(detail.id).catch(() => {})
      await refresh()
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  // 阶段两层模式：往指定阶段末尾插入一条可勾任务（depth=2）
  async function handleAddPhaseTask(group, name) {
    if (!user || !detail || !group) return
    setBusyId(detail.id)
    try {
      const ordered = stepsOf(detail.id)
      let insertAt = ordered.length
      if (group.tasks?.length) {
        const lastId = group.tasks[group.tasks.length - 1].id
        const lastIndex = ordered.findIndex((item) => item.id === lastId)
        if (lastIndex >= 0) insertAt = lastIndex + 1
      } else if (group.phaseRow) {
        const phaseIndex = ordered.findIndex((item) => item.id === group.phaseRow.id)
        if (phaseIndex >= 0) insertAt = phaseIndex + 1
      }

      const created = await addProjectStep(user.id, detail.id, name, 9999, 2, { phase: group.key })
      const ids = ordered.map((item) => item.id)
      ids.splice(insertAt, 0, created.id)
      await updateProjectStepOrder(ids)
      await syncProjectCurrentPhase(detail.id).catch(() => {})
      await refresh()
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  async function handleDeleteStep(step) {
    setBusyId(step.id)
    try {
      const ordered = stepsOf(step.project_id)
      const index = ordered.findIndex((item) => item.id === step.id)

      if ((step.depth || 0) === 0 && isPhaseModeProject(detail || {}, ordered)) {
        // 阶段两层模式：删掉阶段行以及挂在该阶段下的任务
        const group = phaseGroupsOf(ordered).find((item) => item.id === step.id)
        const idsToRemove = new Set([step.id, ...(group?.tasks || []).map((task) => task.id)])
        for (const item of ordered) {
          if (idsToRemove.has(item.id)) await deleteProjectStep(item.id)
        }
      } else if (index >= 0) {
        // 老三层：删任务时把它的子任务一起删，删阶段时删整组
        const depth = step.depth || 0
        let end = index + 1
        while (end < ordered.length && (ordered[end].depth || 0) > depth) end += 1

        for (const item of ordered.slice(index, end)) {
          await deleteProjectStep(item.id)
        }
      } else {
        await deleteProjectStep(step.id)
      }

      await syncProjectParents(step.project_id)
      await syncProjectCurrentPhase(step.project_id).catch(() => {})
      await refresh()
    } catch (err) {
      setFlash(err.message)
    } finally {
      setBusyId(null)
    }
  }

  function handleToggleStep(project, step) {
    if (!user || !step) return
    const currentStep = stepsRef.current.find((item) => item.id === step.id)
    if (!currentStep || currentStep.done) return

    const afterAll = markStepDoneLocally(stepsRef.current, project.id, step.id)
    applySteps(afterAll)

    const afterProject = afterAll.filter((item) => item.project_id === project.id)
    if (projectProgressOf(project, afterProject).allDone) {
      setFlash(
        `任务都勾完啦！${ageReached(project) ? '去详情提交交付物结算吧' : '满 1 小时后就能提交交付物结算'}`,
      )
    }

    enqueue(async () => {
      try {
        await completeProjectStep(user.id, step)
        refresh().catch(() => {})
      } catch (err) {
        setFlash(err.message)
        refresh().catch(() => {})
      }
    })
  }

  async function handleSettle({ note, file, uploadedFile }) {
    const project = settle.project
    if (!user || !project) return { ok: false, message: '登录状态失效了，刷新一下再试' }

    setBusyId(project.id)
    try {
      const result = await settleProject(user.id, project, { note, file, uploadedFile })
      const [freshDeliverables] = await Promise.all([
        listProjectDeliverables(project.id).catch(() => []),
        refresh(),
        refreshProfile(),
      ])
      setDeliverables(freshDeliverables)
      setRewardMap((prev) => ({ ...prev, [project.id]: result?.reward ?? projectRewardOf(project.duration) }))
      setSettle({ open: false, project: null })
      setFlash(`结算完成！+${result?.reward ?? projectRewardOf(project.duration)} 元气已到账`)
      const full = await getProject(project.id).catch(() => null)
      setDetail(
        full || {
          ...project,
          status: 'done',
          reward_claimed: true,
          completed_at: result?.completed_at || new Date().toISOString(),
        },
      )
      return { ok: true, result }
    } catch (err) {
      return { ok: false, message: err?.message || '结算暂时没成功，稍后再试一下吧' }
    } finally {
      setBusyId(null)
    }
  }

  async function handleOpenDeliverableFile(filePath) {
    const url = await getDeliverableSignedUrl(filePath)
    if (!url) throw new Error('文件链接获取失败，稍后再试')
    const win = window.open(url, '_blank', 'noopener,noreferrer')
    if (!win) {
      const link = document.createElement('a')
      link.href = url
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      document.body.appendChild(link)
      link.click()
      link.remove()
    }
  }

  async function handleDeleteProject(project) {
    setConfirm(null)
    try {
      await deleteProject(project.id)
      setDetail(null)
      await refresh()
      setFlash('项目删掉了')
    } catch (err) {
      setFlash(err.message)
    }
  }

  const counts = {
    today: routinesTodo.length + activeProjects.length,
    routines: routinesTodo.length,
    projects: activeProjects.length,
  }

  const renderRoutine = (routine, showEdit) => (
    <RoutineRow
      key={routine.id}
      routine={routine}
      done={Boolean(logOf(routine.id)) || (!routine.is_habit && everDone(routine.id))}
      busy={busyId === routine.id}
      showEdit={showEdit}
      onComplete={() => handleCompleteRoutine(routine)}
      onEdit={() => setRoutineEditor({ open: true, routine })}
    />
  )

  return (
    <>
      {/* 背景层：整屏铺开，必须在 animate-rise 容器外，否则 fixed 会跟着容器定位 */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-y-0 left-0 -z-10 bg-cover bg-center"
        style={{
          right: 'var(--lock-gutter, 0px)',
          backgroundImage: `url(${INNER_BACKGROUND_URL})`,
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
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">待办</h1>
        </div>
        <p className="text-sm text-ink-soft">
          元气{' '}
          <span className="text-lg font-semibold tabular-nums text-sun">{profile?.energy ?? 0}</span>
          <span className="mx-2 text-line">·</span>
          今日完成 <span className="tabular-nums text-ink">{todayDone}</span> 件
        </p>
      </header>

      {error && (
        <p className="animate-rise mt-4 rounded-xl bg-berry/10 px-4 py-2.5 text-sm text-berry">
          {error}
        </p>
      )}

      <div className="animate-rise mt-6 grid gap-5 lg:grid-cols-[210px_minmax(0,1fr)] lg:items-start">
        {/* 左：三个模块 */}
        <aside className="lg:sticky lg:top-24">
          <nav className="flex gap-1 overflow-x-auto rounded-[18px] bg-[#fffdf7]/85 p-2 ring-1 ring-white/60 backdrop-blur-[2px] lg:flex-col">
            {VIEWS.map((item) => {
              const active = view === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  data-preview-allow
                  onClick={() => setView(item.key)}
                  aria-pressed={active}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-base transition lg:justify-between ${
                    active
                      ? 'bg-sun-soft font-medium text-ink'
                      : 'text-ink-soft hover:bg-cream hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <span aria-hidden>{item.icon}</span>
                    {item.label}
                  </span>
                  <span className="text-sm tabular-nums text-ink-soft">{counts[item.key]}</span>
                </button>
              )
            })}
          </nav>

          <Link
            to="/todo"
            className="mt-2 hidden items-center justify-between rounded-xl bg-white/60 px-3 py-2.5 text-sm text-ink-soft transition hover:bg-white hover:text-ink lg:flex"
          >
            <span>🗓 打卡日历</span>
            <span>→</span>
          </Link>
        </aside>

        {/* 右：内容区 */}
        <div>
          {loading ? (
            <p className="px-1 text-sm text-ink-soft">正在读取…</p>
          ) : view === 'today' ? (
            <section className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">今天要做的事</h2>
                  <p className="mt-1 text-sm text-ink-soft">点左边的大圆圈就算完成，不用确认。</p>
                </div>
                <p className="rounded-full bg-white/70 px-3 py-1.5 text-sm text-ink-soft">
                  日常 <span className="tabular-nums text-ink">{routinesTodo.length}</span> · 项目{' '}
                  <span className="tabular-nums text-ink">{activeProjects.length}</span>
                </p>
              </div>

              <div>
                <p className="mb-2 text-base font-medium text-ink-soft">日常</p>
                {routinesTodo.length > 0 ? (
                  <div className="space-y-2.5">
                    {routinesTodo.map((routine) => renderRoutine(routine, false))}
                  </div>
                ) : (
                  <p className="rounded-[16px] bg-[#fffdf7]/80 px-4 py-5 text-sm leading-relaxed text-ink-soft">
                    今天的日常都勾完了，去喝口水吧。
                  </p>
                )}
              </div>

              <div>
                <p className="mb-2 text-base font-medium text-ink-soft">项目</p>
                {activeProjects.length > 0 ? (
                  <div className="space-y-2.5">
                    {activeProjects.map((project) => (
                      <ProjectCard
                        key={project.id}
                        project={project}
                        steps={stepsOf(project.id)}
                          rewardAmount={rewardMap[project.id] || 0}
                        onOpen={openProject}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="rounded-[16px] bg-[#fffdf7]/80 px-4 py-5 text-sm leading-relaxed text-ink-soft">
                    还没有进行中的项目，去「我的项目」建一个。
                  </p>
                )}
              </div>
            </section>
          ) : view === 'routines' ? (
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">日常事务</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    每天前 5 个完成的日常各 +1 元气，之后只记习惯、不再加元气。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRoutineEditor({ open: true, routine: null })}
                  disabled={routinesActive.length >= ROUTINE_LIMIT}
                  className="rounded-full bg-sun px-5 py-2.5 text-base font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03] disabled:opacity-45"
                >
                  ＋ 新建日常
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                <span className="rounded-full bg-white/70 px-3 py-1">
                  {routinesActive.length}/{ROUTINE_LIMIT} 个日常
                </span>
                <span className="rounded-full bg-white/70 px-3 py-1">
                  今天已拿元气 {awardedToday}/5
                </span>
              </div>

              {routinesActive.length > 0 ? (
                <div className="space-y-2.5">
                  {routinesActive.map((routine) => renderRoutine(routine, true))}
                </div>
              ) : (
                <p className="rounded-[16px] bg-[#fffdf7]/80 px-4 py-8 text-center text-sm leading-relaxed text-ink-soft">
                  还没有日常。先加一条明天也愿意做的事。
                </p>
              )}

              {routinesArchived.length > 0 && (
                <div className="pt-2">
                  <button
                    type="button"
                    data-preview-allow
                    onClick={() => setShowDone((open) => !open)}
                    aria-expanded={showDone}
                    className="flex w-full items-center justify-between rounded-[16px] bg-[#fffdf7]/80 px-4 py-2.5 text-sm text-ink-soft ring-1 ring-white/60 transition hover:text-ink"
                  >
                    <span>
                      已完成的一次性日常{' '}
                      <span className="tabular-nums">{routinesArchived.length}</span>
                    </span>
                    <span>
                      {showDone ? '收起' : '展开'}
                      <span
                        aria-hidden
                        className={`ml-1 inline-block transition-transform ${
                          showDone ? 'rotate-180' : ''
                        }`}
                      >
                        ⌄
                      </span>
                    </span>
                  </button>

                  {showDone && (
                    <div className="mt-2.5 space-y-2.5">
                      {routinesArchived.map((routine) => renderRoutine(routine, true))}
                    </div>
                  )}
                </div>
              )}
            </section>
          ) : (
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">我的项目</h2>
                  <p className="mt-1 text-sm text-ink-soft">
                    任务 100% 完成、创建满 1 小时后提交交付物结算，按体量得 15 / 25 / 50 元气（每日上限 50）。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProjectEditor(true)}
                  disabled={activeProjects.length >= PROJECT_LIMIT}
                  className="rounded-full bg-sun px-5 py-2.5 text-base font-medium text-white shadow-[0_10px_20px_-12px_rgba(245,158,66,0.9)] transition hover:brightness-[1.03] disabled:opacity-45"
                >
                  ＋ 新建项目
                </button>
              </div>

              <p className="w-fit rounded-full bg-white/70 px-3 py-1 text-sm text-ink-soft">
                进行中 {activeProjects.length}/{PROJECT_LIMIT} 个
              </p>

              {activeProjects.length > 0 ? (
                <div className="space-y-2.5">
                  {activeProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      steps={stepsOf(project.id)}
                          rewardAmount={rewardMap[project.id] || 0}
                      onOpen={openProject}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-[16px] bg-[#fffdf7]/80 px-4 py-8 text-center text-sm leading-relaxed text-ink-soft">
                  还没有进行中的项目。想清楚要交付什么，再来建。
                </p>
              )}

              {doneProjects.length > 0 && (
                <div className="pt-2">
                  <button
                    type="button"
                    data-preview-allow
                    onClick={() => setShowDone((open) => !open)}
                    aria-expanded={showDone}
                    className="flex w-full items-center justify-between rounded-[16px] bg-[#fffdf7]/80 px-4 py-2.5 text-sm text-ink-soft ring-1 ring-white/60 transition hover:text-ink"
                  >
                    <span>
                      已完成的项目 <span className="tabular-nums">{doneProjects.length}</span>
                    </span>
                    <span>
                      {showDone ? '收起' : '展开'}
                      <span
                        aria-hidden
                        className={`ml-1 inline-block transition-transform ${
                          showDone ? 'rotate-180' : ''
                        }`}
                      >
                        ⌄
                      </span>
                    </span>
                  </button>

                  {showDone && (
                    <div className="mt-2.5 space-y-2.5">
                      {doneProjects.map((project) => (
                        <ProjectCard
                          key={project.id}
                          project={project}
                          steps={stepsOf(project.id)}
                          rewardAmount={rewardMap[project.id] || 0}
                          onOpen={openProject}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      <RoutineModal
        open={routineEditor.open}
        initial={routineEditor.routine}
        remaining={ROUTINE_LIMIT - routinesActive.length}
        busy={busyId === 'routine-new' || busyId === routineEditor.routine?.id}
        onClose={() => setRoutineEditor({ open: false, routine: null })}
        onSubmit={(payload) =>
          routineEditor.routine
            ? handleUpdateRoutine(routineEditor.routine, payload)
            : handleCreateRoutine(payload)
        }
      />

      <ProjectModal
        open={projectEditor}
        busy={busyId === 'project-new'}
        activeCount={activeProjects.length}
        limit={PROJECT_LIMIT}
        routineRemaining={Math.max(0, ROUTINE_LIMIT - routinesActive.length)}
        onClose={() => setProjectEditor(false)}
        onSubmit={handleCreateProject}
      />

      <ProjectDetail
        open={Boolean(detail)}
        project={detail}
        steps={detail ? stepsOf(detail.id) : []}
        busy={Boolean(busyId)}
        deliverables={deliverables}
        rewardAmount={detail ? rewardMap[detail.id] || 0 : 0}
        onClose={() => setDetail(null)}
        onAddTask={(phaseId, name) => insertStep(detail, phaseId, name, 1)}
        onAddSubtask={(taskId, name) => insertStep(detail, taskId, name, 2)}
        onAddPhase={handleAddPhase}
        onAddPhaseTask={handleAddPhaseTask}
        onToggleStep={(step) => handleToggleStep(detail, step)}
        onDeleteStep={handleDeleteStep}
        onSettle={() => setSettle({ open: true, project: detail })}
        onDelete={() => setConfirm({ kind: 'project', project: detail })}
        onOpenFile={handleOpenDeliverableFile}
      />

      <SettlementModal
        open={settle.open}
        project={settle.project}
        onClose={() => setSettle({ open: false, project: null })}
        onSubmit={handleSettle}
      />

      <ConfirmDialog
        open={Boolean(confirm)}
        tone="berry"
        title={confirm?.kind === 'project' ? '要删掉这个项目吗？' : '要删掉这条日常吗？'}
        body={
          confirm?.kind === 'project'
            ? `「${confirm?.project?.name || ''}」的子任务和已完成记录会一起消失。`
            : `「${confirm?.routine?.name || ''}」的完成记录会一起消失。`
        }
        confirmLabel="删除"
        cancelLabel="算了"
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (!confirm) return
          if (confirm.kind === 'project') handleDeleteProject(confirm.project)
          else handleDeleteRoutine(confirm.routine)
        }}
      />

      <Toast text={flash} />
    </>
  )
}
