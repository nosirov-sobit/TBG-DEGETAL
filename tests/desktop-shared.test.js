'use strict';
// Actual desktop DOM, inline application code, staff session bridge and shared UI.
// jsdom simulates the browser; network/auth/database responses are deterministic.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {webcrypto}=require('node:crypto');
let JSDOM,VirtualConsole;
try {({JSDOM,VirtualConsole}=require('jsdom'));}
catch {({JSDOM,VirtualConsole}=require(path.resolve(__dirname,'../../test_runtime/node_modules/jsdom')));}
const directory=path.resolve(__dirname,'..');
const KEY='tbg-gis-v1',SHOP_KEY='tbg-shop-local-draft-v26',PUBLIC_CACHE='tbg-public-data-v1-kiravyopkjjtxqkioyes';
const publicId='00000000-0000-4000-8000-000000000001';
const privateId='00000000-0000-4000-8000-000000000002';
const publicProduct='00000000-0000-4000-8000-000000000101';
const privateProduct='00000000-0000-4000-8000-000000000102';
const userId='00000000-0000-4000-8000-000000000201';
const otherId='00000000-0000-4000-8000-000000000202';
const labId='00000000-0000-4000-8000-000000000301';
const plain=value=>JSON.parse(JSON.stringify(value));
const later=()=>new Promise(resolve=>setImmediate(resolve));

