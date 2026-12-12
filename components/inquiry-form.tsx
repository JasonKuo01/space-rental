'use client'
import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { Field, Input, Select, Textarea } from './ui/input'
import { Button } from './ui/button'
import { Alert } from './ui/card'
import { track } from './track'

type Kind = 'enterprise' | 'contact' | 'partner'

export function InquiryForm({ defaultKind = 'enterprise', showKind = true }: { defaultKind?: Kind; showKind?: boolean }) {
  const [kind, setKind] = useState<Kind>(defaultKind)
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)
  const [fe, setFe] = useState<Record<string, string[]>>({})

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setStatus('sending')
    setError(null)
    const data = Object.fromEntries(new FormData(e.currentTarget))
    const res = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      setError(json.error ?? '送出失敗')
      setFe(json.fieldErrors ?? {})
      setStatus('idle')
      return
    }
    track('generate_lead', { kind })
    setStatus('done')
  }

  if (status === 'done')
    return (
      <div className="rounded-xl border border-border bg-white p-10 text-center">
        <CheckCircle2 className="mx-auto size-12 text-success" />
        <p className="mt-4 font-serif text-2xl font-semibold">已收到您的需求</p>
        <p className="mt-2 text-ink/80">專人將於 1–2 個工作天內與您聯繫，確認信已寄至您的信箱。</p>
      </div>
    )

  return (
    <form onSubmit={onSubmit} className="space-y-5 rounded-xl border border-border bg-white p-6 sm:p-8" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      {showKind ? (
        <Field label="洽詢類型" htmlFor="kind">
          <Select id="kind" name="kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
            <option value="enterprise">企業方案／長期租用／教育訓練</option>
            <option value="partner">場地合作（成為合作場地）</option>
            <option value="contact">一般問題</option>
          </Select>
        </Field>
      ) : (
        <input type="hidden" name="kind" value={kind} />
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="姓名" htmlFor="name" error={fe.name} required>
          <Input id="name" name="name" autoComplete="name" required />
        </Field>
        <Field label="公司／單位" htmlFor="company" error={fe.company}>
          <Input id="company" name="company" autoComplete="organization" />
        </Field>
        <Field label="Email" htmlFor="email" error={fe.email} required>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="電話" htmlFor="phone" error={fe.phone}>
          <Input id="phone" name="phone" type="tel" autoComplete="tel" />
        </Field>
        {kind === 'enterprise' && (
          <>
            <Field label="預計活動日期" htmlFor="event_date" error={fe.event_date}>
              <Input id="event_date" name="event_date" type="date" />
            </Field>
            <Field label="預計人數" htmlFor="attendees" error={fe.attendees}>
              <Input id="attendees" name="attendees" type="number" min={0} />
            </Field>
          </>
        )}
      </div>
      <Field label={kind === 'partner' ? '場地介紹（地點、坪數、可容納人數）' : '需求說明'} htmlFor="message" error={fe.message} required>
        <Textarea id="message" name="message" rows={5} required />
      </Field>
      <div className="hidden" aria-hidden>
        <label>網站<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <Button type="submit" size="lg" variant="gold" disabled={status === 'sending'} className="w-full sm:w-auto">
        {status === 'sending' ? '送出中…' : '送出需求'}
      </Button>
    </form>
  )
}
