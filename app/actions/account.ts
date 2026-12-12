'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { fieldErrors, isValidTaxId, phoneSchema } from '@/lib/validation'
import type { ActionState } from '@/lib/types'

const schema = z.object({
  full_name: z.string().trim().min(1, '請輸入姓名').max(50),
  phone: phoneSchema.or(z.literal('')),
  company_name: z.string().trim().max(100).optional(),
  tax_id: z.string().trim().refine((v) => v === '' || isValidTaxId(v), '統一編號格式不正確').optional(),
  line_user_id: z.string().trim().max(64).optional(),
  marketing_opt_in: z.string().optional(),
})

export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await getProfile()
  if (!profile) return { error: '請先登入' }
  const parsed = schema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) }
  const d = parsed.data
  const supabase = await createClient()
  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: d.full_name,
      phone: d.phone || null,
      company_name: d.company_name || null,
      tax_id: d.tax_id || null,
      line_user_id: d.line_user_id || null,
      marketing_opt_in: d.marketing_opt_in === 'on',
    })
    .eq('id', profile.id)
  if (error) return { error: '儲存失敗，請稍後再試' }
  revalidatePath('/account', 'layout')
  return { ok: true, message: '會員資料已更新' }
}
