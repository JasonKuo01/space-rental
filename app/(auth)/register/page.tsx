'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Building2, Mail, Lock, User, Eye, EyeOff, Home, Key } from 'lucide-react'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

type Role = 'renter' | 'owner'

export default function RegisterPage() {
  const router = useRouter()
  const [role, setRole] = useState<Role>('renter')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password.length < 6) {
      toast.error('密碼至少 6 個字元')
      return
    }
    setLoading(true)

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name, role },
      },
    })

    if (error) {
      toast.error(error.message.includes('already registered')
        ? '此信箱已被註冊，請直接登入'
        : error.message)
      setLoading(false)
      return
    }

    toast.success('註冊成功！歡迎加入退休城邦｜空間驛站')
    router.push('/')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-warm-50">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-500 mb-3">
            <Building2 className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-warm-900">建立帳號</h1>
          <p className="text-warm-500 text-sm mt-1">加入平台，開始租借或出租空間</p>
        </div>

        <div className="card p-6">
          <form onSubmit={handleRegister} className="space-y-4">
            {/* 身份選擇 */}
            <div>
              <label className="label">我的身份</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('renter')}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border p-3 text-sm transition',
                    role === 'renter'
                      ? 'border-brand-400 bg-brand-50 text-brand-700'
                      : 'border-warm-200 text-warm-600 hover:border-warm-300'
                  )}
                >
                  <Key className="w-4 h-4" />
                  <div className="text-left">
                    <div className="font-medium">租借方</div>
                    <div className="text-xs text-warm-400">我想找空間</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('owner')}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border p-3 text-sm transition',
                    role === 'owner'
                      ? 'border-brand-400 bg-brand-50 text-brand-700'
                      : 'border-warm-200 text-warm-600 hover:border-warm-300'
                  )}
                >
                  <Home className="w-4 h-4" />
                  <div className="text-left">
                    <div className="font-medium">出租方</div>
                    <div className="text-xs text-warm-400">我有空間出租</div>
                  </div>
                </button>
              </div>
            </div>

            {/* 姓名 */}
            <div>
              <label className="label">姓名 / 暱稱</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-400" />
                <input
                  type="text"
                  required
                  className="input pl-10"
                  placeholder="你的名字"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="label">電子信箱</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-400" />
                <input
                  type="email"
                  required
                  className="input pl-10"
                  placeholder="your@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="label">密碼</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  className="input pl-10 pr-10"
                  placeholder="至少 6 個字元"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-400 hover:text-warm-600"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2"
            >
              {loading ? '建立中...' : '建立帳號'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-warm-500 mt-4">
          已有帳號？{' '}
          <Link href="/login" className="text-brand-500 font-medium hover:underline">
            直接登入
          </Link>
        </p>
      </div>
    </div>
  )
}
