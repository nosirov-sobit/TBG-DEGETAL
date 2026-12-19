-- TBG DIGITAL 3.0 BETA — Supabase / PostgreSQL
-- Ishga tushirish: loyiha egasining Supabase SQL Editorida.
-- Avval yaratilgan tbg_laboratories, tbg_staff, tbg_plants, tbg_monitoring jadvallariga mos.
-- Hech bir mavjud yozuvni o'chirmaydi; RLS sukut bo'yicha YOPIQ qoladi.
-- Mahalliy TBG 2.8 brauzer ma'lumotlari bu SQL bilan ko'chirilmaydi.

begin;

create schema if not exists tbg_private;
revoke all on schema tbg_private from public;
grant usage on schema tbg_private to authenticated;

create or replace function tbg_private.is_super_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tbg_staff s
    join auth.users u on u.id = s.id
    where s.id = (select auth.uid())
      and s.active is true and s.role = 'super_admin'
      and u.email_confirmed_at is not null
  );
$$;

create or replace function tbg_private.is_active_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tbg_staff s
    join auth.users u on u.id=s.id
    where s.id = (select auth.uid()) and s.active is true
      and u.email_confirmed_at is not null
  );
$$;

create or replace function tbg_private.is_lab_head(p_lab uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_lab is not null and exists (
    select 1 from public.tbg_staff s
    where s.id = (select auth.uid()) and s.active is true
      and s.role='lab_head' and s.laboratory_id = p_lab
  );
$$;

create or replace function tbg_private.current_lab_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select laboratory_id from public.tbg_staff s
  where s.id = (select auth.uid()) and s.active is true
  limit 1;
$$;

revoke all on function tbg_private.is_super_admin() from public;
revoke all on function tbg_private.is_active_staff() from public;
revoke all on function tbg_private.is_lab_head(uuid) from public;
revoke all on function tbg_private.current_lab_id() from public;
grant execute on function tbg_private.is_super_admin() to authenticated;
grant execute on function tbg_private.is_active_staff() to authenticated;
grant execute on function tbg_private.is_lab_head(uuid) to authenticated;
grant execute on function tbg_private.current_lab_id() to authenticated;

-- Auth orqali yaratilgan foydalanuvchiga faol bo'lmagan xodim profili.
-- App foydalanuvchisi o'z rolini yoki active belgisini belgilay olmaydi.
create or replace function tbg_private.create_pending_staff()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.tbg_staff (id, full_name, role, active)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name',''),180), 'researcher', false)
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function tbg_private.create_pending_staff() from public;
drop trigger if exists tbg_auth_new_staff on auth.users;
create trigger tbg_auth_new_staff
  after insert on auth.users
  for each row execute function tbg_private.create_pending_staff();

-- Oldin taklif yuborilgan foydalanuvchilar ham faol bo'lmagan profil oladi.
insert into public.tbg_staff (id, full_name, role, active)
select u.id, left(coalesce(u.raw_user_meta_data->>'full_name',''),180), 'researcher', false
from auth.users u
on conflict (id) do nothing;

-- Mavjud 4 ta jadvalda RLS saqlanadi.
alter table public.tbg_laboratories enable row level security;
alter table public.tbg_staff enable row level security;
alter table public.tbg_plants enable row level security;
alter table public.tbg_monitoring enable row level security;

-- Ommaga ma'lumotlar bazasi to'g'ridan-to'g'ri ochilmaydi.
revoke all on public.tbg_laboratories, public.tbg_staff, public.tbg_plants, public.tbg_monitoring from anon;
revoke all on public.tbg_laboratories, public.tbg_staff, public.tbg_plants, public.tbg_monitoring from authenticated;
grant select, insert on public.tbg_laboratories to authenticated;
grant select, update on public.tbg_staff to authenticated;
grant select, insert, update on public.tbg_plants to authenticated;
grant select, insert on public.tbg_monitoring to authenticated;

-- Takroran ishga tushirishda xatolik bo'lmasin.
drop policy if exists tbg_labs_read_v30 on public.tbg_laboratories;
drop policy if exists tbg_labs_insert_v30 on public.tbg_laboratories;
drop policy if exists tbg_staff_read_v30 on public.tbg_staff;
drop policy if exists tbg_staff_manage_v30 on public.tbg_staff;
drop policy if exists tbg_plants_read_v30 on public.tbg_plants;
drop policy if exists tbg_plants_insert_v30 on public.tbg_plants;
drop policy if exists tbg_plants_update_v30 on public.tbg_plants;
drop policy if exists tbg_mon_read_v30 on public.tbg_monitoring;
drop policy if exists tbg_mon_insert_v30 on public.tbg_monitoring;

create policy tbg_staff_read_v30 on public.tbg_staff
  for select to authenticated
  using (id = (select auth.uid()) or (select tbg_private.is_super_admin()));

create policy tbg_staff_manage_v30 on public.tbg_staff
  for update to authenticated
  using ((select tbg_private.is_super_admin()))
  with check ((select tbg_private.is_super_admin()));

create policy tbg_labs_read_v30 on public.tbg_laboratories
  for select to authenticated
  using ((select tbg_private.is_active_staff()));

create policy tbg_labs_insert_v30 on public.tbg_laboratories
  for insert to authenticated
  with check ((select tbg_private.is_super_admin()));

create policy tbg_plants_read_v30 on public.tbg_plants
  for select to authenticated
  using (
    (select tbg_private.is_super_admin()) or
    ((select tbg_private.is_active_staff()) and
      (created_by = (select auth.uid()) or status = 'published' or tbg_private.is_lab_head(laboratory_id)))
  );

create policy tbg_plants_insert_v30 on public.tbg_plants
  for insert to authenticated
  with check (
    (select tbg_private.is_active_staff()) and
    created_by = (select auth.uid()) and
    status = 'draft' and
    ((select tbg_private.is_super_admin()) or
       (laboratory_id is not null and laboratory_id = (select tbg_private.current_lab_id())))
  );

create policy tbg_plants_update_v30 on public.tbg_plants
  for update to authenticated
  using (
    (select tbg_private.is_super_admin()) or
    ((select tbg_private.is_active_staff()) and created_by = (select auth.uid()) and status = 'draft')
  )
  with check (
    (select tbg_private.is_super_admin()) or
    ((select tbg_private.is_active_staff()) and created_by = (select auth.uid())
     and status in ('draft','submitted')
     and laboratory_id is not null and laboratory_id = (select tbg_private.current_lab_id()))
  );

create policy tbg_mon_read_v30 on public.tbg_monitoring
  for select to authenticated
  using (
    (select tbg_private.is_super_admin()) or
    ((select tbg_private.is_active_staff()) and recorded_by = (select auth.uid()))
  );

create policy tbg_mon_insert_v30 on public.tbg_monitoring
  for insert to authenticated
  with check (
    (select tbg_private.is_active_staff()) and recorded_by = (select auth.uid()) and status = 'draft'
    and exists (select 1 from public.tbg_plants p where p.id=plant_id
      and (p.created_by=(select auth.uid()) or (select tbg_private.is_super_admin())))
  );

commit;

-- Tekshiruv (postgres roli orqali, faqat tuzilmani ko'rsatadi)
select t.tablename, t.rowsecurity as rls_enabled,
  (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=t.tablename) as policies
from pg_tables t
where t.schemaname='public' and t.tablename like 'tbg_%'
order by t.tablename;
