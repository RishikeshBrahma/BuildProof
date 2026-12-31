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
  } catch {
    urlIsValid = false
  }
}

export const supabaseConfigurationStatus = missingSupabaseSettings.length
  ? 'missing'
  : urlIsValid
    ? 'configured'
    : 'invalid'

export const supabaseClient: SupabaseClient<Database> | null =
  supabaseConfigurationStatus === 'configured'
    ? createClient<Database>(url, publishableKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      })
    : null

