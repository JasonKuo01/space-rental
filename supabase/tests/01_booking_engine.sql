-- 預約引擎與權限測試（本機 PostgreSQL + 00_supabase_stub.sql）
\set ON_ERROR_STOP 1
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"full_name":"Alice"}'),
 ('00000000-0000-0000-0000-00000000000b', 'bob@test.local', '{"full_name":"Bob"}'),
 ('00000000-0000-0000-0000-00000000000c', 'admin@test.local', '{"full_name":"Admin"}')
on conflict do nothing;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000c';

-- 下週三 10:00–12:00（台北時間）
create or replace function pg_temp.next_wed(h int) returns timestamptz language sql as $$
  select ((date_trunc('week', now() at time zone 'Asia/Taipei') + interval '9 days')::date + make_time(h, 0, 0)) at time zone 'Asia/Taipei'
$$;

set role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', false);
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);

do $$
declare
  sid uuid := (select id from public.spaces where slug = 'daan-light-room');
  q jsonb; b public.bookings; ok boolean;
begin
  -- 報價：平日 2 小時 800/h
  q := public.quote_booking(sid, null, pg_temp.next_wed(10), pg_temp.next_wed(12), 6);
  assert (q->>'ok')::boolean, 'quote should be ok: ' || q::text;
  assert (q->>'total')::int = 1600, 'expected 1600 got ' || (q->>'total');
  -- 跨晚間：17:00–19:00 = 800 + 900
  q := public.quote_booking(sid, null, pg_temp.next_wed(17), pg_temp.next_wed(19), 6);
  assert (q->>'total')::int = 1700, 'evening split expected 1700 got ' || q::text;
  -- 最少時數
  q := public.quote_booking(sid, null, pg_temp.next_wed(10), pg_temp.next_wed(11), 6);
  assert not (q->>'ok')::boolean, 'min hours should fail';
  -- 人數上限
  q := public.quote_booking(sid, null, pg_temp.next_wed(10), pg_temp.next_wed(12), 99);
  assert not (q->>'ok')::boolean, 'capacity should fail';
  -- 營業時間外
  q := public.quote_booking(sid, null, pg_temp.next_wed(6), pg_temp.next_wed(9), 6);
  assert not (q->>'ok')::boolean, 'opening hours should fail';
  -- 方案：半日方案必須 09–13
  q := public.quote_booking(sid, (select id from public.space_plans where space_id = sid and name = '半日方案'), pg_temp.next_wed(9), pg_temp.next_wed(13), 6);
  assert (q->>'total')::int = 2800, 'package price ' || q::text;

  b := public.create_booking(sid, null, pg_temp.next_wed(10), pg_temp.next_wed(12), 6, 'Alice', '0912345678', 'alice@test.local');
  assert b.status = 'pending_payment' and b.total = 1600 and b.hold_expires_at is not null, 'booking created';

  -- 同時段（含 30 分鐘緩衝）不可再訂
  begin
    perform public.create_booking(sid, null, pg_temp.next_wed(12), pg_temp.next_wed(14), 2, 'Alice', '0912', 'a@a.tw');
    raise exception 'should not reach (buffer overlap)';
  exception when others then
    assert sqlerrm like '%已被預約%' or sqlerrm like '%剛被其他人預約%', 'unexpected: ' || sqlerrm;
  end;
  -- 緩衝後可訂
  b := public.create_booking(sid, null, pg_temp.next_wed(13), pg_temp.next_wed(15), 2, 'Alice', '0912', 'a@a.tw');
  assert b.status = 'pending_payment';

  -- 可租查詢
  assert not exists (select 1 from public.available_space_ids(pg_temp.next_wed(11), pg_temp.next_wed(12)) x where x = sid), 'should be busy';
  assert exists (select 1 from public.available_space_ids(pg_temp.next_wed(18), pg_temp.next_wed(20)) x where x = sid), 'should be free';

  -- 不可直接寫入 bookings
  begin
    insert into public.bookings (booking_no, space_id, user_id, starts_at, ends_at, blocked_until, hours, attendees, contact_name, contact_phone, contact_email, subtotal, total)
    values ('X', sid, auth.uid(), now(), now() + interval '1h', now() + interval '1h', 1, 1, 'x', 'x', 'x', 0, 0);
    raise exception 'direct insert should fail';
  exception when insufficient_privilege then null;
  end;

  -- 不可自行升級為管理者
  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    raise exception 'role escalation should fail';
  exception when insufficient_privilege then null;
  end;

  -- 取消未付款預約
  b := public.cancel_booking(b.id, '改期');
  assert b.status = 'cancelled' and b.refund_amount = 0;
end $$;

-- Bob 看不到 Alice 的預約，但可看到忙碌時段
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$
declare sid uuid := (select id from public.spaces where slug = 'daan-light-room');
begin
  assert (select count(*) from public.bookings) = 0, 'bob should not see bookings';
  assert (select count(*) from public.get_busy_slots(sid, pg_temp.next_wed(0), pg_temp.next_wed(23))) = 1, 'busy slots';
  begin
    perform public.cancel_booking((select b.id from public.bookings b limit 1), null);
  exception when others then null;
  end;
end $$;

-- 非即時預約場地需審核；場地方核准
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$
declare sid uuid := (select id from public.spaces where slug = 'xinyi-forum-hall'); b public.bookings;
begin
  b := public.create_booking(sid, null, pg_temp.next_wed(9) + interval '7 days', pg_temp.next_wed(12) + interval '7 days', 30, 'Alice', '0912', 'a@a.tw', '講座', 'company', '城邦股份有限公司', '12345678');
  assert b.status = 'awaiting_approval' and b.total = 8400, 'approval booking ' || b.total;
  -- 會員不能自行核准
  update public.bookings set status = 'pending_payment' where id = b.id;
  assert (select status from public.bookings where id = b.id) = 'awaiting_approval', 'member must not approve';
end $$;

-- 管理者：核准、看統計
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
do $$
declare bid uuid := (select id from public.bookings where status = 'awaiting_approval' limit 1); st jsonb;
begin
  update public.bookings set status = 'pending_payment' where id = bid;
  assert (select status from public.bookings where id = bid) = 'pending_payment';
  st := public.admin_dashboard_stats();
  assert (st->>'members')::int = 3, 'stats ' || st::text;
end $$;

-- 匿名者：可讀公開場地，不可讀會員資料
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select set_config('request.jwt.claim.role', 'anon', false);
do $$ begin
  assert (select count(*) from public.spaces) = 8, 'anon sees published spaces';
  assert (select count(*) from public.profiles) = 0, 'anon sees no profiles';
  begin
    perform public.create_booking((select id from public.spaces limit 1), null, now(), now(), 1, 'a', 'b', 'c');
    raise exception 'anon booking should fail';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
select 'ALL BOOKING ENGINE TESTS PASSED' as result;
