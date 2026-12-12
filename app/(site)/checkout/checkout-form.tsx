'use client'
import Link from 'next/link'
import { useActionState, useState } from 'react'
import { createBooking } from '@/app/actions/booking'
import { Field, Input, Select, Textarea } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { FormMessage } from '@/components/ui/form-message'

const PURPOSES = ['會議', '工作坊', '課程／教育訓練', '讀書會', '講座／演講', '品牌活動', '拍攝', '私人聚會', '其他']

export function CheckoutForm(p: {
  spaceId: string
  planId: string
  date: string
  start: string
  end: string
  attendees: number
  instantBook: boolean
  defaults: { name: string; phone: string; email: string; company: string; taxId: string }
}) {
  const [state, action] = useActionState(createBooking, null)
  const [invoice, setInvoice] = useState<'personal' | 'company'>(p.defaults.taxId ? 'company' : 'personal')
  const fe = state?.fieldErrors
  return (
    <form action={action} className="space-y-8" noValidate>
      <FormMessage state={state} />
      {['space_id', 'plan_id', 'date', 'start', 'end', 'attendees'].map((k) => (
        <input key={k} type="hidden" name={k} value={String({ space_id: p.spaceId, plan_id: p.planId, date: p.date, start: p.start, end: p.end, attendees: p.attendees }[k])} />
      ))}

      <section className="rounded-xl border border-border bg-white p-6">
        <h2 className="text-lg font-semibold">聯絡人資訊</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="聯絡人姓名" htmlFor="contact_name" error={fe?.contact_name} required>
            <Input id="contact_name" name="contact_name" defaultValue={p.defaults.name} autoComplete="name" required />
          </Field>
          <Field label="手機" htmlFor="contact_phone" error={fe?.contact_phone} required>
            <Input id="contact_phone" name="contact_phone" type="tel" defaultValue={p.defaults.phone} autoComplete="tel" required />
          </Field>
          <Field label="Email（接收確認信）" htmlFor="contact_email" error={fe?.contact_email} required className="sm:col-span-2">
            <Input id="contact_email" name="contact_email" type="email" defaultValue={p.defaults.email} autoComplete="email" required />
          </Field>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-white p-6">
        <h2 className="text-lg font-semibold">活動資訊</h2>
        <div className="mt-5 grid gap-5">
          <Field label="活動類型" htmlFor="purpose" error={fe?.purpose}>
            <Select id="purpose" name="purpose" defaultValue="">
              <option value="">請選擇</option>
              {PURPOSES.map((x) => <option key={x}>{x}</option>)}
            </Select>
          </Field>
          <Field label="備註（布置需求、提早進場等）" htmlFor="note" error={fe?.note}>
            <Textarea id="note" name="note" maxLength={1000} />
          </Field>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-white p-6">
        <h2 className="text-lg font-semibold">發票資訊</h2>
        <div className="mt-4 flex gap-6">
          {(['personal', 'company'] as const).map((t) => (
            <label key={t} className="flex items-center gap-2">
              <input type="radio" name="invoice_type" value={t} checked={invoice === t} onChange={() => setInvoice(t)} className="size-4 accent-obsidian" />
              {t === 'personal' ? '個人（電子發票）' : '公司（三聯式／統編）'}
            </label>
          ))}
        </div>
        {invoice === 'company' && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="公司抬頭" htmlFor="company_name" error={fe?.company_name} required>
              <Input id="company_name" name="company_name" defaultValue={p.defaults.company} required />
            </Field>
            <Field label="統一編號" htmlFor="tax_id" error={fe?.tax_id} required>
              <Input id="tax_id" name="tax_id" inputMode="numeric" maxLength={8} defaultValue={p.defaults.taxId} required />
            </Field>
          </div>
        )}
      </section>

      <div className="space-y-4">
        <label className="flex items-start gap-2">
          <input type="checkbox" name="agree" className="mt-1.5 size-4 accent-obsidian" />
          <span>
            我已閱讀並同意場地租借規範、<Link href="/legal/cancellation" target="_blank" className="text-terracotta underline">取消與退款政策</Link>及
            <Link href="/legal/terms" target="_blank" className="text-terracotta underline">服務條款</Link>
          </span>
        </label>
        {fe?.agree && <p className="text-sm text-destructive">{fe.agree[0]}</p>}
        <SubmitButton size="lg" variant="gold" className="w-full sm:w-auto" pendingText="建立預約中…">
          {p.instantBook ? '確認預約並前往付款' : '送出預約申請'}
        </SubmitButton>
        <p className="text-sm text-muted-foreground">
          {p.instantBook ? '送出後將為您保留時段 15 分鐘，請於時限內完成付款。' : '此場地需場地方確認，核准後將以 Email 通知您於 48 小時內付款。'}
        </p>
      </div>
    </form>
  )
}
