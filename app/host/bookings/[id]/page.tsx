import { requireRole } from '@/lib/auth'
import { BookingManage } from '@/components/booking-manage'

export default async function HostBookingDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireRole('host')
  const { id } = await params
  return <BookingManage id={id} backHref="/host/bookings" />
}
