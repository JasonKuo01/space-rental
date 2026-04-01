-- =====================================================
-- 空間租借平台 Schema
-- 在 Supabase SQL Editor 直接貼上並執行
-- =====================================================

-- 啟用 UUID 擴展
create extension if not exists "uuid-ossp";

-- =====================================================
-- 使用者擴展資料（對應 auth.users）
-- =====================================================
create table public.profiles (
  id          uuid references auth.users on delete cascade primary key,
  role        text not null check (role in ('renter', 'owner', 'admin')) default 'renter',
  name        text not null default '',
  phone       text,
  avatar_url  text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- 新使用者自動建立 profile
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'renter')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =====================================================
-- 空間
-- =====================================================
create table public.spaces (
  id            uuid default uuid_generate_v4() primary key,
  owner_id      uuid references public.profiles(id) on delete cascade not null,
  name          text not null,
  description   text,
  address       text,
  capacity      int,
  size_sqm      int,
  facilities    text[] default '{}',  -- ['投影機', '音響', '白板', ...]
  booking_mode  text not null check (booking_mode in ('flexible', 'fixed')) default 'flexible',
  status        text not null check (status in ('active', 'inactive', 'pending')) default 'pending',
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- =====================================================
-- 空間照片
-- =====================================================
create table public.space_photos (
  id          uuid default uuid_generate_v4() primary key,
  space_id    uuid references public.spaces(id) on delete cascade not null,
  url         text not null,
  is_primary  boolean default false,
  sort_order  int default 0,
  created_at  timestamptz default now()
);

-- =====================================================
-- 定價規則（每個空間，每種時段類型，每小時單價）
-- =====================================================
create table public.pricing_rules (
  id            uuid default uuid_generate_v4() primary key,
  space_id      uuid references public.spaces(id) on delete cascade not null,
  day_type      text not null check (day_type in ('weekday_day', 'weekday_evening', 'weekend')),
  price_per_hour int not null,  -- 單位：元
  unique (space_id, day_type)
);

-- 定義：
-- weekday_day:     週一到週五，06:00–18:00
-- weekday_evening: 週一到週五，18:00–24:00
-- weekend:         週六、週日（全天）

-- =====================================================
-- 固定時段範本（booking_mode = 'fixed' 時使用）
-- =====================================================
create table public.slot_templates (
  id          uuid default uuid_generate_v4() primary key,
  space_id    uuid references public.spaces(id) on delete cascade not null,
  label       text not null,          -- 例如：「上午場」「下午場」
  start_time  time not null,          -- 例如：09:00
  end_time    time not null,          -- 例如：12:00
  days        int[] not null,         -- 0=週日,1=週一,...,6=週六
  is_active   boolean default true,
  created_at  timestamptz default now()
);

-- =====================================================
-- 可預約日期設定（出租方設定哪些日期開放）
-- =====================================================
create table public.available_dates (
  id          uuid default uuid_generate_v4() primary key,
  space_id    uuid references public.spaces(id) on delete cascade not null,
  date        date not null,
  is_blocked  boolean default false,  -- true 表示該日封鎖（不可租）
  unique (space_id, date)
);

-- =====================================================
-- 預約
-- =====================================================
create table public.bookings (
  id            uuid default uuid_generate_v4() primary key,
  space_id      uuid references public.spaces(id) on delete cascade not null,
  renter_id     uuid references public.profiles(id) on delete cascade not null,
  date          date not null,
  start_time    time not null,
  end_time      time not null,
  hours         numeric(4,1) not null,
  price_total   int not null,          -- 總金額（元）
  status        text not null check (status in ('pending', 'confirmed', 'cancelled')) default 'confirmed',
  note          text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- 防止同一空間同一天時段重疊（使用觸發器）
create or replace function check_booking_overlap()
returns trigger as $$
begin
  if exists (
    select 1 from public.bookings
    where space_id = new.space_id
      and date = new.date
      and id != coalesce(new.id, uuid_generate_v4())
      and status != 'cancelled'
      and (start_time, end_time) overlaps (new.start_time, new.end_time)
  ) then
    raise exception '該時段已被預約，請選擇其他時段';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger prevent_booking_overlap
  before insert or update on public.bookings
  for each row execute procedure check_booking_overlap();

-- =====================================================
-- Row Level Security (RLS)
-- =====================================================

alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.space_photos enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.slot_templates enable row level security;
alter table public.available_dates enable row level security;
alter table public.bookings enable row level security;

-- Profiles
create policy "使用者可讀取所有 profile" on public.profiles
  for select using (true);
create policy "使用者可更新自己的 profile" on public.profiles
  for update using (auth.uid() = id);

-- Spaces（公開可讀 active 空間）
create policy "公開讀取 active 空間" on public.spaces
  for select using (status = 'active' or owner_id = auth.uid() or
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));
create policy "出租方可新增空間" on public.spaces
  for insert with check (
    auth.uid() = owner_id and
    exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
  );
create policy "出租方可更新自己的空間" on public.spaces
  for update using (owner_id = auth.uid() or
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- Space Photos
create policy "公開讀取照片" on public.space_photos
  for select using (true);
create policy "出租方管理自己空間的照片" on public.space_photos
  for all using (
    exists (select 1 from public.spaces where id = space_id and owner_id = auth.uid())
  );

-- Pricing Rules
create policy "公開讀取定價" on public.pricing_rules
  for select using (true);
create policy "出租方管理自己空間的定價" on public.pricing_rules
  for all using (
    exists (select 1 from public.spaces where id = space_id and owner_id = auth.uid())
  );

-- Slot Templates
create policy "公開讀取時段範本" on public.slot_templates
  for select using (true);
create policy "出租方管理自己空間的時段範本" on public.slot_templates
  for all using (
    exists (select 1 from public.spaces where id = space_id and owner_id = auth.uid())
  );

-- Available Dates
create policy "公開讀取可預約日期" on public.available_dates
  for select using (true);
create policy "出租方管理可預約日期" on public.available_dates
  for all using (
    exists (select 1 from public.spaces where id = space_id and owner_id = auth.uid())
  );

-- Bookings
create policy "租借方可讀取自己的預約" on public.bookings
  for select using (
    renter_id = auth.uid() or
    exists (select 1 from public.spaces where id = space_id and owner_id = auth.uid()) or
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
create policy "租借方可建立預約" on public.bookings
  for insert with check (auth.uid() = renter_id);
create policy "取消預約" on public.bookings
  for update using (
    renter_id = auth.uid() or
    exists (select 1 from public.spaces where id = space_id and owner_id = auth.uid()) or
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- =====================================================
-- Storage Bucket（在 Supabase Dashboard 手動建立）
-- 名稱：space-photos
-- 設定為 Public bucket
-- =====================================================

-- =====================================================
-- 測試資料（選用，方便開發時使用）
-- 可以先跳過，等建立帳號後再新增
-- =====================================================
