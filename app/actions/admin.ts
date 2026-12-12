'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { assertRole } from '@/lib/auth'
import { slugify } from '@/lib/utils'
import type { ActionState } from '@/lib/types'

async function audit(actor: string, action: string, entity: string, entityId: string, data?: unknown) {
  await createAdminClient().from('audit_logs').insert({ actor_id: actor, action, entity, entity_id: entityId, data: data ?? null })
}

function err(e: { message?: string; code?: string } | null) {
  if (!e) return '操作失敗'
  if (e.code === '23505') return '代稱已存在'
  return /[一-鿿]/.test(e.message ?? '') ? e.message! : `操作失敗（${e.message}）`
}

export async function adminSpaceAction(form: FormData) {
  const me = await assertRole('admin')
  const id = String(form.get('id'))
  const op = String(form.get('op'))
  const supabase = await createClient()
  const patch: Record<string, unknown> =
    op === 'publish' ? { status: 'published' } :
    op === 'reject' ? { status: 'draft' } :
    op === 'suspend' ? { status: 'suspended' } :
    op === 'archive' ? { status: 'archived' } :
    op === 'feature' ? { is_featured: true } :
    op === 'unfeature' ? { is_featured: false } : {}
  if (!Object.keys(patch).length) return
  const { error } = await supabase.from('spaces').update(patch).eq('id', id)
  if (error) throw new Error(err(error))
  await audit(me.id, `space.${op}`, 'space', id)
  revalidatePath('/admin/spaces')
  revalidatePath('/')
}

export async function assignManager(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await assertRole('admin')
  const spaceId = String(form.get('space_id'))
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  const supabase = await createClient()
  const { data: user } = await supabase.from('profiles').select('id, role').eq('email', email).maybeSingle()
  if (!user) return { error: '找不到此 Email 的會員，請先請對方註冊' }
  if (user.role === 'member') await supabase.from('profiles').update({ role: 'host' }).eq('id', user.id)
  const { error } = await supabase.from('space_managers').upsert({ space_id: spaceId, user_id: user.id, role: 'owner' })
  if (error) return { error: err(error) }
  await audit(me.id, 'space.assign_manager', 'space', spaceId, { email })
  revalidatePath('/admin/spaces')
  return { ok: true, message: `已將 ${email} 設為場地管理者` }
}

export async function removeManager(form: FormData) {
  const me = await assertRole('admin')
  const supabase = await createClient()
  await supabase.from('space_managers').delete().eq('space_id', String(form.get('space_id'))).eq('user_id', String(form.get('user_id')))
  await audit(me.id, 'space.remove_manager', 'space', String(form.get('space_id')), { user: form.get('user_id') })
  revalidatePath('/admin/spaces')
}

export async function setUserRole(form: FormData) {
  const me = await assertRole('admin')
  const id = String(form.get('id'))
  const role = String(form.get('role'))
  if (!['member', 'host', 'admin'].includes(role)) return
  if (id === me.id && role !== 'admin') throw new Error('不能移除自己的管理者權限')
  const supabase = await createClient()
  const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
  if (error) throw new Error(err(error))
  await audit(me.id, 'user.role', 'profile', id, { role })
  revalidatePath('/admin/users')
}

export async function processRefund(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await assertRole('admin')
  const id = String(form.get('id'))
  const status = String(form.get('status'))
  if (!['completed', 'rejected'].includes(status)) return { error: '狀態錯誤' }
  const supabase = await createClient()
  const { data: refund, error } = await supabase
    .from('refunds')
    .update({ status, processed_by: me.id, processed_at: new Date().toISOString(), note: String(form.get('note') ?? '') || null })
    .eq('id', id)
    .eq('status', 'pending')
    .select('payment_id, amount')
    .maybeSingle()
  if (error) return { error: err(error) }
  if (status === 'completed' && refund?.payment_id) {
    await createAdminClient().from('payments').update({ status: 'refunded' }).eq('id', refund.payment_id)
  }
  await audit(me.id, `refund.${status}`, 'refund', id)
  revalidatePath('/admin/refunds')
  return { ok: true, message: status === 'completed' ? '已標記退款完成' : '已駁回' }
}

const locationSchema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().min(1),
  name: z.string().trim().min(1, '請輸入據點名稱'),
  city: z.string().trim().min(1),
  district: z.string().trim().min(1),
  address: z.string().trim().min(1, '請輸入地址'),
  lat: z.coerce.number().optional().or(z.literal('')),
  lng: z.coerce.number().optional().or(z.literal('')),
  transit_info: z.string().trim().optional(),
  parking_info: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  is_partner: z.string().optional(),
  is_active: z.string().optional(),
  sort_order: z.coerce.number().int().optional(),
})

