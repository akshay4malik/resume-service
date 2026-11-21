import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyAdminSession } from '@/lib/admin'
import { getAdminSupabase } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const authResult = await verifyAdminSession(supabase)

    if (!authResult.authorized || !authResult.user) {
      return NextResponse.json(
        { error: authResult.error || 'Forbidden' },
        { status: authResult.status || 403 }
      )
    }

    const adminEmail = authResult.user.email

    const body = await request.json()
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const amount = Number(body.amount)
    const note = (typeof body.note === 'string' && body.note.trim()) ? body.note.trim() : 'Credits by Admin'

    if (!rawEmail || !rawEmail.includes('@')) {
      return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 })
    }

    if (!amount || isNaN(amount) || amount <= 0 || !Number.isInteger(amount)) {
      return NextResponse.json({ error: 'Please enter a positive integer credit amount.' }, { status: 400 })
    }

    if (amount > 100000) {
      return NextResponse.json({ error: 'Maximum credit grant limit is 100,000 credits.' }, { status: 400 })
    }

    // ── Attempt 1: Execute SQL RPC function if installed ─────────────────────
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('admin_add_credits_by_email', {
        p_email: rawEmail,
        p_amount: amount,
        p_admin_email: adminEmail,
        p_note: note,
      })

      if (!rpcError && rpcData && rpcData.success) {
        return NextResponse.json({
          success: true,
          message: `Successfully granted ${amount} credits to ${rawEmail}.`,
          user: rpcData,
        })
      }
    } catch {
      // Fall through to Attempt 2
    }

    // ── Attempt 2: Direct resolution and update ──────────────────────────────
    const adminSb = getAdminSupabase()
    let targetUserId: string | null = null

    // Check A: Is this the currently logged-in admin user?
    if (
      rawEmail === adminEmail.toLowerCase().trim() ||
      rawEmail === authResult.user.email.toLowerCase().trim()
    ) {
      targetUserId = authResult.user.id
    }

    // Check B: Query auth admin listUsers if privileged service_role key is active
    if (!targetUserId) {
      try {
        const { data: listData } = await adminSb.auth.admin.listUsers({
          page: 1,
          perPage: 1000,
        })
        const matched = listData?.users?.find(
          (u) => u.email?.toLowerCase().trim() === rawEmail
        )
        if (matched) {
          targetUserId = matched.id
        }
      } catch {}
    }

    // Check C: Search candidate resume records for this email
    if (!targetUserId) {
      try {
        const { data: resumeRows } = await supabase
          .from('rb_resumes')
          .select('user_id, parsed_data')
          .limit(100)

        for (const r of resumeRows || []) {
          const contactEmail = r.parsed_data?.contact_information?.email?.toLowerCase().trim()
          const personalEmail = r.parsed_data?.personal_info?.email?.toLowerCase().trim()
          if ((contactEmail === rawEmail || personalEmail === rawEmail) && r.user_id) {
            targetUserId = r.user_id
            break
          }
        }
      } catch {}
    }

    // Check D: Search past credit transactions or payments metadata
    if (!targetUserId) {
      try {
        const { data: txRows } = await adminSb
          .from('rb_credit_transactions')
          .select('user_id, metadata')
          .limit(100)

        for (const tx of txRows || []) {
          const metaEmail = tx.metadata?.user_email?.toLowerCase().trim() || tx.metadata?.admin_email?.toLowerCase().trim()
          if (metaEmail === rawEmail && tx.user_id) {
            targetUserId = tx.user_id
            break
          }
        }
      } catch {}
    }

    if (!targetUserId) {
      return NextResponse.json(
        {
          error: `User "${rawEmail}" was not found in registered accounts. The user must sign in to Kestral AI at least once to create their account profile.`,
        },
        { status: 404 }
      )
    }

    // Use the authenticated user client when granting to the active admin user (bypasses RLS)
    // otherwise use admin client
    const isTargetAdmin = targetUserId === authResult.user.id
    const clientToUse = isTargetAdmin ? supabase : adminSb

    // 1. Fetch existing credit record
    let existingCredits: any = null
    const { data: cData } = await clientToUse
      .from('rb_credits')
      .select('*')
      .eq('user_id', targetUserId)
      .maybeSingle()
    existingCredits = cData

    if (!existingCredits && !isTargetAdmin) {
      const { data: cData2 } = await supabase
        .from('rb_credits')
        .select('*')
        .eq('user_id', targetUserId)
        .maybeSingle()
      existingCredits = cData2
    }

    const currentBalance = existingCredits?.current_balance ?? 100
    const newBalance = currentBalance + amount
    const totalPurchased = (existingCredits?.total_purchased ?? 0) + amount
    let finalBalance = newBalance

    // 2. Perform explicit UPDATE or INSERT on rb_credits
    if (existingCredits) {
      const { data: updateRows, error: updateErr } = await clientToUse
        .from('rb_credits')
        .update({
          current_balance: newBalance,
          total_purchased: totalPurchased,
          version: (existingCredits.version || 0) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', targetUserId)
        .select()

      if (updateErr) {
        // Fallback retry using user session if target is admin
        if (isTargetAdmin) {
          const { data: retryRows, error: retryErr } = await supabase
            .from('rb_credits')
            .update({
              current_balance: newBalance,
              total_purchased: totalPurchased,
              version: (existingCredits.version || 0) + 1,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', targetUserId)
            .select()

          if (retryErr) {
            throw new Error(`Failed to update credit balance: ${retryErr.message}`)
          }
          if (retryRows && retryRows.length > 0) {
            finalBalance = retryRows[0].current_balance
          }
        } else {
          throw new Error(`Failed to update credit balance: ${updateErr.message}`)
        }
      } else if (updateRows && updateRows.length > 0) {
        finalBalance = updateRows[0].current_balance
      }
    } else {
      // Row doesn't exist yet, insert new credits row
      const { data: insertRows, error: insertErr } = await clientToUse
        .from('rb_credits')
        .insert({
          user_id: targetUserId,
          current_balance: newBalance,
          total_purchased: totalPurchased,
          total_consumed: 0,
          total_refunded: 0,
          version: 1,
          updated_at: new Date().toISOString(),
        })
        .select()

      if (insertErr) {
        if (isTargetAdmin) {
          const { data: retryInsert, error: retryInsertErr } = await supabase
            .from('rb_credits')
            .insert({
              user_id: targetUserId,
              current_balance: newBalance,
              total_purchased: totalPurchased,
              total_consumed: 0,
              total_refunded: 0,
              version: 1,
              updated_at: new Date().toISOString(),
            })
            .select()
          if (retryInsertErr) throw new Error(retryInsertErr.message)
          if (retryInsert && retryInsert.length > 0) finalBalance = retryInsert[0].current_balance
        } else {
          throw new Error(`Failed to create credits entry: ${insertErr.message}`)
        }
      } else if (insertRows && insertRows.length > 0) {
        finalBalance = insertRows[0].current_balance
      }
    }

    // 3. Log ledger transaction with description 'Credits by Admin'
    const txPayload = {
      user_id: targetUserId,
      transaction_type: 'BONUS',
      amount: amount,
      balance_after: finalBalance,
      description: 'Credits by Admin',
      metadata: {
        admin_email: adminEmail,
        user_email: rawEmail,
        note: note,
        granted_at: new Date().toISOString(),
      },
    }

    const { error: txErr } = await clientToUse.from('rb_credit_transactions').insert(txPayload)
    if (txErr && isTargetAdmin) {
      await supabase.from('rb_credit_transactions').insert(txPayload)
    }

    // 4. Log in rb_user_history with title 'Credits by Admin'
    const histPayload = {
      user_id: targetUserId,
      service_type: 'CREDIT_GRANT',
      title: 'Credits by Admin',
      status: 'COMPLETED',
      credits_used: -amount,
      details: {
        admin_email: adminEmail,
        user_email: rawEmail,
        note: note,
        amount: amount,
        balance_after: finalBalance,
      },
    }

    const { error: histErr } = await clientToUse.from('rb_user_history').insert(histPayload)
    if (histErr && isTargetAdmin) {
      await supabase.from('rb_user_history').insert(histPayload)
    }

    return NextResponse.json({
      success: true,
      message: `Successfully granted ${amount} credits to ${rawEmail}.`,
      user: {
        user_id: targetUserId,
        email: rawEmail,
        amount,
        previous_balance: currentBalance,
        new_balance: finalBalance,
        note,
      },
    })
  } catch (error: any) {
    console.error('[admin/credits/add] Error:', error)
    return NextResponse.json(
      { error: error.message || 'An unexpected error occurred while adding credits.' },
      { status: 500 }
    )
  }
}