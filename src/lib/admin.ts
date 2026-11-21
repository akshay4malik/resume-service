/**
 * @file src/lib/admin.ts
 * @description Centralized admin validation and authorization logic.
 *
 * Configured via:
 *   ADMIN_EMAIL="admin@kestral.ai"
 * or comma-separated list:
 *   ADMIN_EMAIL="admin1@example.com,admin2@example.com"
 * (or ADMIN_EMAILS / NEXT_PUBLIC_ADMIN_EMAIL)
 */

import { SupabaseClient } from '@supabase/supabase-js'

export function getAdminEmails(): string[] {
  let envEmail = (
    process.env.ADMIN_EMAIL ||
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    process.env.ADMIN_EMAILS ||
    ''
  ).trim()

  // In development / local environments, dynamically read .env.local on disk
  // so any changes take effect immediately without requiring a dev server restart!
  if (typeof window === 'undefined') {
    try {
      // Use eval or dynamic require so bundlers don't break in non-node runtimes
      const fs = eval('require("fs")')
      const path = eval('require("path")')
      const envPath = path.join(process.cwd(), '.env.local')
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8')
        const match = content.match(/^(?:NEXT_PUBLIC_)?ADMIN_EMAILS?\s*=\s*(.*)$/m)
        if (match) {
          const fileVal = match[1].trim()
          if (fileVal) envEmail = fileVal
        }
      }
    } catch {
      // Ignore if in runtime without fs access
    }
  }

  return envEmail
    .split(',')
    .map((e) => e.replace(/^["']|["']$/g, '').trim().toLowerCase())
    .filter(Boolean)
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false
  const adminEmails = getAdminEmails()
  if (adminEmails.length === 0) return false
  return adminEmails.includes(email.trim().toLowerCase())
}

export interface AdminAuthResult {
  authorized: boolean
  error?: string
  status?: number
  user?: {
    id: string
    email: string
  } | null
}

/**
 * Verify that the current request is from an authenticated admin.
 */
export async function verifyAdminSession(supabase: SupabaseClient): Promise<AdminAuthResult> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return {
      authorized: false,
      status: 401,
      error: 'Unauthorized: Please sign in to access the Admin Console.',
      user: null,
    }
  }

  if (!user.email || !isAdminEmail(user.email)) {
    return {
      authorized: false,
      status: 403,
      error: `Access Denied: ${user.email} is not authorized as an admin. Set ADMIN_EMAIL in your environment variables.`,
      user: { id: user.id, email: user.email || '' },
    }
  }

  return {
    authorized: true,
    user: { id: user.id, email: user.email },
  }
}
