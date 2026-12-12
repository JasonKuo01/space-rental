'use server'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { fieldErrors, loginSchema, registerSchema } from '@/lib/validation'
import { SITE_URL } from '@/lib/env'
import { rateLimit } from '@/lib/rate-limit'
import { safeNext } from '@/lib/utils'
import type { ActionState } from '@/lib/types'

async function clientIp() {
  const h = await headers()
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
}

export async function login(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) }
  if (!rateLimit(`login:${await clientIp()}`, 10, 60_000)) return { error: '嘗試次數過多，請稍後再試' }
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)
  if (error) {
    if (error.message.includes('Email not confirmed')) return { error: '請先至信箱點擊驗證連結完成註冊' }
    return { error: 'Email 或密碼錯誤' }
  }
  redirect(safeNext(form.get('next') as string))
}

export async function register(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) }
  if (!rateLimit(`register:${await clientIp()}`, 5, 60_000)) return { error: '嘗試次數過多，請稍後再試' }
  const { email, password, full_name, phone, marketing_opt_in } = parsed.data
  const next = safeNext(form.get('next') as string)
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name, phone, marketing_opt_in: marketing_opt_in === 'on' },
      emailRedirectTo: `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  })
  if (error) {
    if (error.message.toLowerCase().includes('registered')) return { error: '此 Email 已註冊，請直接登入' }
    return { error: '註冊失敗：' + error.message }
  }
  if (data.session) redirect(next)
  return { ok: true, message: `驗證信已寄至 ${email}，請點擊信中連結完成註冊。` }
}

export async function requestPasswordReset(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get('email') ?? '').trim()
  if (!/^\S+@\S+\.\S+$/.test(email)) return { fieldErrors: { email: ['Email 格式不正確'] } }
  if (!rateLimit(`reset:${await clientIp()}`, 3, 60_000)) return { error: '嘗試次數過多，請稍後再試' }
  const supabase = await createClient()
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${SITE_URL}/auth/callback?next=/reset-password` })
  // 不透露帳號是否存在
  return { ok: true, message: '若此 Email 已註冊，您將收到重設密碼連結。' }
}

export async function updatePassword(_: ActionState, form: FormData): Promise<ActionState> {
  const password = String(form.get('password') ?? '')
  if (password.length < 8) return { fieldErrors: { password: ['密碼至少 8 個字元'] } }
  if (password !== form.get('confirm')) return { fieldErrors: { confirm: ['兩次密碼不一致'] } }
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: '更新失敗，連結可能已過期，請重新申請' }
  redirect('/account?password=updated')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}
