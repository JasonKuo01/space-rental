import Link from 'next/link'
import { X } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { adminSpaceAction, assignManager, removeManager } from '@/app/actions/admin'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { EmptyState, StatusBadge } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { SPACE_STATUS, cn, formatPrice } from '@/lib/utils'

export default async function AdminSpaces({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams
  await requireRole('admin')
  const supabase = await createClient()
  let q = supabase.from('spaces').select('id, slug, name, status, is_featured, base_hourly_price, capacity_max, rating_avg, rating_count, location:locations(name), managers:space_managers(user_id, profile:profiles(full_name, email))')
  if (status && status in SPACE_STATUS) q = q.eq('status', status)
  const { data } = await q.order('updated_at', { ascending: false })
  type Row = { id: string; slug: string; name: string; status: string; is_featured: boolean; base_hourly_price: number; capacity_max: number; rating_avg: number; rating_count: number; location: { name: string } | null; managers: { user_id: string; profile: { full_name: string; email: string } | null }[] }
  const rows = (data ?? []) as unknown as Row[]
  const Op = ({ id, op, label, variant = 'outline' }: { id: string; op: string; label: string; variant?: 'outline' | 'gold' | 'destructive' | 'ghost' }) => (
    <form action={adminSpaceAction}><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value={op} /><SubmitButton size="sm" variant={variant}>{label}</SubmitButton></form>
  )
  return (
    <div>
      <PageTitle title="場地審核與管理" actions={<Button asChild variant="gold"><Link href="/host/spaces/new">新增場地</Link></Button>} />
      <nav className="mb-6 flex flex-wrap gap-2">
        {[['', '全部'], ...Object.entries(SPACE_STATUS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
          <Link key={k} href={k ? `?status=${k}` : '?'} className={cn('rounded-full border px-4 py-1.5 text-sm', (status ?? '') === k ? 'border-obsidian bg-obsidian text-cream' : 'border-border bg-white')}>{label}</Link>
        ))}
      </nav>
      {rows.length ? (
        <ul className="space-y-4">
          {rows.map((s) => (
            <li key={s.id} className="rounded-lg border border-border bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2"><p className="font-semibold">{s.name}</p><StatusBadge map={SPACE_STATUS} value={s.status} />{s.is_featured && <span className="rounded-full bg-gold/20 px-2 py-0.5 text-xs">精選</span>}</div>
                  <p className="text-sm text-muted-foreground">{s.location?.name}・{s.capacity_max} 人・{formatPrice(s.base_hourly_price)}/時起{s.rating_count ? `・★${Number(s.rating_avg).toFixed(1)}` : ''}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="ghost"><Link href={`/spaces/${s.slug}`} target="_blank">預覽</Link></Button>
                  <Button asChild size="sm" variant="ghost"><Link href={`/host/spaces/${s.id}`}>編輯</Link></Button>
                  {s.status === 'pending_review' && <><Op id={s.id} op="publish" label="核准上架" variant="gold" /><Op id={s.id} op="reject" label="退回草稿" /></>}
                  {s.status === 'published' && <Op id={s.id} op="suspend" label="下架" />}
                  {['draft', 'suspended', 'archived'].includes(s.status) && <Op id={s.id} op="publish" label="直接上架" />}
                  {s.status !== 'archived' && <Op id={s.id} op="archive" label="封存" variant="ghost" />}
                  <Op id={s.id} op={s.is_featured ? 'unfeature' : 'feature'} label={s.is_featured ? '取消精選' : '設為精選'} variant="ghost" />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4 text-sm">
                <span className="text-muted-foreground">場地管理者：</span>
                {s.managers.map((m) => (
                  <form key={m.user_id} action={removeManager} className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1">
                    <input type="hidden" name="space_id" value={s.id} /><input type="hidden" name="user_id" value={m.user_id} />
                    {m.profile?.full_name || m.profile?.email}
                    <button aria-label="移除管理者" className="rounded-full hover:text-destructive"><X className="size-3.5" /></button>
                  </form>
                ))}
                <ActionForm action={assignManager} resetOnSuccess className="flex gap-2">
                  <input type="hidden" name="space_id" value={s.id} />
                  <Input name="email" type="email" placeholder="會員 Email" className="h-9 w-56" aria-label="新增管理者 Email" />
                  <SubmitButton size="sm" variant="outline">指派</SubmitButton>
                </ActionForm>
              </div>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="沒有場地" />}
    </div>
  )
}
