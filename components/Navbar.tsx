'use client'

import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/supabase/types'
import { Building2, LogOut, LayoutDashboard, User, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

export default function Navbar() {
  const router = useRouter()
  const pathname = usePathname()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const getProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        setProfile(data)
      }
      setLoading(false)
    }
    getProfile()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      getProfile()
    })
    return () => subscription.unsubscribe()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    toast.success('已登出')
    router.push('/')
    router.refresh()
  }

  const navLinks = [
    { href: '/', label: '瀏覽空間' },
  ]

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-warm-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-1 sm:gap-2 font-bold text-brand-500 text-sm sm:text-lg max-w-[min(100%,14rem)] sm:max-w-none leading-tight">
          <Building2 className="w-5 h-5 flex-shrink-0" />
          <span className="truncate sm:overflow-visible sm:whitespace-normal">
            退休城邦 <span className="text-warm-400 font-normal">|</span> 空間驛站
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-6">
          {navLinks.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'text-sm font-medium transition',
                pathname === link.href
                  ? 'text-brand-500'
                  : 'text-warm-600 hover:text-warm-900'
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Auth Area */}
        <div className="hidden md:flex items-center gap-2">
          {loading ? (
            <div className="w-20 h-8 bg-warm-100 rounded-lg animate-pulse" />
          ) : profile ? (
            <div className="flex items-center gap-2">
              {(profile.role === 'owner' || profile.role === 'admin') && (
                <Link href="/owner/dashboard" className="btn-ghost text-sm py-1.5">
                  <LayoutDashboard className="w-4 h-4" />
                  出租後台
                </Link>
              )}
              {profile.role === 'admin' && (
                <Link href="/admin" className="btn-ghost text-sm py-1.5">
                  <LayoutDashboard className="w-4 h-4" />
                  管理後台
                </Link>
              )}
              <Link href="/bookings" className="btn-ghost text-sm py-1.5">
                <User className="w-4 h-4" />
                {profile.name}
              </Link>
              <button onClick={handleLogout} className="btn-ghost text-sm py-1.5 text-warm-500">
                <LogOut className="w-4 h-4" />
                登出
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="btn-ghost text-sm py-1.5">登入</Link>
              <Link href="/register" className="btn-primary text-sm py-1.5">免費註冊</Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden p-2 text-warm-600"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-warm-100 bg-white px-4 py-3 space-y-1">
          <Link href="/" className="block py-2 text-sm text-warm-700" onClick={() => setMobileOpen(false)}>瀏覽空間</Link>
          {profile ? (
            <>
              <Link href="/bookings" className="block py-2 text-sm text-warm-700" onClick={() => setMobileOpen(false)}>我的預約</Link>
              {(profile.role === 'owner' || profile.role === 'admin') && (
                <Link href="/owner/dashboard" className="block py-2 text-sm text-warm-700" onClick={() => setMobileOpen(false)}>出租後台</Link>
              )}
              {profile.role === 'admin' && (
                <Link href="/admin" className="block py-2 text-sm text-warm-700" onClick={() => setMobileOpen(false)}>管理後台</Link>
              )}
              <button onClick={handleLogout} className="block w-full text-left py-2 text-sm text-warm-500">登出</button>
            </>
          ) : (
            <>
              <Link href="/login" className="block py-2 text-sm text-warm-700" onClick={() => setMobileOpen(false)}>登入</Link>
              <Link href="/register" className="block py-2 text-sm text-brand-500 font-medium" onClick={() => setMobileOpen(false)}>免費註冊</Link>
            </>
          )}
        </div>
      )}
    </nav>
  )
}
