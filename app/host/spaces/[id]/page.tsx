import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowDown, ArrowUp, Star, Trash2 } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { getAmenities, getCategories, getLocations } from '@/lib/data/public'
import {
  addPhotoUrl, deleteFaq, photoAction, saveFaq, saveOpeningHours, savePlan, saveTaxonomy, setSpaceStatus, togglePlan, updateSpace, uploadPhotos,
} from '@/app/actions/host'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { SpaceFormFields } from '@/components/space-form-fields'
import { SubmitButton } from '@/components/ui/submit-button'
import { Alert, Card, CardContent, CardHeader, CardTitle, StatusBadge } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, Input, Select, Textarea } from '@/components/ui/input'
import { SpaceImage } from '@/components/space-image'
import { SPACE_STATUS, WEEKDAYS, cn, formatPrice, hhmm, timeOptions } from '@/lib/utils'
import type { Faq, OpeningHour, Space, SpacePhoto, SpacePlan } from '@/lib/types'

const TABS = [
  { k: 'basic', label: '基本資料' },
  { k: 'photos', label: '照片' },
  { k: 'plans', label: '方案與價格' },
  { k: 'hours', label: '營業時間' },
  { k: 'taxonomy', label: '分類與設備' },
  { k: 'faqs', label: '常見問題' },
]

