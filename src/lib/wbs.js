// 本地拆解引擎：按关键词挑一套「三阶段 → 动作 → 验收」的模板。
// 不联网、不花钱、瞬间出结果；以后接了大模型，这里可以直接当兜底。
const TEMPLATES = [
  {
    keys: ['论文', '报告', '文章', '写作', '稿', '文档', '总结', '文案', '小说'],
    phases: [
      {
        title: '定题与素材',
        tasks: ['把题目缩成一句话，写清是给谁看的', '找 3 份可参考的资料，各记 2 条能用上的点'],
        check: '能用一句话说清「写什么、给谁看」',
      },
      {
        title: '写出初稿',
        tasks: ['先列骨架，每段只写一句中心句', '不回头改，一口气把初稿写完'],
        check: '全文能从头到尾读顺',
      },
      {
        title: '改到能交',
        tasks: ['通读一遍，先删掉三分之一', '对照要求逐条检查格式与字数'],
        check: '命名、格式、提交方式都对',
      },
    ],
  },
  {
    keys: ['代码', '程序', '开发', '网站', '网页', 'app', '小程序', '系统', '功能', '接口'],
    phases: [
      {
        title: '想清楚要做什么',
        tasks: ['写下用户是谁、要解决的第一个问题', '圈出最小可用版本只保留哪几个功能'],
        check: '一句话能说清这个版本做什么',
      },
      {
        title: '跑通最小版本',
        tasks: ['先搭出能打开的空壳', '只做一条主流程，让它从头走到尾'],
        check: '自己能完整演示一遍',
      },
      {
        title: '补细节并交付',
        tasks: ['修掉演示时卡住的 3 个问题', '整理使用说明与关键截图'],
        check: '换一台设备也能正常打开',
      },
    ],
  },
  {
    keys: ['设计', '海报', 'ppt', '作品', '画', '封面', '排版', '插画', '视频', '剪辑'],
    phases: [
      {
        title: '定方向',
        tasks: ['写下要传达的一句话和一个关键词', '找 5 张参考图，各标一个喜欢的点'],
        check: '能说清风格方向和主色',
      },
      {
        title: '出第一版',
        tasks: ['先做草图或灰度稿，只定布局', '上色做完整一版，先不抠细节'],
        check: '缩小看也认得出主题',
      },
      {
        title: '打磨交付',
        tasks: ['检查字号、对齐和留白', '导出需要的尺寸与格式'],
        check: '手机和大屏上都不糊',
      },
    ],
  },
  {
    keys: ['考试', '复习', '证书', '学习', '背单词', '雅思', '考研', '课程', '刷题'],
    phases: [
      {
        title: '摸清范围',
        tasks: ['列出章节或考点清单', '标出最没底的三块'],
        check: '知道要先啃哪几章',
      },
      {
        title: '过一遍基础',
        tasks: ['每天固定一段只学最没底的那块', '每章做 5 道题，错题单独记'],
        check: '错题本能复述错因',
      },
      {
        title: '模拟与收口',
        tasks: ['完整做一套限时模拟', '只看错题，补最后两个漏洞'],
        check: '模拟分数达到自己的目标线',
      },
    ],
  },
  {
    keys: ['健身', '跑步', '减肥', '运动', '训练', '瑜伽', '游泳', '体重'],
    phases: [
      {
        title: '定计划',
        tasks: ['写下每周练几次、每次多久', '拍一张起始状态照或记下围度'],
        check: '计划能塞进真实作息',
      },
      {
        title: '稳定执行',
        tasks: ['先保证每周不断档，再谈强度', '每次练完记一行感受'],
        check: '连续两周没断',
      },
      {
        title: '复盘调整',
        tasks: ['对比起始记录看变化', '调整下一阶段的强度'],
        check: '有一张前后对比',
      },
    ],
  },
  {
    keys: ['求职', '简历', '面试', '实习', '找工作', 'offer', '作品集'],
    phases: [
      {
        title: '准备材料',
        tasks: ['把经历写成 3 条能量化的话', '按目标岗位改一版简历'],
        check: '一页纸就能看完',
      },
      {
        title: '投递与沟通',
        tasks: ['列出 10 个目标岗位', '每投一个记下时间与渠道'],
        check: '至少拿到 3 次沟通机会',
      },
      {
        title: '面试与收尾',
        tasks: ['准备 5 个大概率会被问的问题', '每次面试后记 2 条改进'],
        check: '能讲清「为什么是我」',
      },
    ],
  },
  {
    keys: ['装修', '搬家', '旅行', '旅行', '婚礼', '整理', '房间', '收纳', '打扫'],
    phases: [
      {
        title: '定范围与预算',
        tasks: ['列出必须完成的三件事', '定一个总预算和截止日'],
        check: '数字写下来不会超支',
      },
      {
        title: '分头推进',
        tasks: ['把事拆成「今天能做完」的小块', '每完成一块就划掉'],
        check: '大半事项已经落地',
      },
      {
        title: '收尾验收',
        tasks: ['逐项检查细节与安全', '拍照留存最终状态'],
        check: '请人来看也不心虚',
      },
    ],
  },
]

