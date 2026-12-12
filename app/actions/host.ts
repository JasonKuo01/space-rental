'use server'
import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { assertRole } from '@/lib/auth'
import { fieldErrors } from '@/lib/validation'
import { notifyBookingById } from '@/lib/notify'
import { STORAGE_BUCKET } from '@/lib/env'
import { slugify, taipeiISO } from '@/lib/utils'
import type { ActionState } from '@/lib/types'

function dbError(e: { message?: string; code?: string } | null, fallback = '儲存失敗') {
  if (!e) return fallback
  if (e.code === '23505') return '代稱（網址）已被使用，請換一個'
  if (/[一-鿿]/.test(e.message ?? '')) return e.message!
  return `${fallback}（${e.message}）`
}

const lines = (v: string | undefined) => (v ?? '').split('\n').map((s) => s.trim()).filter(Boolean)

const spaceSchema = z.object({
  name: z.string().trim().min(1, '請輸入場地名稱').max(60),
  slug: z.string().trim().max(60).optional(),
  location_id: z.string().uuid('請選擇據點'),
  subtitle: z.string().trim().max(80).optional(),
  summary: z.string().trim().max(300).optional(),
  description: z.string().trim().max(5000).optional(),
  highlights: z.string().optional(),
  area_ping: z.coerce.number().min(0).max(10000).optional(),
  capacity_min: z.coerce.number().int().min(1),
  capacity_max: z.coerce.number().int().min(1),
  layouts: z.string().optional(),
  floor_info: z.string().trim().max(60).optional(),
  floor_plan_url: z.string().trim().url().optional().or(z.literal('')),
  panorama_url: z.string().trim().url().optional().or(z.literal('')),
  rules: z.string().trim().max(5000).optional(),
  cancellation_policy: z.enum(['flexible', 'moderate', 'strict']),
  base_hourly_price: z.coerce.number().int().min(0),
  min_hours: z.coerce.number().min(0.5).max(24),
  max_hours: z.coerce.number().min(0.5).max(24),
  buffer_minutes: z.coerce.number().int().min(0).max(240),
  lead_hours: z.coerce.number().int().min(0).max(720),
  max_advance_days: z.coerce.number().int().min(1).max(730),
  instant_book: z.string().optional(),
  seo_title: z.string().trim().max(70).optional(),
  seo_description: z.string().trim().max(160).optional(),
})

function parseLayouts(v?: string) {
  // 每行「名稱:人數」
  return lines(v)
    .map((l) => {
      const [name, cap] = l.split(/[:：]/)
      return { name: name?.trim(), capacity: Number(cap) }
    })
    .filter((x) => x.name && Number.isFinite(x.capacity) && x.capacity > 0)
}

function spacePayload(d: z.infer<typeof spaceSchema>) {
  return {
    name: d.name,
    location_id: d.location_id,
    subtitle: d.subtitle || null,
    summary: d.summary || null,
    description: d.description || null,
    highlights: lines(d.highlights).slice(0, 6),
    area_ping: d.area_ping ?? null,
    capacity_min: d.capacity_min,
    capacity_max: d.capacity_max,
    layouts: parseLayouts(d.layouts),
    floor_info: d.floor_info || null,
    floor_plan_url: d.floor_plan_url || null,
    panorama_url: d.panorama_url || null,
    rules: d.rules || null,
    cancellation_policy: d.cancellation_policy,
    base_hourly_price: d.base_hourly_price,
    min_hours: d.min_hours,
    max_hours: d.max_hours,
    buffer_minutes: d.buffer_minutes,
    lead_hours: d.lead_hours,
    max_advance_days: d.max_advance_days,
    instant_book: d.instant_book === 'on',
    seo_title: d.seo_title || null,
    seo_description: d.seo_description || null,
  }
}

export async function createSpace(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await assertRole('host')
  const parsed = spaceSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: '請檢查欄位', fieldErrors: fieldErrors(parsed.error) }
  if (parsed.data.capacity_max < parsed.data.capacity_min) return { fieldErrors: { capacity_max: ['最大人數需大於等於最少人數'] } }
  const slug = slugify(parsed.data.slug || '') || `space-${randomUUID().slice(0, 8)}`
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('spaces')
    .insert({ ...spacePayload(parsed.data), slug, status: 'draft', created_by: profile.id })
    .select('id')
    .single()
  if (error) return { error: dbError(error) }
  // 預設營業時間 09:00–21:00 與計時方案，可再調整
  await supabase.from('space_opening_hours').insert([0, 1, 2, 3, 4, 5, 6].map((d) => ({ space_id: data.id, weekday: d, open_time: '09:00', close_time: '21:00' })))
  await supabase.from('space_plans').insert({ space_id: data.id, name: '計時方案', plan_type: 'hourly', price_weekday: parsed.data.base_hourly_price })
  redirect(`/host/spaces/${data.id}?created=1`)
}

