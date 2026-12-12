import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { updateInquiry } from '@/app/actions/admin'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { EmptyState } from '@/components/ui/card'
import { Input, Select } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { formatDate, formatDateTime } from '@/lib/utils'

const KIND = { enterprise: '企業合作', contact: '一般聯絡', partner: '場地合作' } as Record<string, string>

export default async function AdminInquiries() {
  await requireRole('admin')
  const supabase = await createClient()
  const { data } = await supabase.from('inquiries').select('*').order('status').order('created_at', { ascending: false }).limit(200)
  return (
    <div>
      <PageTitle title="詢問單" />
      {data?.length ? (
        <ul className="space-y-3">
          {data.map((i) => (
            <li key={i.id} className="rounded-lg border border-border bg-white p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs">{KIND[i.kind]}</span>
                <p className="font-semibold">{i.name}{i.company && `／${i.company}`}</p>
                <span className="text-sm text-muted-foreground">{formatDateTime(i.created_at)}</span>
              </div>
              <p className="mt-1 text-sm"><a href={`mailto:${i.email}`} className="text-terracotta hover:underline">{i.email}</a>{i.phone && `・${i.phone}`}{i.event_date && `・活動日 ${formatDate(i.event_date)}`}{i.attendees && `・${i.attendees} 人`}</p>
              <p className="mt-3 whitespace-pre-line">{i.message}</p>
              <ActionForm action={updateInquiry} className="mt-4 flex flex-wrap gap-2">
                <input type="hidden" name="id" value={i.id} />
                <Select name="status" defaultValue={i.status} className="h-9 w-32" aria-label="狀態"><option value="new">新詢問</option><option value="contacted">已聯繫</option><option value="closed">已結案</option></Select>
                <Input name="admin_note" defaultValue={i.admin_note ?? ''} placeholder="內部備註" className="h-9 max-w-md" aria-label="備註" />
                <SubmitButton size="sm" variant="outline">更新</SubmitButton>
              </ActionForm>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="尚無詢問單" />}
    </div>
  )
}
