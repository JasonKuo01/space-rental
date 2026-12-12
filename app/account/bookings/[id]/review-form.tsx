'use client'
import { useActionState, useState } from 'react'
import { submitReview } from '@/app/actions/booking'
import { Field, Textarea } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { FormMessage } from '@/components/ui/form-message'
import { cn } from '@/lib/utils'

export function ReviewForm({ bookingId }: { bookingId: string }) {
  const [state, action] = useActionState(submitReview, null)
  const [rating, setRating] = useState(5)
  if (state?.ok) return <FormMessage state={state} />
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <input type="hidden" name="booking_id" value={bookingId} />
      <input type="hidden" name="rating" value={rating} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">評分</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" onClick={() => setRating(i)} aria-label={`${i} 顆星`} aria-pressed={rating === i} className={cn('text-3xl leading-none', i <= rating ? 'text-gold' : 'text-sand')}>
              ★
            </button>
          ))}
        </div>
      </fieldset>
      <Field label="使用心得" htmlFor="content" error={state?.fieldErrors?.content} hint="分享空間、設備與服務的使用感受（至少 10 字）">
        <Textarea id="content" name="content" maxLength={2000} />
      </Field>
      <SubmitButton>送出評價</SubmitButton>
    </form>
  )
}