export async function updateSpace(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('host')
  const id = String(form.get('id'))
  const parsed = spaceSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: '請檢查欄位', fieldErrors: fieldErrors(parsed.error) }
  if (parsed.data.capacity_max < parsed.data.capacity_min) return { fieldErrors: { capacity_max: ['最大人數需大於等於最少人數'] } }
  const supabase = await createClient()
  const payload: Record<string, unknown> = spacePayload(parsed.data)
  const slug = slugify(parsed.data.slug || '')
  if (slug) payload.slug = slug
  const { error } = await supabase.from('spaces').update(payload).eq('id', id)
  if (error) return { error: dbError(error) }
  revalidatePath(`/host/spaces/${id}`)
  return { ok: true, message: '已儲存' }
}

export async function setSpaceStatus(form: FormData) {
  await assertRole('host')
  const id = String(form.get('id'))
  const status = String(form.get('status'))
  const supabase = await createClient()
  const { error } = await supabase.from('spaces').update({ status }).eq('id', id)
  if (error) throw new Error(dbError(error, '狀態變更失敗'))
  revalidatePath(`/host/spaces/${id}`)
  revalidatePath('/host/spaces')
}

export async function saveTaxonomy(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('host')
  const id = String(form.get('id'))
  const categories = form.getAll('category').map(String)
  const amenities = form.getAll('amenity').map(String)
  const supabase = await createClient()
  await supabase.from('space_categories').delete().eq('space_id', id)
  await supabase.from('space_amenities').delete().eq('space_id', id)
  if (categories.length) {
    const { error } = await supabase.from('space_categories').insert(categories.map((c) => ({ space_id: id, category_id: c })))
    if (error) return { error: dbError(error) }
  }
  if (amenities.length) {
    const { error } = await supabase.from('space_amenities').insert(amenities.map((a) => ({ space_id: id, amenity_id: a })))
    if (error) return { error: dbError(error) }
  }
  revalidatePath(`/host/spaces/${id}`)
  return { ok: true, message: '分類與設備已儲存' }
}

export async function saveOpeningHours(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('host')
  const id = String(form.get('id'))
  const rows: { space_id: string; weekday: number; open_time: string; close_time: string }[] = []
  for (let d = 0; d < 7; d++) {
    if (form.get(`open_${d}`) !== 'on') continue
    const o = String(form.get(`from_${d}`))
    let c = String(form.get(`to_${d}`))
    if (c === '24:00') c = '23:59:59'
    if (!/^\d{2}:\d{2}/.test(o) || !/^\d{2}:\d{2}/.test(c) || c <= o) return { error: `${['週日', '週一', '週二', '週三', '週四', '週五', '週六'][d]}的時間設定有誤` }
    rows.push({ space_id: id, weekday: d, open_time: o, close_time: c })
  }
  const supabase = await createClient()
  await supabase.from('space_opening_hours').delete().eq('space_id', id)
  if (rows.length) {
    const { error } = await supabase.from('space_opening_hours').insert(rows)
    if (error) return { error: dbError(error) }
  }
  revalidatePath(`/host/spaces/${id}`)
  return { ok: true, message: '營業時間已儲存' }
}

const planSchema = z.object({
  space_id: z.string().uuid(),
  plan_id: z.string().optional(),
  name: z.string().trim().min(1, '請輸入方案名稱').max(40),
  description: z.string().trim().max(200).optional(),
  plan_type: z.enum(['hourly', 'package']),
  price_weekday: z.coerce.number().int().min(0),
  price_weekend: z.coerce.number().int().min(0).optional().or(z.literal('')),
  price_evening: z.coerce.number().int().min(0).optional().or(z.literal('')),
  package_start: z.string().optional(),
  package_end: z.string().optional(),
  sort_order: z.coerce.number().int().optional(),
})

