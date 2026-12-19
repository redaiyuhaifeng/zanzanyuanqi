// Supabase Edge Function：只做一件事 —— 读懂用户写的项目名 + prompt，拆成三层 WBS
// 部署名必须是 wbs-suggest；密钥放在 Secrets：DEEPSEEK_API_KEY
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// 提示词不规定固定的三阶段弧线，只要求按这件事本身的节点来分。
// 阶段名必须带领域信息，避免所有项目都长成「收集资料 → 出第一版 → 修改交付」。
const SYSTEM_PROMPT = `你是项目拆解助手。用户会给你一个项目名和一段描述，你要把它拆成三层 WBS：
第一层「阶段」，第二层「任务」，第三层「子任务」（最小可执行的一步）。

只输出 JSON，不要解释、不要 markdown、不要代码块，格式必须是：
{"ok":true,"phases":[{"title":"阶段名","tasks":[{"name":"任务名","subtasks":["子任务1","子任务2"]}]}]}

怎么分阶段：
1. 先判断这件事真正要交付什么，再按「这件事本身的专有节点」分 2~4 个阶段。不同领域必须给出明显不同的阶段名，例如：
   - 毕业设计：开题与文献、问卷与实验、数据分析、论文与答辩
   - 六级考试：摸底与计划、分项训练、真题冲刺
   以上只是示范，不要照抄，要按用户实际描述来拆。
2. 严禁使用放之四海皆准的套话阶段名，如「收集资料」「查资料」「出第一版」「做第一版」「修改完善」「交付」「收尾」「准备阶段」「执行阶段」等；除非用户的描述本身就在做这类通用工作。
3. 每个阶段 2~4 个任务，每个任务 2~4 个子任务。
4. 任务名、子任务名都用动宾短语（动词开头），例如「查近三年文献 10 篇」「发 30 份问卷」「背 50 个高频词」。
5. 子任务必须小到今天就能动手，不能是「完成论文」这种大话；不要把「验收」「检查」「确认达标」写成子任务。
6. 每条最多 30 个字，全部中文，内容必须贴着项目名和描述，不要写空话套话。
7. 如果用户的描述太空、看不懂、或者本身只是一个动作无法拆分，必须返回：
{"ok":false,"reason":"用一句中文说明还需要补充什么，比如要交付什么、大概多长时间"}`

const RETRY_NOTE = `这一版阶段名太模板化了，和具体领域无关。请重新拆一遍：阶段名必须体现这件事本身的专有节点，不要出现「收集资料 / 出第一版 / 修改 / 交付 / 收尾」这类通用说法。按同样的 JSON 格式重新输出完整结果。`

// 出现两个及以上这类通用词，就认为滑回了模板，重试一次
const GENERIC_WORDS = [
  '收集资料',
  '搜集资料',
  '查资料',
  '出第一版',
  '做第一版',
  '做出第一版',
  '修改完善',
  '修改交付',
  '收尾',
  '验收',
  '准备阶段',
  '执行阶段',
  '完成阶段',
]

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function clip(text, max = 60) {
  const value = String(text || '').trim()
  return value.length > max ? `${value.slice(0, max - 1)}…` : value
}

function titlesOf(parsed) {
  if (!Array.isArray(parsed?.phases)) return []
  return parsed.phases.map((phase) => clip(phase?.title, 40)).filter(Boolean)
}

function looksTemplated(parsed) {
  const titles = titlesOf(parsed)
  if (titles.length === 0) return false
  if (titles.length < 2) return true
  const hits = titles.filter((title) => GENERIC_WORDS.some((word) => title.includes(word)))
  return hits.length >= 2
}

// 首选便宜的快模型；如果账号不认识它（400 model 相关），自动换一次备用模型
const MODELS = ['deepseek-flash', 'deepseek-v4-pro']

// 规则数值对照（修改需同步）：免费 AI 1 次/天、守护者 AI 5 次/天、功能标识 wbs_suggest
// 对应位置：src/lib/membership.js、supabase/functions/admin-users/index.ts、supabase/schema.sql（consume_ai_usage）
const FEATURE = 'wbs_suggest'
const FREE_LIMIT = 1
const GUARDIAN_LIMIT = 5
const RATE_LIMIT_MS = 2500
// 同一实例内的短间隔保护（防连点刷额度）；跨实例仍以每日 ai_usage 额度为准
const lastCallAt = new Map()

// 自然日按北京时间计算，与数据库 save_day_checkin / consume_ai_usage 保持一致
function todayShanghai() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const pick = (type) => parts.find((part) => part.type === type)?.value || ''
  return `${pick('year')}-${pick('month')}-${pick('day')}`
}

