// Supabase Edge Function：只做一件事 —— 读懂用户写的 prompt，拆成三层 WBS
// 部署名必须是 wbs-suggest；密钥放在 Secrets：DEEPSEEK_API_KEY
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const SYSTEM_PROMPT = `你是项目拆解助手。用户会给你一段描述，你要把这件事拆成三层：
第一层「阶段」，第二层「任务」，第三层「子任务」（最小可执行的一步）。

只输出 JSON，不要解释、不要 markdown、不要代码块，格式必须是：
{"ok":true,"phases":[{"title":"阶段名","tasks":[{"name":"任务名","subtasks":["子任务1","子任务2"]}]}]}

硬性要求：
1. 恰好 3 个阶段，按「想清楚 → 做出第一版 → 改好并交付」推进。
2. 每个阶段 2~3 个任务；每个任务 1~3 个子任务。
3. 任务名和子任务名都必须是动宾短语（动词开头），例如「梳理研究缺口」「列出访谈对象」，不能只写名词。
4. 子任务是第三层，必须拆到最小的、能直接动手的一步，不能再往下分。
5. 绝对不要把「验收」「交付物」「检查」「确认达标」这类话写成子任务，它们不是任务。
6. 内容必须贴着用户描述，不要写空话套话；所有文字用中文，每条最多 30 个字。
7. 如果用户的描述太空、看不懂、或者本身只是一个动作无法拆分，必须返回：
{"ok":false,"reason":"用一句中文说明还需要补充什么，比如要交付什么、大概多长时间"}`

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: '只接受 POST' }, 405)

  // 只服务已登录用户：拿他的 token 反查一次，避免接口被匿名刷
  const authorization = req.headers.get('Authorization') || ''
  if (!authorization.startsWith('Bearer ')) return json({ error: '请先登录' }, 401)

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL'),
    Deno.env.get('SUPABASE_ANON_KEY'),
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
  if (prompt.length < 4) {
    return json({ ok: false, reason: '再多写一点：要交付什么、给谁看、大概多长时间。' })
  }

  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      temperature: 0.5,
      max_tokens: 900,
      response_format: { type: 'json_object' },
    }),
  })

  if (!response.ok) {
    console.error('deepseek_error', response.status, await response.text())
    return json({ error: 'AI 这次没答上来，先用本地拆解' }, 502)
  }

  const data = await response.json()
  const text = data?.choices?.[0]?.message?.content || ''

  let parsed = null
  try {
    parsed = JSON.parse(text)
  } catch {
    console.error('deepseek_bad_json', text.slice(0, 300))
    return json({ error: 'AI 返回的格式不对，先用本地拆解' }, 502)
  }

  // AI 明说拆不了：原样交给前端弹窗，不要回退成本地模板
  if (parsed?.ok === false) {
    return json({ ok: false, reason: clip(parsed?.reason, 120) || '这段描述还拆不开，再多写一点。' })
  }

  const phases = Array.isArray(parsed?.phases) ? parsed.phases.slice(0, 3) : []
  const steps = []

  phases.forEach((phase, index) => {
    const title = clip(phase?.title, 20)
    if (!title) return

    const tasks = Array.isArray(phase?.tasks) ? phase.tasks.slice(0, 3) : []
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

    steps.push({ depth: 0, name: clip(`阶段${'一二三'[index]} · ${title}`) })

    validTasks.forEach(({ taskName, subtasks }) => {
      steps.push({ depth: 1, name: taskName })
      subtasks.forEach((subtask) => steps.push({ depth: 2, name: subtask }))
    })
  })

  if (steps.length === 0) {
    return json({ ok: false, reason: '这段描述还拆不出可执行的步骤，写清楚要交付什么再试一次。' })
  }

  return json({ ok: true, steps })
})
