import Link from 'next/link'
import { SlidersHorizontal } from 'lucide-react'
import { searchSpaces, getAmenities, getCategories, getLocations, type SpaceFilters, type SpaceSort } from '@/lib/data/public'
import { SpaceCard } from './space-card'
import { Input, Label, Select } from './ui/input'
import { Button } from './ui/button'
import { EmptyState } from './ui/card'
import { Pagination } from './section'
import { JsonLd } from './json-ld'
import { itemListLd } from '@/lib/seo'
import { formatDate, taipeiDate, timeOptions } from '@/lib/utils'

export type SearchParams = Record<string, string | string[] | undefined>

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined
const many = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v])

export function parseFilters(sp: SearchParams, fixedCategory?: string): SpaceFilters {
  const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined)
  const date = one(sp.date)
  return {
    q: one(sp.q)?.slice(0, 50),
    date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
    start: one(sp.start)?.match(/^\d{2}:\d{2}$/)?.[0],
    end: one(sp.end)?.match(/^\d{2}:\d{2}$/)?.[0],
    attendees: num(one(sp.attendees)),
    category: fixedCategory ?? one(sp.category),
    amenities: many(sp.amenity).filter((a) => /^[a-z0-9-]+$/.test(a)),
    budget: num(one(sp.budget)),
    city: one(sp.city),
    district: one(sp.district),
    sort: (['recommended', 'price_asc', 'price_desc', 'popular', 'newest'] as SpaceSort[]).includes(one(sp.sort) as SpaceSort)
      ? (one(sp.sort) as SpaceSort)
      : 'recommended',
    page: num(one(sp.page)) ?? 1,
  }
}

const BUDGETS = [600, 800, 1000, 1500, 2000, 3000]