async function fixture(t) {
  const errors=[],alerts=[],writes=[],registry=[];
  const virtualConsole=new VirtualConsole();
  virtualConsole.on('jsdomError',e=>{if(!String(e.message).includes('Could not parse CSS'))errors.push(e.message);});
  const dom=new JSDOM(fs.readFileSync(path.join(directory,'index.html'),'utf8'),{
    url:'https://nosirov-sobit.github.io/TBG-DEGETAL/',runScripts:'outside-only',
    pretendToBeVisual:true,virtualConsole
  });
  const w=dom.window,context=dom.getInternalVMContext();
  t.after(()=>dom.window.close());
  w.alert=s=>alerts.push(String(s));w.confirm=()=>true;w.prompt=()=>null;
  w.structuredClone=structuredClone;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
  w.AbortController=AbortController;
  Object.defineProperty(w,'crypto',{value:webcrypto});
  w.Element.prototype.scrollIntoView=function(){};
  w.URL.createObjectURL=()=> 'blob:fixture';w.URL.revokeObjectURL=()=>{};
  w.navigator.clipboard={writeText:async()=>{}};
  const walker={refreshRegistry:rows=>registry.push(plain(rows)),show(){},hide(){},setLanguage(){},
    chooseRegistry(){},selectPlant(){},openNotebook(){}};
  w.createGardenWalk=()=>walker;w.createGardenWalk.samples=[];w.createGardenWalk.leaf=()=>'';

  const legacy=[
    {id:'old-tree-one',name:'Legacy first tree',kind:'Daraxt',inv:'OLD-1',lat:41.344,lng:69.315,photo:'private-local-cover'},
    {id:'old-tree-two',name:'Legacy second tree',kind:'Daraxt',inv:'OLD-2',lat:41.345,lng:69.316}
  ];
  w.localStorage.setItem(KEY,JSON.stringify(legacy));
  w.localStorage.setItem('tbg-v30-supabase-public-config',JSON.stringify({
    url:'https://kiravyopkjjtxqkioyes.supabase.co',key:'sb_publishable_'+'A'.repeat(30)
  }));
  const tables={
    tbg_staff:[
      {id:userId,full_name:'Fixture manager',role:'super_admin',active:true,laboratory_id:labId},
      {id:otherId,full_name:'Other fixture manager',role:'super_admin',active:true,laboratory_id:labId}
    ],
    tbg_laboratories:[{id:labId,name:'Fixture laboratory'}],
    tbg_plants:[
      {id:publicId,scientific_name:'PUBLIC OAK',uzbek_name:'Ommaviy eman',status:'published',
        inventory_code:'PUB-1',created_by:userId,laboratory_id:labId,created_at:'2026-12-19T00:00:00Z',
        latitude:41.344,longitude:69.315,photo_url:'',botanical_extra:{by:'PRIVATE_AUTHOR'},sync_revision:1},
      {id:privateId,scientific_name:'PRIVATE DRAFT TREE',status:'draft',inventory_code:'PRIVATE-2',
        created_by:userId,laboratory_id:labId,created_at:'2026-12-19T00:00:00Z',latitude:41.345,
        longitude:69.316,photo_url:'',botanical_extra:{by:'PRIVATE_AUTHOR'},sync_revision:1}
    ],
    tbg_catalog_products:[
      {id:publicProduct,name:'PUBLIC SAPLING',price:100000,stock:10,active:true,sku:'PUB-SALE',
        category:'Boshqa',updated_at:'2026-12-19T00:00:00Z'},
      {id:privateProduct,name:'PRIVATE HIDDEN PRODUCT',price:200000,stock:4,active:false,
        sku:'PRIVATE-SALE',category:'Boshqa',updated_at:'2026-12-19T00:00:00Z'}
    ],
    tbg_catalog_settings:[{id:1,phone:'+998901234567',telegram:'garden_test',updated_at:'2026-12-19T00:00:00Z'}]
  };
  let session=null,authCallback=null,failWrite=null,writeNumber=0,holdPrivate=false,holdWriteTable=null;
  const pendingPrivate=[],pendingWrites=[];
  class Query {
    constructor(table){this.table=table;this.op='select';this.filters=[];this.sorts=[];this.singleMode='';}
    select(columns,options){this.columns=columns;this.count=options?.count;return this;}
    eq(key,value){this.filters.push(row=>row[key]===value);return this;}
    is(key,value){return this.eq(key,value);}
    gt(key,value){this.filters.push(row=>row[key]>value);return this;}
    order(key,options={}){this.sorts.push([key,options.ascending!==false]);return this;}
    limit(n){this.take=n;return this;}
    range(a,b){this.slice=[a,b];return this;}
    single(){this.singleMode='single';return this;}
    maybeSingle(){this.singleMode='maybe';return this;}
    insert(payload){this.op='insert';this.payload=plain(payload);return this;}
    update(payload){this.op='update';this.payload=plain(payload);return this;}
    then(resolve,reject){return this.execute().then(resolve,reject);}
    async execute(){
      if(this.op==='select'&&this.table==='tbg_plants'&&this.take===250&&holdPrivate){
        const snapshot=plain(tables[this.table]);
        return new Promise(resolve=>pendingPrivate.push(()=>resolve({data:snapshot,error:null})));
      }
      let rows=(tables[this.table]||[]).filter(row=>this.filters.every(fn=>fn(row)));
      let acknowledgementError=null;
      if(this.op!=='select'){
        writeNumber++;
        writes.push({table:this.table,operation:this.op,payload:plain(this.payload)});
        if(failWrite && (failWrite.at==null || failWrite.at===writeNumber)){
          const failure=failWrite;failWrite=null;
          if(failure.afterCommit)acknowledgementError=failure.error;
          else return {data:null,error:failure.error};
        }
        if(this.op==='insert'){
          const row={created_at:'2026-12-19T01:00:00Z',sync_revision:1,...this.payload};
          if((tables[this.table]||[]).some(x=>x.id===row.id))return {data:null,error:{code:'23505'}};
          tables[this.table].push(row);rows=[row];
        }else rows.forEach(row=>{Object.assign(row,this.payload);if('sync_revision'in row)row.sync_revision++;row.updated_at='2026-12-19T01:00:'+String(writeNumber).padStart(2,'0')+'Z';});
      }
      if(acknowledgementError)return {data:null,error:acknowledgementError};
      const count=rows.length;
      for(const [key,ascending] of this.sorts.slice().reverse())rows.sort((a,b)=>String(a[key]).localeCompare(String(b[key]))*(ascending?1:-1));
      if(this.take)rows=rows.slice(0,this.take);
      if(this.slice)rows=rows.slice(this.slice[0],this.slice[1]+1);
      let result;
      if(this.singleMode){
        if(rows.length!==1 && !(this.singleMode==='maybe'&&rows.length===0))return {data:null,error:{code:'PGRST116'}};
        result={data:rows[0]?plain(rows[0]):null,error:null};
      }else result={data:plain(rows),count,error:null};
      if(this.op!=='select'&&this.table===holdWriteTable)return new Promise(resolve=>pendingWrites.push(()=>resolve(result)));
      return result;
    }
  }
  const client={from:name=>new Query(name),auth:{
    onAuthStateChange(fn){authCallback=fn;return {data:{subscription:{unsubscribe(){authCallback=null;}}}};},
    async signInWithPassword({email,password}){
      if(password!=='fixture')return {error:{code:'invalid_credentials'}};
      session={user:{id:userId,email,email_confirmed_at:'2026-01-01'}};
      return {data:{session},error:null};
    },
    async getSession(){return {data:{session},error:null};},
    async getUser(){return {data:{user:session?.user||null},error:null};},
    async signOut(){session=null;authCallback?.('SIGNED_OUT',null);return {error:null};}
  }};
  w.supabase={createClient:()=>client};
  w.fetch=async url=>{
    const name=String(url).split('/').pop();
    let data;
    if(name==='tbg_public_plants_v1')data=tables.tbg_plants.filter(p=>p.status==='published').map(p=>{
      const value={...p,botanical_extra:{...p.botanical_extra}};
      delete value.created_by;delete value.laboratory_id;delete value.status;delete value.botanical_extra.by;return value;
    }).sort((a,b)=>a.id.localeCompare(b.id));
    else if(name==='tbg_public_catalog_v1')data={settings:tables.tbg_catalog_settings[0],products:tables.tbg_catalog_products.filter(p=>p.active)};
    else throw Error('Unexpected network request '+url);
    return {ok:true,status:200,json:async()=>plain(data)};
  };
  const run=(code,name)=>vm.runInContext(code,context,{filename:name});
  const file=name=>run(fs.readFileSync(path.join(directory,name),'utf8'),name);
  file('shared-config.js');file('shared-data.js');file('ui-32.js');
  for(const [i,script] of [...w.document.scripts].entries()){
    if(!script.src && script.textContent.trim())run(script.textContent,'index-inline-'+i+'.js');
  }
  file('staff-31.js');file('shared-ui.js');
  const $=id=>w.document.getElementById(id);
  const evaluate=code=>run(code,'test-read.js');
  async function settle(predicate=()=>true){
    for(let i=0;i<40;i++){await later();if(predicate()){await later();return;}}
    throw Error('Fixture did not settle');
  }
  await settle(()=>w.GardenData.getState().status==='live'&&!$('cloudConnectButton').disabled);
  async function login(id=userId){
    session={user:{id,email:id===userId?'first@example.test':'second@example.test',email_confirmed_at:'2026-01-01'}};
    await w.GardenCloud.refreshAccount();
    await settle(()=>Boolean(w.GardenCloud.getSessionContext()));
    $('editorMode').click();
    await settle(()=>$('registryBody').textContent.includes('PRIVATE DRAFT TREE'));
  }
  async function logout(){await $('cloudSignOut').onclick();await settle(()=>!w.GardenCloud.getSessionContext());}
  return {w,$,tables,alerts,writes,errors,registry,legacy,evaluate,settle,login,logout,
    setFailure(error,at=null,afterCommit=false){failWrite={error,at,afterCommit};},holdPrivate(){holdPrivate=true;},
    releasePrivate(){holdPrivate=false;pendingPrivate.splice(0).forEach(fn=>fn());},pendingPrivate,
    holdWrites(table){holdWriteTable=table;},
    releaseWrites(){holdWriteTable=null;pendingWrites.splice(0).forEach(fn=>fn());},pendingWrites,
    get writeNumber(){return writeNumber;}};
}

