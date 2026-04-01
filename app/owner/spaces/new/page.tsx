'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { FACILITIES_OPTIONS, DAY_TYPE_LABELS } from '@/lib/utils'
import toast from 'react-hot-toast'
import { Upload, X, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

type BookingMode = 'flexible' | 'fixed'

function 轉成資料庫時間(字串: string) {
  if (!字串) return '00:00:00'
  return 字串.length === 5 ? `${字串}:00` : 字串
}

export default function NewSpacePage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)

  // 基本資料
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('')
  const [capacity, setCapacity] = useState('')
  const [sizeSqm, setSizeSqm] = useState('')
  const [facilities, setFacilities] = useState<string[]>([])
  const [bookingMode, setBookingMode] = useState<BookingMode>('flexible')

  // 照片
  const [photos, setPhotos] = useState<File[]>([])
  const [photoUrls, setPhotoUrls] = useState<string[]>([])

  // 定價
  const [pricing, setPricing] = useState({
    weekday_day: '',
    weekday_evening: '',
    weekend: '',
  })

  // 固定時段
  const [slots, setSlots] = useState([
    { label: '', start_time: '', end_time: '', days: [] as number[] }
  ])

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    setPhotos(prev => [...prev, ...files].slice(0, 8))
    const urls = files.map(f => URL.createObjectURL(f))
    setPhotoUrls(prev => [...prev, ...urls].slice(0, 8))
  }

  const removePhoto = (i: number) => {
    setPhotos(prev => prev.filter((_, idx) => idx !== i))
    setPhotoUrls(prev => prev.filter((_, idx) => idx !== i))
  }

  const toggleFacility = (f: string) => {
    setFacilities(prev =>
      prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f]
    )
  }

  const toggleDay = (slotIdx: number, day: number) => {
    setSlots(prev => prev.map((s, i) => {
      if (i !== slotIdx) return s
      const days = s.days.includes(day)
        ? s.days.filter(d => d !== day)
        : [...s.days, day]
      return { ...s, days }
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { toast.error('請先登入'); setLoading(false); return }

    // 1. 建立空間
    const { data: space, error: spaceError } = await supabase
      .from('spaces')
      .insert({
        owner_id: user.id,
        name,
        description: description || null,
        address: address || null,
        capacity: capacity ? parseInt(capacity) : null,
        size_sqm: sizeSqm ? parseInt(sizeSqm) : null,
        facilities,
        booking_mode: bookingMode,
        status: 'pending',
      })
      .select()
      .single()

    if (spaceError || !space) {
      toast.error('建立失敗：' + spaceError?.message)
      setLoading(false)
      return
    }

    // 2. 上傳照片
    for (let i = 0; i < photos.length; i++) {
      const file = photos[i]
      const ext = file.name.split('.').pop()
      const path = `${space.id}/${Date.now()}-${i}.${ext}`
      const { data: uploadData } = await supabase.storage
        .from(process.env.NEXT_PUBLIC_STORAGE_BUCKET ?? 'space-photos')
        .upload(path, file)
      if (uploadData) {
        const { data: { publicUrl } } = supabase.storage
          .from(process.env.NEXT_PUBLIC_STORAGE_BUCKET ?? 'space-photos')
          .getPublicUrl(path)
        await supabase.from('space_photos').insert({
          space_id: space.id,
          url: publicUrl,
          is_primary: i === 0,
          sort_order: i,
        })
      }
    }

    // 3. 定價規則
    const pricingEntries = Object.entries(pricing).filter(([_, v]) => v !== '')
    if (pricingEntries.length > 0) {
      await supabase.from('pricing_rules').insert(
        pricingEntries.map(([day_type, price]) => ({
          space_id: space.id,
          day_type,
          price_per_hour: parseInt(price),
        }))
      )
    }

    // 4. 固定時段
    if (bookingMode === 'fixed') {
      const validSlots = slots.filter(s => s.label && s.start_time && s.end_time && s.days.length > 0)
      if (validSlots.length > 0) {
        await supabase.from('slot_templates').insert(
          validSlots.map((s) => ({
            space_id: space.id,
            label: s.label,
            start_time: 轉成資料庫時間(s.start_time),
            end_time: 轉成資料庫時間(s.end_time),
            days: s.days,
            is_active: true,
          }))
        )
      }
    }

    toast.success('空間已送出審核，審核通過後即可上架')
    setLoading(false)
    router.push('/owner/spaces')
    router.refresh()
  }

  const DAYS = ['日', '一', '二', '三', '四', '五', '六']

  return (
    <div className="space-y-6">
      <h1 className="page-title">上架新空間</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 基本資料 */}
        <div className="card p-5 space-y-4">
          <h2 className="section-title">基本資料</h2>

          <div>
            <label className="label">空間名稱 *</label>
            <input required className="input" placeholder="例：明亮會議室 A" value={name} onChange={e => setName(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">地址</label>
              <input className="input" placeholder="台北市信義區..." value={address} onChange={e => setAddress(e.target.value)} />
            </div>
            <div>
              <label className="label">可容納人數</label>
              <input type="number" min={1} className="input" placeholder="例：20" value={capacity} onChange={e => setCapacity(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="label">坪數</label>
            <input type="number" min={1} className="input" placeholder="例：30" value={sizeSqm} onChange={e => setSizeSqm(e.target.value)} />
          </div>

          <div>
            <label className="label">空間介紹</label>
            <textarea className="input resize-none" rows={4} placeholder="描述你的空間特色、使用規則..." value={description} onChange={e => setDescription(e.target.value)} />
          </div>
        </div>

        {/* 設施 */}
        <div className="card p-5">
          <h2 className="section-title mb-3">設施與設備</h2>
          <div className="flex flex-wrap gap-2">
            {FACILITIES_OPTIONS.map(f => (
              <button
                key={f}
                type="button"
                onClick={() => toggleFacility(f)}
                className={cn(
                  'badge px-3 py-1.5 text-sm transition',
                  facilities.includes(f)
                    ? 'bg-brand-100 text-brand-700 border border-brand-200'
                    : 'bg-warm-100 text-warm-600 hover:bg-warm-200'
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* 照片上傳 */}
        <div className="card p-5">
          <h2 className="section-title mb-3">空間照片</h2>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {photoUrls.map((url, i) => (
              <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-warm-100">
                <img src={url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(i)}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/50 text-white flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
                {i === 0 && (
                  <span className="absolute bottom-1 left-1 badge bg-brand-500 text-white text-xs">封面</span>
                )}
              </div>
            ))}
            {photoUrls.length < 8 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-warm-200 flex flex-col items-center justify-center cursor-pointer hover:border-brand-300 hover:bg-brand-50 transition">
                <Upload className="w-5 h-5 text-warm-300 mb-1" />
                <span className="text-xs text-warm-400">上傳照片</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoChange} />
              </label>
            )}
          </div>
          <p className="text-xs text-warm-400">第一張為封面，最多上傳 8 張</p>
        </div>

        {/* 預約模式 */}
        <div className="card p-5">
          <h2 className="section-title mb-3">預約模式</h2>
          <div className="grid grid-cols-2 gap-3">
            {(['flexible', 'fixed'] as BookingMode[]).map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => setBookingMode(mode)}
                className={cn(
                  'rounded-xl border p-3 text-sm text-left transition',
                  bookingMode === mode
                    ? 'border-brand-400 bg-brand-50 text-brand-700'
                    : 'border-warm-200 text-warm-600 hover:border-warm-300'
                )}
              >
                <div className="font-medium mb-0.5">{mode === 'flexible' ? '彈性時段' : '固定時段'}</div>
                <div className="text-xs text-warm-400">
                  {mode === 'flexible' ? '租借方自選開始和結束時間' : '由你預設好幾個時段供選擇'}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 定價 */}
        <div className="card p-5 space-y-3">
          <h2 className="section-title">收費設定（每小時）</h2>
          {(Object.entries(DAY_TYPE_LABELS) as [string, string][]).map(([key, label]) => (
            <div key={key} className="flex items-center gap-3">
              <label className="text-sm text-warm-700 flex-1">{label}</label>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span className="text-sm text-warm-500">NT$</span>
                <input
                  type="number"
                  min={0}
                  className="input w-28"
                  placeholder="不設定"
                  value={pricing[key as keyof typeof pricing]}
                  onChange={e => setPricing(prev => ({ ...prev, [key]: e.target.value }))}
                />
              </div>
            </div>
          ))}
        </div>

        {/* 固定時段設定 */}
        {bookingMode === 'fixed' && (
          <div className="card p-5 space-y-4">
            <h2 className="section-title">時段設定</h2>
            {slots.map((slot, i) => (
              <div key={i} className="border border-warm-100 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <label className="label">時段名稱</label>
                    <input
                      className="input"
                      placeholder="例：上午場"
                      value={slot.label}
                      onChange={e => setSlots(prev => prev.map((s, idx) => idx === i ? { ...s, label: e.target.value } : s))}
                    />
                  </div>
                  {slots.length > 1 && (
                    <button type="button" onClick={() => setSlots(prev => prev.filter((_, idx) => idx !== i))} className="text-red-400 mt-5">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">開始時間</label>
                    <input type="time" className="input" value={slot.start_time} onChange={e => setSlots(prev => prev.map((s, idx) => idx === i ? { ...s, start_time: e.target.value } : s))} />
                  </div>
                  <div>
                    <label className="label">結束時間</label>
                    <input type="time" className="input" value={slot.end_time} onChange={e => setSlots(prev => prev.map((s, idx) => idx === i ? { ...s, end_time: e.target.value } : s))} />
                  </div>
                </div>
                <div>
                  <label className="label">適用星期</label>
                  <div className="flex gap-1.5">
                    {DAYS.map((d, dayIdx) => (
                      <button
                        key={dayIdx}
                        type="button"
                        onClick={() => toggleDay(i, dayIdx)}
                        className={cn(
                          'w-8 h-8 rounded-full text-xs font-medium transition',
                          slot.days.includes(dayIdx)
                            ? 'bg-brand-500 text-white'
                            : 'bg-warm-100 text-warm-600 hover:bg-warm-200'
                        )}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setSlots(prev => [...prev, { label: '', start_time: '', end_time: '', days: [] }])}
              className="btn-secondary text-sm w-full"
            >
              <Plus className="w-4 h-4" />
              新增時段
            </button>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? '上傳中...' : '送出審核'}
        </button>
      </form>
    </div>
  )
}
