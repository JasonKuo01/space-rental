import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { replyReview } from '@/app/actions/host'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { EmptyState } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { Stars } from '@/components/section'
import { formatDate } from '@/lib/utils'
import { managedSpaceIds, NONE } from '../data'

export default async function HostReviews() {
  const profile = await requireRole('host')
  const ids = await managedSpaceIds(profile)
  const supabase = await createClient()
  const { data } = await supabase.from('reviews').select('*, space:spaces(name)').in('space_id', ids.length ? ids : NONE).order('created_at', { ascending: false }).limit(100)
  return (
    <div>
      <PageTitle title="評價回覆" description="評價由管理者審核後公開；您可公開回覆租客。" />
      {data?.length ? (
        <ul className="space-y-4">
          {data.map((r) => (
            <li key={r.id} className="rounded-lg border border-border bg-white p-5">
              <div className="flex flex-wrap items-center gap-3"><Stars value={r.rating} /><span className="font-medium">{r.author_name}</span><span className="text-sm text-muted-foreground">{(r.space as { name: string })?.name}・{formatDate(r.created_at, false)}・{r.status === 'approved' ? '已公開' : r.status === 'pending' ? '待審核' : '未通過'}</span></div>
              <p className="mt-2">{r.content}</p>
              <ActionForm action={replyReview} className="mt-4 space-y-2">
                <input type="hidden" name="review_id" value={r.id} />
                <Textarea name="reply" defaultValue={r.host_reply ?? ''} placeholder="回覆租客…" aria-label="回覆" rows={2} />
                <SubmitButton size="sm" variant="outline">{r.host_reply ? '更新回覆' : '回覆'}</SubmitButton>
              </ActionForm>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="尚無評價" />}
    </div>
  )
}
