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
      return NextResponse.json({ isAdmin: false }, { status: 404 })
    }

    const isAdmin = isAdminEmail(user.email)
    if (!isAdmin) {
      return NextResponse.json({ isAdmin: false }, { status: 404 })
    }

    return NextResponse.json({
      isAdmin: true,
      email: user.email,
    })
  } catch {
    return NextResponse.json({ isAdmin: false }, { status: 404 })
  }
}