test('desktop opens with only public records; local legacy rows never become public automatically',async t=>{
  const f=await fixture(t);
  assert.equal(f.$('total').textContent,'1');
  assert.match(f.$('registryBody').textContent,/PUBLIC OAK/);
  assert.doesNotMatch(f.$('registryBody').textContent,/PRIVATE|Legacy/);
  assert.match(f.$('shopCards').textContent,/PUBLIC SAPLING/);
  assert.doesNotMatch(f.$('shopCards').textContent,/PRIVATE/);
  assert.equal(f.writes.length,0);
  assert.deepEqual(JSON.parse(f.w.localStorage.getItem(KEY)),f.legacy);
  assert.doesNotMatch(f.w.localStorage.getItem(PUBLIC_CACHE),/PRIVATE|created_by|laboratory_id/);
  assert.deepEqual(f.errors,[]);
});

test('staff tools are hidden on first paint and only appear after active staff verification',async t=>{
  const html=fs.readFileSync(path.join(directory,'index.html'),'utf8');
  assert.equal(JSDOM.fragment(html).querySelector('#editorMode').hidden,true);
  const f=await fixture(t),button=f.$('editorMode');
  const visible=()=>f.w.getComputedStyle(button).display!=='none';
  assert.equal(visible(),false);
  f.$('cloudOpen').click();
  assert.ok(f.$('view-cloud').classList.contains('active'));
  assert.ok(!f.$('cloudLoginBox').classList.contains('hidden'));
  async function submit(password){
    f.$('cloudEmail').value='staff@example.test';
    f.$('cloudPassword').value=password;
    await f.$('cloudLoginBox').onsubmit(new f.w.Event('submit'));
  }
  await submit('wrong');
  assert.equal(visible(),false);
  f.tables.tbg_staff[0].active=false;
  await submit('fixture');
  assert.equal(visible(),false);
  await f.logout();
  f.tables.tbg_staff[0].active=true;
  const login=submit('fixture');
  assert.equal(visible(),false);
  await login;
  assert.equal(visible(),true);
  button.click();
  assert.ok(f.$('view-dashboard').classList.contains('active'));
  const logout=f.logout();
  assert.equal(visible(),false);
  await logout;
  assert.equal(visible(),false);
  assert.equal(f.evaluate('editorView'),false);
  assert.deepEqual(f.errors,[]);
});

