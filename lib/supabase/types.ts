export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          role: 'renter' | 'owner' | 'admin'
          name: string
          phone: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          role?: 'renter' | 'owner' | 'admin'
          name?: string
          phone?: string | null
          avatar_url?: string | null
        }
        Update: {
          role?: 'renter' | 'owner' | 'admin'
          name?: string
          phone?: string | null
          avatar_url?: string | null
        }
      }
      spaces: {
        Row: {
          id: string
          owner_id: string
          name: string
          description: string | null
          address: string | null
          capacity: number | null
          size_sqm: number | null
          facilities: string[]
          booking_mode: 'flexible' | 'fixed'
          status: 'active' | 'inactive' | 'pending'
          created_at: string
          updated_at: string
        }
        Insert: {
          owner_id: string
          name: string
          description?: string | null
          address?: string | null
          capacity?: number | null
          size_sqm?: number | null
          facilities?: string[]
          booking_mode?: 'flexible' | 'fixed'
          status?: 'active' | 'inactive' | 'pending'
        }
        Update: {
          name?: string
          description?: string | null
          address?: string | null
          capacity?: number | null
          size_sqm?: number | null
          facilities?: string[]
          booking_mode?: 'flexible' | 'fixed'
          status?: 'active' | 'inactive' | 'pending'
        }
      }
      space_photos: {
        Row: {
          id: string
          space_id: string
          url: string
          is_primary: boolean
          sort_order: number
          created_at: string
        }
        Insert: {
          space_id: string
          url: string
          is_primary?: boolean
          sort_order?: number
        }
        Update: {
          is_primary?: boolean
          sort_order?: number
        }
      }
      pricing_rules: {
        Row: {
          id: string
          space_id: string
          day_type: 'weekday_day' | 'weekday_evening' | 'weekend'
          price_per_hour: number
        }
        Insert: {
          space_id: string
          day_type: 'weekday_day' | 'weekday_evening' | 'weekend'
          price_per_hour: number
        }
        Update: {
          price_per_hour?: number
        }
      }
      slot_templates: {
        Row: {
          id: string
          space_id: string
          label: string
          start_time: string
          end_time: string
          days: number[]
          is_active: boolean
          created_at: string
        }
        Insert: {
          space_id: string
          label: string
          start_time: string
          end_time: string
          days: number[]
          is_active?: boolean
        }
        Update: {
          label?: string
          start_time?: string
          end_time?: string
          days?: number[]
          is_active?: boolean
        }
      }
      available_dates: {
        Row: {
          id: string
          space_id: string
          date: string
          is_blocked: boolean
        }
        Insert: {
          space_id: string
          date: string
          is_blocked?: boolean
        }
        Update: {
          is_blocked?: boolean
        }
      }
      bookings: {
        Row: {
          id: string
          space_id: string
          renter_id: string
          date: string
          start_time: string
          end_time: string
          hours: number
          price_total: number
          status: 'pending' | 'confirmed' | 'cancelled'
          note: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          space_id: string
          renter_id: string
          date: string
          start_time: string
          end_time: string
          hours: number
          price_total: number
          status?: 'pending' | 'confirmed' | 'cancelled'
          note?: string | null
        }
        Update: {
          status?: 'pending' | 'confirmed' | 'cancelled'
          note?: string | null
        }
      }
    }
  }
}

// 常用的組合型別
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Space = Database['public']['Tables']['spaces']['Row']
export type SpacePhoto = Database['public']['Tables']['space_photos']['Row']
export type PricingRule = Database['public']['Tables']['pricing_rules']['Row']
export type SlotTemplate = Database['public']['Tables']['slot_templates']['Row']
export type Booking = Database['public']['Tables']['bookings']['Row']

export type SpaceWithDetails = Space & {
  space_photos: SpacePhoto[]
  pricing_rules: PricingRule[]
  slot_templates: SlotTemplate[]
  profiles: Pick<Profile, 'name' | 'phone'>
}

export type BookingWithDetails = Booking & {
  spaces: Pick<Space, 'name' | 'address'>
  profiles: Pick<Profile, 'name' | 'phone'>
}
