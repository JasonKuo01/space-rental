import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

/** 排程：釋放逾時保留、將已結束預約標為完成。Vercel Cron 會帶 Authorization: Bearer CRON_SECRET */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }
  const admin = createAdminClient()
  const [expired, completed] = await Promise.all([admin.rpc('expire_stale_bookings'), admin.rpc('complete_past_bookings')])
  return NextResponse.json({ expired: expired.data ?? 0, completed: completed.data ?? 0, error: expired.error?.message ?? completed.error?.message })
}
