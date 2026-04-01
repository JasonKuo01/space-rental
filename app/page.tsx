import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import SpaceCard from '@/components/SpaceCard'
import type { SpaceWithDetails } from '@/lib/supabase/types'
import { Search, Building2 } from 'lucide-react'

export default async function HomePage() {
  const supabase = createClient()

  const { data: spaces } = await supabase
    .from('spaces')
    .select(`
      *,
      space_photos (*),
      pricing_rules (*),
      slot_templates (*),
      profiles (name, phone)
    `)
    .eq('status', 'active')
    .order('created_at', { ascending: false })

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-brand-500 via-brand-400 to-warm-400 text-white py-16 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">
            找到屬於你的空間
          </h1>
          <p className="text-brand-100 text-base md:text-lg mb-8">
            彈性時段・透明收費・輕鬆預約
          </p>

          {/* 搜尋列（前端 placeholder，可後續連結 Algolia 或 Supabase 全文搜尋） */}
          <div className="flex items-center gap-2 bg-white rounded-2xl p-2 shadow-lg max-w-lg mx-auto">
            <Search className="w-5 h-5 text-warm-400 ml-2 flex-shrink-0" />
            <input
              type="text"
              placeholder="搜尋空間名稱或地點..."
              className="flex-1 bg-transparent text-warm-800 text-sm placeholder:text-warm-400 outline-none py-1 px-1"
            />
            <button type="button" className="btn-primary text-sm py-2 px-4 flex-shrink-0">搜尋</button>
          </div>
          <p className="mt-6 text-brand-100 text-xs flex flex-wrap justify-center gap-x-4 gap-y-2">
            <Link href="/login" className="underline underline-offset-2 hover:text-white">登入</Link>
            <Link href="/register" className="underline underline-offset-2 hover:text-white">註冊會員</Link>
            <Link href="/bookings" className="underline underline-offset-2 hover:text-white">我的預約</Link>
            <Link href="/owner/spaces/new" className="underline underline-offset-2 hover:text-white">上架空間</Link>
          </p>
        </div>
      </section>

      {/* 空間列表 */}
      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="section-title">所有空間</h2>
          <span className="text-sm text-warm-400">{spaces?.length ?? 0} 個空間</span>
        </div>

        {!spaces || spaces.length === 0 ? (
          <div className="text-center py-20">
            <Building2 className="w-12 h-12 text-warm-200 mx-auto mb-3" />
            <p className="text-warm-400 text-sm">目前還沒有上架的空間</p>
            <p className="text-warm-300 text-xs mt-1">等待更多出租方加入！</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {(spaces as SpaceWithDetails[]).map(space => (
              <SpaceCard key={space.id} space={space} />
            ))}
          </div>
        )}
      </section>

      {/* 底部簡介 */}
      <section className="border-t border-warm-100 bg-white py-12 px-4">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          {[
            { icon: '🔍', title: '輕鬆找空間', desc: '瀏覽詳情、看照片，挑選最適合的場地' },
            { icon: '📅', title: '彈性預約', desc: '選你想要的時段，實時顯示是否可用' },
            { icon: '🏠', title: '出租你的空間', desc: '上架空間、設定價格，開始獲得收益' },
          ].map(item => (
            <div key={item.title}>
              <div className="text-3xl mb-3">{item.icon}</div>
              <h3 className="font-semibold text-warm-800 mb-1">{item.title}</h3>
              <p className="text-warm-500 text-sm">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
