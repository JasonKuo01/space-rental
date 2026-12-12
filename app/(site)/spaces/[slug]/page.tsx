import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Clock, MapPin, Maximize, Users, Building, Train, Car, FileText, ShieldCheck, Star, View } from 'lucide-react'
import { getApprovedReviews, getFaqs, getRelatedSpaces, getSpaceBySlug } from '@/lib/data/public'
import { getSessionUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { breadcrumbLd, faqLd, pageMeta, spaceLd } from '@/lib/seo'
import { CANCELLATION, WEEKDAYS, formatDate, formatPrice, hhmm } from '@/lib/utils'
import { Breadcrumbs, Stars } from '@/components/section'
import { JsonLd } from '@/components/json-ld'
import { DynIcon } from '@/components/icons'
import { FaqAccordion } from '@/components/ui/accordion'
import { SpaceCard } from '@/components/space-card'
import { Button } from '@/components/ui/button'
import { BookingWidget } from './booking-widget'
import { Gallery } from './gallery'
import { FavoriteButton } from './favorite-button'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const s = await getSpaceBySlug(slug)
  if (!s) return {}
  return pageMeta({
    title: s.seo_title || `${s.name}｜${s.location?.district ?? ''}場地租借｜退休城邦空間`,
    description: s.seo_description || s.summary || undefined,
    path: `/spaces/${s.slug}`,
    image: s.photos[0]?.url,
    noindex: s.status !== 'published',
  })
}

