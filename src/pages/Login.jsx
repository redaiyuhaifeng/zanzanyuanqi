import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { IS_PREVIEW_SNAPSHOT } from '../lib/preview'

const ERROR_TEXT = {
  'Invalid login credentials': '邮箱或密码不太对，再试一次？',
  'Email not confirmed': '邮箱还没确认，去邮件里点一下链接再登录。',
  'User already registered': '这个邮箱已经注册过了，直接登录吧。',
  'Password should be at least 6 characters': '密码至少 6 位。',
  'Unable to validate email address: invalid format': '邮箱格式好像不太对。',
  'Email rate limit exceeded': '发送有点频繁，等一分钟再试。',
  'email rate limit exceeded': '发送有点频繁，等一分钟再试。',
}

function toText(message) {
  return ERROR_TEXT[message] || message
}

export default function Login() {
  const { signIn, signUp, enterPreview } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [mode, setMode] = useState(() =>
    searchParams.get('mode') === 'signup' ? 'signup' : 'signin',
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (searchParams.get('mode') === 'signup') setMode('signup')
  }, [searchParams])

  function handlePreview() {
    if (IS_PREVIEW_SNAPSHOT) {
      enterPreview()
      navigate('/', { replace: true })
      return
    }
    // 主站只跳到冻结的预览快照，不再承载随版本变化的实时预览
    window.location.assign(`${import.meta.env.BASE_URL}preview/index.html`)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')

    if (password.length < 6) {
      setError('密码至少 6 位。')
      return
    }

    setPending(true)
    try {
      if (mode === 'signup') {
        const data = await signUp(email.trim(), password)
        if (data?.session) {
          navigate('/', { replace: true })
        } else {
          setNotice('注册成功。去邮箱点一下确认链接，再回来登录。')
          setMode('signin')
        }
      } else {
        await signIn(email.trim(), password)
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(toText(err.message))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto grid h-14 w-14 animate-float place-items-center rounded-2xl bg-sun text-2xl text-white shadow-md">
            ☀
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">攒攒元气</h1>
          <p className="mt-2 text-sm text-ink-soft">
            把大目标拆成小事件，一件一件攒出成就感。
          </p>
        </div>

        <div className="rounded-3xl border border-line bg-white p-6 shadow-[0_2px_0_#f0e3d6]">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-cream p-1">
            {[
              { key: 'signin', label: '登录' },
              { key: 'signup', label: '注册' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setMode(tab.key)
                  setError('')
                  setNotice('')
                }}
                className={[
                  'rounded-lg py-2 text-sm transition-colors',
                  mode === tab.key
                    ? 'bg-white font-medium text-ink shadow-sm'
                    : 'text-ink-soft hover:text-ink',
                ].join(' ')}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            <label className="block text-sm text-ink-soft">
              邮箱
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-sun"
              />
            </label>

            <label className="mt-4 block text-sm text-ink-soft">
              密码
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="至少 6 位"
                className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-sun"
              />
            </label>

            {error && (
              <p className="mt-4 rounded-xl bg-berry/10 px-3 py-2 text-xs text-berry">
                {error}
              </p>
            )}
            {notice && (
              <p className="mt-4 rounded-xl bg-mint/10 px-3 py-2 text-xs text-mint">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="mt-6 w-full rounded-xl bg-sun py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {pending ? '稍等一下…' : mode === 'signup' ? '注册' : '登录'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-ink-soft">
            第一次来？切到「注册」，10 秒就能开始。
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-ink-soft">
          <button
            type="button"
            onClick={handlePreview}
            className="underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            先看看页面 →
          </button>
        </p>
      </div>
    </div>
  )
}