function quotaMessage(isMember) {
  return isMember
    ? `今天找小元拆的 ${GUARDIAN_LIMIT} 次已经用完啦，明天再来～`
    : '今天的拆解次数用完啦，明天再和小元一起拆～'
}

function upstreamMessage(status, body) {
  if (status === 401) return 'DeepSeek 密钥无效（401）'
  if (status === 402) return 'DeepSeek 余额不足（402）'
  if (status === 429) return 'DeepSeek 请求太频繁（429）'
  if (status === 400 && /model/i.test(body)) return 'DeepSeek 不认识这个模型（400）'
  return `DeepSeek 返回 ${status}`
}

// 模型偶尔会裹一层 markdown 代码块或前后多说一句，这里尽量把 JSON 本体抠出来
function parseLooseJson(text) {
  const raw = String(text || '').trim()
  if (!raw) return null

  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '')
    .trim()

  try {
    return JSON.parse(cleaned)
  } catch {
    // 继续尝试截取第一个 { 到最后一个 }
  }

  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1))
    } catch {
      return null
    }
  }

  return null
}

async function askDeepSeek(apiKey, messages) {
  let lastMessage = 'AI 这次没答上来'

  for (let i = 0; i < MODELS.length; i += 1) {
    const model = MODELS[i]
    let response
    try {
      response = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.6,
          max_tokens: 1600,
          // deepseek-flash 默认开思考模式，思维链会挤占 max_tokens 把 JSON 截断，
          // 这个任务不需要推理过程，直接关掉
          thinking: { type: 'disabled' },
          response_format: { type: 'json_object' },
        }),
      })
    } catch (err) {
      console.error('deepseek_fetch_failed', err?.message || err)
      throw new Error(`连不上 DeepSeek（${err?.message || '网络错误'}）`)
    }

    if (!response.ok) {
      const body = await response.text()
      console.error('deepseek_error', model, response.status, body.slice(0, 400))
      const message = upstreamMessage(response.status, body)

      // 只有「模型名不被认识」才值得换下一个模型，别的原因换了也没用
      if (response.status === 400 && /model/i.test(body) && i < MODELS.length - 1) {
        lastMessage = message
        continue
      }
      throw new Error(message)
    }

    const data = await response.json()
    const text = data?.choices?.[0]?.message?.content || ''
    const parsed = parseLooseJson(text)
    if (parsed) return parsed

    console.error(
      'deepseek_bad_json',
      `len=${text.length}`,
      `head=${text.slice(0, 120)}`,
      `tail=${text.slice(-120)}`,
    )
    throw new Error(`AI 返回的格式不对（长度 ${text.length}）`)
  }

  throw new Error(lastMessage)
}

