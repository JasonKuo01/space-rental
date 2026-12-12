'use client'
import { useRef, useState, useTransition } from 'react'
import { CreditCard, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { beginPayment } from '@/app/actions/booking'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { PaymentForm, PayMethod, ProviderId, ProviderOption } from '@/lib/payments'

export function PaymentPicker({ bookingId, providers }: { bookingId: string; providers: ProviderOption[] }) {
  const [provider, setProvider] = useState<ProviderId>(providers[0].id)
  const current = providers.find((p) => p.id === provider)!
  const [method, setMethod] = useState<PayMethod>(current.methods[0].id)
  const [form, setForm] = useState<PaymentForm | null>(null)
  const [pending, start] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  const pay = () =>
    start(async () => {
      const r = await beginPayment(bookingId, provider, method)
      if (r.error || !r.form) {
        toast.error(r.error ?? '建立付款失敗')
        return
      }
      setForm(r.form)
      // 等待表單渲染後自動送出至金流頁面
      requestAnimationFrame(() => formRef.current?.submit())
    })

  return (
    <div className="rounded-xl border border-border bg-white p-6">
      <h2 className="text-lg font-semibold">選擇付款方式</h2>
      <div className="mt-4 grid gap-3">
        {providers.map((p) => (
          <label key={p.id} className={cn('flex cursor-pointer gap-3 rounded-lg border p-4', provider === p.id ? 'border-obsidian ring-1 ring-obsidian' : 'border-border')}>
            <input
              type="radio"
              name="provider"
              checked={provider === p.id}
              onChange={() => {
                setProvider(p.id)
                setMethod(p.methods[0].id)
              }}
              className="mt-1 size-4 accent-obsidian"
            />
            <span>
              <span className="flex items-center gap-2 font-medium">
                {p.label}
                {p.isTest && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">測試</span>}
              </span>
              <span className="block text-sm text-muted-foreground">{p.description}</span>
            </span>
          </label>
        ))}
      </div>
      {current.methods.length > 1 && (
        <div className="mt-5">
          <p className="text-sm font-medium">付款工具</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {current.methods.map((m) => (
              <button
                type="button"
                key={m.id}
                onClick={() => setMethod(m.id)}
                aria-pressed={method === m.id}
                className={cn('rounded-full border px-4 py-2 text-sm', method === m.id ? 'border-obsidian bg-obsidian text-cream' : 'border-border hover:border-obsidian')}
              >
                {m.label}
              </button>
            ))}
          </div>
          {method !== 'credit' && <p className="mt-2 text-sm text-muted-foreground">ATM／超商代碼取號後，時段將保留至繳費期限。</p>}
        </div>
      )}
      <Button size="lg" variant="gold" className="mt-6 w-full" onClick={pay} disabled={pending || !!form}>
        {pending || form ? <Loader2 className="animate-spin" /> : <CreditCard />}
        {form ? '正在前往付款頁面…' : '前往付款'}
      </Button>
      {form && (
        <form ref={formRef} action={form.action} method={form.method} className="hidden">
          {Object.entries(form.fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
        </form>
      )}
    </div>
  )
}
