'use server'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getSessionUser } from '@/lib/auth'

export async function toggleFavorite(spaceId: string, path: string) {
  const user = await getSessionUser()
  if (!user) return { ok: false, needLogin: true }
  const supabase = await createClient()
  const { data } = await supabase.from('favorites').select('space_id').eq('user_id', user.id).eq('space_id', spaceId).maybeSingle()
  if (data) await supabase.from('favorites').delete().eq('user_id', user.id).eq('space_id', spaceId)
  else await supabase.from('favorites').insert({ user_id: user.id, space_id: spaceId })
  revalidatePath(path)
  revalidatePath('/account/favorites')
  return { ok: true, favorited: !data }
}
