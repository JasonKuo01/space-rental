'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, CalendarDays, Heart, UserRound, Building2, ClipboardList, Star, Users, Tags, MapPin, CreditCard, Undo2,
  MessageSquare, HelpCircle, Settings, Wrench, LogOut, CalendarRange, ScrollText, type LucideIcon,
} from 'lucide-react'
import { signOut } from '@/app/actions/auth'
import { cn } from '@/lib/utils'
import type { NavItem } from './dashboard-shell'

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard, calendar: CalendarDays, heart: Heart, user: UserRound, building: Building2, list: ClipboardList,
  star: Star, users: Users, tags: Tags, pin: MapPin, card: CreditCard, refund: Undo2, message: MessageSquare, help: HelpCircle,
  settings: Settings, wrench: Wrench, range: CalendarRange, log: ScrollText,
}

export function DashboardNav({ items }: { items: NavItem[] }) {
  const path = usePathname()
  const active = (href: string) => {
    const matches = items.filter((i) => path === i.href || path.startsWith(i.href + '/'))
    const best = matches.sort((a, b) => b.href.length - a.href.length)[0]
    return best?.href === href
  }
  return (
    <nav aria-label="後台選單">
      <ul className="scrollbar-none -mx-5 flex gap-1 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:px-0">
        {items.map((i) => {
          const Icon = ICONS[i.icon] ?? LayoutDashboard
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active(i.href) ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2.5 text-[0.95rem]',
                  active(i.href) ? 'bg-obsidian text-cream' : 'text-ink hover:bg-cream',
                )}
              >
                <Icon className="size-[18px]" aria-hidden />
                {i.label}
              </Link>
            </li>
          )
        })}
        <li className="lg:mt-4 lg:border-t lg:border-border lg:pt-4">
          <form action={signOut}>
            <button className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2.5 text-[0.95rem] text-ink hover:bg-cream">
              <LogOut className="size-[18px]" aria-hidden /> 登出
            </button>
          </form>
        </li>
      </ul>
    </nav>
  )
}
