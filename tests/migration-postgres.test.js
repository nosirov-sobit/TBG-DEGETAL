'use strict';
// Executes PostgreSQL, not a SQL-string mock. This is an isolated fixture,
// not a test against the live Supabase project or its current data.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
let PGlite;
try { ({PGlite}=require('@electric-sql/pglite')); }
catch {
  const base=process.env.TBG_TEST_RUNTIME||path.resolve(__dirname,'../../test_runtime');
  ({PGlite}=require(path.join(base,'node_modules/@electric-sql/pglite')));
}
const migration=fs.readFileSync(path.join(__dirname,'../sql/001_unified_public_data.sql'),'utf8');
const baseRls=fs.readFileSync(path.join(__dirname,'fixtures/base-rls.sql'),'utf8');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const U={admin:id(1),researcher:id(2),sales:id(3),inactive:id(4),pending:id(5),other:id(6)};
const L={a:id(101),b:id(102)};
const P={draft:id(201),published:id(202),other:id(203),published2:id(204)};

test('unified migration and RLS execute in isolated PostgreSQL',async t=>{
  const db=new PGlite();
  async function as(role,user,run){
    assert.ok(['anon','authenticated'].includes(role));
    await db.exec('begin; set local role '+role+';');
    try {
      await db.query("select set_config('request.jwt.claim.sub',$1,true)",[user||'']);
      const result=await run();await db.exec('rollback');return result;
    } catch(error){await db.exec('rollback');throw error;}
  }
  const denial=fn=>assert.rejects(fn,error=>error.code==='42501');
  const constraint=fn=>assert.rejects(fn,error=>error.code==='23514');
  const policies=async()=>JSON.stringify((await db.query("select policyname,qual,with_check from pg_policies where schemaname='public' and tablename='tbg_plants' order by policyname")).rows);
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      grant usage on schema public,auth to anon,authenticated;
      create table auth.users(id uuid primary key,email_confirmed_at timestamptz,raw_user_meta_data jsonb not null default '{}');
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;
      $$;
      create table public.tbg_laboratories(id uuid primary key default gen_random_uuid(),name text not null,created_at timestamptz default now());
      create table public.tbg_staff(id uuid primary key references auth.users(id),full_name text,role text not null default 'researcher',
        active boolean not null default false,laboratory_id uuid references public.tbg_laboratories(id),created_at timestamptz default now());
      create table public.tbg_plants(id uuid primary key default gen_random_uuid(),scientific_name text not null,uzbek_name text,inventory_code text,
        status text not null default 'draft' check(status in ('draft','submitted','approved','published')),
        created_by uuid not null references auth.users(id),laboratory_id uuid references public.tbg_laboratories(id),created_at timestamptz default now());
      create table public.tbg_monitoring(id uuid primary key default gen_random_uuid(),plant_id uuid references public.tbg_plants(id),
        recorded_by uuid references auth.users(id),status text not null default 'draft');
    `);
    for(const [key,value] of Object.entries(U))
      await db.query('insert into auth.users(id,email_confirmed_at) values ($1,$2)',[value,key==='pending'?null:'2026-01-01T00:00:00Z']);
    await db.query('insert into public.tbg_laboratories(id,name) values ($1,$2),($3,$4)',[L.a,'Lab A',L.b,'Lab B']);
    await db.exec(baseRls);
    for(const [key,value] of Object.entries(U))
      await db.query('update public.tbg_staff set role=$1,active=$2,laboratory_id=$3 where id=$4',
        [key==='admin'?'super_admin':key==='sales'?'sales_manager':'researcher',key!=='inactive',key==='other'?L.b:L.a,value]);
    const priorPolicies=await policies();
    await db.exec(migration);
    await db.query(`insert into public.tbg_plants(id,scientific_name,inventory_code,status,created_by,laboratory_id,latitude,longitude,botanical_extra)
      values ($1,'Draft tree','D-1','draft',$2,$3,null,null,'{}'),
      ($4,'Published oak','P-1','published',$2,$3,41.344,69.315,'{"age":20,"height":12,"by":"Private employee","note":"Private import note","user_id":"never-public"}'),
      ($5,'Other lab draft','D-2','draft',$6,$7,null,null,'{}'),
      ($8,'Published shrub','P-2','published',$2,$3,null,null,'{}')`,
      [P.draft,U.researcher,L.a,P.published,P.other,U.other,L.b,P.published2]);
    await db.query(`insert into public.tbg_catalog_products(name,price,stock,active,created_by)
      values ('Visible product',100000,3,true,$1),('Hidden draft product',200000,1,false,$1)`,[U.sales]);

    await t.test('migration is idempotent and keeps existing rows and plant policies',async()=>{
      const before=await db.query('select count(*)::int as n from public.tbg_plants');
      await db.exec(migration);
      assert.deepEqual((await db.query('select count(*)::int as n from public.tbg_plants')).rows,before.rows);
      assert.equal(await policies(),priorPolicies);
      assert.equal((await db.query('select count(*)::int as n from public.tbg_catalog_products')).rows[0].n,2);
      assert.equal((await db.query('select count(*)::int as n from public.tbg_catalog_settings')).rows[0].n,1);
    });
    await t.test('an unknown permissive catalog policy aborts without altering the existing database',async()=>{
      await db.exec('create policy unrelated_allow_all on public.tbg_catalog_products for update to authenticated using (true) with check (true);');
      const beforePolicies=(await db.query("select policyname,qual,with_check from pg_policies where tablename='tbg_catalog_products' order by policyname")).rows;
      const beforeTrigger=(await db.query("select oid from pg_trigger where tgname='tbg_plant_sync_revision_v1'")).rows;
      const beforeRows=(await db.query('select id,name,active,updated_at from public.tbg_catalog_products order by id')).rows;
      try {
        await assert.rejects(()=>db.exec(migration),error=>/other policies/.test(error.message));
      } finally {await db.exec('rollback');}
      assert.deepEqual((await db.query("select policyname,qual,with_check from pg_policies where tablename='tbg_catalog_products' order by policyname")).rows,beforePolicies);
      assert.deepEqual((await db.query("select oid from pg_trigger where tgname='tbg_plant_sync_revision_v1'")).rows,beforeTrigger);
      assert.deepEqual((await db.query('select id,name,active,updated_at from public.tbg_catalog_products order by id')).rows,beforeRows);
      await db.exec('drop policy unrelated_allow_all on public.tbg_catalog_products;');
    });
    await t.test('unexpected anonymous table or column SELECT grants stop for review without being revoked',async()=>{
      for(const [grant,revoke,table] of [
        ['grant select on public.tbg_plants to anon','revoke select on public.tbg_plants from anon','tbg_plants'],
        ['grant select(full_name) on public.tbg_staff to anon','revoke select(full_name) on public.tbg_staff from anon','tbg_staff'],
        ['grant select(scientific_name) on public.tbg_plants to public','revoke select(scientific_name) on public.tbg_plants from public','tbg_plants']
      ]) {
        await db.exec(grant);
        const query="select has_table_privilege('anon',$1,'SELECT') as table_access,has_any_column_privilege('anon',$1,'SELECT') as column_access";
        const before=(await db.query(query,['public.'+table])).rows;
        try {
          await assert.rejects(()=>db.exec(migration),error=>/unexpected SELECT access/.test(error.message));
        } finally {await db.exec('rollback');}
        assert.deepEqual((await db.query(query,['public.'+table])).rows,before);
        await db.exec(revoke);
      }
    });
    await t.test('anonymous public projection contains only published rows and safe fields',async()=>{
      const result=await as('anon',null,()=>db.query('select * from public.tbg_public_plants_v1()'));
      assert.deepEqual(result.rows.map(x=>x.id),[P.published,P.published2]);
      const oak=result.rows[0];assert.equal(oak.inventory_code,'P-1');
      assert.deepEqual(oak.botanical_extra,{age:20,height:12});
      for(const k of ['created_by','laboratory_id','status','sync_revision'])assert.equal(Object.hasOwn(oak,k),false);
      assert.equal(JSON.stringify(result.rows).includes('Private'),false);
    });
    await t.test('plant RPC supports stable UUID cursor pagination',async()=>{
      const first=await as('anon',null,()=>db.query('select * from public.tbg_public_plants_v1(null,1)'));
      const next=await as('anon',null,()=>db.query('select * from public.tbg_public_plants_v1($1,1)',[first.rows[0].id]));
      assert.equal(next.rows[0].id,P.published2);
    });
    await t.test('anonymous cannot read staff, plants or catalog base tables',async()=>{
      for(const table of ['tbg_staff','tbg_plants','tbg_catalog_products','tbg_catalog_settings'])
        await denial(()=>as('anon',null,()=>db.query('select * from public.'+table)));
    });
    await t.test('catalog RPC includes active products without creator metadata',async()=>{
      const result=await as('anon',null,()=>db.query('select public.tbg_public_catalog_v1() as catalog'));
      const catalog=result.rows[0].catalog;
      assert.equal(catalog.products.length,1);assert.equal(catalog.products[0].name,'Visible product');
      assert.equal(Object.hasOwn(catalog.products[0],'created_by'),false);
      assert.deepEqual(catalog.settings,{phone:'',telegram:''});
    });
    await t.test('coordinates require a finite valid pair, while a blank pair is allowed',async()=>{
      const insert=(latitude,longitude)=>as('authenticated',U.researcher,()=>db.query(`
        insert into public.tbg_plants(scientific_name,created_by,laboratory_id,latitude,longitude)
        values ('Coordinate test',$1,$2,$3,$4) returning latitude,longitude`,[U.researcher,L.a,latitude,longitude]));
      for(const pair of [[41,null],[null,69],[91,69],[41,181],['NaN',69],['Infinity',69]])
        await constraint(()=>insert(...pair));
      const empty=await insert(null,null);assert.equal(empty.rows[0].latitude,null);
      const zero=await insert(0,0);assert.equal(zero.rows[0].longitude,0);
    });
    await t.test('inactive, unconfirmed and ordinary researcher cannot manage catalog',async()=>{
      for(const user of [U.inactive,U.pending,U.researcher])
        await denial(()=>as('authenticated',user,()=>db.query(`
          insert into public.tbg_catalog_products(name,price,stock,created_by) values ('Forbidden',100,1,$1)`,[user])));
    });
    await t.test('active sales role can update shared products and contacts',async()=>{
      const result=await as('authenticated',U.sales,async()=>{
        const inserted=await db.query(`insert into public.tbg_catalog_products(name,price,stock,active)
          values ('Sales test',250000,4,true) returning id,created_by`,[]);
        assert.equal(inserted.rows[0].created_by,U.sales);
        const updated=await db.query('update public.tbg_catalog_products set stock=2,created_by=$1 where id=$2 returning stock,created_by',
          [U.admin,inserted.rows[0].id]);
        assert.equal(updated.rows[0].created_by,U.sales);
        await db.query("update public.tbg_catalog_settings set phone='+998900000000',telegram='GardenTest' where id=1");
        return db.query('select public.tbg_public_catalog_v1() as catalog');
      });
      assert.ok(result.rows[0].catalog.products.some(p=>p.name==='Sales test'&&p.stock===2));
      assert.equal(result.rows[0].catalog.settings.telegram,'GardenTest');
    });
    await t.test('catalog requires positive whole-UZS prices and safe images',async()=>{
      for(const [price,image] of [[1.5,''],[0,''],[-1,''],[100,'https://other.example/image.jpg'],
        [100,'https://kiravyopkjjtxqkioyes.supabase.co/storage/v1/object/public/x"quote.jpg'],
        [100,"https://kiravyopkjjtxqkioyes.supabase.co/storage/v1/object/public/x'quote.jpg"],
        [100,'https://kiravyopkjjtxqkioyes.supabase.co/storage/v1/object/public/x\\file.jpg'],
        [100,'https://kiravyopkjjtxqkioyes.supabase.co/storage/v1/object/public/a.jpg?token=x']])
        await constraint(()=>as('authenticated',U.sales,()=>db.query(`
          insert into public.tbg_catalog_products(name,price,stock,image) values ('Bad product',$1,1,$2)`,[price,image])));
    });
    await t.test('existing draft ownership and publication workflow are retained',async()=>{
      const visible=await as('authenticated',U.researcher,()=>db.query('select id from public.tbg_plants order by id'));
      assert.equal(visible.rows.some(p=>p.id===P.other),false);
      await denial(()=>as('authenticated',U.researcher,()=>db.query("update public.tbg_plants set status='published' where id=$1",[P.draft])));
      const submitted=await as('authenticated',U.researcher,()=>db.query("update public.tbg_plants set status='submitted' where id=$1 returning status,sync_revision",[P.draft]));
      assert.equal(submitted.rows[0].status,'submitted');assert.equal(submitted.rows[0].sync_revision,1);
      const noChange=await as('authenticated',U.researcher,()=>db.query("update public.tbg_plants set scientific_name='Cannot edit' where id=$1 returning id",[P.other]));
      assert.equal(noChange.rows.length,0);
    });
    await t.test('revision trigger prevents stale updates and cannot be forged',async()=>{
      await as('authenticated',U.researcher,async()=>{
        const updated=await db.query('update public.tbg_plants set description=$1,sync_revision=999 where id=$2 and sync_revision=0 returning sync_revision',
          ['New description',P.draft]);
        assert.equal(updated.rows[0].sync_revision,1);
        const stale=await db.query('update public.tbg_plants set description=$1 where id=$2 and sync_revision=0 returning id',['Stale description',P.draft]);
        assert.equal(stale.rows.length,0);
      });
    });
    await t.test('active administrator can publish after review',async()=>{
      const result=await as('authenticated',U.admin,async()=>{
        await db.query("update public.tbg_plants set status='approved' where id=$1",[P.draft]);
        return db.query("update public.tbg_plants set status='published' where id=$1 and sync_revision=1 returning status,sync_revision",[P.draft]);
      });
      assert.equal(result.rows[0].status,'published');assert.equal(result.rows[0].sync_revision,2);
    });
  } finally { await db.close(); }
});
