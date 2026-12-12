export type UserRole = 'member' | 'host' | 'admin'
export type SpaceStatus = 'draft' | 'pending_review' | 'published' | 'suspended' | 'archived'
export type BookingStatus =
  | 'pending_payment'
  | 'awaiting_approval'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'expired'
  | 'rejected'
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded'
export type CancellationPolicy = 'flexible' | 'moderate' | 'strict'

export interface Profile {
  id: string
  email: string | null
  full_name: string
  phone: string | null
  company_name: string | null
  tax_id: string | null
  role: UserRole
  line_user_id: string | null
  marketing_opt_in: boolean
  created_at: string
}

export interface Location {
  id: string
  slug: string
  name: string
  city: string
  district: string
  address: string
  lat: number | null
  lng: number | null
  transit_info: string | null
  parking_info: string | null
  phone: string | null
  is_partner: boolean
  is_active: boolean
  sort_order: number
}

export interface Category {
  id: string
  slug: string
  name: string
  tagline: string | null
  description: string | null
  seo_title: string | null
  seo_description: string | null
  hero_image: string | null
  icon: string | null
  sort_order: number
  is_active: boolean
}

export interface Amenity {
  id: string
  slug: string
  name: string
  icon: string | null
  group_name: string
  sort_order: number
}

export interface SpacePhoto {
  id: string
  space_id: string
  url: string
  storage_path: string | null
  alt: string | null
  sort_order: number
  is_cover: boolean
}

export interface SpacePlan {
  id: string
  space_id: string
  name: string
  description: string | null
  plan_type: 'hourly' | 'package'
  price_weekday: number
  price_weekend: number | null
  price_evening: number | null
  package_start: string | null
  package_end: string | null
  is_active: boolean
  sort_order: number
}

export interface OpeningHour {
  id: string
  space_id: string
  weekday: number
  open_time: string
  close_time: string
}

export interface Layout {
  name: string
  capacity: number
}

export interface Space {
  id: string
  location_id: string
  slug: string
  name: string
  subtitle: string | null
  summary: string | null
  description: string | null
  highlights: string[]
  area_ping: number | null
  capacity_min: number
  capacity_max: number
  layouts: Layout[]
  floor_plan_url: string | null
  panorama_url: string | null
  floor_info: string | null
  rules: string | null
  cancellation_policy: CancellationPolicy
  base_hourly_price: number
  min_hours: number
  max_hours: number
  buffer_minutes: number
  lead_hours: number
  max_advance_days: number
  instant_book: boolean
  status: SpaceStatus
  is_featured: boolean
  popularity_score: number
  rating_avg: number
  rating_count: number
  seo_title: string | null
  seo_description: string | null
  published_at: string | null
  created_at: string
  updated_at: string
}

export interface SpaceCardData extends Space {
  location: Pick<Location, 'name' | 'city' | 'district' | 'slug'> | null
  photos: Pick<SpacePhoto, 'url' | 'alt' | 'sort_order' | 'is_cover'>[]
  categories: { category: Pick<Category, 'slug' | 'name'> | null }[]
}

export interface SpaceDetail extends SpaceCardData {
  location: Location | null
  plans: SpacePlan[]
  opening_hours: OpeningHour[]
  amenities: { note: string | null; amenity: Amenity | null }[]
}

export interface PriceLine {
  label: string
  quantity: number
  unit_price: number
  amount: number
}

export interface Booking {
  id: string
  booking_no: string
  space_id: string
  plan_id: string | null
  user_id: string
  starts_at: string
  ends_at: string
  blocked_until: string
  hours: number
  attendees: number
  purpose: string | null
  contact_name: string
  contact_phone: string
  contact_email: string
  invoice_type: 'personal' | 'company'
  company_name: string | null
  tax_id: string | null
  note: string | null
  status: BookingStatus
  price_breakdown: PriceLine[]
  subtotal: number
  discount: number
  total: number
  hold_expires_at: string | null
  paid_at: string | null
  cancelled_at: string | null
  cancel_reason: string | null
  refund_amount: number
  host_note: string | null
  created_at: string
}

export interface Payment {
  id: string
  booking_id: string
  provider: 'ecpay' | 'newebpay' | 'test'
  merchant_trade_no: string
  amount: number
  status: PaymentStatus
  is_test: boolean
  payment_method: string | null
  provider_trade_no: string | null
  paid_at: string | null
  created_at: string
}

export interface Review {
  id: string
  space_id: string
  booking_id: string | null
  user_id: string | null
  author_name: string
  rating: number
  content: string
  status: 'pending' | 'approved' | 'rejected'
  host_reply: string | null
  created_at: string
}

export interface Faq {
  id: string
  space_id: string | null
  topic: string
  question: string
  answer: string
  sort_order: number
  is_active: boolean
}

export interface Quote {
  ok: boolean
  reason?: string
  hours?: number
  plan_id?: string
  plan_name?: string
  subtotal?: number
  discount?: number
  total?: number
  breakdown?: PriceLine[]
  instant_book?: boolean
}

export type ActionState = {
  ok?: boolean
  error?: string
  message?: string
  fieldErrors?: Record<string, string[] | undefined>
} | null
