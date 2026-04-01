import { createClient } from '@/lib/supabase/server'
import { SPACE_STATUS_LABELS } from '@/lib/utils'
import { cn } from '@/lib/utils'
import AdminSpaceActions from './AdminSpaceActions'
import Link from 'next/link'
import { Eye } from 'lucide-react'

export default async function AdminSpacesPage() {
  const supabase = createClient()

  const { data: spaces } = await supabase
    .from('spaces')
    .select('*, profiles(name, phone)')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="page-title">空間管理</h1>
        <div className="flex gap-2 text-xs text-warm-500">
          <span>共 {spaces?.length ?? 0} 個</span>
        </div>
      </div>

      {!spaces || spaces.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-warm-400 text-sm">還沒有空間</p>
        </div>
      ) : (
        <div className="space-y-3">
          {spaces.map((space: any) => {
            const status = SPACE_STATUS_LABELS[space.status]
            return (
              <div key={space.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-warm-900 truncate">{space.name}</h3>
                      <span className={cn('badge flex-shrink-0', status?.color)}>{status?.label}</span>
                    </div>
                    <p className="text-xs text-warm-500 mb-1">{space.address}</p>
                    <p className="text-xs text-warm-400">
                      出租方：{space.profiles?.name}
                      {space.profiles?.phone && ` ・ ${space.profiles.phone}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Link href={`/spaces/${space.id}`} target="_blank" className="btn-ghost text-xs py-1.5 px-2.5">
                      <Eye className="w-3.5 h-3.5" />
                    </Link>
                    <AdminSpaceActions spaceId={space.id} currentStatus={space.status} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
