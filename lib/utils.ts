import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO } from 'date-fns'
import { zhTW } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date, fmt = 'yyyy年MM月dd日') {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, fmt, { locale: zhTW })
}

export function formatTime(time: string) {
  return time.slice(0, 5) // HH:MM
}

export function formatPrice(price: number) {
  return `NT$ ${price.toLocaleString('zh-TW')}`
}

export function getDayType(date: Date): 'weekday_day' | 'weekday_evening' | 'weekend' {
  const day = date.getDay() // 0=週日, 6=週六
  if (day === 0 || day === 6) return 'weekend'
  return 'weekday_day' // 預設白天，具體看時間
}

export function getDayTypeByTimeAndDate(
  date: Date,
  hour: number
): 'weekday_day' | 'weekday_evening' | 'weekend' {
  const day = date.getDay()
  if (day === 0 || day === 6) return 'weekend'
  if (hour >= 18) return 'weekday_evening'
  return 'weekday_day'
}

export function calculatePrice(
  pricingRules: { day_type: string; price_per_hour: number }[],
  date: Date,
  startTime: string,
  endTime: string
): { hours: number; total: number } {
  const [startH] = startTime.split(':').map(Number)
  const [endH, endM] = endTime.split(':').map(Number)

  const totalMinutes =
    (endH * 60 + endM) - (startH * 60 + (parseInt(startTime.split(':')[1]) || 0))
  const hours = totalMinutes / 60

  const dayType = getDayTypeByTimeAndDate(date, startH)
  const rule = pricingRules.find(r => r.day_type === dayType)
  const pricePerHour = rule?.price_per_hour ?? 0

  return { hours, total: Math.round(hours * pricePerHour) }
}

export const DAY_TYPE_LABELS: Record<string, string> = {
  weekday_day: '平日白天（週一至五 06:00–18:00）',
  weekday_evening: '平日晚上（週一至五 18:00–24:00）',
  weekend: '假日（週六、週日全天）',
}

export const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  confirmed: { label: '已確認', color: 'text-green-700 bg-green-50' },
  pending:   { label: '待確認', color: 'text-yellow-700 bg-yellow-50' },
  cancelled: { label: '已取消', color: 'text-gray-500 bg-gray-50' },
}

export const SPACE_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  active:   { label: '上架中', color: 'text-green-700 bg-green-50' },
  inactive: { label: '已下架', color: 'text-gray-500 bg-gray-50' },
  pending:  { label: '審核中', color: 'text-yellow-700 bg-yellow-50' },
}

export const WEEKDAY_LABELS = ['週日', '週一', '週二', '週三', '週四', '週五', '週六']

export const FACILITIES_OPTIONS = [
  '投影機', '音響設備', '白板', '冷氣', '暖氣', '無線網路', 'HDMI',
  '麥克風', '停車場', '廚房', '飲水機', '洗手間', '沙發', '會議桌'
]
