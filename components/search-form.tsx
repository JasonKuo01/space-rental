import { Search } from 'lucide-react'
import { Input, Select, Label } from './ui/input'
import { Button } from './ui/button'
import { timeOptions, taipeiDate } from '@/lib/utils'
import type { Category } from '@/lib/types'

/** 純 GET 表單：不需 JavaScript 也能搜尋 */
export function HeroSearch({ categories, cities }: { categories: Category[]; cities: string[] }) {
  const times = timeOptions('07:00', '24:00')
  return (
    <form action="/spaces" method="get" className="grid gap-3 rounded-lg bg-white p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-[1.1fr_0.8fr_0.8fr_0.7fr_1fr_1fr_auto] lg:items-end lg:p-5" role="search" aria-label="場地搜尋">
      <div>
        <Label htmlFor="hs-date">日期</Label>
        <Input id="hs-date" type="date" name="date" min={taipeiDate()} />
      </div>
      <div>
        <Label htmlFor="hs-start">開始</Label>
        <Select id="hs-start" name="start" defaultValue="">
          <option value="">不限</option>
          {times.slice(0, -1).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="hs-end">結束</Label>
        <Select id="hs-end" name="end" defaultValue="">
          <option value="">不限</option>
          {times.slice(1).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="hs-attendees">人數</Label>
        <Input id="hs-attendees" type="number" name="attendees" min={1} max={500} placeholder="人數" inputMode="numeric" />
      </div>
      <div>
        <Label htmlFor="hs-category">場地類型</Label>
        <Select id="hs-category" name="category" defaultValue="">
          <option value="">全部類型</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="hs-city">地區</Label>
        <Select id="hs-city" name="city" defaultValue="">
          <option value="">台北／新北</option>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </div>
      <Button type="submit" size="lg" className="h-11 sm:col-span-2 lg:col-span-1">
        <Search /> 搜尋場地
      </Button>
    </form>
  )
}
