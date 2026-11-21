import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail } from '@/lib/admin'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user || !user.email) {
      return NextResponse.json({ isAdmin: false, email: null })
    }

    const isAdmin = isAdminEmail(user.email)

    return NextResponse.json({
      isAdmin,
      email: user.email,
    })
  } catch (error: any) {
    return NextResponse.json({ isAdmin: false, error: error.message }, { status: 500 })
  }
}
