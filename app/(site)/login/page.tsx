import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth'
import { pageMeta } from '@/lib/seo'
import { safeNext } from '@/lib/utils'
import { Alert } from '@/components/ui/card'
import { LoginForm } from './login-form'

export const metadata = pageMeta({ title: '會員登入｜退休城邦空間', path: '/login', noindex: true })

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams
  const next = safeNext(sp.next)
  if (await getSessionUser()) redirect(next)
  return (
    <div className="container flex justify-center py-16">
      <div className="w-full max-w-md">
        <h1 className="text-center font-serif text-3xl font-semibold">會員登入</h1>
        <p className="mt-2 text-center text-muted-foreground">登入後即可預約場地、管理訂單</p>
        {sp.error === 'link' && <Alert tone="error" className="mt-6">連結無效或已過期，請重新操作。</Alert>}
        <div className="mt-8 rounded-xl border border-border bg-white p-6 sm:p-8">
          <LoginForm next={next} />
        </div>
        <p className="mt-6 text-center">
          還不是會員？<Link href={`/register?next=${encodeURIComponent(next)}`} className="font-medium text-terracotta hover:underline">免費註冊</Link>
        </p>
      </div>
    </div>
  )
}
