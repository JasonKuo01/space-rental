'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Building2, CalendarDays, PlusCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

const links = [
  { href: '/owner/dashboard', label: '總覽', icon: LayoutDashboard },
  { href: '/owner/spaces', label: '我的空間', icon: Building2 },
  { href: '/owner/spaces/new', label: '上架新空間', icon: PlusCircle },
  { href: '/owner/bookings', label: '預約管理', icon: CalendarDays },
]

export default function OwnerSidebar() {
  const pathname = usePathname()

  return (
    <div className="md:col-span-1">
      <nav className="card p-3 space-y-1">
        <p className="text-xs font-medium text-warm-400 px-3 py-1.5">出租後台</p>
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition',
              pathname === href || (href !== '/owner/dashboard' && pathname.startsWith(href))
                ? 'bg-brand-50 text-brand-600'
                : 'text-warm-600 hover:bg-warm-50 hover:text-warm-900'
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  )
}