export async function saveLocation(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await assertRole('admin')
  const parsed = locationSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? '欄位錯誤' }
  const { id, lat, lng, is_partner, is_active, ...d } = parsed.data
  const row = { ...d, slug: slugify(d.slug), lat: lat === '' ? null : lat, lng: lng === '' ? null : lng, is_partner: is_partner === 'on', is_active: is_active === 'on' }
  const supabase = await createClient()
  const { error } = id ? await supabase.from('locations').update(row).eq('id', id) : await supabase.from('locations').insert(row)
  if (error) return { error: err(error) }
  await audit(me.id, id ? 'location.update' : 'location.create', 'location', id ?? row.slug)
  revalidatePath('/admin/locations')
  return { ok: true, message: '據點已儲存' }
}

export async function saveCategory(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('admin')
  const id = String(form.get('id') ?? '')
  const row = {
    slug: slugify(String(form.get('slug') ?? '')),
    name: String(form.get('name') ?? '').trim(),
    tagline: String(form.get('tagline') ?? '').trim() || null,
    description: String(form.get('description') ?? '').trim() || null,
    seo_title: String(form.get('seo_title') ?? '').trim() || null,
    seo_description: String(form.get('seo_description') ?? '').trim() || null,
    hero_image: String(form.get('hero_image') ?? '').trim() || null,
    icon: String(form.get('icon') ?? '').trim() || null,
    sort_order: Number(form.get('sort_order') || 0),
    is_active: form.get('is_active') === 'on',
  }
  if (!row.slug || !row.name) return { error: '請填寫名稱與代稱' }
  const supabase = await createClient()
  const { error } = id ? await supabase.from('categories').update(row).eq('id', id) : await supabase.from('categories').insert(row)
  if (error) return { error: err(error) }
  revalidatePath('/admin/categories')
  return { ok: true, message: '分類已儲存' }
}

export async function saveAmenity(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('admin')
  const id = String(form.get('id') ?? '')
  const row = {
    slug: slugify(String(form.get('slug') ?? '')),
    name: String(form.get('name') ?? '').trim(),
    icon: String(form.get('icon') ?? '').trim() || null,
    group_name: String(form.get('group_name') ?? '').trim() || '基本設備',
    sort_order: Number(form.get('sort_order') || 0),
  }
  if (!row.slug || !row.name) return { error: '請填寫名稱與代稱' }
  const supabase = await createClient()
  const { error } = id ? await supabase.from('amenities').update(row).eq('id', id) : await supabase.from('amenities').insert(row)
  if (error) return { error: err(error) }
  revalidatePath('/admin/amenities')
  return { ok: true, message: '設備已儲存' }
}

export async function deleteAmenity(form: FormData) {
  await assertRole('admin')
  const supabase = await createClient()
  await supabase.from('amenities').delete().eq('id', String(form.get('id')))
  revalidatePath('/admin/amenities')
}

export async function moderateReview(form: FormData) {
  const me = await assertRole('admin')
  const id = String(form.get('id'))
  const op = String(form.get('op'))
  const supabase = await createClient()
  if (op === 'delete') await supabase.from('reviews').delete().eq('id', id)
  else if (op === 'approved' || op === 'rejected') await supabase.from('reviews').update({ status: op }).eq('id', id)
  await audit(me.id, `review.${op}`, 'review', id)
  revalidatePath('/admin/reviews')
}

export async function saveGlobalFaq(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('admin')
  const id = String(form.get('id') ?? '')
  const row = {
    topic: String(form.get('topic') ?? 'general'),
    question: String(form.get('question') ?? '').trim(),
    answer: String(form.get('answer') ?? '').trim(),
    sort_order: Number(form.get('sort_order') || 0),
    is_active: form.get('is_active') === 'on',
  }
  if (!row.question || !row.answer) return { error: '請填寫問題與回答' }
  const supabase = await createClient()
  const { error } = id ? await supabase.from('faqs').update(row).eq('id', id) : await supabase.from('faqs').insert(row)
  if (error) return { error: err(error) }
  revalidatePath('/admin/faqs')
  return { ok: true, message: '已儲存' }
}

export async function deleteGlobalFaq(form: FormData) {
  await assertRole('admin')
  const supabase = await createClient()
  await supabase.from('faqs').delete().eq('id', String(form.get('id')))
  revalidatePath('/admin/faqs')
}

export async function updateInquiry(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('admin')
  const supabase = await createClient()
  const { error } = await supabase
    .from('inquiries')
    .update({ status: String(form.get('status')), admin_note: String(form.get('admin_note') ?? '') || null })
    .eq('id', String(form.get('id')))
  if (error) return { error: err(error) }
  revalidatePath('/admin/inquiries')
  return { ok: true, message: '已更新' }
}
