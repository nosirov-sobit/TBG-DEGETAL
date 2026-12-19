'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Data=require('../shared-data.js');
const KEY='sb_publishable_'+('a'.repeat(32));
const id=n=>'00000000-0000-4000-8000-'+n.toString(16).padStart(12,'0');
const plant=n=>({id:id(n),scientific_name:'Plant '+n,uzbek_name:'Daraxt '+n,latitude:41.343,longitude:69.315,inventory_code:'000'+n});
const catalog=products=>({settings:{phone:'+998901234567',telegram:'garden_bot'},publishedAt:'2026-12-19T08:00:00Z',products:products||[{id:id(900),name:'Ko‘chat',price:100000,stock:3,active:true}]});
const response=data=>({ok:true,status:200,json:async()=>structuredClone(data)});
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};};
function fixture(handler,{key=KEY,stored=[]}={}){
 const storage=new Map(stored),reads=[],requests=[],timeouts=new Map(),intervals=new Map(),listeners=new Map();let serial=0;
 const add=(type,fn)=>{if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type).add(fn)};
 const remove=(type,fn)=>listeners.get(type)?.delete(fn);
 const env={GARDEN_PUBLIC_CONFIG:{publicKey:key},AbortController,console:{error(){}},
  localStorage:{getItem(k){reads.push(k);return storage.get(k)||null},setItem(k,v){storage.set(k,String(v))}},
  setTimeout(fn){const n=++serial;timeouts.set(n,fn);return n},clearTimeout:n=>timeouts.delete(n),
  setInterval(fn){const n=++serial;intervals.set(n,fn);return n},clearInterval:n=>intervals.delete(n),
  addEventListener:add,removeEventListener:remove,
  document:{visibilityState:'visible',addEventListener:add,removeEventListener:remove},
  async fetch(url,options){
   const name=url.split('/').at(-1),request={url,name,options,body:JSON.parse(options.body)};requests.push(request);
   return handler(request,requests.length);
  }
 };
 const model=Data.create(env);
 return {model,env,storage,reads,requests,timeouts,intervals,
  emit(type){for(const fn of [...(listeners.get(type)||[])])fn();},
  cache:()=>JSON.parse(storage.get(Data.CACHE_KEY)||'null')};
}

test('public plants are fully paginated beyond250 using increasing stable cursors',async()=>{
 const all=Array.from({length:501},(_,i)=>plant(i+1));
 const f=fixture(({name,body})=>name==='tbg_public_catalog_v1'?response(catalog()):response(all.filter(x=>!body.p_after||x.id>body.p_after).slice(0,body.p_limit)));
 await f.model.refresh();const state=f.model.getState();
 assert.equal(state.status,'live');assert.equal(state.plants.length,501);assert.equal(new Set(state.plants.map(x=>x.id)).size,501);
 const pages=f.requests.filter(r=>r.name==='tbg_public_plants_v1');
 assert.deepEqual(pages.map(r=>r.body.p_limit),[250,250,250]);
 assert.deepEqual(pages.map(r=>r.body.p_after),[null,id(250),id(500)]);
 assert.equal(f.cache().plants.length,501);
 for(const request of f.requests){
  assert.ok(request.url.startsWith(Data.PROJECT+'/rest/v1/rpc/tbg_public_'));
  assert.equal(request.options.method,'POST');assert.equal(request.options.credentials,'omit');assert.equal(request.options.redirect,'error');
 }
});

test('a successful empty snapshot removes previously published plants and products',async()=>{
 let empty=false;const f=fixture(({name})=>response(name==='tbg_public_catalog_v1'?catalog(empty?[]:undefined):empty?[]:[plant(1)]));
 await f.model.refresh();const revision=f.model.getState().revision;assert.equal(f.model.getState().plants.length,1);
 empty=true;await f.model.refresh();
 assert.equal(f.model.getState().status,'live');assert.equal(f.model.getState().plants.length,0);assert.equal(f.model.getState().catalog.products.length,0);
 assert.equal(f.model.getState().revision,revision+1);assert.deepEqual(f.cache().plants,[]);assert.deepEqual(f.cache().catalog.products,[]);
});

test('network and malformed snapshot failures preserve the complete last valid cache',async()=>{
 let mode='ok';const f=fixture(({name})=>{
  if(mode==='network')throw Error('offline');
  return response(name==='tbg_public_catalog_v1'?(mode==='malformed'?{}:catalog()):[plant(mode==='ok'?1:2)]);
 });
 await f.model.refresh();const first=f.model.getState(),saved=f.storage.get(Data.CACHE_KEY);
 for(const failure of ['network','malformed']){
  mode=failure;await f.model.refresh();
  assert.equal(f.model.getState().status,'offline');assert.equal(f.model.getState().plants,first.plants);
  assert.equal(f.model.getState().catalog,first.catalog);assert.equal(f.storage.get(Data.CACHE_KEY),saved);
 }
});

test('first-load errors distinguish setup, access, network and server problems and clear on recovery',async()=>{
 let issue;
 const f=fixture(({name})=>{
  if(issue==='network')throw new TypeError('fetch failed');
  if(issue)return {ok:false,status:issue[0],json:async()=>({code:issue[1]})};
  return response(name==='tbg_public_catalog_v1'?catalog([]):[]);
 });
 for(const [failure,expected] of [[[404,'PGRST202'],'inactive'],[[400,'42883'],'inactive'],[[401],'denied'],[[403],'denied'],['network','network'],[[503],'service']]){
  issue=failure;
  const state=await f.model.refresh();
  assert.equal(state.status,'error');assert.equal(state.errorKind,expected);assert.equal(state.updatedAt,null);
 }
 issue=null;
 const recovered=await f.model.refresh();
 assert.equal(recovered.status,'live');assert.equal(recovered.errorKind,'');assert.equal(recovered.error,'');
});

