import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { saveLocation } from '@/app/actions/admin'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input, Select, Textarea } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import type { Location } from '@/lib/types'

function LocationForm({ l }: { l?: Location }) {
  return (
    <ActionForm action={saveLocation} resetOnSuccess={!l} className="grid gap-4 sm:grid-cols-4">
      {l && <input type="hidden" name="id" value={l.id} />}
      <Field label="據點名稱" htmlFor={`n${l?.id}`} required><Input id={`n${l?.id}`} name="name" defaultValue={l?.name} /></Field>
      <Field label="代稱" htmlFor={`s${l?.id}`} required><Input id={`s${l?.id}`} name="slug" defaultValue={l?.slug} /></Field>
      <Field label="縣市" htmlFor={`c${l?.id}`}><Select id={`c${l?.id}`} name="city" defaultValue={l?.city ?? '台北市'}><option>台北市</option><option>新北市</option><option>桃園市</option><option>台中市</option><option>高雄市</option></Select></Field>
      <Field label="行政區" htmlFor={`d${l?.id}`} required><Input id={`d${l?.id}`} name="district" defaultValue={l?.district} /></Field>
      <Field label="地址" htmlFor={`a${l?.id}`} required className="sm:col-span-2"><Input id={`a${l?.id}`} name="address" defaultValue={l?.address} /></Field>
      <Field label="緯度" htmlFor={`la${l?.id}`}><Input id={`la${l?.id}`} name="lat" type="number" step="any" defaultValue={l?.lat ?? ''} /></Field>
      <Field label="經度" htmlFor={`lo${l?.id}`}><Input id={`lo${l?.id}`} name="lng" type="number" step="any" defaultValue={l?.lng ?? ''} /></Field>
      <Field label="交通資訊" htmlFor={`t${l?.id}`} className="sm:col-span-2"><Textarea id={`t${l?.id}`} name="transit_info" rows={2} defaultValue={l?.transit_info ?? ''} /></Field>
      <Field label="停車資訊" htmlFor={`p${l?.id}`} className="sm:col-span-2"><Textarea id={`p${l?.id}`} name="parking_info" rows={2} defaultValue={l?.parking_info ?? ''} /></Field>
      <Field label="電話" htmlFor={`ph${l?.id}`}><Input id={`ph${l?.id}`} name="phone" defaultValue={l?.phone ?? ''} /></Field>
      <Field label="排序" htmlFor={`o${l?.id}`}><Input id={`o${l?.id}`} name="sort_order" type="number" defaultValue={l?.sort_order ?? 0} /></Field>
      <div className="flex items-end gap-4 pb-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="is_active" defaultChecked={l?.is_active ?? true} className="size-4 accent-obsidian" />啟用</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="is_partner" defaultChecked={l?.is_partner ?? false} className="size-4 accent-obsidian" />合作場地</label>
      </div>
      <div className="flex items-end"><SubmitButton className="w-full" variant={l ? 'outline' : 'default'}>{l ? '儲存' : '新增據點'}</SubmitButton></div>
    </ActionForm>
  )
}

export default async function AdminLocations() {
  await requireRole('admin')
  const supabase = await createClient()
  const { data } = await supabase.from('locations').select('*').order('sort_order')
  return (
    <div className="space-y-6">
      <PageTitle title="據點管理" description="多據點、合作場地皆在此建立，場地需隸屬於一個據點。" />
      {(data as Location[] | null)?.map((l) => (
        <Card key={l.id}><CardHeader><CardTitle>{l.name}</CardTitle></CardHeader><CardContent><LocationForm l={l} /></CardContent></Card>
      ))}
      <Card><CardHeader><CardTitle>新增據點</CardTitle></CardHeader><CardContent><LocationForm /></CardContent></Card>
    </div>
  )
}
