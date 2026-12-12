import { Trash2 } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { deleteGlobalFaq, saveGlobalFaq } from '@/app/actions/admin'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { Card, CardContent } from '@/components/ui/card'
import { Field, Input, Select, Textarea } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { SubmitButton } from '@/components/ui/submit-button'
import type { Faq } from '@/lib/types'

const TOPICS = { booking: '預約', payment: '付款與發票', cancel: '取消與退款', space: '場地使用', business: '企業合作', general: '其他' }

function FaqForm({ f }: { f?: Faq }) {
  return (
    <ActionForm action={saveGlobalFaq} resetOnSuccess={!f} className="grid gap-3 sm:grid-cols-4">
      {f && <input type="hidden" name="id" value={f.id} />}
      <Field label="問題" htmlFor={`q${f?.id}`} className="sm:col-span-2"><Input id={`q${f?.id}`} name="question" defaultValue={f?.question} /></Field>
      <Field label="主題" htmlFor={`t${f?.id}`}><Select id={`t${f?.id}`} name="topic" defaultValue={f?.topic ?? 'booking'}>{Object.entries(TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
      <Field label="排序" htmlFor={`o${f?.id}`}><Input id={`o${f?.id}`} name="sort_order" type="number" defaultValue={f?.sort_order ?? 0} /></Field>
      <Field label="回答" htmlFor={`a${f?.id}`} className="sm:col-span-4"><Textarea id={`a${f?.id}`} name="answer" rows={3} defaultValue={f?.answer} /></Field>
      <div className="flex items-center gap-4 sm:col-span-4">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_active" defaultChecked={f?.is_active ?? true} className="size-4 accent-obsidian" />顯示</label>
        <SubmitButton size="sm" variant={f ? 'outline' : 'default'}>{f ? '儲存' : '新增'}</SubmitButton>
      </div>
    </ActionForm>
  )
}

export default async function AdminFaqs() {
  await requireRole('admin')
  const supabase = await createClient()
  const { data } = await supabase.from('faqs').select('*').is('space_id', null).order('sort_order')
  return (
    <div className="space-y-4">
      <PageTitle title="全站常見問題" description="顯示於首頁與 /faq，並輸出 FAQPage 結構化資料。場地專屬 FAQ 請於場地編輯頁設定。" />
      {(data as Faq[] | null)?.map((f) => (
        <Card key={f.id}><CardContent className="flex gap-2"><div className="flex-1"><FaqForm f={f} /></div><form action={deleteGlobalFaq}><input type="hidden" name="id" value={f.id} /><Button size="icon" variant="ghost" aria-label="刪除"><Trash2 /></Button></form></CardContent></Card>
      ))}
      <Card><CardContent><p className="mb-3 font-semibold">新增問題</p><FaqForm /></CardContent></Card>
    </div>
  )
}
