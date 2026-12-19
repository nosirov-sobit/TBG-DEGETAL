-- TBG DIGITAL | Toshkent Botanika bog‘i | Kompyuter va Android uchun umumiy baza
-- Loyiha ID kiravyopkjjtxqkioyes. SQL Editor ichida butun faylni birga bajaring.
-- Mehmonlarga faqat chop etilgan daraxtlar, ularning xaritadagi nuqtalari,
-- faol mahsulotlar va sotuv uchun kiritilgan aloqa ma'lumotlari ko‘rinadi.
-- Mavjud yozuvlar o‘chirilmaydi. Xodimlar va qoralamalar ommaga ochilmaydi.
-- So‘nggi natijada TBG_OK chiqadi. Nol soni tegishli bo‘limda e'lon yo‘qligini bildiradi.
-- Prerequisite: the existing tbg_staff / tbg_plants / tbg_laboratories schema
-- and the reviewed 01_XAVFSIZ_SCHEMA_VA_RLS.sql access policies.
-- No existing plant, staff, laboratory or monitoring RLS policy is replaced.
-- No draft is published and no local browser record is imported by this file.
begin;
set local lock_timeout = '5s';

do $preflight$
declare item record;
begin
  if to_regclass('public.tbg_staff') is null or
     to_regclass('public.tbg_plants') is null or
     to_regclass('public.tbg_laboratories') is null or
     to_regclass('auth.users') is null then
    raise exception 'Preflight: existing TBG/Auth tables must be installed first.';
  end if;
  for item in select * from (values
    ('tbg_plants','id'), ('tbg_plants','scientific_name'),
    ('tbg_plants','uzbek_name'), ('tbg_plants','inventory_code'),
    ('tbg_plants','status'), ('tbg_plants','created_by'),
    ('tbg_plants','laboratory_id'), ('tbg_plants','created_at'),
    ('tbg_staff','id'), ('tbg_staff','role'), ('tbg_staff','active'),
    ('tbg_staff','laboratory_id'), ('tbg_staff','full_name'),
    ('tbg_staff','created_at'), ('tbg_laboratories','id'),
    ('tbg_laboratories','name')) as required(table_name,column_name)
  loop
    if not exists (select 1 from information_schema.columns c
      where c.table_schema='public' and c.table_name=item.table_name
        and c.column_name=item.column_name) then
      raise exception 'Preflight: missing %.%',item.table_name,item.column_name;
    end if;
  end loop;
  if not exists (select 1 from information_schema.columns where
      table_schema='public' and table_name='tbg_plants' and
      column_name='id' and udt_name='uuid') then
    raise exception 'Preflight: tbg_plants.id must be uuid.';
  end if;
  if exists (select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relname in ('tbg_staff','tbg_plants')
        and not c.relrowsecurity) then
    raise exception 'Preflight: existing staff and plant RLS must already be enabled.';
  end if;
  if to_regprocedure('tbg_private.is_active_staff()') is null then
    raise exception 'Preflight: install the reviewed existing TBG RLS helper first.';
  end if;
  -- Effective privileges include grants inherited from PUBLIC and role membership.
  -- Column SELECT is checked separately; table-level ACL inspection misses it.
  for item in select * from (values ('tbg_staff'),('tbg_plants')) as required(table_name)
  loop
    if has_table_privilege('anon',to_regclass('public.'||item.table_name),'SELECT') or
       has_any_column_privilege('anon',to_regclass('public.'||item.table_name),'SELECT') then
      raise exception 'Preflight: anon has unexpected SELECT access to %. Review table/column grants before migration.',item.table_name;
    end if;
  end loop;
end;
$preflight$;

alter table public.tbg_plants
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists family text,
  add column if not exists description text,
  add column if not exists plant_kind text,
  add column if not exists photo_url text,
  add column if not exists botanical_extra jsonb not null default '{}'::jsonb,
  add column if not exists sync_revision bigint not null default 0;

-- An already-existing column must have the expected type; never silently
-- reinterpret another application's column or coerce its existing contents.
do $types$
declare item record;
begin
  for item in select * from (values
    ('latitude','float8'),('longitude','float8'),('family','text'),
    ('description','text'),('plant_kind','text'),('photo_url','text'),
    ('botanical_extra','jsonb'),('sync_revision','int8')) as required(column_name,udt_name)
  loop
    if not exists (select 1 from information_schema.columns c
      where c.table_schema='public' and c.table_name='tbg_plants'
        and c.column_name=item.column_name and c.udt_name=item.udt_name) then
      raise exception 'Preflight: tbg_plants.% has an incompatible type.',item.column_name;
    end if;
  end loop;
  if exists (select 1 from information_schema.columns where table_schema='public'
      and table_name='tbg_plants' and column_name in ('botanical_extra','sync_revision')
      and is_nullable<>'NO') then
    raise exception 'Preflight: botanical_extra and sync_revision must be NOT NULL.';
  end if;
