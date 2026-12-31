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
      const { error } = await supabaseClient.auth.signInWithPassword({ email, password })
      if (error) throw new Error(friendlyAuthError(error))
    },
    async signUp(email, password) {
      if (!supabaseClient) throw new Error('Account storage is not configured for this app.')
      const emailRedirectTo = new URL(window.location.pathname, window.location.origin).href
      const { data, error } = await supabaseClient.auth.signUp({ email, password, options: { emailRedirectTo } })
      if (error) throw new Error(friendlyAuthError(error))
      return Boolean(data.session)
    },
    async signOut() {
      if (!supabaseClient) return
      const { error } = await supabaseClient.auth.signOut()
      if (error) throw new Error(friendlyAuthError(error))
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

