'use client'
import Link from 'next/link'
import { useActionState } from 'react'
import { register } from '@/app/actions/auth'
import { Field, Input } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { FormMessage } from '@/components/ui/form-message'

export function RegisterForm({ next }: { next: string }) {
  const [state, action] = useActionState(register, null)
  if (state?.ok) return <FormMessage state={state} />
  const fe = state?.fieldErrors
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next} />
      <Field label="姓名" htmlFor="full_name" error={fe?.full_name} required>
        <Input id="full_name" name="full_name" autoComplete="name" required />
      </Field>
      <Field label="Email" htmlFor="email" error={fe?.email} required>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="手機" htmlFor="phone" error={fe?.phone} required>
        <Input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="0912-345-678" required />
      </Field>
      <Field label="密碼" htmlFor="password" error={fe?.password} hint="至少 8 個字元" required>
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="確認密碼" htmlFor="confirm" error={fe?.confirm} required>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      </Field>
      <div className="space-y-2 text-sm">
        <label className="flex items-start gap-2">
          <input type="checkbox" name="agree" className="mt-1 size-4 accent-obsidian" />
          <span>
            我已閱讀並同意 <Link href="/legal/terms" target="_blank" className="text-terracotta underline">服務條款</Link> 與{' '}
            <Link href="/legal/privacy" target="_blank" className="text-terracotta underline">隱私權政策</Link>
          </span>
        </label>
        {fe?.agree && <p className="text-destructive">{fe.agree[0]}</p>}
        <label className="flex items-start gap-2">
          <input type="checkbox" name="marketing_opt_in" className="mt-1 size-4 accent-obsidian" />
          <span>我願意收到活動與優惠資訊</span>
        </label>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="註冊中…">註冊</SubmitButton>
    </form>
  )
}
