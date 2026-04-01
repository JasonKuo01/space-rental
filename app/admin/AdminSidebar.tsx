'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Building2, CalendarDays, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

const links = [
  { href: '/admin', label: '平台總覽', icon: LayoutDashboard },
  { href: '/admin/spaces', label: '空間審核', icon: Building2 },
  { href: '/admin/bookings', label: '所有預約', icon: CalendarDays },
  { href: '/admin/users', label: '會員管理', icon: Users },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  return (
    <nav className="card p-3 space-y-1">
      <p className="text-xs font-medium text-warm-400 px-3 py-1.5">管理後台</p>
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition',
            pathname === href
              ? 'bg-brand-50 text-brand-600'
              : 'text-warm-600 hover:bg-warm-50 hover:text-warm-900'
          )}
        >
          <Icon className="w-4 h-4" />
          {label}
        </Link>
      ))}
    </nav>
  )
}
