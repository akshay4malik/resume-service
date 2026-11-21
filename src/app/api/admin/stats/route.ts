import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyAdminSession } from '@/lib/admin'
import { getAdminSupabase } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const authResult = await verifyAdminSession(supabase)

    if (!authResult.authorized) {
      return NextResponse.json(
        { error: authResult.error || 'Forbidden' },
        { status: authResult.status || 403 }
      )
    }

    // ── Attempt 1: Call Supabase RPC function (fastest & atomic) ─────────────
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_admin_dashboard_stats')

    if (!rpcError && rpcData) {
      return NextResponse.json({
        stats: {
          total_users: Number(rpcData.total_users || 0),
          paid_users: Number(rpcData.paid_users || 0),
          total_revenue_inr: Number(rpcData.total_revenue_inr || 0),
          total_revenue_usd: Number(rpcData.total_revenue_usd || 0),
          total_resumes: Number(rpcData.total_resumes || 0),
          total_files_ranked: Number(rpcData.total_files_ranked || 0),
          total_credits_balance: Number(rpcData.total_credits_balance || 0),
          total_credits_consumed: Number(rpcData.total_credits_consumed || 0),
        },
        users: rpcData.recent_users || [],
        recent_payments: rpcData.recent_payments || [],
        recent_admin_grants: rpcData.recent_admin_grants || [],
        source: 'rpc',
      })
    }

    // ── Attempt 2: Fallback manual aggregation if RPC is pending migration ───
    const adminSb = getAdminSupabase()

    // 1. Fetch payments
    const { data: payments } = await adminSb
      .from('rb_payments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)

    const paidUserIds = new Set<string>()
    let revenueInr = 0
    let revenueUsd = 0

    for (const p of payments || []) {
      if (p.status === 'COMPLETED') {
        paidUserIds.add(p.user_id)
        if (p.currency === 'USD') {
          revenueUsd += (p.amount || 0) / 100
        } else {
          revenueInr += (p.amount || 0) / 100
        }
      }
    }

    // 2. Fetch counts from resumes, files, credits
    const [resumesCountRes, filesCountRes, creditsRes, adminGrantsRes] = await Promise.all([
      adminSb.from('rb_resumes').select('id', { count: 'exact', head: true }),
      adminSb.from('rb_files').select('id', { count: 'exact', head: true }),
      adminSb.from('rb_credits').select('user_id, current_balance, total_purchased, total_consumed'),
      adminSb
        .from('rb_credit_transactions')
        .select('*')
        .ilike('description', '%Admin%')
        .order('created_at', { ascending: false })
        .limit(30),
    ])

    const totalResumes = resumesCountRes.count || 0
    const totalFiles = filesCountRes.count || 0
    const creditsList = creditsRes.data || []

    let totalCreditsBalance = 0
    let totalCreditsConsumed = 0
    const creditsByUserId = new Map<string, any>()

    for (const c of creditsList) {
      totalCreditsBalance += c.current_balance || 0
      totalCreditsConsumed += c.total_consumed || 0
      creditsByUserId.set(c.user_id, c)
    }

    // 3. Attempt to fetch users via Auth Admin SDK
    let userList: any[] = []
    let totalUsersCount = creditsList.length

    try {
      const { data: authUsersData, error: authListError } = await adminSb.auth.admin.listUsers({
        page: 1,
        perPage: 100,
      })

      if (!authListError && authUsersData?.users) {
        totalUsersCount = authUsersData.users.length
        userList = authUsersData.users.map((u) => {
          const cred = creditsByUserId.get(u.id)
          return {
            id: u.id,
            email: u.email || 'No email',
            created_at: u.created_at,
            last_sign_in_at: u.last_sign_in_at,
            current_balance: cred?.current_balance ?? 100,
            total_purchased: cred?.total_purchased ?? 0,
            total_consumed: cred?.total_consumed ?? 0,
            resumes_count: 0,
            is_paid: paidUserIds.has(u.id),
          }
        })
      }
    } catch {
      // If auth.admin.listUsers is restricted, build user rows from credits and payments
    }

    if (userList.length === 0 && authResult.user) {
      // Authenticated admin fallback so current admin always appears
      const { data: myCredits } = await supabase
        .from('rb_credits')
        .select('*')
        .eq('user_id', authResult.user.id)
        .maybeSingle()

      const { count: myResumes } = await supabase
        .from('rb_resumes')
        .select('id', { count: 'exact', head: true })

      userList = [
        {
          id: authResult.user.id,
          email: authResult.user.email,
          created_at: new Date().toISOString(),
          current_balance: myCredits?.current_balance ?? 100,
          total_purchased: myCredits?.total_purchased ?? 0,
          total_consumed: myCredits?.total_consumed ?? 0,
          resumes_count: myResumes || 0,
          is_paid: paidUserIds.has(authResult.user.id),
        },
      ]
    }

    return NextResponse.json({
      stats: {
        total_users: Math.max(totalUsersCount, userList.length),
        paid_users: paidUserIds.size,
        total_revenue_inr: revenueInr,
        total_revenue_usd: revenueUsd,
        total_resumes: totalResumes,
        total_files_ranked: totalFiles,
        total_credits_balance: Math.max(totalCreditsBalance, userList.reduce((acc, u) => acc + (u.current_balance || 0), 0)),
        total_credits_consumed: Math.max(totalCreditsConsumed, userList.reduce((acc, u) => acc + (u.total_consumed || 0), 0)),
      },
      users: userList,
      recent_payments: payments || [],
      recent_admin_grants: adminGrantsRes.data || [],
      source: 'fallback',
    })
  } catch (error: any) {
    console.error('[admin/stats] Error:', error)
    return NextResponse.json({ error: error.message || 'Failed to fetch admin stats' }, { status: 500 })
  }
}
