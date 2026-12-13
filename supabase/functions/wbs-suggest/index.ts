// Supabase Edge Function：只做一件事 —— 把项目拆成三层 WBS
// 部署名必须是 wbs-suggest；密钥放在 Secrets：DEEPSEEK_API_KEY
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const SYSTEM_PROMPT = `你是任务拆解助手。只做一件事：把用户的项目拆成三层 WBS。
只输出 JSON，不要解释、不要 markdown、不要代码块，格式必须是：
{"phases":[{"title":"阶段名","tasks":["动作1","动作2"],"check":"验收点"}]}

硬性要求：
1. 恰好 3 个阶段，按「想清楚 → 做出第一版 → 改好并交付」推进。
2. 每个阶段 2 条动作，动词开头、当天就能动手、不超过 24 个字。
3. 每个阶段 1 条验收点，是能判断真假的结果，不超过 24 个字。
4. 内容必须贴着用户给的项目名称和描述，不要写空话套话。
5. 所有文字用中文。`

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

  const name = clip(payload?.name, 60)
  const description = clip(payload?.description, 200)
  if (!name) return json({ error: '先给项目起个名字' }, 400)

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
        {
          role: 'user',
          content: `项目名称：${name}\n一句话描述：${description || '（没写）'}`,
        },
      ],
      temperature: 0.6,
      max_tokens: 700,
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

  const phases = Array.isArray(parsed?.phases) ? parsed.phases.slice(0, 3) : []
  const steps = []

  phases.forEach((phase, index) => {
    const title = clip(phase?.title, 20)
    if (!title) return

    steps.push({ depth: 0, name: clip(`阶段${'一二三'[index]} · ${title}`) })

    const tasks = Array.isArray(phase?.tasks) ? phase.tasks.slice(0, 3) : []
    tasks.forEach((task) => {
      const text = clip(task, 30)
      if (text) steps.push({ depth: 1, name: text })
    })

    const check = clip(phase?.check, 30)
    if (check) steps.push({ depth: 2, name: clip(`验收：${check}`) })
  })

  if (steps.length === 0) return json({ error: 'AI 没给出结果，先用本地拆解' }, 502)

  return json({ steps })
})
