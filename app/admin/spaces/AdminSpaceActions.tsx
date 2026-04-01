'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

interface Props {
  spaceId: string
  currentStatus: string
}

export default function AdminSpaceActions({ spaceId, currentStatus }: Props) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const updateStatus = async (status: string) => {
    setLoading(true)
    const { error } = await supabase
      .from('spaces')
      .update({ status })
      .eq('id', spaceId)

    if (error) {
      toast.error('操作失敗')
    } else {
      const labels: Record<string, string> = {
        active: '已上架',
        inactive: '已下架',
        pending: '已設為審核中',
      }
      toast.success(labels[status] ?? '已更新')
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <div className="flex gap-1.5">
      {currentStatus !== 'active' && (
        <button
          onClick={() => updateStatus('active')}
          disabled={loading}
          className="text-xs bg-green-500 hover:bg-green-600 text-white rounded-lg px-3 py-1.5 font-medium transition disabled:opacity-50"
        >
          上架
        </button>
      )}
      {currentStatus !== 'inactive' && (
        <button
          onClick={() => updateStatus('inactive')}
          disabled={loading}
          className="text-xs bg-warm-200 hover:bg-warm-300 text-warm-700 rounded-lg px-3 py-1.5 font-medium transition disabled:opacity-50"
        >
          下架
        </button>
      )}
    </div>
  )
}
