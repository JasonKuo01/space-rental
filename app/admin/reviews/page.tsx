import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { moderateReview } from '@/app/actions/admin'
import { PageTitle } from '@/components/dashboard-shell'
import { EmptyState } from '@/components/ui/card'
import { SubmitButton } from '@/components/ui/submit-button'
import { Stars } from '@/components/section'
import { formatDate } from '@/lib/utils'

export default async function AdminReviews() {
  await requireRole('admin')
  const supabase = await createClient()
  const { data } = await supabase.from('reviews').select('*, space:spaces(name), booking:bookings(booking_no)').order('status').order('created_at', { ascending: false }).limit(200)
  return (
    <div>
      <PageTitle title="評價審核" description="評價僅能由完成預約的會員撰寫，核准後公開顯示並計入場地評分。" />
      {data?.length ? (
        <ul className="space-y-3">
          {data.map((r) => (
            <li key={r.id} className="rounded-lg border border-border bg-white p-5">
              <div className="flex flex-wrap items-center gap-3"><Stars value={r.rating} /><span className="font-medium">{r.author_name}</span><span className="text-sm text-muted-foreground">{(r.space as { name: string })?.name}・{(r.booking as { booking_no: string } | null)?.booking_no}・{formatDate(r.created_at, false)}</span>
                <span className="ml-auto text-sm">{r.status === 'approved' ? '已公開' : r.status === 'pending' ? '待審核' : '已拒絕'}</span></div>
              <p className="mt-2">{r.content}</p>
              <div className="mt-3 flex gap-2">
                {(['approved', 'rejected', 'delete'] as const).filter((op) => op !== r.status).map((op) => (
                  <form key={op} action={moderateReview}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="op" value={op} /><SubmitButton size="sm" variant={op === 'approved' ? 'gold' : op === 'delete' ? 'ghost' : 'outline'}>{{ approved: '核准公開', rejected: '拒絕', delete: '刪除' }[op]}</SubmitButton></form>
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="尚無評價" />}
    </div>
  )
}
