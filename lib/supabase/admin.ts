import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { SUPABASE_URL } from '@/lib/env'

/**
 * Service role client：略過 RLS，只能在伺服器端使用（金流回呼、排程、通知）。
 * 絕不可傳到瀏覽器。
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) throw new Error('缺少 SUPABASE_SERVICE_ROLE_KEY 環境變數')
  return createSupabaseClient(SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
