'use client'
/** 轉換事件（GA4 + Meta Pixel），未載入時自動略過 */
export function track(event: 'search' | 'view_item' | 'begin_checkout' | 'purchase' | 'generate_lead' | 'sign_up', params: Record<string, unknown> = {}) {
  const w = window as unknown as { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void }
  w.gtag?.('event', event, params)
  const fb: Record<string, string> = { search: 'Search', view_item: 'ViewContent', begin_checkout: 'InitiateCheckout', purchase: 'Purchase', generate_lead: 'Lead', sign_up: 'CompleteRegistration' }
  w.fbq?.('track', fb[event], params)
}
