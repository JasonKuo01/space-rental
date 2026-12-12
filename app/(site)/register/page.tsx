import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth'
import { pageMeta } from '@/lib/seo'
import { safeNext } from '@/lib/utils'
import { RegisterForm } from './register-form'

export const metadata = pageMeta({ title: '註冊會員｜退休城邦空間', path: '/register', noindex: true })

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams
  const next = safeNext(sp.next)
  if (await getSessionUser()) redirect(next)
  return (
    <div className="container flex justify-center py-16">
      <div className="w-full max-w-md">
        <h1 className="text-center font-serif text-3xl font-semibold">註冊會員</h1>
        <p className="mt-2 text-center text-muted-foreground">一分鐘完成註冊，開始預約理想空間</p>
        <div className="mt-8 rounded-xl border border-border bg-white p-6 sm:p-8">
          <RegisterForm next={next} />
        </div>
        <p className="mt-6 text-center">
          已經是會員？<Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-terracotta hover:underline">登入</Link>
        </p>
      </div>
    </div>
  )
}
