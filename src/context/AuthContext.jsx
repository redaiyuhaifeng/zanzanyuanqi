import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { ensureProfile, getProfile } from '../lib/api'
import { clearCache } from '../lib/cache'
import { PREVIEW_USER_ID, previewProfile } from '../lib/previewData'
import { IS_PREVIEW_SNAPSHOT } from '../lib/preview'
import { usePreview } from './PreviewContext'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { isPreview, enterPreview, exitPreview } = usePreview()
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [loading, setLoading] = useState(isSupabaseConfigured && !IS_PREVIEW_SNAPSHOT)
  const userIdRef = useRef(null)

  const previewUser = useMemo(
    () =>
      IS_PREVIEW_SNAPSHOT && isPreview
        ? { id: PREVIEW_USER_ID, email: 'preview@zanzan.local', user_metadata: {} }
        : null,
    [isPreview],
  )
  const previewDemoProfile = useMemo(
    () => (IS_PREVIEW_SNAPSHOT && isPreview ? previewProfile() : null),
    [isPreview],
  )

  useEffect(() => {
    if (!supabase || IS_PREVIEW_SNAPSHOT) return

    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      userIdRef.current = data.session?.user?.id ?? null
      setSession(data.session)
      setProfileLoading(Boolean(data.session?.user))
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      const nextId = next?.user?.id ?? null
      // 退出或切换账号时清空页面数据缓存，避免串号
      if (userIdRef.current && userIdRef.current !== nextId) clearCache()
      if (userIdRef.current !== nextId) setProfile(null)
      userIdRef.current = nextId
      setSession(next)
      setProfileLoading(Boolean(next?.user))
      setLoading(false)
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (IS_PREVIEW_SNAPSHOT) return undefined
    if (!session?.user) {
      setProfile(null)
      setProfileLoading(false)
      return
    }

    let cancelled = false
    setProfileLoading(true)
    ensureProfile(session.user)
      .then((row) => {
        if (!cancelled) setProfile(row)
      })
      .catch((error) => {
        console.error('读取个人信息失败：', error.message)
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [session])

  const refreshProfile = useCallback(async () => {
    if (IS_PREVIEW_SNAPSHOT && isPreview) return previewProfile()
    if (!session?.user) return null
    const row = await getProfile(session.user.id)
    setProfile(row)
    return row
  }, [session, isPreview])

  // 本地先改资料（如乐观更新元气），不必等一次网络往返
  const patchProfile = useCallback((patch) => {
    setProfile((prev) => {
      if (!prev) return prev
      const next = typeof patch === 'function' ? patch(prev) : patch
      return { ...prev, ...next }
    })
  }, [])

  const signIn = useCallback(
    async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      if (isPreview) exitPreview()
    },
    [isPreview, exitPreview],
  )

  const signUp = useCallback(
    async (email, password) => {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
      if (isPreview) exitPreview()
      return data
    },
    [isPreview, exitPreview],
  )

  const signOut = useCallback(async () => {
    if (isPreview) {
      exitPreview()
      return
    }
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }, [isPreview, exitPreview])

  const value = {
    session,
    user: session?.user ?? previewUser,
    profile: session?.user ? profile : previewDemoProfile,
    profileLoading,
    loading,
    configured: IS_PREVIEW_SNAPSHOT || isSupabaseConfigured,
    isPreview,
    enterPreview,
    exitPreview,
    signIn,
    signUp,
    signOut,
    refreshProfile,
    patchProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return ctx
}