export default async function EditSpace({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; created?: string }> }) {
  const { id } = await params
  const { tab = 'basic', created } = await searchParams
  await requireRole('host')
  const supabase = await createClient()
  const { data } = await supabase
    .from('spaces')
    .select('*, photos:space_photos(*), plans:space_plans(*), opening_hours:space_opening_hours(*), cats:space_categories(category_id), ams:space_amenities(amenity_id), faqs(*)')
    .eq('id', id)
    .maybeSingle()
  if (!data) notFound()
  const space = data as Space & { photos: SpacePhoto[]; plans: SpacePlan[]; opening_hours: OpeningHour[]; cats: { category_id: string }[]; ams: { amenity_id: string }[]; faqs: Faq[] }
  const [locations, categories, amenities] = await Promise.all([getLocations(), getCategories(), getAmenities()])
  const photos = [...space.photos].sort((a, b) => a.sort_order - b.sort_order)
  const missing = [!photos.length && '照片', !space.plans.some((p) => p.is_active) && '租借方案', !space.opening_hours.length && '營業時間', !space.cats.length && '分類'].filter(Boolean)

  return (
    <div className="max-w-5xl">
      <PageTitle
        title={space.name}
        description={`/spaces/${space.slug}`}
        actions={
          <>
            <Button asChild variant="outline"><Link href={`/spaces/${space.slug}`} target="_blank">預覽頁面</Link></Button>
            {['draft', 'suspended'].includes(space.status) && (
              <form action={setSpaceStatus}><input type="hidden" name="id" value={space.id} /><input type="hidden" name="status" value="pending_review" /><SubmitButton variant="gold" disabled={missing.length > 0}>送出上架審核</SubmitButton></form>
            )}
            {space.status === 'pending_review' && (
              <form action={setSpaceStatus}><input type="hidden" name="id" value={space.id} /><input type="hidden" name="status" value="draft" /><SubmitButton variant="outline">撤回審核</SubmitButton></form>
            )}
            {space.status === 'published' && (
              <form action={setSpaceStatus}><input type="hidden" name="id" value={space.id} /><input type="hidden" name="status" value="suspended" /><SubmitButton variant="outline">暫停接受預約</SubmitButton></form>
            )}
          </>
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <StatusBadge map={SPACE_STATUS} value={space.status} />
        {created && <Alert tone="success" className="py-1.5">場地草稿已建立，已預設每日 09:00–21:00 營業與計時方案，請繼續完成設定。</Alert>}
        {missing.length > 0 && ['draft', 'suspended'].includes(space.status) && <span className="text-sm text-amber-800">送審前請完成：{missing.join('、')}</span>}
        {space.status === 'pending_review' && <span className="text-sm text-muted-foreground">審核中，管理者核准後將自動上架。</span>}
      </div>

      <nav className="scrollbar-none mb-6 flex gap-1 overflow-x-auto border-b border-border" aria-label="編輯分頁">
        {TABS.map((t) => (
          <Link key={t.k} href={`?tab=${t.k}`} aria-current={tab === t.k ? 'page' : undefined} className={cn('whitespace-nowrap border-b-2 px-4 py-2.5 text-[0.95rem]', tab === t.k ? 'border-obsidian font-medium' : 'border-transparent text-muted-foreground hover:text-obsidian')}>
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === 'basic' && (
        <ActionForm action={updateSpace} className="rounded-lg border border-border bg-white p-6">
          <input type="hidden" name="id" value={space.id} />
          <SpaceFormFields space={space} locations={locations} />
          <SubmitButton className="mt-8" size="lg">儲存變更</SubmitButton>
        </ActionForm>
      )}

      {tab === 'photos' && (
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>上傳照片</CardTitle></CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <ActionForm action={uploadPhotos} resetOnSuccess className="space-y-4">
                <input type="hidden" name="space_id" value={space.id} />
                <Field label="選擇照片（JPG/PNG/WebP，單張 8MB 內，可多選）" htmlFor="photos"><Input id="photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple className="h-auto py-2" /></Field>
                <Field label="照片說明（替代文字，有助 SEO）" htmlFor="alt"><Input id="alt" name="alt" /></Field>
                <SubmitButton pendingText="上傳中…">上傳</SubmitButton>
              </ActionForm>
              <ActionForm action={addPhotoUrl} resetOnSuccess className="space-y-4">
                <input type="hidden" name="space_id" value={space.id} />
                <Field label="或輸入圖片網址（Cloudflare R2 等）" htmlFor="url"><Input id="url" name="url" type="url" placeholder="https://" /></Field>
                <Field label="照片說明" htmlFor="alt2"><Input id="alt2" name="alt" /></Field>
                <SubmitButton variant="outline">新增</SubmitButton>
              </ActionForm>
            </CardContent>
          </Card>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((p, i) => (
              <li key={p.id} className="overflow-hidden rounded-lg border border-border bg-white">
                <div className="relative aspect-[4/3]">
                  <SpaceImage src={p.url} alt={p.alt ?? ''} sizes="300px" />
                  {p.is_cover && <span className="absolute left-2 top-2 rounded-full bg-gold px-2 py-0.5 text-xs font-medium">封面</span>}
                </div>
                <div className="flex items-center justify-between gap-1 p-2">
                  <span className="truncate text-sm text-muted-foreground">{p.alt || `照片 ${i + 1}`}</span>
                  <div className="flex">
                    {[['cover', <Star key="s" />, '設為封面'], ['up', <ArrowUp key="u" />, '上移'], ['down', <ArrowDown key="d" />, '下移'], ['delete', <Trash2 key="t" />, '刪除']].map(([op, icon, label]) => (
                      <form key={op as string} action={photoAction}>
                        <input type="hidden" name="space_id" value={space.id} /><input type="hidden" name="photo_id" value={p.id} /><input type="hidden" name="op" value={op as string} />
                        <Button size="icon" variant="ghost" aria-label={label as string} title={label as string} className="h-8 w-8">{icon}</Button>
                      </form>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'plans' && (
        <div className="space-y-6">
          {space.plans.sort((a, b) => a.sort_order - b.sort_order).map((p) => (
            <Card key={p.id} className={cn(!p.is_active && 'opacity-60')}>
              <CardContent>
                <PlanForm spaceId={space.id} plan={p} />
                <form action={togglePlan} className="mt-3">
                  <input type="hidden" name="space_id" value={space.id} /><input type="hidden" name="plan_id" value={p.id} /><input type="hidden" name="active" value={String(!p.is_active)} />
                  <Button variant="link" size="sm">{p.is_active ? '停用此方案' : '重新啟用'}</Button>
                </form>
              </CardContent>
            </Card>
          ))}
          <Card>
            <CardHeader><CardTitle>新增方案</CardTitle></CardHeader>
            <CardContent><PlanForm spaceId={space.id} /></CardContent>
          </Card>
          <p className="text-sm text-muted-foreground">計時方案：平日／假日／平日晚間（18:00 後）可設不同每小時單價，假日或晚間未填則使用平日價格。固定時段方案：設定固定時間與總價（如半日、全日）。</p>
        </div>
      )}

      {tab === 'hours' && (
        <ActionForm action={saveOpeningHours} className="rounded-lg border border-border bg-white p-6">
          <input type="hidden" name="id" value={space.id} />
          <table className="w-full max-w-xl">
            <tbody className="divide-y divide-border">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const h = space.opening_hours.find((x) => x.weekday === d)
                const times = timeOptions('00:00', '24:00')
                return (
                  <tr key={d}>
                    <td className="py-3 pr-4"><label className="flex items-center gap-2"><input type="checkbox" name={`open_${d}`} defaultChecked={!!h} className="size-4 accent-obsidian" />{WEEKDAYS[d]}</label></td>
                    <td className="py-3 pr-2"><Select aria-label={`${WEEKDAYS[d]}開始`} name={`from_${d}`} defaultValue={h ? hhmm(h.open_time) : '09:00'}>{times.slice(0, -1).map((t) => <option key={t}>{t}</option>)}</Select></td>
                    <td className="py-3 pl-2"><Select aria-label={`${WEEKDAYS[d]}結束`} name={`to_${d}`} defaultValue={h ? hhmm(h.close_time) : '21:00'}>{times.slice(1).map((t) => <option key={t}>{t}</option>)}</Select></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <SubmitButton className="mt-6">儲存營業時間</SubmitButton>
        </ActionForm>
      )}

      {tab === 'taxonomy' && (
        <ActionForm action={saveTaxonomy} className="space-y-8 rounded-lg border border-border bg-white p-6">
          <input type="hidden" name="id" value={space.id} />
          <fieldset>
            <legend className="mb-3 text-lg font-semibold">場地分類</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {categories.map((c) => (
                <label key={c.id} className="flex items-center gap-2"><input type="checkbox" name="category" value={c.id} defaultChecked={space.cats.some((x) => x.category_id === c.id)} className="size-4 accent-obsidian" />{c.name}</label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-3 text-lg font-semibold">設備</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {amenities.map((a) => (
                <label key={a.id} className="flex items-center gap-2"><input type="checkbox" name="amenity" value={a.id} defaultChecked={space.ams.some((x) => x.amenity_id === a.id)} className="size-4 accent-obsidian" />{a.name}<span className="text-xs text-muted-foreground">{a.group_name}</span></label>
              ))}
            </div>
          </fieldset>
          <SubmitButton>儲存</SubmitButton>
        </ActionForm>
      )}

      {tab === 'faqs' && (
        <div className="space-y-6">
          <ul className="space-y-3">
            {space.faqs.map((f) => (
              <li key={f.id} className="flex items-start justify-between gap-4 rounded-lg border border-border bg-white p-4">
                <div><p className="font-medium">{f.question}</p><p className="mt-1 text-ink/80">{f.answer}</p></div>
                <form action={deleteFaq}><input type="hidden" name="faq_id" value={f.id} /><input type="hidden" name="space_id" value={space.id} /><Button size="icon" variant="ghost" aria-label="刪除"><Trash2 /></Button></form>
              </li>
            ))}
          </ul>
          <Card>
            <CardHeader><CardTitle>新增常見問題</CardTitle></CardHeader>
            <CardContent>
              <ActionForm action={saveFaq} resetOnSuccess className="space-y-4">
                <input type="hidden" name="space_id" value={space.id} />
                <Field label="問題" htmlFor="question" required><Input id="question" name="question" /></Field>
                <Field label="回答" htmlFor="answer" required><Textarea id="answer" name="answer" /></Field>
                <SubmitButton>新增</SubmitButton>
              </ActionForm>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

function PlanForm({ spaceId, plan }: { spaceId: string; plan?: SpacePlan }) {
  const times = timeOptions('06:00', '24:00')
  return (
    <ActionForm action={savePlan} resetOnSuccess={!plan} className="grid gap-4 sm:grid-cols-4">
      <input type="hidden" name="space_id" value={spaceId} />
      {plan && <input type="hidden" name="plan_id" value={plan.id} />}
      <Field label="方案名稱" htmlFor={`n-${plan?.id}`} required className="sm:col-span-2"><Input id={`n-${plan?.id}`} name="name" defaultValue={plan?.name} /></Field>
      <Field label="類型" htmlFor={`t-${plan?.id}`}>
        <Select id={`t-${plan?.id}`} name="plan_type" defaultValue={plan?.plan_type ?? 'hourly'}>
          <option value="hourly">計時</option>
          <option value="package">固定時段</option>
        </Select>
      </Field>
      <Field label="排序" htmlFor={`o-${plan?.id}`}><Input id={`o-${plan?.id}`} name="sort_order" type="number" defaultValue={plan?.sort_order ?? 0} /></Field>
      <Field label="平日價格" htmlFor={`wd-${plan?.id}`} required hint="計時為每小時；固定時段為總價"><Input id={`wd-${plan?.id}`} name="price_weekday" type="number" min={0} defaultValue={plan?.price_weekday} /></Field>
      <Field label="假日價格" htmlFor={`we-${plan?.id}`}><Input id={`we-${plan?.id}`} name="price_weekend" type="number" min={0} defaultValue={plan?.price_weekend ?? ''} /></Field>
      <Field label="平日晚間（計時）" htmlFor={`ev-${plan?.id}`}><Input id={`ev-${plan?.id}`} name="price_evening" type="number" min={0} defaultValue={plan?.price_evening ?? ''} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="固定開始" htmlFor={`ps-${plan?.id}`}><Select id={`ps-${plan?.id}`} name="package_start" defaultValue={hhmm(plan?.package_start) || ''}><option value="">—</option>{times.map((t) => <option key={t}>{t}</option>)}</Select></Field>
        <Field label="固定結束" htmlFor={`pe-${plan?.id}`}><Select id={`pe-${plan?.id}`} name="package_end" defaultValue={hhmm(plan?.package_end) || ''}><option value="">—</option>{times.map((t) => <option key={t}>{t}</option>)}</Select></Field>
      </div>
      <Field label="說明" htmlFor={`d-${plan?.id}`} className="sm:col-span-3"><Input id={`d-${plan?.id}`} name="description" defaultValue={plan?.description ?? ''} /></Field>
      <div className="flex items-end"><SubmitButton className="w-full" variant={plan ? 'outline' : 'default'}>{plan ? `儲存（${formatPrice(plan.price_weekday)}）` : '新增方案'}</SubmitButton></div>
    </ActionForm>
  )
}
