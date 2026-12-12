import type { ActionState } from '@/lib/types'
import { Alert } from './card'

export function FormMessage({ state }: { state: ActionState }) {
  if (!state) return null
  if (state.error) return <Alert tone="error">{state.error}</Alert>
  if (state.message) return <Alert tone="success">{state.message}</Alert>
  return null
}
