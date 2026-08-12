import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { getBackendStatus } from './backend-status'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const backendStatus = getBackendStatus({ url, anonKey })

export const supabase: SupabaseClient | null =
  backendStatus === 'configured'
    ? createClient(url!.trim(), anonKey!.trim())
    : null
