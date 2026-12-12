import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { Profile } from '@/lib/types'

/** 目前使用者可管理的場地 id（管理者可管理全部） */
export async function managedSpaceIds(profile: Profile) {
  const supabase = await createClient()
  if (profile.role === 'admin') {
    const { data } = await supabase.from('spaces').select('id')
    return (data ?? []).map((r) => r.id as string)
  }
  const { data } = await supabase.from('space_managers').select('space_id').eq('user_id', profile.id)
  return (data ?? []).map((r) => r.space_id as string)
}

export const NONE = ['00000000-0000-0000-0000-000000000000']
