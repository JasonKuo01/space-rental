'use client'
import { useActionState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import type { ActionState } from '@/lib/types'
import { FormMessage } from './ui/form-message'

type Action = (state: ActionState, form: FormData) => Promise<ActionState>

/** 共用表單：顯示錯誤訊息，成功時提示 toast */
export function ActionForm({ action, children, className, resetOnSuccess, encType }: { action: Action; children: React.ReactNode; className?: string; resetOnSuccess?: boolean; encType?: string }) {
  const [state, formAction] = useActionState(action, null)
  const ref = useRef<HTMLFormElement>(null)
  // 記錄實際按下的送出按鈕，確保 name/value（例如 status=completed）一定會送到伺服器
  const submitter = useRef<HTMLButtonElement | null>(null)
  const run = (fd: FormData) => {
    const s = submitter.current
    if (s?.name && !fd.has(s.name)) fd.set(s.name, s.value)
    submitter.current = null
    formAction(fd)
  }
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.message ?? '已儲存')
      if (resetOnSuccess) ref.current?.reset()
    }
  }, [state, resetOnSuccess])
  return (
    <form
      ref={ref}
      action={run}
      className={className}
      encType={encType}
      noValidate
      onClickCapture={(e) => {
        const btn = (e.target as HTMLElement).closest('button')
        if (btn && btn.type === 'submit') submitter.current = btn
      }}
    >
      {state?.error && <div className="mb-4"><FormMessage state={{ error: state.error }} /></div>}
      {state?.fieldErrors && !state.error && (
        <div className="mb-4">
          <FormMessage state={{ error: Object.entries(state.fieldErrors).map(([, v]) => v?.[0]).filter(Boolean).join('；') }} />
        </div>
      )}
      {children}
    </form>
  )
}
