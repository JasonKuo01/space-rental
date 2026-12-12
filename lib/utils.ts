import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { BookingStatus, CancellationPolicy, SpaceStatus } from './types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const TZ = 'Asia/Taipei'
export const WEEKDAYS = ['週日', '週一', '週二', '週三', '週四', '週五', '週六']

export function formatPrice(n: number | null | undefined) {
  return `NT$${Math.round(n ?? 0).toLocaleString('zh-TW')}`
}

/** 台灣固定 UTC+8（無日光節約），以 +08:00 組出 ISO 時間 */
export function taipeiISO(date: string, time: string) {
  const t = time.length === 5 ? `${time}:00` : time
  if (t.startsWith('24:00')) {
    const d = new Date(`${date}T00:00:00+08:00`)
    d.setUTCDate(d.getUTCDate() + 1)
    return d.toISOString()
  }
  return new Date(`${date}T${t}+08:00`).toISOString()
}

function parts(d: Date | string) {
  const date = typeof d === 'string' ? new Date(d) : d
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  })
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]))
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)
  return { y: p.year, m: p.month, d: p.day, hh: p.hour, mm: p.minute, wd }
}

/** YYYY-MM-DD（台北） */
export function taipeiDate(d: Date | string = new Date()) {
  const p = parts(d)
  return `${p.y}-${p.m}-${p.d}`
}
/** HH:MM（台北） */
export function taipeiTime(d: Date | string) {
  const p = parts(d)
  return `${p.hh}:${p.mm}`
}
export function taipeiWeekday(dateStr: string) {
  return new Date(`${dateStr}T12:00:00+08:00`).getUTCDay()
}

export function formatDate(d: Date | string, withWeekday = true) {
  const p = parts(d)
  return `${p.y}/${p.m}/${p.d}${withWeekday ? `（${WEEKDAYS[p.wd].slice(1)}）` : ''}`
}
export function formatDateTime(d: Date | string) {
  return `${formatDate(d)} ${taipeiTime(d)}`
}
export function formatRange(start: string, end: string) {
  const endTime = taipeiTime(end)
  return `${formatDate(start)} ${taipeiTime(start)}–${endTime === '00:00' ? '24:00' : endTime}`
}

export function addDays(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T12:00:00+08:00`)
  d.setUTCDate(d.getUTCDate() + days)
  return taipeiDate(d)
}

/** 產生 HH:MM 選項（30 分鐘一格） */
export function timeOptions(from = '06:00', to = '24:00') {
  const out: string[] = []
  const [fh, fm] = from.split(':').map(Number)
  const [th, tm] = to.split(':').map(Number)
  for (let m = fh * 60 + fm; m <= th * 60 + tm; m += 30) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
  }
  return out
}

export function hhmm(t: string | null | undefined) {
  if (!t) return ''
  const s = t.slice(0, 5)
  return s === '23:59' ? '24:00' : s
}

export const BOOKING_STATUS: Record<BookingStatus, { label: string; tone: string }> = {
  pending_payment: { label: '待付款', tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
  awaiting_approval: { label: '待場地方確認', tone: 'bg-sky-50 text-sky-800 ring-sky-200' },
  confirmed: { label: '預約成功', tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  completed: { label: '已完成', tone: 'bg-stone-100 text-stone-700 ring-stone-200' },
  cancelled: { label: '已取消', tone: 'bg-stone-100 text-stone-500 ring-stone-200' },
  expired: { label: '付款逾時', tone: 'bg-stone-100 text-stone-500 ring-stone-200' },
  rejected: { label: '場地方婉拒', tone: 'bg-red-50 text-red-700 ring-red-200' },
}

export const SPACE_STATUS: Record<SpaceStatus, { label: string; tone: string }> = {
  draft: { label: '草稿', tone: 'bg-stone-100 text-stone-600 ring-stone-200' },
  pending_review: { label: '審核中', tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
  published: { label: '上架中', tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  suspended: { label: '暫停', tone: 'bg-red-50 text-red-700 ring-red-200' },
  archived: { label: '封存', tone: 'bg-stone-100 text-stone-500 ring-stone-200' },
}

export const PAYMENT_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: '處理中', tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
  paid: { label: '已付款', tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  failed: { label: '付款失敗', tone: 'bg-red-50 text-red-700 ring-red-200' },
  cancelled: { label: '已取消', tone: 'bg-stone-100 text-stone-500 ring-stone-200' },
  refunded: { label: '已退款', tone: 'bg-stone-100 text-stone-600 ring-stone-200' },
}

export const CANCELLATION: Record<CancellationPolicy, { label: string; rules: string[] }> = {
  flexible: { label: '彈性', rules: ['使用前 24 小時以上取消：全額退款', '使用前 24 小時內取消：不退款'] },
  moderate: {
    label: '標準',
    rules: ['使用前 7 天以上取消：全額退款', '使用前 3–6 天取消：退款 50%', '使用前 3 天內取消：不退款'],
  },
  strict: {
    label: '嚴格',
    rules: ['使用前 14 天以上取消：全額退款', '使用前 7–13 天取消：退款 50%', '使用前 7 天內取消：不退款'],
  },
}

export const ROLE_LABEL = { member: '一般會員', host: '場地管理者', admin: '系統管理者' } as const

export function coverPhoto(photos: { url: string; is_cover: boolean; sort_order: number }[] | undefined) {
  if (!photos?.length) return null
  return [...photos].sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order)[0].url
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

export function safeNext(next: string | null | undefined, fallback = '/account') {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return fallback
  return next
}

/** 與資料庫 refund_ratio() 相同規則，用於畫面試算 */
export function refundRatio(policy: CancellationPolicy, startsAt: string, now = Date.now()) {
  const h = (new Date(startsAt).getTime() - now) / 3600_000
  if (policy === 'flexible') return h >= 24 ? 1 : 0
  if (policy === 'moderate') return h >= 24 * 7 ? 1 : h >= 24 * 3 ? 0.5 : 0
  return h >= 24 * 14 ? 1 : h >= 24 * 7 ? 0.5 : 0
}