test('real staff sign-out removes private tree/catalogue DOM and restores public data',async t=>{
  const f=await fixture(t);await f.login();
  f.evaluate("tab('shop-admin')");
  assert.match(f.$('shopDraftList').textContent,/PRIVATE HIDDEN PRODUCT/);
  assert.equal(f.evaluate('data.length'),2);
  assert.doesNotMatch(f.$('shopCards').textContent,/PRIVATE/);
  assert.doesNotMatch(f.w.localStorage.getItem(PUBLIC_CACHE),/PRIVATE/);
  f.$('name').value='PRIVATE UNSAVED TREE';f.$('shopName').value='PRIVATE UNSAVED PRODUCT';
  f.$('shopPhone').value='+998901111111';f.$('shopTelegram').value='PrivateContact';
  f.$('legacyResult').textContent='PRIVATE IMPORT RESULT';
  f.$('reportPrintArea').textContent='PRIVATE REPORT';
  await f.logout();
  assert.equal(f.evaluate('editorView'),false);
  assert.equal(f.evaluate('data.length'),1);
  assert.doesNotMatch(f.$('registryBody').textContent,/PRIVATE/);
  assert.doesNotMatch(f.$('shopDraftList').textContent,/PRIVATE/);
  assert.equal(f.$('cloudPlantsList').textContent,'');
  for(const id of ['name','shopName','shopPhone','shopTelegram'])assert.equal(f.$(id).value,'',id);
  for(const id of ['legacyResult','reportPrintArea','shopDraftStatus'])assert.equal(f.$(id).textContent,'',id);
  assert.deepEqual(f.errors,[]);
});

