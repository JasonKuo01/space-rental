'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { FACILITIES_OPTIONS, DAY_TYPE_LABELS } from '@/lib/utils'
import toast from 'react-hot-toast'
import { Upload, X, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

type BookingMode = 'flexible' | 'fixed'

/** 資料庫時間轉成 input[type=time] 用的 HH:MM */
function 時間輸入值(欄位: string | null | undefined) {
  if (!欄位) return ''
  return 欄位.slice(0, 5)
}

/** 表單時間轉成 PostgreSQL time 字串 */
function 轉成資料庫時間(字串: string) {
  if (!字串) return '00:00:00'
  return 字串.length === 5 ? `${字串}:00` : 字串
}

function 從公開網址取得儲存路徑(網址: string, bucket: string): string | null {
  const 標記 = `/object/public/${bucket}/`
  const i = 網址.indexOf(標記)
  if (i === -1) return null
  return decodeURIComponent(網址.slice(i + 標記.length))
}

export default function EditSpacePage() {
  const params = useParams()
  const router = useRouter()
  const spaceId = params.id as string
  const supabase = createClient()

  const [載入中, set載入中] = useState(true)
  const [送出中, set送出中] = useState(false)
  const [非擁有者, set非擁有者] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('')
  const [capacity, setCapacity] = useState('')
  const [sizeSqm, setSizeSqm] = useState('')
  const [facilities, setFacilities] = useState<string[]>([])
  const [bookingMode, setBookingMode] = useState<BookingMode>('flexible')

  const [existingPhotos, setExistingPhotos] = useState<{ id: string; url: string }[]>([])
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([])
  const [newFiles, setNewFiles] = useState<File[]>([])
  const [newPreviewUrls, setNewPreviewUrls] = useState<string[]>([])

  const [pricing, setPricing] = useState({
    weekday_day: '',
    weekday_evening: '',
    weekend: '',
  })

  const [slots, setSlots] = useState([
    { label: '', start_time: '', end_time: '', days: [] as number[] },
  ])

  const bucket = process.env.NEXT_PUBLIC_STORAGE_BUCKET ?? 'space-photos'

  const 載入資料 = useCallback(async () => {
    set載入中(true)
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }

    const { data: space, error } = await supabase
      .from('spaces')
      .select('*, space_photos(*), pricing_rules(*), slot_templates(*)')
      .eq('id', spaceId)
      .single()

    if (error || !space) {
      toast.error('找不到此空間')
      router.push('/owner/spaces')
      return
    }

    if (space.owner_id !== user.id) {
      set非擁有者(true)
      set載入中(false)
      return
    }

    setName(space.name)
    setDescription(space.description ?? '')
    setAddress(space.address ?? '')
    setCapacity(space.capacity != null ? String(space.capacity) : '')
    setSizeSqm(space.size_sqm != null ? String(space.size_sqm) : '')
    setFacilities(space.facilities ?? [])
    setBookingMode(space.booking_mode as BookingMode)

    const photos = (space.space_photos as { id: string; url: string; sort_order: number }[])
      ?.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((p) => ({ id: p.id, url: p.url }))
    setExistingPhotos(photos ?? [])

    const rules = space.pricing_rules as { day_type: string; price_per_hour: number }[]
    const nextPricing = { weekday_day: '', weekday_evening: '', weekend: '' }
    rules?.forEach((r) => {
      if (r.day_type in nextPricing) {
        ;(nextPricing as Record<string, string>)[r.day_type] = String(r.price_per_hour)
      }
    })
    setPricing(nextPricing)

    const tpl = space.slot_templates as {
      label: string
      start_time: string
      end_time: string
      days: number[]
    }[]
    if (tpl?.length) {
      setSlots(
        tpl.map((s) => ({
          label: s.label,
          start_time: 時間輸入值(s.start_time),
          end_time: 時間輸入值(s.end_time),
          days: s.days ?? [],
        }))
      )
    }

    set載入中(false)
  }, [spaceId, supabase, router])

  useEffect(() => {
    載入資料()
  }, [載入資料])

  const handleNewPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    const merged = [...newFiles, ...files].slice(0, 8)
    setNewFiles(merged)
    const urls = files.map((f) => URL.createObjectURL(f))
    setNewPreviewUrls((prev) => [...prev, ...urls].slice(0, 8))
  }

  const removeNewPhoto = (i: number) => {
    setNewFiles((prev) => prev.filter((_, idx) => idx !== i))
    setNewPreviewUrls((prev) => {
      URL.revokeObjectURL(prev[i])
      return prev.filter((_, idx) => idx !== i)
    })
  }

  const markRemoveExisting = (id: string) => {
    setRemovedPhotoIds((prev) => [...prev, id])
    setExistingPhotos((prev) => prev.filter((p) => p.id !== id))
  }

  const toggleFacility = (f: string) => {
    setFacilities((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]))
  }

  const toggleDay = (slotIdx: number, day: number) => {
    setSlots((prev) =>
      prev.map((s, i) => {
        if (i !== slotIdx) return s
        const days = s.days.includes(day) ? s.days.filter((d) => d !== day) : [...s.days, day]
        return { ...s, days }
      })
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    set送出中(true)

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      toast.error('請先登入')
      set送出中(false)
      return
    }

    const { error: upErr } = await supabase
      .from('spaces')
      .update({
        name,
        description: description || null,
        address: address || null,
        capacity: capacity ? parseInt(capacity, 10) : null,
        size_sqm: sizeSqm ? parseInt(sizeSqm, 10) : null,
        facilities,
        booking_mode: bookingMode,
      })
      .eq('id', spaceId)
      .eq('owner_id', user.id)

    if (upErr) {
      toast.error('更新失敗：' + upErr.message)
      set送出中(false)
      return
    }

    await supabase.from('pricing_rules').delete().eq('space_id', spaceId)
    const pricingEntries = Object.entries(pricing).filter(([, v]) => v !== '')
    if (pricingEntries.length > 0) {
      await supabase.from('pricing_rules').insert(
        pricingEntries.map(([day_type, price]) => ({
          space_id: spaceId,
          day_type,
          price_per_hour: parseInt(price, 10),
        }))
      )
    }

    await supabase.from('slot_templates').delete().eq('space_id', spaceId)
    if (bookingMode === 'fixed') {
      const validSlots = slots.filter((s) => s.label && s.start_time && s.end_time && s.days.length > 0)
      if (validSlots.length > 0) {
        await supabase.from('slot_templates').insert(
          validSlots.map((s) => ({
            space_id: spaceId,
            label: s.label,
            start_time: 轉成資料庫時間(s.start_time),
            end_time: 轉成資料庫時間(s.end_time),
            days: s.days,
            is_active: true,
          }))
        )
      }
    }

    for (const photoId of removedPhotoIds) {
      const { data: row } = await supabase.from('space_photos').select('url').eq('id', photoId).single()
      if (row?.url) {
        const path = 從公開網址取得儲存路徑(row.url, bucket)
        if (path) await supabase.storage.from(bucket).remove([path])
      }
      await supabase.from('space_photos').delete().eq('id', photoId)
    }

    const startOrder = existingPhotos.length
    for (let i = 0; i < newFiles.length; i++) {
      const file = newFiles[i]
      const ext = file.name.split('.').pop()
      const path = `${spaceId}/${Date.now()}-${i}.${ext}`
      const { data: uploadData, error: uploadErr } = await supabase.storage.from(bucket).upload(path, file)
      if (!uploadErr && uploadData) {
        const {
          data: { publicUrl },
        } = supabase.storage.from(bucket).getPublicUrl(path)
        await supabase.from('space_photos').insert({
          space_id: spaceId,
          url: publicUrl,
          is_primary: startOrder === 0 && i === 0 && existingPhotos.length === 0,
          sort_order: startOrder + i,
        })
      }
    }

    toast.success('空間已更新')
    set送出中(false)
    router.push('/owner/spaces')
    router.refresh()
  }

  const DAYS = ['日', '一', '二', '三', '四', '五', '六']

  if (非擁有者) {
    return (
      <div className="card p-8 text-center">
        <p className="text-warm-600 mb-4">您沒有權限編輯此空間。</p>
        <Link href="/owner/spaces" className="btn-primary text-sm">
          回到我的空間
        </Link>
      </div>
    )
  }

  if (載入中) {
    return (
      <div className="py-20 text-center text-warm-400 text-sm">
        載入中…
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/owner/spaces" className="text-sm text-warm-500 hover:text-brand-600">
          ← 返回
        </Link>
      </div>
      <h1 className="page-title">編輯空間</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card p-5 space-y-4">
          <h2 className="section-title">基本資料</h2>
          <div>
            <label className="label">空間名稱 *</label>
            <input required className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">地址</label>
              <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div>
              <label className="label">可容納人數</label>
              <input type="number" min={1} className="input" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">坪數</label>
            <input type="number" min={1} className="input" value={sizeSqm} onChange={(e) => setSizeSqm(e.target.value)} />
          </div>
          <div>
            <label className="label">空間介紹</label>
            <textarea className="input resize-none" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>

        <div className="card p-5">
          <h2 className="section-title mb-3">設施與設備</h2>
          <div className="flex flex-wrap gap-2">
            {FACILITIES_OPTIONS.map((f) => (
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

        <div className="card p-5">
          <h2 className="section-title mb-3">空間照片</h2>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {existingPhotos.map((p) => (
              <div key={p.id} className="relative aspect-square rounded-xl overflow-hidden bg-warm-100">
                <img src={p.url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => markRemoveExisting(p.id)}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/50 text-white flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {newPreviewUrls.map((url, i) => (
              <div key={`new-${i}`} className="relative aspect-square rounded-xl overflow-hidden bg-warm-100">
                <img src={url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeNewPhoto(i)}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/50 text-white flex items-center justify-center"
                >
                  <X className="w-3 h-3" />
                </button>
                <span className="absolute bottom-1 left-1 badge bg-blue-500 text-white text-xs">新</span>
              </div>
            ))}
            {existingPhotos.length + newPreviewUrls.length < 8 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-warm-200 flex flex-col items-center justify-center cursor-pointer hover:border-brand-300 hover:bg-brand-50 transition">
                <Upload className="w-5 h-5 text-warm-300 mb-1" />
                <span className="text-xs text-warm-400">新增照片</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleNewPhotos} />
              </label>
            )}
          </div>
          <p className="text-xs text-warm-400">刪除照片會一併從雲端儲存移除（若路徑可辨識）。</p>
        </div>

        <div className="card p-5">
          <h2 className="section-title mb-3">預約模式</h2>
          <div className="grid grid-cols-2 gap-3">
            {(['flexible', 'fixed'] as BookingMode[]).map((mode) => (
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
                  onChange={(e) => setPricing((prev) => ({ ...prev, [key]: e.target.value }))}
                />
              </div>
            </div>
          ))}
        </div>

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
                      onChange={(e) =>
                        setSlots((prev) => prev.map((s, idx) => (idx === i ? { ...s, label: e.target.value } : s)))
                      }
                    />
                  </div>
                  {slots.length > 1 && (
                    <button type="button" onClick={() => setSlots((prev) => prev.filter((_, idx) => idx !== i))} className="text-red-400 mt-5">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">開始時間</label>
                    <input
                      type="time"
                      className="input"
                      value={slot.start_time}
                      onChange={(e) =>
                        setSlots((prev) => prev.map((s, idx) => (idx === i ? { ...s, start_time: e.target.value } : s)))
                      }
                    />
                  </div>
                  <div>
                    <label className="label">結束時間</label>
                    <input
                      type="time"
                      className="input"
                      value={slot.end_time}
                      onChange={(e) =>
                        setSlots((prev) => prev.map((s, idx) => (idx === i ? { ...s, end_time: e.target.value } : s)))
                      }
                    />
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
              onClick={() => setSlots((prev) => [...prev, { label: '', start_time: '', end_time: '', days: [] }])}
              className="btn-secondary text-sm w-full"
            >
              <Plus className="w-4 h-4" />
              新增時段
            </button>
          </div>
        )}

        <button type="submit" disabled={送出中} className="btn-primary w-full">
          {送出中 ? '儲存中…' : '儲存變更'}
        </button>
      </form>
    </div>
  )
}