export default async function SpaceDetailPage({ params }: Props) {
  const { slug } = await params
  const space = await getSpaceBySlug(slug)
  if (!space) notFound()

  const [reviews, faqs, related, user] = await Promise.all([
    getApprovedReviews({ spaceId: space.id, limit: 10 }),
    getFaqs(space.id),
    getRelatedSpaces(space),
    getSessionUser(),
  ])
  let favorited = false
  if (user) {
    const supabase = await createClient()
    const { data } = await supabase.from('favorites').select('space_id').eq('user_id', user.id).eq('space_id', space.id).maybeSingle()
    favorited = !!data
  }

  const loc = space.location
  const amenityGroups = space.amenities.reduce<Record<string, { name: string; icon: string | null; note: string | null }[]>>((acc, a) => {
    if (!a.amenity) return acc
    ;(acc[a.amenity.group_name] ??= []).push({ name: a.amenity.name, icon: a.amenity.icon, note: a.note })
    return acc
  }, {})
  const policy = CANCELLATION[space.cancellation_policy]
  const bookable = space.status === 'published' && space.plans.length > 0
  const mapQuery = encodeURIComponent(loc?.address ?? space.name)

  return (
    <div className="pb-28 lg:pb-0">
      <JsonLd data={spaceLd(space, reviews)} />
      <JsonLd data={breadcrumbLd([{ name: '首頁', path: '/' }, { name: '探索場地', path: '/spaces' }, { name: space.name, path: `/spaces/${space.slug}` }])} />
      <JsonLd data={faqLd(faqs)} />

      <div className="container pt-8">
        {space.status !== 'published' && (
          <p className="mb-4 rounded-md bg-amber-50 px-4 py-2 text-sm text-amber-900">預覽模式：此場地尚未上架，僅管理者可見。</p>
        )}
        <Breadcrumbs items={[{ name: '首頁', href: '/' }, { name: '探索場地', href: '/spaces' }, { name: space.name }]} />
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap gap-2">
              {space.categories.map((c) =>
                c.category ? (
                  <Link key={c.category.slug} href={`/categories/${c.category.slug}`} className="rounded-full bg-cream px-3 py-0.5 text-sm text-terracotta hover:bg-cream-dark">
                    {c.category.name}
                  </Link>
                ) : null,
              )}
            </div>
            <h1 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">{space.name}</h1>
            {space.subtitle && <p className="mt-1 text-lg text-ink/80">{space.subtitle}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-ink">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" /> {loc?.city}{loc?.district}・{loc?.name}
              </span>
              {space.rating_count > 0 && (
                <a href="#reviews" className="inline-flex items-center gap-1 hover:underline">
                  <Star className="size-4 fill-gold text-gold" /> {Number(space.rating_avg).toFixed(1)}（{space.rating_count} 則評價）
                </a>
              )}
            </p>
          </div>
          <FavoriteButton spaceId={space.id} initial={favorited} path={`/spaces/${space.slug}`} />
        </div>
      </div>

      <div className="container mt-6">
        <Gallery photos={space.photos} name={space.name} />
      </div>

      <div className="container mt-10 grid gap-12 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-14">
          {/* 關鍵數據 */}
          <section aria-label="場地規格" className="grid grid-cols-2 gap-4 rounded-lg bg-cream/70 p-6 sm:grid-cols-4">
            <Spec icon={<Users />} label="可容納" value={`${space.capacity_min}–${space.capacity_max} 人`} />
            <Spec icon={<Maximize />} label="場地坪數" value={space.area_ping ? `${Number(space.area_ping)} 坪` : '—'} />
            <Spec icon={<Building />} label="樓層" value={space.floor_info ?? '—'} />
            <Spec icon={<Clock />} label="最少租借" value={`${space.min_hours} 小時`} />
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">場地介紹</h2>
            {space.highlights.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {space.highlights.map((h) => (
                  <li key={h} className="rounded-full border border-gold/50 bg-gold/10 px-3 py-1 text-sm">{h}</li>
                ))}
              </ul>
            )}
            <div className="mt-4 whitespace-pre-line text-lg leading-relaxed text-ink">{space.description || space.summary}</div>
          </section>

          {space.layouts.length > 0 && (
            <section>
              <h2 className="font-serif text-2xl font-semibold">桌椅配置</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                {space.layouts.map((l) => (
                  <li key={l.name} className="rounded-lg border border-border p-4">
                    <p className="font-medium">{l.name}</p>
                    <p className="text-muted-foreground">最多 {l.capacity} 人</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="font-serif text-2xl font-semibold">設備清單</h2>
            {Object.keys(amenityGroups).length ? (
              <div className="mt-4 grid gap-6 sm:grid-cols-2">
                {Object.entries(amenityGroups).map(([g, items]) => (
                  <div key={g}>
                    <h3 className="text-sm font-medium text-muted-foreground">{g}</h3>
                    <ul className="mt-2 space-y-2">
                      {items.map((a) => (
                        <li key={a.name} className="flex items-center gap-2.5">
                          <DynIcon name={a.icon} className="size-5 text-terracotta" />
                          {a.name}
                          {a.note && <span className="text-sm text-muted-foreground">（{a.note}）</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-muted-foreground">設備資訊更新中。</p>
            )}
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">場地平面圖與環景</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-border bg-cream/40">
                {space.floor_plan_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={space.floor_plan_url} alt={`${space.name} 平面圖`} className="h-full w-full object-contain" loading="lazy" />
                ) : (
                  <p className="flex items-center gap-2 text-muted-foreground"><FileText className="size-5" /> 平面圖準備中，可來信索取</p>
                )}
              </div>
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-border bg-cream/40">
                {space.panorama_url ? (
                  <iframe src={space.panorama_url} title={`${space.name} 360 度環景`} className="h-full w-full" loading="lazy" allowFullScreen />
                ) : (
                  <p className="flex items-center gap-2 text-muted-foreground"><View className="size-5" /> 360 度環景即將推出</p>
                )}
              </div>
            </div>
          </section>

          <section id="plans">
            <h2 className="font-serif text-2xl font-semibold">租借方案與價格</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead className="border-b border-border text-sm text-muted-foreground">
                  <tr>
                    <th className="py-2 font-medium">方案</th>
                    <th className="py-2 font-medium">平日</th>
                    <th className="py-2 font-medium">假日</th>
                    <th className="py-2 font-medium">平日晚間</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {space.plans.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-3">
                        <p className="font-medium">{p.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {p.plan_type === 'package' ? `${hhmm(p.package_start)}–${hhmm(p.package_end)}` : '依時數計費'}
                          {p.description ? `・${p.description}` : ''}
                        </p>
                      </td>
                      <td className="py-3">{formatPrice(p.price_weekday)}{p.plan_type === 'hourly' && <span className="text-sm text-muted-foreground">/時</span>}</td>
                      <td className="py-3">{formatPrice(p.price_weekend ?? p.price_weekday)}{p.plan_type === 'hourly' && <span className="text-sm text-muted-foreground">/時</span>}</td>
                      <td className="py-3">{p.plan_type === 'hourly' && p.price_evening ? <>{formatPrice(p.price_evening)}<span className="text-sm text-muted-foreground">/時</span></> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">價格均含稅。假日為週六、週日；平日晚間為 18:00 後。每筆預約後保留 {space.buffer_minutes} 分鐘清潔整理時間。</p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">可預約時間</h2>
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const h = space.opening_hours.find((x) => x.weekday === d)
                return (
                  <li key={d} className="rounded-md border border-border px-3 py-2">
                    <span className="font-medium">{WEEKDAYS[d]}</span>
                    <span className="ml-2 text-ink/80">{h ? `${hhmm(h.open_time)}–${hhmm(h.close_time)}` : '不開放'}</span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-sm text-muted-foreground">
              需於使用前 {space.lead_hours} 小時預約，最遠可預約 {space.max_advance_days} 天後。即時空檔請於右側預約區查詢。
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-semibold">地址與交通</h2>
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              <div className="space-y-4 text-ink">
                <p className="flex gap-2"><MapPin className="mt-1 size-5 shrink-0 text-terracotta" /> {loc?.address}</p>
                {loc?.transit_info && <p className="flex gap-2"><Train className="mt-1 size-5 shrink-0 text-terracotta" /> {loc.transit_info}</p>}
                {loc?.parking_info && <p className="flex gap-2"><Car className="mt-1 size-5 shrink-0 text-terracotta" /> {loc.parking_info}</p>}
                <Button asChild variant="outline" size="sm">
                  <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer">在 Google 地圖開啟</a>
                </Button>
              </div>
              <iframe
                title={`${space.name} 地圖`}
                src={`https://www.google.com/maps?q=${loc?.lat && loc?.lng ? `${loc.lat},${loc.lng}` : mapQuery}&z=16&output=embed`}
                className="aspect-[4/3] w-full rounded-lg border border-border"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </section>

          {space.rules && (
            <section>
              <h2 className="font-serif text-2xl font-semibold">租借規範</h2>
              <div className="mt-4 whitespace-pre-line rounded-lg bg-cream/60 p-6 leading-relaxed text-ink">{space.rules}</div>
            </section>
          )}

          <section>
            <h2 className="font-serif text-2xl font-semibold">取消政策：{policy.label}</h2>
            <ul className="mt-4 space-y-2">
              {policy.rules.map((r) => (
                <li key={r} className="flex gap-2"><ShieldCheck className="mt-1 size-5 shrink-0 text-success" /> {r}</li>
              ))}
            </ul>
            <Link href="/legal/cancellation" className="mt-3 inline-block text-sm text-terracotta hover:underline">完整取消與退款政策</Link>
          </section>

          <section id="reviews">
            <h2 className="font-serif text-2xl font-semibold">
              租客評價 {space.rating_count > 0 && <span className="text-lg font-normal text-muted-foreground">★ {Number(space.rating_avg).toFixed(1)}・{space.rating_count} 則</span>}
            </h2>
            {reviews.length ? (
              <ul className="mt-4 divide-y divide-border">
                {reviews.map((r) => (
                  <li key={r.id} className="py-5">
                    <div className="flex items-center gap-3">
                      <Stars value={r.rating} />
                      <span className="font-medium">{r.author_name}</span>
                      <span className="text-sm text-muted-foreground">{formatDate(r.created_at, false)}</span>
                    </div>
                    <p className="mt-2 leading-relaxed text-ink">{r.content}</p>
                    {r.host_reply && (
                      <div className="mt-3 rounded-md bg-cream/70 px-4 py-3 text-sm">
                        <p className="font-medium">場地方回覆</p>
                        <p className="mt-1 text-ink/90">{r.host_reply}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-muted-foreground">尚無評價。完成預約並使用場地後，即可在會員中心撰寫評價。</p>
            )}
          </section>

          {faqs.length > 0 && (
            <section>
              <h2 className="font-serif text-2xl font-semibold">場地常見問題</h2>
              <FaqAccordion items={faqs} className="mt-4" />
            </section>
          )}
        </div>

        <aside id="booking" className="scroll-mt-24">
          <div className="lg:sticky lg:top-24">
            {bookable ? (
              <BookingWidget
                spaceId={space.id}
                spaceSlug={space.slug}
                plans={space.plans}
                capacityMax={space.capacity_max}
                minHours={Number(space.min_hours)}
                instantBook={space.instant_book}
                basePrice={space.base_hourly_price}
              />
            ) : (
              <div className="rounded-xl border border-border bg-white p-6">此場地目前暫停開放預約。</div>
            )}
            <p className="mt-4 text-center text-sm text-muted-foreground">
              需要客製或長期租用？<Link href="/business" className="text-terracotta hover:underline">洽詢企業方案</Link>
            </p>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="container mt-20 pb-20">
          <h2 className="font-serif text-2xl font-semibold">你可能也喜歡</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((s) => (
              <SpaceCard key={s.id} space={s} />
            ))}
          </div>
        </section>
      )}

      {/* 手機版固定預約列 */}
      {bookable && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-5 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-4">
            <p>
              <span className="text-xl font-semibold">{formatPrice(space.base_hourly_price)}</span>
              <span className="text-sm text-muted-foreground"> / 小時起</span>
            </p>
            <Button asChild variant="gold" size="lg" className="h-12">
              <a href="#booking">選擇時段預約</a>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function Spec({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-terracotta [&_svg]:size-5">{icon}</span>
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="font-medium">{value}</p>
      </div>
    </div>
  )
}
