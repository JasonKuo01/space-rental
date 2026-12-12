import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageTitle } from '@/components/dashboard-shell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { availableProviders } from '@/lib/payments'
import { SITE_URL } from '@/lib/env'
import { formatDateTime } from '@/lib/utils'

function Status({ ok, label, detail }: { ok: boolean; label: string; detail?: string }) {
  return (
    <li className="flex items-start justify-between gap-4 py-2.5">
      <span>{label}{detail && <span className="block text-sm text-muted-foreground">{detail}</span>}</span>
      <span className={ok ? 'text-success' : 'text-muted-foreground'}>{ok ? '● 已設定' : '○ 未設定'}</span>
    </li>
  )
}

export default async function AdminSystem() {
  await requireRole('admin')
  const supabase = await createClient()
  const [{ data: notes }, { data: logs }] = await Promise.all([
    supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(30),
    supabase.from('audit_logs').select('*, actor:profiles(full_name, email)').order('created_at', { ascending: false }).limit(50),
  ])
  const providers = availableProviders()
  const env = (k: string) => Boolean(process.env[k])
  return (
    <div className="space-y-6">
      <PageTitle title="系統狀態" description="第三方整合設定與通知、稽核紀錄" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>整合設定</CardTitle></CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              <Status ok={env('SUPABASE_SERVICE_ROLE_KEY')} label="Supabase Service Role" detail="金流回呼、通知、排程必要" />
              <Status ok={providers.some((p) => p.id === 'ecpay')} label="綠界 ECPay" detail={providers.find((p) => p.id === 'ecpay')?.description} />
              <Status ok={providers.some((p) => p.id === 'newebpay')} label="藍新 NewebPay" detail={providers.find((p) => p.id === 'newebpay')?.description} />
              <Status ok={env('RESEND_API_KEY') && env('EMAIL_FROM')} label="Email（Resend）" />
              <Status ok={env('LINE_CHANNEL_ACCESS_TOKEN')} label="LINE Messaging API" />
              <Status ok={env('CRON_SECRET')} label="排程金鑰（逾時釋放）" />
              <Status ok={env('NEXT_PUBLIC_GA4_ID')} label="Google Analytics 4" />
              <Status ok={env('NEXT_PUBLIC_META_PIXEL_ID')} label="Meta Pixel" />
              <Status ok={env('NEXT_PUBLIC_GSC_VERIFICATION')} label="Google Search Console 驗證" />
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>金流回呼網址（填入金流後台）</CardTitle></CardHeader>
          <CardContent className="space-y-2 break-all font-mono text-sm">
            <p>ECPay ReturnURL：{SITE_URL}/api/payments/ecpay/notify</p>
            <p>ECPay PaymentInfoURL：{SITE_URL}/api/payments/ecpay/payment-info</p>
            <p>ECPay OrderResultURL：{SITE_URL}/api/payments/ecpay/return</p>
            <p>NewebPay NotifyURL：{SITE_URL}/api/payments/newebpay/notify</p>
            <p>NewebPay ReturnURL：{SITE_URL}/api/payments/newebpay/return</p>
            <p>Sitemap：{SITE_URL}/sitemap.xml</p>
            <p>LLMs：{SITE_URL}/llms.txt</p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>最近通知</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <tbody className="divide-y divide-border">
              {(notes ?? []).map((n) => (
                <tr key={n.id}><td className="py-2 pr-3 whitespace-nowrap">{formatDateTime(n.created_at)}</td><td className="pr-3">{n.channel}</td><td className="pr-3">{n.template}</td><td className="pr-3">{n.recipient}</td><td className={n.status === 'sent' ? 'text-success' : n.status === 'failed' ? 'text-destructive' : 'text-muted-foreground'}>{n.status}{n.error && `：${n.error}`}</td></tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>稽核紀錄</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <tbody className="divide-y divide-border">
              {(logs ?? []).map((l) => (
                <tr key={l.id}><td className="py-2 pr-3 whitespace-nowrap">{formatDateTime(l.created_at)}</td><td className="pr-3">{(l.actor as { full_name: string; email: string } | null)?.email ?? '系統'}</td><td className="pr-3">{l.action}</td><td className="pr-3 font-mono text-xs">{l.entity}:{l.entity_id?.slice(0, 8)}</td><td className="font-mono text-xs">{l.data ? JSON.stringify(l.data).slice(0, 80) : ''}</td></tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