end;
$types$;

create index if not exists tbg_plants_public_cursor_v1
  on public.tbg_plants(id) where status='published';

create or replace function tbg_private.valid_public_image_v1(value text)
returns boolean language sql immutable set search_path = '' as $$
  select value is null or value='' or
    (length(value)<=600000 and
      (value ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' or
       (length(value)<=2048 and value ~ '^https://kiravyopkjjtxqkioyes\.supabase\.co/storage/v1/object/public/[^?#[:space:][:cntrl:]"''<>\\]+$')));
$$;
revoke all on function tbg_private.valid_public_image_v1(text) from public;
grant execute on function tbg_private.valid_public_image_v1(text) to authenticated;

do $constraints$
begin
  if not exists (select 1 from pg_constraint where conrelid='public.tbg_plants'::regclass and conname='tbg_plant_coordinates_v1') then
    alter table public.tbg_plants add constraint tbg_plant_coordinates_v1 check (
      (latitude is null and longitude is null) or
      (latitude is not null and longitude is not null and
       latitude between -90 and 90 and longitude between -180 and 180)
    );
  end if;
  if not exists (select 1 from pg_constraint where conrelid='public.tbg_plants'::regclass and conname='tbg_plant_public_fields_v1') then
    alter table public.tbg_plants add constraint tbg_plant_public_fields_v1 check (
      coalesce(length(family),0)<=180 and coalesce(length(description),0)<=4000 and
      coalesce(length(plant_kind),0)<=60 and
      tbg_private.valid_public_image_v1(photo_url) and
      jsonb_typeof(botanical_extra)='object' and
      octet_length(botanical_extra::text)<=16384 and sync_revision>=0
    );
  end if;
end;
$constraints$;

create or replace function tbg_private.bump_plant_sync_revision_v1()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op='INSERT' then new.sync_revision:=0;
  else new.sync_revision:=old.sync_revision+1;
  end if;
  return new;
end;
$$;
revoke all on function tbg_private.bump_plant_sync_revision_v1() from public;
drop trigger if exists tbg_plant_sync_revision_v1 on public.tbg_plants;
create trigger tbg_plant_sync_revision_v1 before insert or update on public.tbg_plants
  for each row execute function tbg_private.bump_plant_sync_revision_v1();

create or replace function tbg_private.can_manage_catalog_v1()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tbg_staff s join auth.users u on u.id=s.id
    where s.id=(select auth.uid()) and s.active is true
      and s.role in ('super_admin','sales_manager') and u.email_confirmed_at is not null);
$$;
revoke all on function tbg_private.can_manage_catalog_v1() from public;
grant execute on function tbg_private.can_manage_catalog_v1() to authenticated;

create table if not exists public.tbg_catalog_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  latin text not null default '',
  category text not null default 'Boshqa',
  sku text not null default '',
  price numeric(15,2) not null,
  stock integer not null default 0,
  size text not null default '',
  description text not null default '',
  image text not null default '',
  active boolean not null default false,
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_at timestamptz not null default now(),
  constraint tbg_catalog_product_values_v1 check (
    length(trim(name)) between 1 and 120 and length(latin)<=140 and
    length(category)<=70 and length(sku)<=50 and price>0 and price=trunc(price) and
    price<=9007199254740991 and stock>=0 and length(size)<=90 and
    length(description)<=600 and tbg_private.valid_public_image_v1(image)
  )
);

create table if not exists public.tbg_catalog_settings (
  id integer primary key default 1 check (id=1),
  phone text not null default '',
  telegram text not null default '',
  updated_at timestamptz not null default now(),
  constraint tbg_catalog_contacts_v1 check (
    (phone='' or (length(phone)<=40 and phone ~ '^\+?[0-9 ()-]+$' and
      length(regexp_replace(phone,'[^0-9]','','g')) between 9 and 15)) and
    (telegram='' or telegram ~ '^@?[A-Za-z0-9_]{5,32}$')
  )
);