Deno.serve(async (req) => {
  try {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: '只接受 POST' }, 405)

  // 只服务已登录用户：拿他的 token 反查一次，避免接口被匿名刷
  const authorization = req.headers.get('Authorization') || ''
  if (!authorization.startsWith('Bearer ')) return json({ error: '请先登录' }, 401)

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL'),
    Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY'),
    { global: { headers: { Authorization: authorization } } },
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return json({ error: '登录状态失效，刷新一下再试' }, 401)

  const apiKey = Deno.env.get('DEEPSEEK_API_KEY')
  if (!apiKey) return json({ error: '云端还没配置 DEEPSEEK_API_KEY' }, 500)

  let payload = null
  try {
    payload = await req.json()
  } catch {
    return json({ error: '请求格式不对' }, 400)
  }

  const prompt = clip(payload?.prompt, 500)
  const projectName = clip(payload?.name, 60)
  if (prompt.length < 4) {
    return json({ ok: false, reason: '再多写一点：要交付什么、给谁看、大概多长时间。' })
  }

  // 会员与每日额度校验：免费 1 次/天，元气守护者 5 次/天；成功才扣次数
  const serviceKey =
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SECRET_KEY')
  if (!serviceKey) {
    console.error('wbs_missing_service_key')
    return json({ error: '云端缺少 SUPABASE_SERVICE_ROLE_KEY' }, 500)
  }
  const admin = createClient(Deno.env.get('SUPABASE_URL'), serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: profileRow, error: profileError } = await admin
    .from('profiles')
    .select('membership_tier')
    .eq('id', user.id)
    .maybeSingle()
  if (profileError) {
    console.error('wbs_profile_error', profileError.message, profileError.code || '')
    return json({ error: '读取会员状态失败，请稍后再试' }, 500)
  }

  const isMember = profileRow?.membership_tier === 'guardian'
  const limit = isMember ? GUARDIAN_LIMIT : FREE_LIMIT
  const day = todayShanghai()

  const { data: usageRow, error: usageError } = await admin
    .from('ai_usage')
    .select('count')
    .eq('user_id', user.id)
    .eq('date', day)
    .eq('feature', FEATURE)
    .maybeSingle()
  if (usageError) {
    console.error('wbs_usage_error', usageError.message, usageError.code || '')
    return json({ error: '读取今日次数失败，请稍后再试' }, 500)
  }

  const used = usageRow?.count ?? 0
  if (used >= limit) {
    return json(
      {
        error: quotaMessage(isMember),
        code: 'AI_QUOTA_EXCEEDED',
        limit,
        used,
        remaining: 0,
        isMember,
      },
      429,
    )
  }

  const nowMs = Date.now()
  const lastAt = lastCallAt.get(user.id) ?? 0
  if (nowMs - lastAt < RATE_LIMIT_MS) {
    return json(
      {
        error: '慢一点，小元还在想上一条～',
        code: 'AI_RATE_LIMITED',
        limit,
        used,
        remaining: Math.max(0, limit - used),
        isMember,
      },
      429,
    )
  }
  lastCallAt.set(user.id, nowMs)

  const userContent = projectName
    ? `项目名：${projectName}\n描述：${prompt}`
    : `描述：${prompt}`

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userContent },
  ]

  let parsed = null
  try {
    parsed = await askDeepSeek(apiKey, messages)

    // AI 明说拆不了：原样交给前端弹窗，不要回退成本地模板
    if (parsed?.ok === false) {
      return json({ ok: false, reason: clip(parsed?.reason, 120) || '这段描述还拆不开，再多写一点。' })
    }

    // 阶段名又滑回通用模板时，带着纠正要求重试一次（只有这种情况才多花一次钱）
    if (looksTemplated(parsed)) {
      parsed = await askDeepSeek(apiKey, [
        ...messages,
        { role: 'assistant', content: JSON.stringify(parsed) },
        { role: 'user', content: RETRY_NOTE },
      ])
    }
  } catch (err) {
    console.error('wbs_suggest_failed', err?.message || err)
    return json({ error: `AI 这次没答上来（${err?.message || '未知原因'}），先用本地拆解` }, 502)
  }

  if (parsed?.ok === false) {
    return json({ ok: false, reason: clip(parsed?.reason, 120) || '这段描述还拆不开，再多写一点。' })
  }

  const phases = Array.isArray(parsed?.phases) ? parsed.phases.slice(0, 4) : []
  const steps = []

  phases.forEach((phase, index) => {
    const title = clip(phase?.title, 20)
    if (!title) return

    const tasks = Array.isArray(phase?.tasks) ? phase.tasks.slice(0, 4) : []
    const validTasks = []

    tasks.forEach((task) => {
      const taskName = clip(task?.name, 30)
      const subtasks = Array.isArray(task?.subtasks)
        ? task.subtasks.map((item) => clip(item, 30)).filter(Boolean).slice(0, 4)
        : []

      // 没有子任务的任务不算任务，否则第三层没法勾选
      if (taskName && subtasks.length > 0) validTasks.push({ taskName, subtasks })
    })

    if (validTasks.length === 0) return

    steps.push({ depth: 0, name: clip(`阶段${'一二三四'[index]} · ${title}`) })

    validTasks.forEach(({ taskName, subtasks }) => {
      steps.push({ depth: 1, name: taskName })
      subtasks.forEach((subtask) => steps.push({ depth: 2, name: subtask }))
    })
  })

  if (steps.length === 0) {
    return json({ ok: false, reason: '这段描述还拆不出可执行的步骤，写清楚要交付什么再试一次。' })
  }

  // 只有真正成功产出步骤才占用 1 次额度；AI 失败 / 拆不了 / 上游报错都不扣次数
  const { data: newCount, error: consumeError } = await admin.rpc('consume_ai_usage', {
    p_user: user.id,
    p_feature: FEATURE,
    p_limit: limit,
  })
  if (consumeError) {
    console.error('wbs_consume_error', consumeError.message, consumeError.code || '')
    return json({ error: '云端记录次数失败，请稍后再试' }, 500)
  }
  if (newCount === null || newCount === undefined || Number(newCount) < 0) {
    return json(
      {
        error: quotaMessage(isMember),
        code: 'AI_QUOTA_EXCEEDED',
        limit,
        used: limit,
        remaining: 0,
        isMember,
      },
      429,
    )
  }

  const usedNow = Number(newCount)
  return json({
    ok: true,
    steps,
    quota: {
      limit,
      used: usedNow,
      remaining: Math.max(0, limit - usedNow),
      isMember,
    },
  })
  } catch (err) {
    console.error('function_crash', err?.message || err, err?.stack || '')
    return json({ error: `云函数出错（${err?.message || '未知原因'}）` }, 500)
  }
})
