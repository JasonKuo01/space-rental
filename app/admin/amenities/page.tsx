import { Trash2 } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { deleteAmenity, saveAmenity } from '@/app/actions/admin'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { SubmitButton } from '@/components/ui/submit-button'
import { DynIcon } from '@/components/icons'
import type { Amenity } from '@/lib/types'

function Row({ a }: { a?: Amenity }) {
  return (
    <ActionForm action={saveAmenity} resetOnSuccess={!a} className="grid items-center gap-2 sm:grid-cols-[32px_1fr_1fr_1fr_1fr_80px_auto]">
      {a && <input type="hidden" name="id" value={a.id} />}
      <DynIcon name={a?.icon} className="size-5 text-terracotta" />
      <Input name="name" defaultValue={a?.name} placeholder="名稱" aria-label="名稱" className="h-9" />
      <Input name="slug" defaultValue={a?.slug} placeholder="代稱" aria-label="代稱" className="h-9" />
      <Input name="group_name" defaultValue={a?.group_name} placeholder="群組" aria-label="群組" className="h-9" />
      <Input name="icon" defaultValue={a?.icon ?? ''} placeholder="圖示" aria-label="圖示" className="h-9" />
      <Input name="sort_order" type="number" defaultValue={a?.sort_order ?? 0} aria-label="排序" className="h-9" />
      <SubmitButton size="sm" variant={a ? 'outline' : 'default'}>{a ? '儲存' : '新增'}</SubmitButton>
    </ActionForm>
  )
}

export default async function AdminAmenities() {
  await requireRole('admin')
  const supabase = await createClient()
  const { data } = await supabase.from('amenities').select('*').order('sort_order')
  return (
    <div>
      <PageTitle title="設備項目" />
      <Card>
        <CardContent className="space-y-3">
          {(data as Amenity[] | null)?.map((a) => (
            <div key={a.id} className="flex items-center gap-2">
              <div className="flex-1"><Row a={a} /></div>
              <form action={deleteAmenity}><input type="hidden" name="id" value={a.id} /><Button size="icon" variant="ghost" aria-label={`刪除 ${a.name}`}><Trash2 /></Button></form>
            </div>
          ))}
          <div className="border-t border-border pt-4"><Row /></div>
        </CardContent>
      </Card>
    </div>
  )
}
