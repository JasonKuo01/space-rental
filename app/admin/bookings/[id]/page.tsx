import { requireRole } from '@/lib/auth'
import { BookingManage } from '@/components/booking-manage'

export default async function AdminBookingDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireRole('admin')
  const { id } = await params
  return <BookingManage id={id} backHref="/admin/bookings" />
}
