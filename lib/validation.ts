import { z } from 'zod'

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(09\d{2}-?\d{3}-?\d{3}|0\d{1,2}-?\d{6,8}(#\d+)?|\+?886\d{8,9})$/, '請輸入有效的電話號碼')

export const taxIdSchema = z.string().trim().regex(/^\d{8}$/, '統一編號為 8 碼數字')

/** 台灣統一編號檢查碼驗證（2023 新制：除數 5） */
export function isValidTaxId(id: string) {
  if (!/^\d{8}$/.test(id)) return false
  const w = [1, 2, 1, 2, 1, 2, 4, 1]
  let sum = 0
  for (let i = 0; i < 8; i++) {
    const p = Number(id[i]) * w[i]
    sum += Math.floor(p / 10) + (p % 10)
  }
  return sum % 5 === 0 || (id[6] === '7' && (sum + 1) % 5 === 0)
}

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(1, '請輸入姓名').max(50),
    email: z.string().trim().email('Email 格式不正確'),
    phone: phoneSchema,
    password: z.string().min(8, '密碼至少 8 個字元').max(72),
    confirm: z.string(),
    agree: z.literal('on', { message: '請同意服務條款與隱私權政策' }),
    marketing_opt_in: z.string().optional(),
  })
  .refine((d) => d.password === d.confirm, { message: '兩次密碼不一致', path: ['confirm'] })

export const loginSchema = z.object({
  email: z.string().trim().email('Email 格式不正確'),
  password: z.string().min(1, '請輸入密碼'),
})

export const bookingSchema = z
  .object({
    space_id: z.string().uuid(),
    plan_id: z.string().uuid().optional().or(z.literal('')),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '請選擇日期'),
    start: z.string().regex(/^\d{2}:\d{2}$/, '請選擇開始時間'),
    end: z.string().regex(/^\d{2}:\d{2}$/, '請選擇結束時間'),
    attendees: z.coerce.number().int().min(1, '請輸入人數').max(1000),
    contact_name: z.string().trim().min(1, '請輸入聯絡人姓名').max(50),
    contact_phone: phoneSchema,
    contact_email: z.string().trim().email('Email 格式不正確'),
    purpose: z.string().trim().max(100).optional(),
    invoice_type: z.enum(['personal', 'company']),
    company_name: z.string().trim().max(100).optional(),
    tax_id: z.string().trim().optional(),
    note: z.string().trim().max(1000).optional(),
    agree: z.literal('on', { message: '請閱讀並同意租借規範與取消政策' }),
  })
  .superRefine((d, ctx) => {
    if (d.invoice_type === 'company') {
      if (!d.company_name) ctx.addIssue({ code: 'custom', path: ['company_name'], message: '請輸入公司抬頭' })
      if (!d.tax_id || !isValidTaxId(d.tax_id))
        ctx.addIssue({ code: 'custom', path: ['tax_id'], message: '統一編號格式不正確' })
    }
  })

export const inquirySchema = z.object({
  kind: z.enum(['enterprise', 'contact', 'partner']),
  name: z.string().trim().min(1, '請輸入姓名').max(50),
  company: z.string().trim().max(100).optional(),
  email: z.string().trim().email('Email 格式不正確'),
  phone: z.string().trim().max(30).optional(),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  attendees: z.coerce.number().int().min(0).max(10000).optional(),
  message: z.string().trim().min(10, '請至少輸入 10 個字說明需求').max(3000),
  website: z.string().max(0).optional(), // honeypot
})

export const reviewSchema = z.object({
  booking_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  content: z.string().trim().min(10, '請至少輸入 10 個字').max(2000),
})

export function fieldErrors(err: z.ZodError) {
  return err.flatten().fieldErrors as Record<string, string[]>
}
