import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { missingSupabaseSettings, supabaseClient, supabaseConfigurationStatus } from './supabaseClient'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

export type AccountStatus = 'missing-config' | 'invalid-config' | 'loading' | 'signed-out' | 'signed-in'

type AccountContextValue = {
  client: SupabaseClient<Database> | null
  missingSettings: string[]
  status: AccountStatus
  user: User | null
  sessionError: string
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
}

const AccountContext = createContext<AccountContextValue | null>(null)

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AccountStatus>(() =>
    supabaseConfigurationStatus === 'missing'
      ? 'missing-config'
      : supabaseConfigurationStatus === 'invalid'
        ? 'invalid-config'
        : 'loading',
  )
  const [sessionError, setSessionError] = useState('')

  useEffect(() => {
    if (!supabaseClient) return
    let active = true
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      setSessionError('')
      setUser(session?.user ?? null)
      setStatus(session?.user ? 'signed-in' : 'signed-out')
    })

    void supabaseClient.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) setSessionError('Could not restore the saved session. Please sign in again.')
      const nextUser = error ? null : data.session?.user ?? null
      setUser(nextUser)
      setStatus(nextUser ? 'signed-in' : 'signed-out')
    }).catch(() => {
      if (!active) return
      setSessionError('Could not restore the saved session. Please sign in again.')
      setUser(null)
      setStatus('signed-out')
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AccountContextValue>(() => ({
    client: supabaseClient,
    missingSettings: missingSupabaseSettings,
    status,
    user,
    sessionError,
    async signIn(email, password) {
      if (!supabaseClient) throw new Error('Account storage is not configured for this app.')
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password })
      if (error) throw accountAuthError(error, setStatus, setUser)
      if (data.user) {
        setSessionError('')
        setUser(data.user)
        setStatus('signed-in')
      }
    },
    async signUp(email, password) {
      if (!supabaseClient) throw new Error('Account storage is not configured for this app.')
      const emailRedirectTo = new URL(window.location.pathname, window.location.origin).href
      const { data, error } = await supabaseClient.auth.signUp({ email, password, options: { emailRedirectTo } })
      if (error) throw accountAuthError(error, setStatus, setUser)
      if (data.user && data.session) {
        setSessionError('')
        setUser(data.user)
        setStatus('signed-in')
      }
      return Boolean(data.session)
    },
    async signOut() {
      if (!supabaseClient) return
      const { error } = await supabaseClient.auth.signOut()
      if (error) throw new Error(friendlyAuthError(error))
      setSessionError('')
      setUser(null)
      setStatus('signed-out')
    },
  }), [sessionError, status, user])

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
}

export function useAccount() {
  const value = useContext(AccountContext)
  if (!value) throw new Error('useAccount must be used within AccountProvider.')
  return value
}

function friendlyAuthError(error: Error) {
  const message = error.message.trim().slice(0, 180)
  return message || 'Supabase Auth could not complete that request.'
}

function accountAuthError(error: Error, setStatus: (status: AccountStatus) => void, setUser: (user: User | null) => void) {
  if (/invalid api key|no api key found/i.test(error.message)) {
    setUser(null)
    setStatus('invalid-config')
    return new Error('Supabase rejected the configured project URL or publishable key. Check frontend/.env.local.')
  }
  return new Error(friendlyAuthError(error))
}

