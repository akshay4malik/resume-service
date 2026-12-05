import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyAdminSession } from '@/lib/admin'
import { getAdminSupabase } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

interface ServiceUsage {
  resume_builds: number
  ranking_runs: number
  files_ranked: number
  cover_letters: number
}

interface AdminUserRecord {
  id: string
  email: string
  created_at: string
  last_sign_in_at?: string | null
  current_balance: number
  total_purchased: number
  total_consumed: number
  resumes_count: number
  service_usage: ServiceUsage
  is_paid: boolean
}

function hasRealServiceRoleKey(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || ''
  if (!key) return false
  if (key.startsWith('sb_publishable_')) return false
  if (key === process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()) return false
  return true
}

export async function GET() {
  try {
    const supabase = await createClient()
    const authResult = await verifyAdminSession(supabase)

    if (!authResult.authorized || !authResult.user) {
      return NextResponse.json(
        { error: authResult.error || 'Forbidden' },
        { status: authResult.status || 403 }
      )
    }

    // ── Attempt 1: SECURITY DEFINER RPC (works even without service role key) ──
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('get_admin_dashboard_stats')
      if (!rpcError && rpcData) {
        const rpcUsers = Array.isArray(rpcData.recent_users) ? rpcData.recent_users : []
        return NextResponse.json({
          stats: {
            total_users: Number(rpcData.total_users || rpcUsers.length || 0),
            paid_users: Number(rpcData.paid_users || 0),
            total_revenue_inr: Number(rpcData.total_revenue_inr || 0),
            total_revenue_usd: Number(rpcData.total_revenue_usd || 0),
            total_resumes: Number(rpcData.total_resumes || 0),
            total_files_ranked: Number(rpcData.total_files_ranked || 0),
            total_credits_balance: Number(rpcData.total_credits_balance || 0),
            total_credits_consumed: Number(rpcData.total_credits_consumed || 0),
          },
          users: rpcUsers,
          recent_payments: rpcData.recent_payments || [],
          recent_admin_grants: rpcData.recent_admin_grants || [],
          source: 'rpc',
        })
      }
    } catch {
      // Fall through to service_role or session fallback
    }

    const usingServiceRole = hasRealServiceRoleKey()
    const queryClient = usingServiceRole ? getAdminSupabase() : supabase

    // ── Attempt 2: Fetch all auth users if a real service_role key is present ──
    const authUsersMap = new Map<
      string,
      { id: string; email: string; created_at: string; last_sign_in_at?: string | null }
    >()

    if (usingServiceRole) {
      try {
        let page = 1
        const perPage = 1000
        while (true) {
          const { data: authUsersData, error: authListError } =
            await queryClient.auth.admin.listUsers({ page, perPage })
          if (authListError || !authUsersData?.users || authUsersData.users.length === 0) {
            break
          }
          for (const u of authUsersData.users) {
            authUsersMap.set(u.id, {
              id: u.id,
              email: u.email || 'No email',
              created_at: u.created_at,
              last_sign_in_at: u.last_sign_in_at,
            })
          }
          if (authUsersData.users.length < perPage) break
          page += 1
        }
      } catch (err) {
        console.warn('[admin/stats] auth.admin.listUsers failed:', err)
      }
    }

    // ── Fetch domain tables (via service_role if valid, else authenticated admin session) ──
    const [paymentsRes, resumesRes, filesRes, creditsRes, historyRes, adminGrantsRes] =
      await Promise.all([
        queryClient
          .from('rb_payments')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(200),
        queryClient
          .from('rb_resumes')
          .select('id, user_id, created_at, parsed_data'),
        queryClient
          .from('rb_files')
          .select('id, user_id, file_type, project_id, status, created_at'),
        queryClient
          .from('rb_credits')
          .select('user_id, current_balance, total_purchased, total_consumed, created_at'),
        queryClient
          .from('rb_user_history')
          .select('id, user_id, service_type, status, credits_used, created_at'),
        queryClient
          .from('rb_credit_transactions')
          .select('*')
          .ilike('description', '%Admin%')
          .order('created_at', { ascending: false })
          .limit(50),
      ])

    const payments = paymentsRes.data || []
    const resumes = resumesRes.data || []
    const files = filesRes.data || []
    const creditsList = creditsRes.data || []
    const historyRows = historyRes.data || []
    const adminGrants = adminGrantsRes.data || []

    const paidUserIds = new Set<string>()
    let revenueInr = 0
    let revenueUsd = 0

    for (const p of payments) {
      if (p.status === 'COMPLETED') {
        if (p.user_id) paidUserIds.add(p.user_id)
        if (p.currency === 'USD') {
          revenueUsd += (p.amount || 0) / 100
        } else {
          revenueInr += (p.amount || 0) / 100
        }
      }
    }

    let totalCreditsBalance = 0
    let totalCreditsConsumed = 0
    const creditsByUserId = new Map<string, any>()

    for (const c of creditsList) {
      totalCreditsBalance += c.current_balance || 0
      totalCreditsConsumed += c.total_consumed || 0
      creditsByUserId.set(c.user_id, c)
    }

    const resumesCountByUser = new Map<string, number>()
    const fallbackEmailByUser = new Map<string, string>()

    for (const r of resumes) {
      if (!r.user_id) continue
      resumesCountByUser.set(r.user_id, (resumesCountByUser.get(r.user_id) || 0) + 1)
      const parsedEmail = (r.parsed_data as any)?.personal_info?.email
      if (parsedEmail && !fallbackEmailByUser.has(r.user_id)) {
        fallbackEmailByUser.set(r.user_id, String(parsedEmail))
      }
    }

    const filesRankedByUser = new Map<string, number>()
    const coverLetterFilesByUser = new Map<string, number>()
    let totalFilesRanked = 0

    for (const f of files) {
      if (!f.user_id) continue
      if (f.file_type === 'COVER_LETTER') {
        coverLetterFilesByUser.set(f.user_id, (coverLetterFilesByUser.get(f.user_id) || 0) + 1)
      } else if (f.project_id) {
        totalFilesRanked += 1
        filesRankedByUser.set(f.user_id, (filesRankedByUser.get(f.user_id) || 0) + 1)
      }
    }

    const historyBuildsByUser = new Map<string, number>()
    const historyRankRunsByUser = new Map<string, number>()
    const historyCoverLettersByUser = new Map<string, number>()

    for (const h of historyRows) {
      if (!h.user_id) continue
      if (h.service_type === 'RESUME_BUILD') {
        historyBuildsByUser.set(h.user_id, (historyBuildsByUser.get(h.user_id) || 0) + 1)
      } else if (h.service_type === 'RESUME_RANKING') {
        historyRankRunsByUser.set(h.user_id, (historyRankRunsByUser.get(h.user_id) || 0) + 1)
      } else if (h.service_type === 'COVER_LETTER') {
        historyCoverLettersByUser.set(
          h.user_id,
          (historyCoverLettersByUser.get(h.user_id) || 0) + 1
        )
      }
    }

    const allUserIds = new Set<string>([
      ...authUsersMap.keys(),
      ...creditsByUserId.keys(),
      ...resumesCountByUser.keys(),
      ...filesRankedByUser.keys(),
      ...historyBuildsByUser.keys(),
      ...historyRankRunsByUser.keys(),
      ...paidUserIds,
      authResult.user.id,
    ])

    if (!authUsersMap.has(authResult.user.id)) {
      authUsersMap.set(authResult.user.id, {
        id: authResult.user.id,
        email: authResult.user.email,
        created_at: new Date().toISOString(),
      })
    }

    const userList: AdminUserRecord[] = Array.from(allUserIds).map((uid) => {
      const authUser = authUsersMap.get(uid)
      const cred = creditsByUserId.get(uid)
      const resumesInDb = resumesCountByUser.get(uid) || 0
      const buildRuns = historyBuildsByUser.get(uid) || 0
      const rankingRuns = historyRankRunsByUser.get(uid) || 0
      const filesRanked = filesRankedByUser.get(uid) || 0
      const coverLetters = Math.max(
        historyCoverLettersByUser.get(uid) || 0,
        coverLetterFilesByUser.get(uid) || 0
      )

      return {
        id: uid,
        email: authUser?.email || fallbackEmailByUser.get(uid) || `User ${uid.slice(0, 8)}`,
        created_at: authUser?.created_at || cred?.created_at || new Date().toISOString(),
        last_sign_in_at: authUser?.last_sign_in_at || null,
        current_balance: cred?.current_balance ?? 100,
        total_purchased: cred?.total_purchased ?? 0,
        total_consumed: cred?.total_consumed ?? 0,
        resumes_count: Math.max(resumesInDb, buildRuns),
        service_usage: {
          resume_builds: Math.max(resumesInDb, buildRuns),
          ranking_runs: rankingRuns,
          files_ranked: filesRanked,
          cover_letters: coverLetters,
        },
        is_paid: paidUserIds.has(uid),
      }
    })

    userList.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )

    const emailByUserId = new Map(userList.map((u) => [u.id, u.email]))
    const enrichedPayments = payments.slice(0, 50).map((p: any) => ({
      ...p,
      user_email: p.user_email || emailByUserId.get(p.user_id) || undefined,
    }))
    const enrichedGrants = adminGrants.map((g: any) => ({
      ...g,
      user_email: g.user_email || emailByUserId.get(g.user_id) || undefined,
    }))

    const setupWarning = !usingServiceRole
      ? 'SUPABASE_SERVICE_ROLE_KEY is missing or set to a publishable/anon key, and the get_admin_dashboard_stats() SQL RPC is not installed. Due to Supabase Row-Level Security (RLS), only your own admin account data can be queried until you either set a valid service_role/secret key in .env.local or run supabase/migrations/002_admin_console.sql in Supabase SQL Editor.'
      : null

    return NextResponse.json({
      stats: {
        total_users: userList.length,
        paid_users: paidUserIds.size,
        total_revenue_inr: revenueInr,
        total_revenue_usd: revenueUsd,
        total_resumes: resumes.length,
        total_files_ranked: totalFilesRanked || files.length,
        total_credits_balance: totalCreditsBalance,
        total_credits_consumed: totalCreditsConsumed,
      },
      users: userList,
      recent_payments: enrichedPayments,
      recent_admin_grants: enrichedGrants,
      source: usingServiceRole ? 'service_role' : 'session_fallback',
      setup_warning: setupWarning,
    })
  } catch (error: any) {
    console.error('[admin/stats] Error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch admin stats' },
      { status: 500 }
    )
  }
}
