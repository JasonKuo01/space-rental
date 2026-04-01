import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { Users } from 'lucide-react'

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  admin:  { label: '管理者', color: 'text-purple-700 bg-purple-50' },
  owner:  { label: '出租方', color: 'text-blue-700 bg-blue-50' },
  renter: { label: '租借方', color: 'text-green-700 bg-green-50' },
}

export default async function AdminUsersPage() {
  const supabase = createClient()

  const { data: profiles } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="page-title">會員管理</h1>
        <span className="text-sm text-warm-400">{profiles?.length ?? 0} 位會員</span>
      </div>

      {!profiles || profiles.length === 0 ? (
        <div className="card p-12 text-center">
          <Users className="w-10 h-10 text-warm-200 mx-auto mb-3" />
          <p className="text-warm-400 text-sm">還沒有會員</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-warm-50 border-b border-warm-100">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-warm-600">姓名</th>
                <th className="px-4 py-3 text-left font-medium text-warm-600">身份</th>
                <th className="px-4 py-3 text-left font-medium text-warm-600">電話</th>
                <th className="px-4 py-3 text-left font-medium text-warm-600">加入時間</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warm-50">
              {profiles.map(profile => {
                const role = ROLE_LABELS[profile.role]
                return (
                  <tr key={profile.id} className="hover:bg-warm-50 transition">
                    <td className="px-4 py-3 font-medium text-warm-900">{profile.name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={cn('badge', role?.color)}>{role?.label}</span>
                    </td>
                    <td className="px-4 py-3 text-warm-500">{profile.phone || '—'}</td>
                    <td className="px-4 py-3 text-warm-400">{formatDate(profile.created_at)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