const FALLBACK = {
  phases: [
    {
      title: '想清楚',
      tasks: ['用一句话写下「做到什么程度算完成」', '列出已经有的条件和还缺的东西'],
      check: '目标、范围和截止时间都能说清',
    },
    {
      title: '做出第一版',
      tasks: ['挑今天就能动手的最小一步，先做掉', '粗糙地做完第一版，不追求漂亮'],
      check: '有个能拿给人看的东西',
    },
    {
      title: '改好并交付',
      tasks: ['找一个人看，记下 3 条意见', '按意见改完，整理成最终版'],
      check: '对照目标逐条确认，并写好成果说明',
    },
  ],
}

function pickTemplate(text) {
  const lower = text.toLowerCase()
  const hit = TEMPLATES.find((template) => template.keys.some((key) => lower.includes(key)))
  return hit || FALLBACK
}

function clip(text, max = 60) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

// 返回按顺序排列的 [{ depth, name }]：0 阶段 / 1 任务 / 2 子任务（最小一步）
export function suggestWbs(name, prompt = '') {
  const template = pickTemplate(`${name} ${prompt}`)
  const ctx = prompt.trim()
  const shortCtx = ctx.length > 16 ? `${ctx.slice(0, 16)}…` : ctx

  const steps = []

  template.phases.forEach((phase, index) => {
    const tasks = [...phase.tasks]
    if (index === 0 && shortCtx) {
      tasks.unshift(`围绕「${shortCtx}」先写清楚要交付什么`)
    }

    steps.push({ depth: 0, name: clip(`阶段${'一二三'[index]} · ${phase.title}`) })

    tasks.forEach((task) => {
      const shortTask = task.length > 18 ? `${task.slice(0, 18)}…` : task
      steps.push({ depth: 1, name: clip(task) })
      steps.push({ depth: 2, name: clip(`拆出「${shortTask}」最小的一步，先做掉`) })
      steps.push({ depth: 2, name: clip(`完成「${shortTask}」并自己检查一遍`) })
    })
  })

  return steps
}

// 有没有「一个子任务都没有」的第二层任务（这种结构不能提交/结算）
export function hasChildlessTask(list) {
  let task = null
  let leafCount = 0

  const check = () => task !== null && leafCount === 0

  for (const item of list) {
    const depth = item.depth || 0
    if (depth === 0) {
      if (check()) return true
      task = null
      leafCount = 0
    } else if (depth === 1) {
      if (check()) return true
      task = item
      leafCount = 0
    } else if (depth === 2 && task) {
      leafCount += 1
    }
  }

  return check()
}

// ---------------- 阶段 → 可勾任务 分组与进度（模板/空白项目用，老三层项目也可复用分组计算当前阶段） ----------------

// 模板项目或空项目使用 phase 两层模式；存量无 phase 的三层项目维持原展示
export function isPhaseModeProject(project, steps = []) {
  if (project?.template_key) return true
  if (steps.length === 0) return true
  return steps.some((step) => Boolean(step.phase || step.milestone))
}

// 按顺序把扁平 project_steps 整理为 [{ id, key, name, milestone, phaseRow, tasks:[depth=2 任务行] }]
export function phaseGroupsOf(steps = []) {
  const groups = []
  let currentGroup = null

  steps.forEach((step) => {
    const depth = step.depth || 0
    if (depth === 0) {
      const group = {
        id: step.id,
        key: step.phase || step.name,
        name: step.name,
        milestone: step.milestone || '',
        phaseRow: step,
        tasks: [],
      }
      groups.push(group)
      currentGroup = group
      return
    }
    if (depth !== 2) return

    let group = currentGroup
    if (step.phase) {
      group = groups.find((item) => item.key === step.phase) || null
      if (!group) {
        group = {
          id: `phase-${step.phase}`,
          key: step.phase,
          name: step.phase,
          milestone: '',
          phaseRow: null,
          tasks: [],
        }
        groups.push(group)
      }
    } else if (!group) {
      group = {
        id: 'phase-ungrouped',
        key: '未分阶段',
        name: '未分阶段',
        milestone: '',
        phaseRow: null,
        tasks: [],
      }
      groups.push(group)
      currentGroup = group
    }
    group.tasks.push(step)
  })

  return groups
}

export function currentPhaseNameOf(steps = [], fallback = '') {
  const groups = phaseGroupsOf(steps)
  const active = groups.find(
    (group) => group.tasks.length > 0 && group.tasks.some((task) => !task.done),
  )
  if (active) return active.name
  const nonEmpty = groups.filter((group) => group.tasks.length > 0)
  if (nonEmpty.length > 0) return nonEmpty[nonEmpty.length - 1].name
  if (groups.length > 0) return groups[0].name
  return fallback || ''
}

export function projectProgressOf(project, steps = []) {
  const phaseMode = isPhaseModeProject(project, steps)
  const leaves = steps.filter((step) => (step.depth || 0) === 2)
  const total = leaves.length
  const doneCount = leaves.filter((step) => step.done).length
  const percent = total ? Math.round((doneCount / total) * 100) : 0
  const allDone =
    total > 0 && doneCount === total && (phaseMode || !hasChildlessTask(steps))
  return {
    phaseMode,
    total,
    doneCount,
    percent,
    allDone,
    currentPhase: currentPhaseNameOf(steps, project?.current_phase || ''),
  }
}
