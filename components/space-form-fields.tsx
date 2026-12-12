import { Field, Input, Select, Textarea } from './ui/input'
import type { Location, Space } from '@/lib/types'

/** 場地基本資料欄位（新增與編輯共用） */
export function SpaceFormFields({ space, locations }: { space?: Partial<Space>; locations: Location[] }) {
  const s = space ?? {}
  return (
    <div className="space-y-8">
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold">基本資訊</legend>
        <Field label="場地名稱" htmlFor="name" required><Input id="name" name="name" defaultValue={s.name} required /></Field>
        <Field label="網址代稱（英數與 -）" htmlFor="slug" hint="例如 daan-meeting-room；留空自動產生"><Input id="slug" name="slug" defaultValue={s.slug} pattern="[a-z0-9-]*" /></Field>
        <Field label="所屬據點" htmlFor="location_id" required>
          <Select id="location_id" name="location_id" defaultValue={s.location_id ?? ''} required>
            <option value="" disabled>請選擇</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}（{l.city}{l.district}）</option>)}
          </Select>
        </Field>
        <Field label="副標題" htmlFor="subtitle"><Input id="subtitle" name="subtitle" defaultValue={s.subtitle ?? ''} /></Field>
        <Field label="摘要（列表與搜尋結果顯示）" htmlFor="summary" className="sm:col-span-2"><Textarea id="summary" name="summary" defaultValue={s.summary ?? ''} rows={2} /></Field>
        <Field label="場地介紹" htmlFor="description" className="sm:col-span-2"><Textarea id="description" name="description" defaultValue={s.description ?? ''} rows={6} /></Field>
        <Field label="場地特色（每行一項，最多 6 項）" htmlFor="highlights" className="sm:col-span-2"><Textarea id="highlights" name="highlights" defaultValue={(s.highlights ?? []).join('\n')} rows={3} /></Field>
      </fieldset>

      <fieldset className="grid gap-5 sm:grid-cols-3">
        <legend className="mb-3 text-lg font-semibold">空間規格</legend>
        <Field label="坪數" htmlFor="area_ping"><Input id="area_ping" name="area_ping" type="number" step="0.1" defaultValue={s.area_ping ?? ''} /></Field>
        <Field label="最少人數" htmlFor="capacity_min" required><Input id="capacity_min" name="capacity_min" type="number" min={1} defaultValue={s.capacity_min ?? 1} /></Field>
        <Field label="最多人數" htmlFor="capacity_max" required><Input id="capacity_max" name="capacity_max" type="number" min={1} defaultValue={s.capacity_max ?? 10} /></Field>
        <Field label="樓層資訊" htmlFor="floor_info"><Input id="floor_info" name="floor_info" defaultValue={s.floor_info ?? ''} placeholder="3 樓（有電梯）" /></Field>
        <Field label="桌椅配置（每行「名稱:人數」）" htmlFor="layouts" className="sm:col-span-2">
          <Textarea id="layouts" name="layouts" rows={3} defaultValue={(s.layouts ?? []).map((l) => `${l.name}:${l.capacity}`).join('\n')} placeholder={'教室型:30\n會議型:12'} />
        </Field>
        <Field label="平面圖網址" htmlFor="floor_plan_url" ><Input id="floor_plan_url" name="floor_plan_url" type="url" defaultValue={s.floor_plan_url ?? ''} /></Field>
        <Field label="360 度環景嵌入網址（預留）" htmlFor="panorama_url" className="sm:col-span-2"><Input id="panorama_url" name="panorama_url" type="url" defaultValue={s.panorama_url ?? ''} /></Field>
      </fieldset>

      <fieldset className="grid gap-5 sm:grid-cols-3">
        <legend className="mb-3 text-lg font-semibold">預約規則</legend>
        <Field label="顯示價格（每小時起）" htmlFor="base_hourly_price" required><Input id="base_hourly_price" name="base_hourly_price" type="number" min={0} defaultValue={s.base_hourly_price ?? 1000} /></Field>
        <Field label="最少租借時數" htmlFor="min_hours" required><Input id="min_hours" name="min_hours" type="number" step="0.5" min={0.5} defaultValue={s.min_hours ?? 2} /></Field>
        <Field label="單次最多時數" htmlFor="max_hours" required><Input id="max_hours" name="max_hours" type="number" step="0.5" min={0.5} defaultValue={s.max_hours ?? 12} /></Field>
        <Field label="清潔緩衝（分鐘）" htmlFor="buffer_minutes"><Input id="buffer_minutes" name="buffer_minutes" type="number" min={0} step={15} defaultValue={s.buffer_minutes ?? 30} /></Field>
        <Field label="需提前幾小時預約" htmlFor="lead_hours"><Input id="lead_hours" name="lead_hours" type="number" min={0} defaultValue={s.lead_hours ?? 24} /></Field>
        <Field label="最遠可預約天數" htmlFor="max_advance_days"><Input id="max_advance_days" name="max_advance_days" type="number" min={1} defaultValue={s.max_advance_days ?? 180} /></Field>
        <Field label="取消政策" htmlFor="cancellation_policy">
          <Select id="cancellation_policy" name="cancellation_policy" defaultValue={s.cancellation_policy ?? 'moderate'}>
            <option value="flexible">彈性（24 小時前全額退款）</option>
            <option value="moderate">標準（7 天前全額、3–6 天 50%）</option>
            <option value="strict">嚴格（14 天前全額、7–13 天 50%）</option>
          </Select>
        </Field>
        <label className="flex items-center gap-2 self-end pb-3 sm:col-span-2">
          <input type="checkbox" name="instant_book" defaultChecked={s.instant_book ?? true} className="size-4 accent-obsidian" />
          即時預約（取消勾選則每筆預約需由場地方核准）
        </label>
        <Field label="租借規範" htmlFor="rules" className="sm:col-span-3"><Textarea id="rules" name="rules" defaultValue={s.rules ?? ''} rows={5} /></Field>
      </fieldset>

      <fieldset className="grid gap-5">
        <legend className="mb-3 text-lg font-semibold">SEO 設定</legend>
        <Field label="SEO 標題（建議 30 字內）" htmlFor="seo_title"><Input id="seo_title" name="seo_title" maxLength={70} defaultValue={s.seo_title ?? ''} /></Field>
        <Field label="SEO 描述（建議 80 字內）" htmlFor="seo_description"><Textarea id="seo_description" name="seo_description" maxLength={160} rows={2} defaultValue={s.seo_description ?? ''} /></Field>
      </fieldset>
    </div>
  )
}
