import 'server-only'

// 簡易記憶體頻率限制（單一執行個體）。多台部署時建議改用 Upstash Redis 等集中式儲存。
const buckets = new Map<string, { count: number; reset: number }>()

export function rateLimit(key: string, limit = 5, windowMs = 60_000) {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs })
    return true
  }
  if (b.count >= limit) return false
  b.count++
  return true
}
