'use client'
import { useActionState } from 'react'
import { requestPasswordReset } from '@/app/actions/auth'
import { Field, Input } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { FormMessage } from '@/components/ui/form-message'

export default function ForgotPasswordPage() {
  const [state, action] = useActionState(requestPasswordReset, null)
  return (
    <div className="container flex justify-center py-16">
      <div className="w-full max-w-md">
        <h1 className="text-center font-serif text-3xl font-semibold">忘記密碼</h1>
        <p className="mt-2 text-center text-muted-foreground">輸入註冊 Email，我們將寄送重設密碼連結</p>
        <form action={action} className="mt-8 space-y-5 rounded-xl border border-border bg-white p-6 sm:p-8" noValidate>
          <FormMessage state={state} />
          <Field label="Email" htmlFor="email" error={state?.fieldErrors?.email} required>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </Field>
          <SubmitButton className="w-full" size="lg">寄送重設連結</SubmitButton>
        </form>
      </div>
    </div>
  )
}
