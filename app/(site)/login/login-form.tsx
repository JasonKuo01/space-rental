'use client'
import Link from 'next/link'
import { useActionState } from 'react'
import { login } from '@/app/actions/auth'
import { Field, Input } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { FormMessage } from '@/components/ui/form-message'

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(login, null)
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next} />
      <Field label="Email" htmlFor="email" error={state?.fieldErrors?.email} required>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="密碼" htmlFor="password" error={state?.fieldErrors?.password} required>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <div className="text-right text-sm">
        <Link href="/forgot-password" className="text-terracotta hover:underline">忘記密碼？</Link>
      </div>
      <SubmitButton className="w-full" size="lg" pendingText="登入中…">登入</SubmitButton>
    </form>
  )
}
