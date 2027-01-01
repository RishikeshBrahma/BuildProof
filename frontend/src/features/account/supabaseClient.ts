import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? ''

export const missingSupabaseSettings = [
  !url && 'VITE_SUPABASE_URL',
  !publishableKey && 'VITE_SUPABASE_PUBLISHABLE_KEY',
].filter((setting): setting is string => Boolean(setting))

let urlIsValid = false
if (url) {
  try {
    const parsed = new URL(url)
    urlIsValid = parsed.protocol === 'https:' ||
      (parsed.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsed.hostname))
    urlIsValid = urlIsValid && !parsed.username && !parsed.password
  } catch {
    urlIsValid = false
  }
}

function isPublishableKey(value: string) {
  if (value.startsWith('sb_publishable_')) return value.length > 'sb_publishable_'.length + 8
  const segments = value.split('.')
  if (segments.length !== 3 || !segments[0].startsWith('eyJ')) return false
  try {
    const payload = segments[1].replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '='))) as { role?: unknown }
    return decoded.role === 'anon'
  } catch {
    return false
  }
}

let configurationStatus: 'missing' | 'invalid' | 'configured' = missingSupabaseSettings.length
  ? 'missing'
  : urlIsValid && isPublishableKey(publishableKey)
    ? 'configured'
    : 'invalid'

let client: SupabaseClient<Database> | null = null
if (configurationStatus === 'configured') {
  try {
    client = createClient<Database>(url, publishableKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      })
  } catch {
    configurationStatus = 'invalid'
  }
}

export const supabaseConfigurationStatus = configurationStatus
export const supabaseClient = client

