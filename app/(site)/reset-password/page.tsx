'use client'
import { useActionState } from 'react'
import { updatePassword } from '@/app/actions/auth'
import { Field, Input } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { FormMessage } from '@/components/ui/form-message'

export default function ResetPasswordPage() {
  const [state, action] = useActionState(updatePassword, null)
  return (
    <div className="container flex justify-center py-16">
      <div className="w-full max-w-md">
        <h1 className="text-center font-serif text-3xl font-semibold">設定新密碼</h1>
        <form action={action} className="mt-8 space-y-5 rounded-xl border border-border bg-white p-6 sm:p-8" noValidate>
          <FormMessage state={state} />
          <Field label="新密碼" htmlFor="password" error={state?.fieldErrors?.password} hint="至少 8 個字元" required>
            <Input id="password" name="password" type="password" autoComplete="new-password" required />
          </Field>
          <Field label="確認新密碼" htmlFor="confirm" error={state?.fieldErrors?.confirm} required>
            <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
          </Field>
          <SubmitButton className="w-full" size="lg">更新密碼</SubmitButton>
        </form>
      </div>
    </div>
  )
}