-- Abort on an incompatible pre-existing table rather than weakening it.
do $catalog_types$
declare item record;
begin
  for item in select * from (values
    ('tbg_catalog_products','id','uuid'),('tbg_catalog_products','name','text'),
    ('tbg_catalog_products','latin','text'),('tbg_catalog_products','category','text'),
    ('tbg_catalog_products','sku','text'),('tbg_catalog_products','price','numeric'),
    ('tbg_catalog_products','stock','int4'),('tbg_catalog_products','size','text'),
    ('tbg_catalog_products','description','text'),('tbg_catalog_products','image','text'),
    ('tbg_catalog_products','active','bool'),('tbg_catalog_products','created_by','uuid'),
    ('tbg_catalog_products','updated_at','timestamptz'),
    ('tbg_catalog_settings','id','int4'),('tbg_catalog_settings','phone','text'),
    ('tbg_catalog_settings','telegram','text'),('tbg_catalog_settings','updated_at','timestamptz'))
    as required(table_name,column_name,udt_name)
  loop
    if not exists (select 1 from information_schema.columns c
      where c.table_schema='public' and c.table_name=item.table_name
        and c.column_name=item.column_name and c.udt_name=item.udt_name and c.is_nullable='NO') then
      raise exception 'Preflight: %.% has an incompatible type.',item.table_name,item.column_name;
    end if;
  end loop;
  for item in select * from (values
    ('tbg_catalog_products','tbg_catalog_products_pkey','p'),
    ('tbg_catalog_products','tbg_catalog_product_values_v1','c'),
    ('tbg_catalog_settings','tbg_catalog_settings_pkey','p'),
    ('tbg_catalog_settings','tbg_catalog_settings_id_check','c'),
    ('tbg_catalog_settings','tbg_catalog_contacts_v1','c')) as required(table_name,constraint_name,constraint_type)
  loop
    if not exists (select 1 from pg_constraint c where
      c.conrelid=to_regclass('public.'||item.table_name) and c.conname=item.constraint_name
      and c.contype::text=item.constraint_type and c.convalidated) then
      raise exception 'Preflight: existing catalog table lacks reviewed constraint %.',item.constraint_name;
    end if;
  end loop;
  if exists (select 1 from pg_policies where schemaname='public' and
      tablename in ('tbg_catalog_products','tbg_catalog_settings') and policyname not in
      ('tbg_catalog_products_read_v1','tbg_catalog_products_insert_v1','tbg_catalog_products_update_v1',
       'tbg_catalog_settings_read_v1','tbg_catalog_settings_insert_v1','tbg_catalog_settings_update_v1')) then
    raise exception 'Preflight: existing catalog has other policies; review them before migration.';
  end if;
end;
$catalog_types$;

create unique index if not exists tbg_catalog_sku_unique_v1
  on public.tbg_catalog_products (lower(trim(sku))) where trim(sku)<>'';

create or replace function tbg_private.stamp_catalog_product_v1()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at:=clock_timestamp();
  if tg_op='UPDATE' then new.created_by:=old.created_by; end if;
  return new;
end;
$$;
create or replace function tbg_private.stamp_catalog_settings_v1()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at:=clock_timestamp(); return new; end;
$$;
revoke all on function tbg_private.stamp_catalog_product_v1() from public;
revoke all on function tbg_private.stamp_catalog_settings_v1() from public;
drop trigger if exists tbg_catalog_product_stamp_v1 on public.tbg_catalog_products;
create trigger tbg_catalog_product_stamp_v1 before insert or update on public.tbg_catalog_products
  for each row execute function tbg_private.stamp_catalog_product_v1();
drop trigger if exists tbg_catalog_settings_stamp_v1 on public.tbg_catalog_settings;
create trigger tbg_catalog_settings_stamp_v1 before insert or update on public.tbg_catalog_settings
  for each row execute function tbg_private.stamp_catalog_settings_v1();

insert into public.tbg_catalog_settings(id) values (1) on conflict (id) do nothing;
alter table public.tbg_catalog_products enable row level security;
alter table public.tbg_catalog_settings enable row level security;
revoke all on public.tbg_catalog_products,public.tbg_catalog_settings from public,anon,authenticated;
grant select,insert,update on public.tbg_catalog_products,public.tbg_catalog_settings to authenticated;
-- Deactivation retains an audit-friendly record; no client DELETE grant.
drop policy if exists tbg_catalog_products_read_v1 on public.tbg_catalog_products;
drop policy if exists tbg_catalog_products_insert_v1 on public.tbg_catalog_products;
drop policy if exists tbg_catalog_products_update_v1 on public.tbg_catalog_products;
create policy tbg_catalog_products_read_v1 on public.tbg_catalog_products for select to authenticated
  using ((select tbg_private.is_active_staff()));
create policy tbg_catalog_products_insert_v1 on public.tbg_catalog_products for insert to authenticated
  with check ((select tbg_private.can_manage_catalog_v1()) and created_by=(select auth.uid()));
