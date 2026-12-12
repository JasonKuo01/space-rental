import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/env'
import type { Profile, UserRole } from '@/lib/types'

export const getSessionUser = cache(async () => {
  if (!isSupabaseConfigured()) return null
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
})

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getSessionUser()
  if (!user) return null
  const supabase = await createClient()
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
  return (data as Profile) ?? null
})

export async function requireUser(next = '/account') {
  const profile = await getProfile()
  if (!profile) redirect(`/login?next=${encodeURIComponent(next)}`)
  return profile
}

const RANK: Record<UserRole, number> = { member: 0, host: 1, admin: 2 }

export async function requireRole(role: UserRole, next?: string) {
  const profile = await requireUser(next)
  if (RANK[profile.role] < RANK[role]) redirect('/account?denied=1')
  return profile
}

/** 供 server action 使用：未授權時拋錯而非導頁 */
export async function assertRole(role: UserRole) {
  const profile = await getProfile()
  if (!profile) throw new Error('請先登入')
  if (RANK[profile.role] < RANK[role]) throw new Error('沒有權限執行此操作')
  return profile
}