test('failed plant save preserves the form and local backup; success is a server draft only',async t=>{
  const f=await fixture(t);await f.login();
  f.$('name').value='SERVER DRAFT NEW';f.$('inv').value='NEW-1';
  f.setFailure({code:'42501'});
  await f.$('form').onsubmit({preventDefault(){}});
  assert.equal(f.$('name').value,'SERVER DRAFT NEW');
  assert.equal(f.tables.tbg_plants.length,2);
  assert.ok(f.alerts.some(x=>x.includes('ruxsat')));
  assert.deepEqual(JSON.parse(f.w.localStorage.getItem(KEY)),f.legacy);
  await f.$('form').onsubmit({preventDefault(){}});await f.settle();
  const saved=f.tables.tbg_plants.find(x=>x.scientific_name==='SERVER DRAFT NEW');
  assert.equal(saved.status,'draft');assert.equal(saved.created_by,userId);
  assert.equal(saved.latitude,null);assert.equal(saved.longitude,null);
  assert.equal(f.$('name').value,'');
  assert.doesNotMatch(f.w.localStorage.getItem(PUBLIC_CACHE),/SERVER DRAFT NEW/);
  assert.deepEqual(JSON.parse(f.w.localStorage.getItem(KEY)),f.legacy);
  assert.deepEqual(f.errors,[]);
});

test('desktop plant edit detects a changed server revision without overwriting newer values',async t=>{
  const f=await fixture(t);await f.login();
  f.evaluate("edit(byId('"+privateId+"'))");
  f.$('name').value='STALE EDIT';
  f.tables.tbg_plants.find(x=>x.id===privateId).sync_revision=2;
  await f.$('form').onsubmit({preventDefault(){}});
  assert.equal(f.tables.tbg_plants.find(x=>x.id===privateId).scientific_name,'PRIVATE DRAFT TREE');
  assert.equal(f.$('name').value,'STALE EDIT');
  assert.ok(f.alerts.some(x=>x.includes('boshqa xodim')));
  assert.deepEqual(f.errors,[]);
});

test('a delayed private read cannot repopulate the visitor view after sign-out',async t=>{
  const f=await fixture(t);await f.login();
  f.holdPrivate();f.w.dispatchEvent(new f.w.Event('focus'));
  await f.settle(()=>f.pendingPrivate.length>0);
  await f.logout();f.releasePrivate();await f.settle();
  assert.equal(f.evaluate('data.length'),1);
  assert.doesNotMatch(f.$('registryBody').textContent,/PRIVATE/);
  assert.doesNotMatch(f.$('shopDraftList').textContent,/PRIVATE/);
  assert.doesNotMatch(f.w.localStorage.getItem(PUBLIC_CACHE),/PRIVATE/);
  assert.deepEqual(f.errors,[]);
});

test('partial legacy import retries idempotently and leaves originals and publication state intact',async t=>{
  const f=await fixture(t);await f.login();
  f.setFailure({name:'TypeError'},f.writeNumber+2);
  await f.$('legacyPlantsImport').onclick();
  assert.equal(f.tables.tbg_plants.filter(x=>x.scientific_name.startsWith('Legacy')).length,1);
  assert.match(f.$('legacyResult').textContent,/1 ta ko‘chirildi/);
  await f.$('legacyPlantsImport').onclick();
  const imported=f.tables.tbg_plants.filter(x=>x.scientific_name.startsWith('Legacy'));
  assert.equal(imported.length,2);assert.equal(new Set(imported.map(x=>x.id)).size,2);
  assert.ok(imported.every(x=>x.status==='draft'&&x.photo_url===''));
  assert.match(f.$('cloudPlantsList').textContent,/Legacy first tree/);
  assert.match(f.$('cloudPlantsList').textContent,/Legacy second tree/);
  assert.deepEqual(JSON.parse(f.w.localStorage.getItem(KEY)),f.legacy);
  assert.doesNotMatch(f.w.localStorage.getItem(PUBLIC_CACHE),/Legacy/);
  assert.deepEqual(f.errors,[]);
});