create policy tbg_catalog_products_update_v1 on public.tbg_catalog_products for update to authenticated
  using ((select tbg_private.can_manage_catalog_v1()))
  with check ((select tbg_private.can_manage_catalog_v1()));
drop policy if exists tbg_catalog_settings_read_v1 on public.tbg_catalog_settings;
drop policy if exists tbg_catalog_settings_insert_v1 on public.tbg_catalog_settings;
drop policy if exists tbg_catalog_settings_update_v1 on public.tbg_catalog_settings;
create policy tbg_catalog_settings_read_v1 on public.tbg_catalog_settings for select to authenticated
  using ((select tbg_private.is_active_staff()));
create policy tbg_catalog_settings_insert_v1 on public.tbg_catalog_settings for insert to authenticated
  with check ((select tbg_private.can_manage_catalog_v1()) and id=1);
create policy tbg_catalog_settings_update_v1 on public.tbg_catalog_settings for update to authenticated
  using ((select tbg_private.can_manage_catalog_v1()) and id=1)
  with check ((select tbg_private.can_manage_catalog_v1()) and id=1);

-- Visitors get a curated projection only. No staff/user IDs, private notes,
-- inventory history or draft status is selected by these public functions.
create or replace function public.tbg_public_plants_v1(p_after uuid default null,p_limit integer default 250)
returns table (
  id uuid,scientific_name text,uzbek_name text,inventory_code text,
  latitude double precision,longitude double precision,
  family text,description text,plant_kind text,photo_url text,botanical_extra jsonb
) language sql stable security definer set search_path = '' as $$
  select p.id,p.scientific_name::text,p.uzbek_name::text,p.inventory_code::text,
    p.latitude,p.longitude,p.family,p.description,p.plant_kind,p.photo_url,
    coalesce((select jsonb_object_agg(e.key,e.value) from jsonb_each(p.botanical_extra) e
      where e.key in ('sector','age','planted','height','dbh','health') and
        jsonb_typeof(e.value) in ('string','number','boolean','null')),'{}'::jsonb)
  from public.tbg_plants p
  where p.status='published' and (p_after is null or p.id>p_after)
  order by p.id
  limit greatest(1,least(coalesce(p_limit,250),500));
$$;

create or replace function public.tbg_public_catalog_v1()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'version','shared-1',
    'publishedAt',greatest((select max(updated_at) from public.tbg_catalog_products),
      (select max(updated_at) from public.tbg_catalog_settings)),
    'settings',coalesce((select jsonb_build_object('phone',phone,'telegram',telegram)
      from public.tbg_catalog_settings where id=1),jsonb_build_object('phone','','telegram','')),
    'products',coalesce((select jsonb_agg(jsonb_build_object(
      'id',id,'name',name,'latin',latin,'category',category,'sku',sku,
      'price',price,'stock',stock,'size',size,'description',description,
      'image',image,'active',active) order by name,id)
      from public.tbg_catalog_products where active is true),'[]'::jsonb)
  );
$$;

revoke all on function public.tbg_public_plants_v1(uuid,integer) from public,anon,authenticated;
revoke all on function public.tbg_public_catalog_v1() from public,anon,authenticated;
grant execute on function public.tbg_public_plants_v1(uuid,integer) to anon,authenticated;
grant execute on function public.tbg_public_catalog_v1() to anon,authenticated;
revoke all on public.tbg_staff,public.tbg_laboratories,public.tbg_plants from public,anon;
-- Stop the transaction if any inherited privileges still expose a base table.
do $verify$
declare target text;
begin
  foreach target in array array['tbg_staff','tbg_plants','tbg_catalog_products','tbg_catalog_settings']
  loop
    if has_any_column_privilege('anon',to_regclass('public.'||target),'SELECT') then
      raise exception 'Unexpected direct access to % for anon.',target;
    end if;
  end loop;
  if not has_function_privilege('anon','public.tbg_public_plants_v1(uuid,integer)','EXECUTE')
     or not has_function_privilege('anon','public.tbg_public_catalog_v1()','EXECUTE') then
    raise exception 'Public data functions are not available.';
  end if;
  perform 1 from public.tbg_public_plants_v1(null,1);
  perform public.tbg_public_catalog_v1();
end;
$verify$;
notify pgrst,'reload schema';
commit;

-- Faqat e'lon qilingan ma'lumotlar soni. Xodimlar va shaxsiy yozuvlar chiqarilmaydi.
select 'TBG_OK' as holat,
  count(*) as pasportlar,
  count(*) filter (where latitude is not null and longitude is not null) as xaritada,
  (select count(*) from public.tbg_catalog_products where active is true) as sotuvda
from public.tbg_plants where status='published';
