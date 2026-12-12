-- Supabase 預設已授權；此檔確保自建 PostgreSQL / 新表也有正確權限（RLS 仍會套用）
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
revoke insert, update, delete on public.bookings, public.payments, public.audit_logs, public.notifications from authenticated;
grant update on public.bookings to authenticated;  -- 受 RLS 與 guard_booking_update 限制
