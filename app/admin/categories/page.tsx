import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { saveCategory } from '@/app/actions/admin'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { Card, CardContent } from '@/components/ui/card'
import { Field, Input, Textarea } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import type { Category } from '@/lib/types'

function CategoryForm({ c }: { c?: Category }) {
  return (
    <ActionForm action={saveCategory} resetOnSuccess={!c} className="grid gap-4 sm:grid-cols-4">
      {c && <input type="hidden" name="id" value={c.id} />}
      <Field label="名稱" htmlFor={`n${c?.id}`} required><Input id={`n${c?.id}`} name="name" defaultValue={c?.name} /></Field>
      <Field label="代稱（網址）" htmlFor={`s${c?.id}`} required><Input id={`s${c?.id}`} name="slug" defaultValue={c?.slug} /></Field>
      <Field label="標語" htmlFor={`t${c?.id}`}><Input id={`t${c?.id}`} name="tagline" defaultValue={c?.tagline ?? ''} /></Field>
      <Field label="圖示（lucide 名稱）" htmlFor={`i${c?.id}`}><Input id={`i${c?.id}`} name="icon" defaultValue={c?.icon ?? ''} /></Field>
      <Field label="介紹" htmlFor={`d${c?.id}`} className="sm:col-span-4"><Textarea id={`d${c?.id}`} name="description" rows={2} defaultValue={c?.description ?? ''} /></Field>
      <Field label="SEO 標題" htmlFor={`st${c?.id}`} className="sm:col-span-2"><Input id={`st${c?.id}`} name="seo_title" defaultValue={c?.seo_title ?? ''} /></Field>
      <Field label="SEO 描述" htmlFor={`sd${c?.id}`} className="sm:col-span-2"><Input id={`sd${c?.id}`} name="seo_description" defaultValue={c?.seo_description ?? ''} /></Field>
      <Field label="分享圖片網址" htmlFor={`h${c?.id}`} className="sm:col-span-2"><Input id={`h${c?.id}`} name="hero_image" defaultValue={c?.hero_image ?? ''} /></Field>
      <Field label="排序" htmlFor={`o${c?.id}`}><Input id={`o${c?.id}`} name="sort_order" type="number" defaultValue={c?.sort_order ?? 0} /></Field>
      <div className="flex items-end justify-between gap-3">
        <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" name="is_active" defaultChecked={c?.is_active ?? true} className="size-4 accent-obsidian" />啟用</label>
        <SubmitButton variant={c ? 'outline' : 'default'}>{c ? '儲存' : '新增'}</SubmitButton>
      </div>
    </ActionForm>
  )
}

export default async function AdminCategories() {
  await requireRole('admin')
  const supabase = await createClient()
  const { data } = await supabase.from('categories').select('*').order('sort_order')
  return (
    <div className="space-y-4">
      <PageTitle title="分類管理" description="每個分類有獨立的 SEO 頁面：/categories/代稱" />
      {(data as Category[] | null)?.map((c) => <Card key={c.id}><CardContent><CategoryForm c={c} /></CardContent></Card>)}
      <Card><CardContent><p className="mb-4 font-semibold">新增分類</p><CategoryForm /></CardContent></Card>
    </div>
  )
}