test('lost import acknowledgement does not duplicate a server-committed row on retry',async t=>{
  const f=await fixture(t);await f.login();
  f.setFailure({name:'TypeError'},f.writeNumber+1,true);
  await f.$('legacyPlantsImport').onclick();
  assert.equal(f.tables.tbg_plants.filter(x=>x.scientific_name.startsWith('Legacy')).length,1);
  assert.match(f.$('legacyResult').textContent,/Server tasdig‘i olinmadi/);
  await f.$('legacyPlantsImport').onclick();
  const imported=f.tables.tbg_plants.filter(x=>x.scientific_name.startsWith('Legacy'));
  assert.equal(imported.length,2);assert.equal(new Set(imported.map(x=>x.id)).size,2);
  assert.ok(imported.every(x=>x.status==='draft'));
  assert.deepEqual(JSON.parse(f.w.localStorage.getItem(KEY)),f.legacy);
  assert.doesNotMatch(f.w.localStorage.getItem(PUBLIC_CACHE),/Legacy/);
  assert.deepEqual(f.errors,[]);
});

test('legacy catalogue retry retains two unique hidden server rows and unchanged local originals',async t=>{
  const f=await fixture(t);await f.login();
  const legacy={settings:{phone:'+998901234567',telegram:'garden_test'},products:[
    {id:'legacy-product-one',name:'LEGACY PRIVATE FIRST',price:25000,stock:3,sku:'LEGACY-1',active:true},
    {id:'legacy-product-two',name:'LEGACY PRIVATE SECOND',price:35000,stock:4,sku:'LEGACY-2',active:true}
  ]};
  f.w.localStorage.setItem(SHOP_KEY,JSON.stringify(legacy));
  f.setFailure({name:'TypeError'},f.writeNumber+2);
  await f.$('legacyCatalogImport').onclick();
  assert.equal(f.tables.tbg_catalog_products.filter(x=>x.name.startsWith('LEGACY')).length,1);
  await f.$('legacyCatalogImport').onclick();
  const imported=f.tables.tbg_catalog_products.filter(x=>x.name.startsWith('LEGACY'));
  assert.equal(imported.length,2);assert.equal(new Set(imported.map(x=>x.id)).size,2);
  assert.ok(imported.every(x=>x.active===false));
  assert.deepEqual(JSON.parse(f.w.localStorage.getItem(SHOP_KEY)),legacy);
  const backup=JSON.parse(await f.evaluate('backupJson()'));
  assert.deepEqual(backup.objects,f.legacy);
  assert.deepEqual(backup.shopDraft,legacy);
  assert.doesNotMatch(JSON.stringify(backup),/PRIVATE HIDDEN PRODUCT|PRIVATE DRAFT TREE/);
  assert.doesNotMatch(f.$('shopCards').textContent,/LEGACY/);
  assert.doesNotMatch(f.w.localStorage.getItem(PUBLIC_CACHE),/LEGACY/);
  assert.deepEqual(f.errors,[]);
});

test('late contact-save response cannot discard edits after the same account signs in again',async t=>{
  const f=await fixture(t);await f.login();
  f.$('shopPhone').value='+998901111111';
  f.$('shopPhone').dispatchEvent(new f.w.Event('input',{bubbles:true}));
  f.holdWrites('tbg_catalog_settings');
  const oldSave=f.$('shopContactsSave').onclick();
  await f.settle(()=>f.pendingWrites.length===1);
  await f.logout();await f.login();
  f.$('shopPhone').value='+998992222222';f.$('shopTelegram').value='NewContact';
  f.$('shopPhone').dispatchEvent(new f.w.Event('input',{bubbles:true}));
  f.$('shopTelegram').dispatchEvent(new f.w.Event('input',{bubbles:true}));
  f.releaseWrites();await oldSave;await f.settle();
  assert.equal(f.$('shopPhone').value,'+998992222222');
  assert.equal(f.$('shopTelegram').value,'NewContact');
  assert.deepEqual(f.errors,[]);
});
