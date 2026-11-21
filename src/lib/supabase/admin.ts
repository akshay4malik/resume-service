/**
 * @file src/lib/supabase/admin.ts
 * @description Admin Supabase client using SUPABASE_SERVICE_ROLE_KEY
 * for privileged database and auth operations (server-side only).
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js'

let adminClientInstance: SupabaseClient | null = null

export function getAdminSupabase(): SupabaseClient {
  if (adminClientInstance) return adminClientInstance

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()

  if (!url || !serviceKey) {
    throw new Error('Supabase URL or Key missing in environment')
  }

  adminClientInstance = createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

  return adminClientInstance
}
