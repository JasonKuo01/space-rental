import { requireRole } from '@/lib/auth'
import { DashboardShell, type NavItem } from '@/components/dashboard-shell'
import { isTestModeEnabled } from '@/lib/payments'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({ title: '系統管理後台｜退休城邦空間', path: '/admin', noindex: true })

const NAV: NavItem[] = [
  { href: '/admin', label: '營運儀表板', icon: 'dashboard' },
  { href: '/admin/bookings', label: '訂單管理', icon: 'list' },
  { href: '/admin/payments', label: '付款紀錄', icon: 'card' },
  { href: '/admin/refunds', label: '退款處理', icon: 'refund' },
  { href: '/admin/spaces', label: '場地審核', icon: 'building' },
  { href: '/admin/users', label: '會員與權限', icon: 'users' },
  { href: '/admin/locations', label: '據點管理', icon: 'pin' },
  { href: '/admin/categories', label: '分類管理', icon: 'tags' },
  { href: '/admin/amenities', label: '設備項目', icon: 'wrench' },
  { href: '/admin/reviews', label: '評價審核', icon: 'star' },
  { href: '/admin/faqs', label: '常見問題', icon: 'help' },
  { href: '/admin/inquiries', label: '詢問單', icon: 'message' },
  { href: '/admin/system', label: '系統狀態', icon: 'log' },
  { href: '/host', label: '場地管理後台', icon: 'range' },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole('admin', '/admin')
  return (
    <DashboardShell title="ADMIN" nav={NAV}>
      {isTestModeEnabled() && (
        <p className="mb-6 rounded-md bg-amber-50 px-4 py-2 text-sm text-amber-900">
          ⚠ 目前啟用「測試付款」（PAYMENT_PROVIDERS 含 test）。正式營運前請移除，以免產生未實際收款的訂單。
        </p>
      )}
      {children}
    </DashboardShell>
  )
}