export async function savePlan(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('host')
  const parsed = planSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: '請檢查方案欄位', fieldErrors: fieldErrors(parsed.error) }
  const d = parsed.data
  if (d.plan_type === 'package' && (!d.package_start || !d.package_end || d.package_end <= d.package_start)) return { error: '固定時段方案需設定正確的開始與結束時間' }
  const row = {
    space_id: d.space_id,
    name: d.name,
    description: d.description || null,
    plan_type: d.plan_type,
    price_weekday: d.price_weekday,
    price_weekend: d.price_weekend === '' || d.price_weekend === undefined ? null : d.price_weekend,
    price_evening: d.plan_type === 'hourly' && d.price_evening !== '' && d.price_evening !== undefined ? d.price_evening : null,
    package_start: d.plan_type === 'package' ? d.package_start : null,
    package_end: d.plan_type === 'package' ? d.package_end : null,
    sort_order: d.sort_order ?? 0,
  }
  const supabase = await createClient()
  const { error } = d.plan_id ? await supabase.from('space_plans').update(row).eq('id', d.plan_id) : await supabase.from('space_plans').insert(row)
  if (error) return { error: dbError(error) }
  revalidatePath(`/host/spaces/${d.space_id}`)
  return { ok: true, message: '方案已儲存' }
}

export async function togglePlan(form: FormData) {
  await assertRole('host')
  const supabase = await createClient()
  await supabase.from('space_plans').update({ is_active: form.get('active') === 'true' }).eq('id', String(form.get('plan_id')))
  revalidatePath(`/host/spaces/${form.get('space_id')}`)
}

export async function uploadPhotos(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('host')
  const spaceId = String(form.get('space_id'))
  const files = form.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0)
  if (!files.length) return { error: '請選擇照片' }
  const supabase = await createClient()
  const { count } = await supabase.from('space_photos').select('id', { count: 'exact', head: true }).eq('space_id', spaceId)
  let order = count ?? 0
  for (const file of files) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return { error: `${file.name}：僅支援 JPG、PNG、WebP` }
    if (file.size > 8 * 1024 * 1024) return { error: `${file.name}：檔案需小於 8MB` }
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
    const path = `${spaceId}/${randomUUID()}.${ext}`
    const { error: upErr } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, { contentType: file.type, cacheControl: '31536000' })
    if (upErr) return { error: `上傳失敗：${upErr.message}` }
    const { data: pub } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path)
    const { error } = await supabase.from('space_photos').insert({ space_id: spaceId, url: pub.publicUrl, storage_path: path, alt: String(form.get('alt') || '') || null, sort_order: order, is_cover: order === 0 })
    if (error) return { error: dbError(error) }
    order++
  }
  revalidatePath(`/host/spaces/${spaceId}`)
  return { ok: true, message: `已上傳 ${files.length} 張照片` }
}

