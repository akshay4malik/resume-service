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

export const DEFAULT_ADMIN_EMAILS = ['air.akshaymalik@gmail.com']

export function getAdminEmails(): string[] {
  let envEmail = (
    process.env.ADMIN_EMAIL ||
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    process.env.ADMIN_EMAILS ||
    ''
  ).trim()

  // In Node.js server environments, dynamically read .env.local or .env if process.env wasn't populated yet
  if (!envEmail && typeof window === 'undefined') {
    try {
      const fs = eval('require("fs")')
      const path = eval('require("path")')
      for (const envFile of ['.env.local', '.env']) {
        const envPath = path.join(process.cwd(), envFile)
        if (fs.existsSync(envPath)) {
          const content = fs.readFileSync(envPath, 'utf8')
          const match = content.match(/^(?:NEXT_PUBLIC_)?ADMIN_EMAILS?\s*=\s*(.*)$/m)
          if (match && match[1]) {
            const fileVal = match[1].trim()
            if (fileVal) {
              envEmail = fileVal
              break
            }
          }
        }
      }
    } catch {
      // Ignore if in runtime without fs access
    }
  }

  const list = envEmail
    .split(',')
    .map((e) => e.replace(/^["']|["']$/g, '').trim().toLowerCase())
    .filter(Boolean)

  if (list.length > 0) return list
  return DEFAULT_ADMIN_EMAILS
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
      status: 404,
      error: 'Not Found',
      user: null,
    }
  }

  if (!user.email || !isAdminEmail(user.email)) {
    return {
      authorized: false,
      status: 404,
      error: 'Not Found',
      user: { id: user.id, email: user.email || '' },
    }
  }

  return {
    authorized: true,
    user: { id: user.id, email: user.email },
  }
}
