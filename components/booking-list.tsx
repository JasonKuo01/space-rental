import Link from 'next/link'
import { BOOKING_STATUS, formatPrice, formatRange } from '@/lib/utils'
import { StatusBadge } from './ui/card'
import type { BookingStatus } from '@/lib/types'

export interface BookingRow {
  id: string
  booking_no: string
  status: BookingStatus
  starts_at: string
  ends_at: string
  total: number
  attendees: number
  contact_name?: string
  space: { name: string; slug: string } | null
}

export function BookingTable({ rows, hrefBase, showContact }: { rows: BookingRow[]; hrefBase: string; showContact?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-white">
      <table className="w-full min-w-[720px] text-left text-[0.95rem]">
        <thead className="border-b border-border bg-muted/50 text-sm text-muted-foreground">
          <tr>
            <th className="px-4 py-3 font-medium">預約編號</th>
            <th className="px-4 py-3 font-medium">場地</th>
            <th className="px-4 py-3 font-medium">時間</th>
            {showContact && <th className="px-4 py-3 font-medium">聯絡人</th>}
            <th className="px-4 py-3 font-medium">金額</th>
            <th className="px-4 py-3 font-medium">狀態</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((b) => (
            <tr key={b.id} className="hover:bg-cream/40">
              <td className="px-4 py-3">
                <Link href={`${hrefBase}/${b.id}`} className="font-medium text-terracotta hover:underline">{b.booking_no}</Link>
              </td>
              <td className="px-4 py-3">{b.space?.name}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatRange(b.starts_at, b.ends_at)}</td>
              {showContact && <td className="px-4 py-3">{b.contact_name}</td>}
              <td className="px-4 py-3">{formatPrice(b.total)}</td>
              <td className="px-4 py-3"><StatusBadge map={BOOKING_STATUS} value={b.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