export async function addPhotoUrl(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('host')
  const spaceId = String(form.get('space_id'))
  const url = String(form.get('url') ?? '').trim()
  if (!/^https:\/\//.test(url)) return { error: '請輸入 https 開頭的圖片網址' }
  const supabase = await createClient()
  const { count } = await supabase.from('space_photos').select('id', { count: 'exact', head: true }).eq('space_id', spaceId)
  const { error } = await supabase.from('space_photos').insert({ space_id: spaceId, url, alt: String(form.get('alt') || '') || null, sort_order: count ?? 0, is_cover: !count })
  if (error) return { error: dbError(error) }
  revalidatePath(`/host/spaces/${spaceId}`)
  return { ok: true, message: '已新增照片' }
}

export async function photoAction(form: FormData) {
  await assertRole('host')
  const spaceId = String(form.get('space_id'))
  const photoId = String(form.get('photo_id'))
  const op = String(form.get('op'))
  const supabase = await createClient()
  if (op === 'cover') {
    await supabase.from('space_photos').update({ is_cover: false }).eq('space_id', spaceId)
    await supabase.from('space_photos').update({ is_cover: true }).eq('id', photoId)
  } else if (op === 'delete') {
    const { data } = await supabase.from('space_photos').select('storage_path').eq('id', photoId).maybeSingle()
    await supabase.from('space_photos').delete().eq('id', photoId)
    if (data?.storage_path) await supabase.storage.from(STORAGE_BUCKET).remove([data.storage_path])
  } else if (op === 'up' || op === 'down') {
    const { data: all } = await supabase.from('space_photos').select('id, sort_order').eq('space_id', spaceId).order('sort_order')
    const list = all ?? []
    const i = list.findIndex((p) => p.id === photoId)
    const j = op === 'up' ? i - 1 : i + 1
    if (i >= 0 && j >= 0 && j < list.length) {
      await supabase.from('space_photos').update({ sort_order: j }).eq('id', list[i].id)
      await supabase.from('space_photos').update({ sort_order: i }).eq('id', list[j].id)
    }
  }
  revalidatePath(`/host/spaces/${spaceId}`)
}

export async function saveFaq(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('host')
  const spaceId = String(form.get('space_id'))
  const question = String(form.get('question') ?? '').trim()
  const answer = String(form.get('answer') ?? '').trim()
  if (!question || !answer) return { error: '請填寫問題與回答' }
  const supabase = await createClient()
  const { error } = await supabase.from('faqs').insert({ space_id: spaceId, topic: 'space', question, answer, sort_order: Number(form.get('sort_order') || 0) })
  if (error) return { error: dbError(error) }
  revalidatePath(`/host/spaces/${spaceId}`)
  return { ok: true, message: '已新增常見問題' }
}

export async function deleteFaq(form: FormData) {
  await assertRole('host')
  const supabase = await createClient()
  await supabase.from('faqs').delete().eq('id', String(form.get('faq_id')))
  revalidatePath(`/host/spaces/${form.get('space_id')}`)
}

export async function addBlackout(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await assertRole('host')
  const spaceId = String(form.get('space_id'))
  const date = String(form.get('date'))
  const endDate = String(form.get('end_date') || date)
  const start = String(form.get('start') || '00:00')
  const end = String(form.get('end') || '24:00')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: '請選擇日期' }
  const startsAt = taipeiISO(date, start)
  const endsAt = taipeiISO(endDate, end)
  if (endsAt <= startsAt) return { error: '結束時間需晚於開始時間' }
  const supabase = await createClient()
  const { count } = await supabase
    .from('bookings')
    .select('id', { count: 'exact', head: true })
    .eq('space_id', spaceId)
    .in('status', ['pending_payment', 'awaiting_approval', 'confirmed'])
    .lt('starts_at', endsAt)
    .gt('blocked_until', startsAt)
  const { error } = await supabase.from('space_blackouts').insert({ space_id: spaceId, starts_at: startsAt, ends_at: endsAt, reason: String(form.get('reason') || '') || null, created_by: profile.id })
  if (error) return { error: dbError(error) }
  revalidatePath('/host/calendar')
  return { ok: true, message: count ? `已封鎖時段。注意：此時段已有 ${count} 筆預約，請另行處理。` : '已封鎖時段' }
}

export async function deleteBlackout(form: FormData) {
  await assertRole('host')
  const supabase = await createClient()
  await supabase.from('space_blackouts').delete().eq('id', String(form.get('id')))
  revalidatePath('/host/calendar')
}

/** 場地方處理預約：核准、婉拒、標記完成、取消（全額退款） */
export async function hostBookingAction(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('host')
  const id = String(form.get('booking_id'))
  const op = String(form.get('op'))
  const note = String(form.get('host_note') ?? '').trim().slice(0, 500) || null
  const supabase = await createClient()
  let error: { message?: string } | null = null
  if (op === 'approve') {
    ;({ error } = await supabase.from('bookings').update({ status: 'pending_payment', host_note: note }).eq('id', id).eq('status', 'awaiting_approval'))
    if (!error) await notifyBookingById('booking_approved', id)
  } else if (op === 'reject') {
    ;({ error } = await supabase.from('bookings').update({ status: 'rejected', host_note: note }).eq('id', id).eq('status', 'awaiting_approval'))
    if (!error) await notifyBookingById('booking_rejected', id)
  } else if (op === 'complete') {
    ;({ error } = await supabase.from('bookings').update({ status: 'completed' }).eq('id', id).eq('status', 'confirmed'))
  } else if (op === 'note') {
    ;({ error } = await supabase.from('bookings').update({ host_note: note }).eq('id', id))
  } else if (op === 'cancel') {
    ;({ error } = await supabase.rpc('cancel_booking', { p_booking_id: id, p_reason: note ?? '場地方取消' }))
    if (!error) await notifyBookingById('booking_cancelled', id, { notifyAdmin: true })
  }
  if (error) return { error: dbError(error, '操作失敗') }
  revalidatePath(`/host/bookings/${id}`)
  revalidatePath(`/admin/bookings/${id}`)
  return { ok: true, message: '已更新' }
}

export async function replyReview(_: ActionState, form: FormData): Promise<ActionState> {
  await assertRole('host')
  const supabase = await createClient()
  const { error } = await supabase.from('reviews').update({ host_reply: String(form.get('reply') ?? '').trim() || null }).eq('id', String(form.get('review_id')))
  if (error) return { error: dbError(error) }
  revalidatePath('/host/reviews')
  return { ok: true, message: '已回覆' }
}
