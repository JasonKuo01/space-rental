'use client'
import { useActionState, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { cancelMyBooking } from '@/app/actions/booking'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Field, Textarea } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { FormMessage } from '@/components/ui/form-message'
import { formatPrice } from '@/lib/utils'

export function CancelDialog({ bookingId, paid, estRefund }: { bookingId: string; paid: boolean; estRefund: number }) {
  const [open, setOpen] = useState(false)
  const [state, action] = useActionState(cancelMyBooking, null)
  useEffect(() => {
    if (state?.ok) {
      toast.success('預約已取消')
      setOpen(false)
    }
  }, [state])
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">取消預約</Button>
      </DialogTrigger>
      <DialogContent title="確定要取消預約嗎？" description="取消後時段將釋放給其他人，無法復原。">
        <form action={action} className="space-y-4">
          <FormMessage state={state?.ok ? null : state} />
          <input type="hidden" name="booking_id" value={bookingId} />
          <p className="rounded-md bg-cream px-4 py-3">
            {paid ? <>依取消政策，預估退款 <strong>{formatPrice(estRefund)}</strong>，將於 7–14 個工作天退回原付款方式。</> : '此預約尚未付款，取消不會產生任何費用。'}
          </p>
          <Field label="取消原因（選填）" htmlFor="reason">
            <Textarea id="reason" name="reason" maxLength={300} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>返回</Button>
            <SubmitButton variant="destructive" pendingText="取消中…">確認取消</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