export async function SpacesListing({ searchParams, basePath, fixedCategory }: { searchParams: SearchParams; basePath: string; fixedCategory?: string }) {
  const f = parseFilters(searchParams, fixedCategory)
  const [result, categories, amenities, locations] = await Promise.all([searchSpaces(f), getCategories(), getAmenities(), getLocations()])
  const cities = [...new Set(locations.map((l) => l.city))]
  const districts = [...new Set(locations.filter((l) => !f.city || l.city === f.city).map((l) => l.district))]
  const times = timeOptions('07:00', '24:00')
  const hasSlot = Boolean(f.date && f.start && f.end && f.end > f.start)

  const makeHref = (page: number) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries(searchParams)) {
      if (k === 'page' || v === undefined) continue
      for (const x of many(v)) p.append(k, x)
    }
    if (page > 1) p.set('page', String(page))
    const qs = p.toString()
    return qs ? `${basePath}?${qs}` : basePath
  }

  const filtersForm = (
    <form action={basePath} method="get" className="space-y-5" aria-label="篩選場地">
      <div>
        <Label htmlFor="f-q">關鍵字</Label>
        <Input id="f-q" name="q" defaultValue={f.q} placeholder="場地名稱、用途" />
      </div>
      <fieldset className="space-y-3">
        <legend className="mb-1.5 text-sm font-medium text-ink">使用時段</legend>
        <Input aria-label="日期" type="date" name="date" min={taipeiDate()} defaultValue={f.date} />
        <div className="grid grid-cols-2 gap-2">
          <Select aria-label="開始時間" name="start" defaultValue={f.start ?? ''}>
            <option value="">開始</option>
            {times.slice(0, -1).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
          <Select aria-label="結束時間" name="end" defaultValue={f.end ?? ''}>
            <option value="">結束</option>
            {times.slice(1).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </div>
        <p className="text-xs text-muted-foreground">填寫日期與時段，即只顯示該時段可租的場地。</p>
      </fieldset>
      <div>
        <Label htmlFor="f-att">人數</Label>
        <Input id="f-att" type="number" name="attendees" min={1} defaultValue={f.attendees} placeholder="預計人數" />
      </div>
      {!fixedCategory && (
        <div>
          <Label htmlFor="f-cat">場地類型</Label>
          <Select id="f-cat" name="category" defaultValue={f.category ?? ''}>
            <option value="">全部類型</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label htmlFor="f-city">縣市</Label>
          <Select id="f-city" name="city" defaultValue={f.city ?? ''}>
            <option value="">全部</option>
            {cities.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="f-district">行政區</Label>
          <Select id="f-district" name="district" defaultValue={f.district ?? ''}>
            <option value="">全部</option>
            {districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="f-budget">每小時預算</Label>
        <Select id="f-budget" name="budget" defaultValue={f.budget ? String(f.budget) : ''}>
          <option value="">不限</option>
          {BUDGETS.map((b) => (
            <option key={b} value={b}>
              NT${b.toLocaleString()} 以下
            </option>
          ))}
        </Select>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink">場地設備</legend>
        <div className="grid grid-cols-2 gap-x-2 gap-y-2 text-sm">
          {amenities.map((a) => (
            <label key={a.slug} className="flex items-center gap-2">
              <input type="checkbox" name="amenity" value={a.slug} defaultChecked={f.amenities?.includes(a.slug)} className="size-4 accent-obsidian" />
              {a.name}
            </label>
          ))}
        </div>
      </fieldset>
      <input type="hidden" name="sort" value={f.sort} />
      <div className="flex gap-2">
        <Button type="submit" className="flex-1">
          套用篩選
        </Button>
        <Button asChild variant="outline">
          <Link href={basePath}>清除</Link>
        </Button>
      </div>
    </form>
  )

  return (
    <div className="grid gap-10 lg:grid-cols-[300px_1fr]">
      <JsonLd data={result.items.length ? itemListLd(result.items) : null} />
      <aside>
        <details className="group rounded-lg border border-border bg-white p-5 lg:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-medium">
            <SlidersHorizontal className="size-4" /> 篩選條件
          </summary>
          <div className="mt-5">{filtersForm}</div>
        </details>
        <div className="sticky top-24 hidden rounded-lg border border-border bg-white p-5 lg:block">{filtersForm}</div>
      </aside>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-ink" aria-live="polite">
            {hasSlot ? (
              <>
                <strong>{formatDate(f.date!)} {f.start}–{f.end}</strong> 可租場地共 <strong>{result.total}</strong> 間
              </>
            ) : (
              <>
                共 <strong>{result.total}</strong> 間場地
              </>
            )}
          </p>
          <form action={basePath} method="get" className="flex items-center gap-2">
            {Object.entries(searchParams).flatMap(([k, v]) =>
              k === 'sort' || k === 'page' ? [] : many(v).map((x, i) => <input key={`${k}${i}`} type="hidden" name={k} value={x} />),
            )}
            <Label htmlFor="sort" className="mb-0 whitespace-nowrap">
              排序
            </Label>
            <Select id="sort" name="sort" defaultValue={f.sort} className="h-10 w-40">
              <option value="recommended">推薦</option>
              <option value="price_asc">價格由低到高</option>
              <option value="price_desc">價格由高到低</option>
              <option value="popular">人氣</option>
              <option value="newest">最新上架</option>
            </Select>
            <Button type="submit" size="sm" variant="outline">
              排序
            </Button>
          </form>
        </div>
        {result.items.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {result.items.map((s, i) => (
              <SpaceCard key={s.id} space={s} priority={i < 3} />
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState
              title={hasSlot ? '此時段沒有可租的場地' : '找不到符合條件的場地'}
              description="試著調整日期、時段或放寬篩選條件，或聯繫我們協助媒合。"
              action={
                <div className="flex justify-center gap-2">
                  <Button asChild variant="outline">
                    <Link href={basePath}>清除篩選</Link>
                  </Button>
                  <Button asChild>
                    <Link href="/contact">聯繫我們</Link>
                  </Button>
                </div>
              }
            />
          </div>
        )}
        <Pagination page={f.page ?? 1} total={result.total} pageSize={12} makeHref={makeHref} />
      </div>
    </div>
  )
}