test('an older pre-mutation request cannot resurrect data after a newer mutation refresh',async()=>{
 const oldPlants=deferred(),oldCatalog=deferred();let phase='old';
 const f=fixture(({name})=>phase==='old'?(name==='tbg_public_catalog_v1'?oldCatalog.promise:oldPlants.promise):response(name==='tbg_public_catalog_v1'?catalog([]):[]));
 const earlier=f.model.start();const signal=f.requests[0].options.signal;
 phase='new';f.emit('garden:shared-changed');await f.model.refresh();
 assert.equal(signal.aborted,true);assert.equal(f.model.getState().status,'live');assert.equal(f.model.getState().plants.length,0);
 oldPlants.resolve(response([plant(1)]));oldCatalog.resolve(response(catalog()));await earlier;
 assert.equal(f.model.getState().plants.length,0);assert.equal(f.model.getState().catalog.products.length,0);assert.equal(f.cache().plants.length,0);
 f.model.stop();
});

test('unchanged snapshots retain references and revision while refresh status remains current',async()=>{
 const f=fixture(({name})=>response(name==='tbg_public_catalog_v1'?catalog():[plant(1)]));
 await f.model.refresh();const old=f.model.getState();await f.model.refresh();const next=f.model.getState();
 assert.equal(next.plants,old.plants);assert.equal(next.catalog,old.catalog);assert.equal(next.revision,old.revision);
 assert.equal(next.status,'live');assert.ok(Date.parse(next.updatedAt)>=Date.parse(old.updatedAt));
});

test('coordinates reject null, booleans, arrays, objects and out-of-range values instead of inventing zero',()=>{
 for(const value of [null,undefined,true,false,'', '  ',[41.3],{},'not-a-coordinate',Infinity,NaN,91]){
  const result=Data.normalizePlant({...plant(1),latitude:value});
  assert.equal(result.lat,null,JSON.stringify(value));assert.equal(result.lng,null);
 }
 const decimal=Data.normalizePlant({...plant(1),latitude:'41.343',longitude:'69.315'});
 assert.equal(decimal.lat,41.343);assert.equal(decimal.lng,69.315);
});

test('public cache and requests contain only projected visitor data and never load auth session storage',async()=>{
 const raw={...plant(1),created_by:'private-author-id',email:'staff@example.test',role:'super_admin',access_token:'private-token',
  botanical_extra:{age:'7',sector:'A',private_note:'private-note'},photo_url:Data.PROJECT+'/storage/v1/object/sign/private/a.jpg?token=secret'};
 const rawCatalog=catalog();rawCatalog.staff_email='staff@example.test';rawCatalog.products[0].internal_cost=1;
 const f=fixture(({name})=>response(name==='tbg_public_catalog_v1'?rawCatalog:[raw]),{stored:[['sb-auth-token','private-session']]});
 await f.model.refresh();const text=JSON.stringify(f.cache());
 for(const secret of ['private-author-id','staff@example.test','super_admin','private-token','private-note','private-session','internal_cost'])assert.equal(text.includes(secret),false);
 assert.equal(f.model.getState().plants[0].photo,'');assert.equal(f.reads.includes('sb-auth-token'),false);
 assert.equal(f.model.getState().plants[0].age,'7');
});

test('unconfigured and forbidden credentials cannot produce visitor requests',async()=>{
 const jwt=role=>Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({role,ref:'kiravyopkjjtxqkioyes'})).toString('base64url')+'.test_signature';
 const f=fixture(()=>{throw Error('must not fetch')},{key:''});await f.model.start();
 assert.equal(f.model.getState().status,'unconfigured');assert.equal(f.requests.length,0);
 for(const key of ['sb_secret_'+('a'.repeat(32)),jwt('service_role'),jwt('authenticated'),'random-token']){
  assert.equal(Data.validPublicKey(key),false);assert.throws(()=>f.model.configure(key));
 }
 assert.equal(f.requests.length,0);assert.equal(Data.validPublicKey(jwt('anon')),true);f.model.stop();
});

test('catalogue rejects missing or boolean numbers rather than fabricating stock or price',()=>{
 const source=catalog().products[0];
 for(const patch of [{stock:null},{stock:''},{stock:false},{stock:true},{price:null},{price:true},{stock:-1},{price:0}]){
  assert.equal(Data.normalizeCatalog(catalog([{...source,...patch}])).products.length,0,JSON.stringify(patch));
 }
 const normalized=Data.normalizeCatalog(catalog([{...source,price:'100000',stock:'0'}]));
 assert.equal(normalized.products.length,1);assert.equal(normalized.products[0].stock,0);
});

test('cached public data loads offline and malformed pagination cannot replace it',async()=>{
 const cached={version:1,project:'kiravyopkjjtxqkioyes',updatedAt:'2026-12-19T08:00:00Z',plants:[Data.normalizePlant(plant(1))],catalog:Data.normalizeCatalog(catalog())};
 const f=fixture(({name})=>response(name==='tbg_public_catalog_v1'?catalog():[plant(2),plant(2)]),{stored:[[Data.CACHE_KEY,JSON.stringify(cached)]]});
 assert.equal(f.model.getState().status,'cached');assert.equal(f.model.getState().plants.length,1);
 await f.model.refresh();assert.equal(f.model.getState().status,'offline');assert.equal(f.model.getState().plants[0].id,id(1));
 assert.equal(f.cache().plants[0].id,id(1));
});
