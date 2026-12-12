-- =====================================================================
-- 退休城邦空間 UNITED RETIRE SPACE — 資料庫 Schema
-- PostgreSQL 15+ / Supabase
-- 執行方式：Supabase SQL Editor 依序執行 migrations/*.sql，再執行 seed.sql（開發用）
-- 時區：所有時間以 timestamptz 儲存，營業時間以 Asia/Taipei 判斷
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

-- ---------------------------------------------------------------------
-- 列舉型別
-- ---------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('member', 'host', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.space_status as enum ('draft', 'pending_review', 'published', 'suspended', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum (
    'pending_payment',    -- 已保留時段，等待付款（逾時自動釋放）
    'awaiting_approval',  -- 需場地方審核（非即時預約場地）
    'confirmed',          -- 已付款／已確認
    'completed',          -- 已使用完畢
    'cancelled',          -- 已取消
    'expired',            -- 付款逾時
    'rejected'            -- 場地方婉拒
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'paid', 'failed', 'cancelled', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.cancellation_policy as enum ('flexible', 'moderate', 'strict');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 共用：updated_at
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 會員
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  email             text,
  full_name         text not null default '',
  phone             text,
  company_name      text,
  tax_id            text check (tax_id is null or tax_id ~ '^[0-9]{8}$'),
  role              public.user_role not null default 'member',
  line_user_id      text,
  avatar_url        text,
  marketing_opt_in  boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, marketing_opt_in)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'phone',
    coalesce((new.raw_user_meta_data ->> 'marketing_opt_in')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 權限輔助函式（security definer 避免 RLS 遞迴）
create or replace function public.current_role_name()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

create or replace function public.is_host()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('host', 'admin'))
$$;

-- 伺服器端（service_role）或直接資料庫連線（SQL Editor、無 JWT）視為系統操作
create or replace function public.is_system()
returns boolean language sql stable as $$
  select coalesce(auth.role(), '') = 'service_role' or auth.uid() is null
      or coalesce(current_setting('app.trusted_write', true), '') = 'on'
$$;

-- 防止一般使用者自行提升權限：只有管理者或 service_role 能修改 role
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and not public.is_system()
     and not public.is_admin() then
    raise exception '沒有權限變更會員角色' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------------
-- 據點（多據點擴展）
-- ---------------------------------------------------------------------
create table if not exists public.locations (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name          text not null,
  city          text not null,               -- 台北市 / 新北市
  district      text not null,               -- 大安區
  address       text not null,
  lat           double precision,
  lng           double precision,
  transit_info  text,
  parking_info  text,
  phone         text,
  is_partner    boolean not null default false,  -- 合作場地
  is_active     boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger locations_touch before update on public.locations
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- 場地分類
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name             text not null,
  tagline          text,
  description      text,
  seo_title        text,
  seo_description  text,
  hero_image       text,
  icon             text,
  sort_order       int not null default 0,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 設備
-- ---------------------------------------------------------------------
create table if not exists public.amenities (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  icon        text,                 -- lucide icon 名稱
  group_name  text not null default '基本設備',
  sort_order  int not null default 0
);

-- ---------------------------------------------------------------------
-- 場地
-- ---------------------------------------------------------------------
create table if not exists public.spaces (
  id                   uuid primary key default gen_random_uuid(),
  location_id          uuid not null references public.locations (id) on delete restrict,
  slug                 text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name                 text not null,
  subtitle             text,
  summary              text,
  description          text,
  highlights           text[] not null default '{}',
  area_ping            numeric(6,1),
  capacity_min         int not null default 1 check (capacity_min >= 1),
  capacity_max         int not null check (capacity_max >= 1),
  layouts              jsonb not null default '[]'::jsonb,   -- [{ "name": "教室型", "capacity": 30 }]
  floor_plan_url       text,
  panorama_url         text,                                 -- 360 度環景（預留）
  floor_info           text,
  rules                text,
  cancellation_policy  public.cancellation_policy not null default 'moderate',
  base_hourly_price    int not null check (base_hourly_price >= 0),
  min_hours            numeric(4,1) not null default 2 check (min_hours > 0),
  max_hours            numeric(4,1) not null default 12,
  buffer_minutes       int not null default 30 check (buffer_minutes between 0 and 240),
  lead_hours           int not null default 24,              -- 最晚需提前幾小時預約
  max_advance_days     int not null default 180,
  instant_book         boolean not null default true,
  status               public.space_status not null default 'draft',
  is_featured          boolean not null default false,
  popularity_score     int not null default 0,
  rating_avg           numeric(3,2) not null default 0,
  rating_count         int not null default 0,
  seo_title            text,
  seo_description      text,
  created_by           uuid references public.profiles (id) on delete set null,
  published_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (capacity_max >= capacity_min),
  check (max_hours >= min_hours)
);
create index if not exists spaces_status_idx on public.spaces (status);
create index if not exists spaces_location_idx on public.spaces (location_id);
create trigger spaces_touch before update on public.spaces
  for each row execute function public.touch_updated_at();

create table if not exists public.space_categories (
  space_id     uuid not null references public.spaces (id) on delete cascade,
  category_id  uuid not null references public.categories (id) on delete cascade,
  primary key (space_id, category_id)
);

create table if not exists public.space_amenities (
  space_id    uuid not null references public.spaces (id) on delete cascade,
  amenity_id  uuid not null references public.amenities (id) on delete cascade,
  note        text,
  primary key (space_id, amenity_id)
);

create table if not exists public.space_photos (
  id            uuid primary key default gen_random_uuid(),
  space_id      uuid not null references public.spaces (id) on delete cascade,
  url           text not null,
  storage_path  text,
  alt           text,
  sort_order    int not null default 0,
  is_cover      boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists space_photos_space_idx on public.space_photos (space_id, sort_order);

-- 場地管理者（一個場地可由多位管理者管理；一位管理者可管理多個場地）
create table if not exists public.space_managers (
  space_id    uuid not null references public.spaces (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  role        text not null default 'owner' check (role in ('owner', 'staff')),
  created_at  timestamptz not null default now(),
  primary key (space_id, user_id)
);

create or replace function public.is_space_manager(p_space_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.space_managers where space_id = p_space_id and user_id = auth.uid()
  )
$$;

-- 營業時間（以台北時間）
create table if not exists public.space_opening_hours (
  id          uuid primary key default gen_random_uuid(),
  space_id    uuid not null references public.spaces (id) on delete cascade,
  weekday     smallint not null check (weekday between 0 and 6),  -- 0=週日
  open_time   time not null,
  close_time  time not null,    -- 24:00 以 23:59:59 表示
  check (close_time > open_time),
  unique (space_id, weekday)
);

-- 租借方案
--   hourly ：依時數計價（平日／假日／晚間可設不同單價）
--   package：固定時段方案（如半日、全日），固定價格
create table if not exists public.space_plans (
  id                    uuid primary key default gen_random_uuid(),
  space_id              uuid not null references public.spaces (id) on delete cascade,
  name                  text not null,
  description           text,
  plan_type             text not null check (plan_type in ('hourly', 'package')),
  price_weekday         int not null check (price_weekday >= 0),     -- hourly: 每小時；package: 總價
  price_weekend         int check (price_weekend >= 0),
  price_evening         int check (price_evening >= 0),              -- hourly 才適用，18:00 後
  package_start         time,
  package_end           time,
  is_active             boolean not null default true,
  sort_order            int not null default 0,
  created_at            timestamptz not null default now(),
  check (plan_type = 'hourly' or (package_start is not null and package_end is not null and package_end > package_start))
);
create index if not exists space_plans_space_idx on public.space_plans (space_id);

-- 不開放時段（場地方封鎖，例如維護、包場）
create table if not exists public.space_blackouts (
  id          uuid primary key default gen_random_uuid(),
  space_id    uuid not null references public.spaces (id) on delete cascade,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  reason      text,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists space_blackouts_space_idx on public.space_blackouts (space_id, starts_at);

-- 場地常見問題（space_id 為 null 表示全站 FAQ）
create table if not exists public.faqs (
  id          uuid primary key default gen_random_uuid(),
  space_id    uuid references public.spaces (id) on delete cascade,
  topic       text not null default 'general',
  question    text not null,
  answer      text not null,
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 預約／訂單
-- ---------------------------------------------------------------------
create table if not exists public.bookings (
  id               uuid primary key default gen_random_uuid(),
  booking_no       text not null unique,
  space_id         uuid not null references public.spaces (id) on delete restrict,
  plan_id          uuid references public.space_plans (id) on delete set null,
  user_id          uuid not null references public.profiles (id) on delete restrict,
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  blocked_until    timestamptz not null,       -- ends_at + 清潔緩衝
  hours            numeric(5,2) not null,
  attendees        int not null check (attendees >= 1),
  purpose          text,
  contact_name     text not null,
  contact_phone    text not null,
  contact_email    text not null,
  invoice_type     text not null default 'personal' check (invoice_type in ('personal', 'company')),
  company_name     text,
  tax_id           text check (tax_id is null or tax_id ~ '^[0-9]{8}$'),
  note             text,
  status           public.booking_status not null default 'pending_payment',
  price_breakdown  jsonb not null default '[]'::jsonb,
  subtotal         int not null check (subtotal >= 0),
  discount         int not null default 0 check (discount >= 0),
  total            int not null check (total >= 0),
  currency         text not null default 'TWD',
  hold_expires_at  timestamptz,
  paid_at          timestamptz,
  cancelled_at     timestamptz,
  cancel_reason    text,
  cancelled_by     uuid references public.profiles (id) on delete set null,
  refund_amount    int not null default 0,
  host_note        text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (ends_at > starts_at),
  check (blocked_until >= ends_at),
  -- 資料庫層級防止重複預約（即使同時送出也不會重疊）
  constraint bookings_no_overlap exclude using gist (
    space_id with =,
    tstzrange(starts_at, blocked_until, '[)') with &&
  ) where (status in ('pending_payment', 'awaiting_approval', 'confirmed', 'completed'))
);
create index if not exists bookings_user_idx on public.bookings (user_id, starts_at desc);
create index if not exists bookings_space_idx on public.bookings (space_id, starts_at);
create index if not exists bookings_status_idx on public.bookings (status);
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

-- 付款紀錄（每次付款嘗試一筆）
create table if not exists public.payments (
  id                 uuid primary key default gen_random_uuid(),
  booking_id         uuid not null references public.bookings (id) on delete cascade,
  provider           text not null check (provider in ('ecpay', 'newebpay', 'test')),
  merchant_trade_no  text not null unique,
  amount             int not null check (amount > 0),
  status             public.payment_status not null default 'pending',
  is_test            boolean not null default false,
  payment_method     text,
  provider_trade_no  text,
  paid_at            timestamptz,
  raw_request        jsonb,
  raw_response       jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists payments_booking_idx on public.payments (booking_id);
create trigger payments_touch before update on public.payments
  for each row execute function public.touch_updated_at();

-- 退款紀錄
create table if not exists public.refunds (
  id            uuid primary key default gen_random_uuid(),
  booking_id    uuid not null references public.bookings (id) on delete cascade,
  payment_id    uuid references public.payments (id) on delete set null,
  amount        int not null check (amount >= 0),
  status        text not null default 'pending' check (status in ('pending', 'completed', 'rejected')),
  reason        text,
  processed_by  uuid references public.profiles (id) on delete set null,
  processed_at  timestamptz,
  note          text,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 評價、收藏、詢問、通知、稽核
-- ---------------------------------------------------------------------
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  space_id    uuid not null references public.spaces (id) on delete cascade,
  booking_id  uuid unique references public.bookings (id) on delete set null,
  user_id     uuid references public.profiles (id) on delete set null,
  author_name text not null,
  rating      smallint not null check (rating between 1 and 5),
  content     text not null check (char_length(content) between 5 and 2000),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  host_reply  text,
  created_at  timestamptz not null default now()
);
create index if not exists reviews_space_idx on public.reviews (space_id, status);

create table if not exists public.favorites (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  space_id    uuid not null references public.spaces (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, space_id)
);

create table if not exists public.inquiries (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('enterprise', 'contact', 'partner')),
  name        text not null,
  company     text,
  email       text not null,
  phone       text,
  event_date  date,
  attendees   int,
  message     text not null,
  status      text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  admin_note  text,
  created_at  timestamptz not null default now()
);

create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles (id) on delete set null,
  channel     text not null check (channel in ('email', 'line')),
  recipient   text,
  template    text not null,
  subject     text,
  payload     jsonb not null default '{}'::jsonb,
  status      text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'skipped')),
  error       text,
  created_at  timestamptz not null default now(),
  sent_at     timestamptz
);

create table if not exists public.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  entity      text not null,
  entity_id   text,
  data        jsonb,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 預約引擎
-- ---------------------------------------------------------------------

-- 釋放逾時未付款的保留時段
create or replace function public.expire_stale_bookings()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.bookings
     set status = 'expired'
   where status = 'pending_payment'
     and hold_expires_at is not null
     and hold_expires_at < now();
  get diagnostics n = row_count;
  return n;
end $$;

-- 將已結束的已確認預約標記為完成
create or replace function public.complete_past_bookings()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.bookings set status = 'completed'
   where status = 'confirmed' and ends_at < now();
  get diagnostics n = row_count;
  return n;
end $$;

-- 報價：計算價格並檢查所有規則。回傳 jsonb
--   { ok, reason, hours, subtotal, total, breakdown[] }
create or replace function public.quote_booking(
  p_space_id uuid, p_plan_id uuid, p_starts_at timestamptz, p_ends_at timestamptz, p_attendees int default 1
) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  s            public.spaces;
  pl           public.space_plans;
  tz           constant text := 'Asia/Taipei';
  local_start  timestamp := p_starts_at at time zone tz;
  local_end    timestamp := p_ends_at at time zone tz;
  dow          int := extract(dow from local_start);
  is_weekend   boolean := extract(dow from local_start) in (0, 6);
  oh           public.space_opening_hours;
  hrs          numeric;
  cur          timestamp;
  rate         int;
  subtotal     int := 0;
  breakdown    jsonb := '[]'::jsonb;
  seg_rate     int := null;
  seg_mins     int := 0;
  seg_label    text;
  lbl          text;
begin
  select * into s from public.spaces where id = p_space_id;
  if not found or s.status <> 'published' then
    return jsonb_build_object('ok', false, 'reason', '場地目前不開放預約');
  end if;

  if p_plan_id is not null then
    select * into pl from public.space_plans where id = p_plan_id and space_id = p_space_id and is_active;
    if not found then
      return jsonb_build_object('ok', false, 'reason', '找不到此租借方案');
    end if;
  else
    select * into pl from public.space_plans
     where space_id = p_space_id and is_active and plan_type = 'hourly'
     order by sort_order limit 1;
  end if;

  if p_ends_at <= p_starts_at then
    return jsonb_build_object('ok', false, 'reason', '結束時間必須晚於開始時間');
  end if;
  if local_start::date <> (local_end - interval '1 second')::date then
    return jsonb_build_object('ok', false, 'reason', '單筆預約不可跨日，請分開預約');
  end if;
  if extract(minute from local_start)::int % 30 <> 0 or extract(minute from local_end)::int % 30 <> 0
     or extract(second from local_start) <> 0 or extract(second from local_end) <> 0 then
    return jsonb_build_object('ok', false, 'reason', '預約時間以 30 分鐘為單位');
  end if;
  if p_attendees < 1 or p_attendees > s.capacity_max then
    return jsonb_build_object('ok', false, 'reason', format('此場地最多可容納 %s 人', s.capacity_max));
  end if;
  if p_starts_at < now() + make_interval(hours => s.lead_hours) then
    return jsonb_build_object('ok', false, 'reason', format('需於使用前 %s 小時完成預約', s.lead_hours));
  end if;
  if p_starts_at > now() + make_interval(days => s.max_advance_days) then
    return jsonb_build_object('ok', false, 'reason', format('最多可預約 %s 天內的日期', s.max_advance_days));
  end if;

  select * into oh from public.space_opening_hours where space_id = p_space_id and weekday = dow;
  if not found then
    return jsonb_build_object('ok', false, 'reason', '當日未開放租借');
  end if;
  if local_start::time < oh.open_time
     or (local_end::time > oh.close_time and not (local_end::time = '00:00' and oh.close_time >= '23:59')) then
    return jsonb_build_object('ok', false, 'reason',
      format('營業時間為 %s–%s', to_char(oh.open_time, 'HH24:MI'),
        case when oh.close_time >= '23:59' then '24:00' else to_char(oh.close_time, 'HH24:MI') end));
  end if;

  hrs := extract(epoch from (p_ends_at - p_starts_at)) / 3600.0;

  if pl.plan_type = 'package' then
    if local_start::time <> pl.package_start or local_end::time <> pl.package_end then
      return jsonb_build_object('ok', false, 'reason',
        format('「%s」固定時段為 %s–%s', pl.name, to_char(pl.package_start, 'HH24:MI'), to_char(pl.package_end, 'HH24:MI')));
    end if;
    subtotal := case when is_weekend then coalesce(pl.price_weekend, pl.price_weekday) else pl.price_weekday end;
    breakdown := jsonb_build_array(jsonb_build_object(
      'label', pl.name || case when is_weekend then '（假日）' else '（平日）' end,
      'quantity', 1, 'unit_price', subtotal, 'amount', subtotal));
  else
    if hrs < s.min_hours then
      return jsonb_build_object('ok', false, 'reason', format('最少租借 %s 小時', s.min_hours));
    end if;
    if hrs > s.max_hours then
      return jsonb_build_object('ok', false, 'reason', format('單次最多租借 %s 小時', s.max_hours));
    end if;
    -- 每 30 分鐘計價，相同單價合併成一行明細
    cur := local_start;
    while cur < local_end loop
      if is_weekend then
        rate := coalesce(pl.price_weekend, pl.price_weekday, s.base_hourly_price);
        lbl := '假日時段';
      elsif cur::time >= '18:00' and pl.price_evening is not null then
        rate := pl.price_evening;
        lbl := '平日晚間（18:00 後）';
      else
        rate := coalesce(pl.price_weekday, s.base_hourly_price);
        lbl := '平日時段';
      end if;
      if seg_rate is not null and (rate <> seg_rate or lbl <> seg_label) then
        breakdown := breakdown || jsonb_build_object('label', seg_label, 'quantity', seg_mins / 60.0,
          'unit_price', seg_rate, 'amount', round(seg_rate * seg_mins / 60.0));
        subtotal := subtotal + round(seg_rate * seg_mins / 60.0);
        seg_mins := 0;
      end if;
      seg_rate := rate; seg_label := lbl;
      seg_mins := seg_mins + 30;
      cur := cur + interval '30 minutes';
    end loop;
    breakdown := breakdown || jsonb_build_object('label', seg_label, 'quantity', seg_mins / 60.0,
      'unit_price', seg_rate, 'amount', round(seg_rate * seg_mins / 60.0));
    subtotal := subtotal + round(seg_rate * seg_mins / 60.0);
  end if;

  -- 檢查是否與封鎖時段、既有預約重疊（含清潔緩衝）
  if exists (
    select 1 from public.space_blackouts b
     where b.space_id = p_space_id
       and tstzrange(b.starts_at, b.ends_at) && tstzrange(p_starts_at, p_ends_at + make_interval(mins => s.buffer_minutes))
  ) then
    return jsonb_build_object('ok', false, 'reason', '此時段場地不開放');
  end if;
  if exists (
    select 1 from public.bookings bk
     where bk.space_id = p_space_id
       and bk.status in ('pending_payment', 'awaiting_approval', 'confirmed', 'completed')
       and not (bk.status = 'pending_payment' and bk.hold_expires_at < now())
       and tstzrange(bk.starts_at, bk.blocked_until) && tstzrange(p_starts_at, p_ends_at + make_interval(mins => s.buffer_minutes))
  ) then
    return jsonb_build_object('ok', false, 'reason', '此時段已被預約，請選擇其他時間');
  end if;

  return jsonb_build_object(
    'ok', true, 'hours', hrs, 'plan_id', pl.id, 'plan_name', pl.name,
    'subtotal', subtotal, 'discount', 0, 'total', subtotal,
    'breakdown', breakdown, 'instant_book', s.instant_book);
end $$;

-- 建立預約（唯一允許寫入 bookings 的入口，伺服器端計價）
create or replace function public.create_booking(
  p_space_id uuid, p_plan_id uuid, p_starts_at timestamptz, p_ends_at timestamptz, p_attendees int,
  p_contact_name text, p_contact_phone text, p_contact_email text,
  p_purpose text default null, p_invoice_type text default 'personal',
  p_company_name text default null, p_tax_id text default null, p_note text default null
) returns public.bookings language plpgsql security definer set search_path = public as $$
declare
  q       jsonb;
  s       public.spaces;
  b       public.bookings;
  bno     text;
begin
  if auth.uid() is null then
    raise exception '請先登入會員' using errcode = '42501';
  end if;
  if coalesce(trim(p_contact_name), '') = '' or coalesce(trim(p_contact_phone), '') = '' or coalesce(trim(p_contact_email), '') = '' then
    raise exception '請填寫聯絡人姓名、電話與 Email';
  end if;
  if p_invoice_type = 'company' and (p_tax_id is null or p_tax_id !~ '^[0-9]{8}$' or coalesce(trim(p_company_name), '') = '') then
    raise exception '開立公司發票需填寫公司抬頭與 8 碼統一編號';
  end if;

  perform public.expire_stale_bookings();

  q := public.quote_booking(p_space_id, p_plan_id, p_starts_at, p_ends_at, p_attendees);
  if not (q ->> 'ok')::boolean then
    raise exception '%', q ->> 'reason';
  end if;

  select * into s from public.spaces where id = p_space_id;
  bno := 'UR' || to_char(now() at time zone 'Asia/Taipei', 'YYMMDD') || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  begin
    insert into public.bookings (
      booking_no, space_id, plan_id, user_id, starts_at, ends_at, blocked_until, hours, attendees,
      purpose, contact_name, contact_phone, contact_email, invoice_type, company_name, tax_id, note,
      status, price_breakdown, subtotal, discount, total, hold_expires_at
    ) values (
      bno, p_space_id, (q ->> 'plan_id')::uuid, auth.uid(), p_starts_at, p_ends_at,
      p_ends_at + make_interval(mins => s.buffer_minutes), (q ->> 'hours')::numeric, p_attendees,
      nullif(trim(p_purpose), ''), trim(p_contact_name), trim(p_contact_phone), lower(trim(p_contact_email)),
      p_invoice_type, nullif(trim(p_company_name), ''), nullif(p_tax_id, ''), nullif(trim(p_note), ''),
      case when s.instant_book then 'pending_payment'::public.booking_status else 'awaiting_approval'::public.booking_status end,
      q -> 'breakdown', (q ->> 'subtotal')::int, (q ->> 'discount')::int, (q ->> 'total')::int,
      case when s.instant_book then now() + interval '15 minutes' else null end
    ) returning * into b;
  exception when exclusion_violation then
    raise exception '此時段剛被其他人預約，請選擇其他時間';
  end;

  insert into public.audit_logs (actor_id, action, entity, entity_id, data)
  values (auth.uid(), 'booking.create', 'booking', b.id::text, jsonb_build_object('booking_no', b.booking_no, 'total', b.total));

  return b;
end $$;

-- 取消政策退款比例
create or replace function public.refund_ratio(p_policy public.cancellation_policy, p_starts_at timestamptz)
returns numeric language sql stable as $$
  select case
    when p_policy = 'flexible' then
      case when p_starts_at - now() >= interval '24 hours' then 1.0 else 0 end
    when p_policy = 'moderate' then
      case when p_starts_at - now() >= interval '7 days' then 1.0
           when p_starts_at - now() >= interval '3 days' then 0.5 else 0 end
    else
      case when p_starts_at - now() >= interval '14 days' then 1.0
           when p_starts_at - now() >= interval '7 days' then 0.5 else 0 end
  end
$$;

-- 會員取消預約（場地方／管理者亦可呼叫）
create or replace function public.cancel_booking(p_booking_id uuid, p_reason text default null)
returns public.bookings language plpgsql security definer set search_path = public as $$
declare
  b       public.bookings;
  s       public.spaces;
  ratio   numeric;
  refund  int := 0;
  by_staff boolean;
begin
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception '找不到此預約'; end if;
  by_staff := public.is_space_manager(b.space_id);
  if b.user_id <> auth.uid() and not by_staff then
    raise exception '沒有權限取消此預約' using errcode = '42501';
  end if;
  if b.status not in ('pending_payment', 'awaiting_approval', 'confirmed') then
    raise exception '此預約狀態無法取消';
  end if;
  if b.status = 'confirmed' and b.starts_at <= now() then
    raise exception '預約已開始，無法取消';
  end if;

  select * into s from public.spaces where id = b.space_id;
  if b.paid_at is not null then
    -- 場地方或管理者主動取消：全額退款
    ratio := case when by_staff and b.user_id <> auth.uid() then 1.0 else public.refund_ratio(s.cancellation_policy, b.starts_at) end;
    refund := round(b.total * ratio);
  end if;

  perform set_config('app.trusted_write', 'on', true);
  update public.bookings
     set status = 'cancelled', cancelled_at = now(), cancel_reason = nullif(trim(p_reason), ''),
         cancelled_by = auth.uid(), refund_amount = refund
   where id = b.id returning * into b;
  perform set_config('app.trusted_write', 'off', true);

  if b.paid_at is not null then
    insert into public.refunds (booking_id, payment_id, amount, status, reason)
    values (b.id, (select id from public.payments where booking_id = b.id and status = 'paid' order by paid_at desc limit 1),
            refund, case when refund = 0 then 'completed' else 'pending' end, coalesce(p_reason, '會員取消'));
  end if;

  insert into public.audit_logs (actor_id, action, entity, entity_id, data)
  values (auth.uid(), 'booking.cancel', 'booking', b.id::text, jsonb_build_object('refund', refund));
  return b;
end $$;

-- 公開查詢某日已佔用時段（不揭露個資）
create or replace function public.get_busy_slots(p_space_id uuid, p_from timestamptz, p_to timestamptz)
returns table (starts_at timestamptz, ends_at timestamptz, kind text)
language sql stable security definer set search_path = public as $$
  select bk.starts_at - make_interval(mins => s.buffer_minutes), bk.blocked_until, 'booked'
    from public.bookings bk join public.spaces s on s.id = bk.space_id
   where bk.space_id = p_space_id
     and bk.status in ('pending_payment', 'awaiting_approval', 'confirmed', 'completed')
     and not (bk.status = 'pending_payment' and bk.hold_expires_at < now())
     and tstzrange(bk.starts_at, bk.blocked_until) && tstzrange(p_from, p_to)
  union all
  select b.starts_at, b.ends_at, 'blocked'
    from public.space_blackouts b
   where b.space_id = p_space_id and tstzrange(b.starts_at, b.ends_at) && tstzrange(p_from, p_to)
$$;

-- 搜尋：指定時段可租的場地
create or replace function public.available_space_ids(p_starts_at timestamptz, p_ends_at timestamptz)
returns setof uuid language sql stable security definer set search_path = public as $$
  select s.id from public.spaces s
   where s.status = 'published'
     and exists (
       select 1 from public.space_opening_hours oh
        where oh.space_id = s.id
          and oh.weekday = extract(dow from p_starts_at at time zone 'Asia/Taipei')
          and oh.open_time <= (p_starts_at at time zone 'Asia/Taipei')::time
          and (oh.close_time >= (p_ends_at at time zone 'Asia/Taipei')::time
               or ((p_ends_at at time zone 'Asia/Taipei')::time = '00:00' and oh.close_time >= '23:59'))
     )
     and not exists (
       select 1 from public.space_blackouts b
        where b.space_id = s.id and tstzrange(b.starts_at, b.ends_at) && tstzrange(p_starts_at, p_ends_at)
     )
     and not exists (
       select 1 from public.bookings bk
        where bk.space_id = s.id
          and bk.status in ('pending_payment', 'awaiting_approval', 'confirmed', 'completed')
          and not (bk.status = 'pending_payment' and bk.hold_expires_at < now())
          and tstzrange(bk.starts_at - make_interval(mins => s.buffer_minutes), bk.blocked_until)
              && tstzrange(p_starts_at, p_ends_at)
     )
$$;

-- 評價核准後更新場地平均分數
create or replace function public.refresh_space_rating()
returns trigger language plpgsql security definer set search_path = public as $$
declare sid uuid := coalesce(new.space_id, old.space_id);
begin
  update public.spaces s
     set rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where space_id = sid and status = 'approved'), 0),
         rating_count = (select count(*) from public.reviews where space_id = sid and status = 'approved')
   where s.id = sid;
  return null;
end $$;
create trigger reviews_refresh_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_space_rating();

-- 付款成功時增加熱門度
create or replace function public.bump_popularity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'confirmed' and old.status is distinct from 'confirmed' then
    update public.spaces set popularity_score = popularity_score + 10 where id = new.space_id;
  end if;
  return new;
end $$;
create trigger bookings_bump_popularity after update on public.bookings
  for each row execute function public.bump_popularity();

-- 限制場地方的欄位變更：只有管理者能上架（published）、設為精選
create or replace function public.guard_space_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_system() or public.is_admin() then
    if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'pending_review') then new.status := 'draft'; end if;
    new.is_featured := false;
    new.popularity_score := 0;
    return new;
  end if;
  if new.is_featured is distinct from old.is_featured or new.popularity_score is distinct from old.popularity_score
     or new.rating_avg is distinct from old.rating_avg then
    raise exception '沒有權限變更此欄位' using errcode = '42501';
  end if;
  if new.status is distinct from old.status then
    -- 場地方只能：送審、撤回成草稿、已上架改下架（暫停營業）
    if not (
      (old.status in ('draft', 'suspended') and new.status = 'pending_review') or
      (old.status = 'pending_review' and new.status = 'draft') or
      (old.status = 'published' and new.status = 'suspended')
    ) then
      raise exception '場地上架需經管理者審核' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger spaces_guard before insert or update on public.spaces
  for each row execute function public.guard_space_status();

-- 場地方建立場地時，自動成為場地管理者
create or replace function public.add_creator_as_manager()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.created_by is not null then
    insert into public.space_managers (space_id, user_id, role) values (new.id, new.created_by, 'owner')
    on conflict do nothing;
  end if;
  return new;
end $$;
create trigger spaces_add_manager after insert on public.spaces
  for each row execute function public.add_creator_as_manager();

-- 場地方可變更的預約狀態
create or replace function public.guard_booking_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- 核准後 48 小時內付款（無論由場地方或管理者核准）
  if old.status = 'awaiting_approval' and new.status = 'pending_payment' then
    new.hold_expires_at := now() + interval '48 hours';
  end if;
  if public.is_system() or public.is_admin() then
    return new;
  end if;
  -- 場地方只能修改狀態與備註，不能改金額、時間
  if new.total <> old.total or new.subtotal <> old.subtotal or new.starts_at <> old.starts_at
     or new.ends_at <> old.ends_at or new.user_id <> old.user_id or new.space_id <> old.space_id
     or new.paid_at is distinct from old.paid_at or new.refund_amount <> old.refund_amount then
    raise exception '沒有權限修改預約內容' using errcode = '42501';
  end if;
  if new.status is distinct from old.status and not (
    (old.status = 'awaiting_approval' and new.status in ('pending_payment', 'rejected')) or
    (old.status = 'confirmed' and new.status = 'completed' and old.ends_at < now())
  ) then
    raise exception '無法變更為此狀態' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger bookings_guard before update on public.bookings
  for each row execute function public.guard_booking_update();

-- 場地方只能回覆評價，審核（status）僅限管理者
create or replace function public.guard_review_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_system() or public.is_admin() then return new; end if;
  if new.status is distinct from old.status or new.rating <> old.rating or new.content <> old.content
     or new.space_id <> old.space_id or new.user_id is distinct from old.user_id then
    raise exception '場地方僅能回覆評價' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger reviews_guard before update on public.reviews
  for each row execute function public.guard_review_update();

-- 管理者後台統計
create or replace function public.admin_dashboard_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '沒有權限' using errcode = '42501'; end if;
  return jsonb_build_object(
    'revenue_month', coalesce((select sum(total) from public.bookings where paid_at >= date_trunc('month', now() at time zone 'Asia/Taipei') at time zone 'Asia/Taipei' and status in ('confirmed', 'completed')), 0),
    'revenue_total', coalesce((select sum(total) from public.bookings where status in ('confirmed', 'completed')), 0),
    'bookings_month', (select count(*) from public.bookings where created_at >= date_trunc('month', now()) and status not in ('expired')),
    'upcoming', (select count(*) from public.bookings where status = 'confirmed' and starts_at > now()),
    'pending_approval', (select count(*) from public.bookings where status = 'awaiting_approval'),
    'members', (select count(*) from public.profiles),
    'spaces_published', (select count(*) from public.spaces where status = 'published'),
    'spaces_pending', (select count(*) from public.spaces where status = 'pending_review'),
    'refunds_pending', (select count(*) from public.refunds where status = 'pending'),
    'inquiries_new', (select count(*) from public.inquiries where status = 'new'),
    'reviews_pending', (select count(*) from public.reviews where status = 'pending')
  );
end $$;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles            enable row level security;
alter table public.locations           enable row level security;
alter table public.categories          enable row level security;
alter table public.amenities           enable row level security;
alter table public.spaces              enable row level security;
alter table public.space_categories    enable row level security;
alter table public.space_amenities     enable row level security;
alter table public.space_photos        enable row level security;
alter table public.space_managers      enable row level security;
alter table public.space_opening_hours enable row level security;
alter table public.space_plans         enable row level security;
alter table public.space_blackouts     enable row level security;
alter table public.faqs                enable row level security;
alter table public.bookings            enable row level security;
alter table public.payments            enable row level security;
alter table public.refunds             enable row level security;
alter table public.reviews             enable row level security;
alter table public.favorites           enable row level security;
alter table public.inquiries           enable row level security;
alter table public.notifications       enable row level security;
alter table public.audit_logs          enable row level security;

-- profiles
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- 公開參考資料
create policy locations_read on public.locations for select using (is_active or public.is_admin());
create policy locations_admin on public.locations for all using (public.is_admin()) with check (public.is_admin());
create policy categories_read on public.categories for select using (is_active or public.is_admin());
create policy categories_admin on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy amenities_read on public.amenities for select using (true);
create policy amenities_admin on public.amenities for all using (public.is_admin()) with check (public.is_admin());

-- spaces
create policy spaces_read on public.spaces for select
  using (status = 'published' or public.is_space_manager(id));
create policy spaces_insert on public.spaces for insert
  with check (public.is_host() and created_by = auth.uid());
create policy spaces_update on public.spaces for update
  using (public.is_space_manager(id)) with check (public.is_space_manager(id));
create policy spaces_delete on public.spaces for delete using (public.is_admin());

-- 場地子資料：公開可讀（隨場地公開），管理者可寫
create policy space_categories_read on public.space_categories for select using (true);
create policy space_categories_write on public.space_categories for all
  using (public.is_space_manager(space_id)) with check (public.is_space_manager(space_id));
create policy space_amenities_read on public.space_amenities for select using (true);
create policy space_amenities_write on public.space_amenities for all
  using (public.is_space_manager(space_id)) with check (public.is_space_manager(space_id));
create policy space_photos_read on public.space_photos for select using (true);
create policy space_photos_write on public.space_photos for all
  using (public.is_space_manager(space_id)) with check (public.is_space_manager(space_id));
create policy opening_hours_read on public.space_opening_hours for select using (true);
create policy opening_hours_write on public.space_opening_hours for all
  using (public.is_space_manager(space_id)) with check (public.is_space_manager(space_id));
create policy plans_read on public.space_plans for select using (is_active or public.is_space_manager(space_id));
create policy plans_write on public.space_plans for all
  using (public.is_space_manager(space_id)) with check (public.is_space_manager(space_id));
create policy blackouts_manage on public.space_blackouts for all
  using (public.is_space_manager(space_id)) with check (public.is_space_manager(space_id));
create policy managers_read on public.space_managers for select
  using (user_id = auth.uid() or public.is_admin());
create policy managers_admin on public.space_managers for all using (public.is_admin()) with check (public.is_admin());

create policy faqs_read on public.faqs for select using (is_active or public.is_admin());
create policy faqs_write on public.faqs for all
  using (public.is_admin() or (space_id is not null and public.is_space_manager(space_id)))
  with check (public.is_admin() or (space_id is not null and public.is_space_manager(space_id)));

-- bookings：只能透過 create_booking() 建立
create policy bookings_read on public.bookings for select
  using (user_id = auth.uid() or public.is_space_manager(space_id));
create policy bookings_update on public.bookings for update
  using (public.is_space_manager(space_id)) with check (public.is_space_manager(space_id));

-- payments / refunds：寫入只由伺服器（service_role）處理
create policy payments_read on public.payments for select
  using (public.is_admin() or exists (
    select 1 from public.bookings b where b.id = booking_id and (b.user_id = auth.uid() or public.is_space_manager(b.space_id))));
create policy refunds_read on public.refunds for select
  using (public.is_admin() or exists (select 1 from public.bookings b where b.id = booking_id and b.user_id = auth.uid()));
create policy refunds_admin on public.refunds for update using (public.is_admin()) with check (public.is_admin());

-- reviews
create policy reviews_read on public.reviews for select
  using (status = 'approved' or user_id = auth.uid() or public.is_space_manager(space_id));
create policy reviews_insert on public.reviews for insert
  with check (
    user_id = auth.uid() and status = 'pending' and exists (
      select 1 from public.bookings b
       where b.id = booking_id and b.user_id = auth.uid() and b.space_id = reviews.space_id and b.status = 'completed'));
create policy reviews_moderate on public.reviews for update
  using (public.is_space_manager(space_id)) with check (public.is_space_manager(space_id));
create policy reviews_delete on public.reviews for delete using (public.is_admin());

-- favorites
create policy favorites_own on public.favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- inquiries：透過伺服器 API（含驗證與頻率限制）寫入
create policy inquiries_admin on public.inquiries for all using (public.is_admin()) with check (public.is_admin());

create policy notifications_read on public.notifications for select using (user_id = auth.uid() or public.is_admin());
create policy audit_admin on public.audit_logs for select using (public.is_admin());

-- 只允許已登入者執行預約相關函式
revoke execute on function public.create_booking from public, anon;
grant execute on function public.create_booking to authenticated;
revoke execute on function public.cancel_booking from public, anon;
grant execute on function public.cancel_booking to authenticated;
revoke execute on function public.expire_stale_bookings from public, anon, authenticated;
revoke execute on function public.complete_past_bookings from public, anon, authenticated;
revoke execute on function public.admin_dashboard_stats from public, anon;
grant execute on function public.admin_dashboard_stats to authenticated;

-- =====================================================================
-- Storage：場地照片 bucket（公開讀取；僅場地方／管理者可上傳）
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('space-photos', 'space-photos', true)
on conflict (id) do nothing;

create policy "space photos public read" on storage.objects for select
  using (bucket_id = 'space-photos');
create policy "space photos host upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'space-photos' and public.is_host());
create policy "space photos host delete" on storage.objects for delete to authenticated
  using (bucket_id = 'space-photos' and public.is_host() and owner = auth.uid());
