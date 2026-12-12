'use client'
import { useActionState } from 'react'
import { updateProfile } from '@/app/actions/account'
import { Field, Input } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { FormMessage } from '@/components/ui/form-message'
import type { Profile } from '@/lib/types'

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action] = useActionState(updateProfile, null)
  const fe = state?.fieldErrors
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="姓名" htmlFor="full_name" error={fe?.full_name} required>
          <Input id="full_name" name="full_name" defaultValue={profile.full_name} required />
        </Field>
        <Field label="手機" htmlFor="phone" error={fe?.phone}>
          <Input id="phone" name="phone" type="tel" defaultValue={profile.phone ?? ''} />
        </Field>
        <Field label="公司名稱" htmlFor="company_name" error={fe?.company_name}>
          <Input id="company_name" name="company_name" defaultValue={profile.company_name ?? ''} />
        </Field>
        <Field label="統一編號" htmlFor="tax_id" error={fe?.tax_id}>
          <Input id="tax_id" name="tax_id" inputMode="numeric" maxLength={8} defaultValue={profile.tax_id ?? ''} />
        </Field>
        <Field label="LINE User ID（接收 LINE 通知）" htmlFor="line_user_id" error={fe?.line_user_id} hint="加入官方 LINE 後由客服提供" className="sm:col-span-2">
          <Input id="line_user_id" name="line_user_id" defaultValue={profile.line_user_id ?? ''} />
        </Field>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="marketing_opt_in" defaultChecked={profile.marketing_opt_in} className="size-4 accent-obsidian" />
        接收活動與優惠資訊
      </label>
      <SubmitButton>儲存</SubmitButton>
    </form>
  )
}
