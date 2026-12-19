'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const text=fs.readFileSync(path.join(__dirname,'../staff-31.js'),'utf8');
const project='https://kiravyopkjjtxqkioyes.supabase.co';
const validation=text.split('// Shared plant validation: start.')[1].split('\n').slice(1).join('\n').split('// Shared plant validation: end.')[0];
const sandbox={URL,TextEncoder,project};
vm.createContext(sandbox);vm.runInContext(validation,sandbox);
const plain=value=>JSON.parse(JSON.stringify(value));
const normalize=value=>plain(sandbox.normalizePlant({scientific_name:'Quercus robur L.',...value}));

test('blank coordinates remain null; zero is a real coordinate',()=>{
  assert.equal(normalize({latitude:'',longitude:''}).latitude,null);
  const row=normalize({latitude:0,longitude:'0'});
  assert.equal(row.latitude,0);assert.equal(row.longitude,0);
});
test('valid tree fields preserve precision and explicit public image',()=>{
  const row=normalize({latitude:'41.3441234',longitude:'69.3154567',family:' Fagaceae ',
    description:' Botanical description ',plant_kind:'Daraxt',
    photo_url:project+'/storage/v1/object/public/trees/oak.jpg'});
  assert.equal(row.latitude,41.3441234);assert.equal(row.longitude,69.3154567);
  assert.equal(row.family,'Fagaceae');assert.equal(row.description,'Botanical description');
  assert.equal(row.photo_url,project+'/storage/v1/object/public/trees/oak.jpg');
});
test('partial, invalid, infinite and outside-world coordinates are rejected',()=>{
  for(const row of [{latitude:1},{longitude:1},{latitude:91,longitude:0},
    {latitude:0,longitude:-181},{latitude:Infinity,longitude:1},
    {latitude:'NaN',longitude:1},{latitude:'0x20',longitude:1},
    {latitude:true,longitude:1}])assert.throws(()=>normalize(row));
});
test('photo sources cannot escape the public project storage contract',()=>{
  for(const value of ['http://example.com/a.jpg','https://example.com/a.jpg',
    'javascript:alert(1)','data:image/svg+xml;base64,AAAA',
    project+'/storage/v1/object/private/trees/a.jpg',
    project+'/storage/v1/object/public/trees/a.jpg?token=private',
    project+'/storage/v1/object/public/trees/a.jpg#x',
    project+'/storage/v1/object/public/trees/a.jpg?',
    'https://user:password@kiravyopkjjtxqkioyes.supabase.co/storage/v1/object/public/a.jpg',
    project+'/storage/v1/object/public/../private/a.jpg'])
    assert.equal(sandbox.validPlantImage(value),false,value);
});
test('JPEG PNG WebP data images are allowed within the size limit',()=>{
  for(const kind of ['jpeg','png','webp'])
    assert.equal(normalize({photo_url:'data:image/'+kind+';base64,AAAA'}).photo_url,
      'data:image/'+kind+';base64,AAAA');
  assert.throws(()=>normalize({photo_url:'data:image/jpeg;base64,'+'A'.repeat(600001)}));
});
test('storage URL cannot carry raw attribute quotes or noncanonical path characters',()=>{
  for(const suffix of ['x" onerror="alert(1).jpg',"x'file.jpg",'x<file>.jpg','x\\file.jpg','x/../file.jpg'])
    assert.equal(sandbox.validPlantImage(project+'/storage/v1/object/public/trees/'+suffix),false);
});
test('field and UTF-8 payload limits fail before sending writes',()=>{
  assert.throws(()=>normalize({scientific_name:'ab'}));
  assert.throws(()=>normalize({inventory_code:'x'.repeat(101)}));
  assert.throws(()=>normalize({description:'x'.repeat(4001)}));
  assert.throws(()=>normalize({botanical_extra:[]}));
  assert.throws(()=>normalize({botanical_extra:new Date('2026-01-01')}));
  assert.throws(()=>normalize({botanical_extra:{note:'界'.repeat(6000)}}));
  const cycle={};cycle.self=cycle;assert.throws(()=>normalize({botanical_extra:cycle}));
});
test('normalizer cannot set identity, role, publication status or revision',()=>{
  const row=normalize({id:'evil',status:'published',created_by:'another-user',
    laboratory_id:'another-lab',sync_revision:10,role:'super_admin',
    botanical_extra:{age:20,by:'Private planter name'}});
  for(const key of ['id','status','created_by','laboratory_id','sync_revision','role'])
    assert.equal(Object.hasOwn(row,key),false);
  assert.equal(row.botanical_extra.age,20);
  assert.equal(row.botanical_extra.by,'Private planter name');
});
test('tree GPS capture requires fresh data and at most 20 metres of uncertainty',()=>{
  const now=1800000000000;
  const fix=(accuracy,timestamp=now)=>({timestamp,coords:{latitude:41.344,longitude:69.315,accuracy}});
  assert.equal(sandbox.readTreeCapture(fix(20),now).accuracy,20);
  for(const accuracy of [21,150,0,NaN,Infinity])
    assert.throws(()=>sandbox.readTreeCapture(fix(accuracy),now));
  assert.throws(()=>sandbox.readTreeCapture(fix(12,now-30001),now));
  assert.throws(()=>sandbox.readTreeCapture(fix(12,now+5001),now));
  assert.throws(()=>sandbox.readTreeCapture({coords:fix(12).coords},now));
});

function extract(name,next){
  return text.slice(text.indexOf('  function '+name+'('),text.indexOf('  function '+next+'('));
}
test('startup uses a valid fixed-project saved key, then the bundled public key',()=>{
  const s={project,atob};vm.createContext(s);
  vm.runInContext(extract('validPublicKey','savedConfig')+extract('initialPublicKey','openWorkspace'),s);
  const saved='sb_publishable_abcdefghijklmnop',bundled='sb_publishable_qrstuvwxyzABCDEF';
  assert.equal(s.initialPublicKey({url:project,key:saved},{url:project,publicKey:bundled}),saved);
  assert.equal(s.initialPublicKey({}, {url:project,publicKey:bundled}),bundled);
  assert.equal(s.initialPublicKey({url:'https://another.supabase.co',key:saved},{url:project,publicKey:bundled}),bundled);
  assert.equal(s.initialPublicKey({url:project,key:'sb_secret_not_public'},{url:project,publicKey:bundled}),bundled);
  assert.equal(s.initialPublicKey({}, {url:'https://another.supabase.co',publicKey:bundled}),'');
});
function sessionFixture(){
  const events=[];
  const s={client:{auth:{secret:'not-an-event-field'}},user:null,staff:null,
    window:{dispatchEvent:e=>events.push(e)},CustomEvent:class{constructor(type,o){this.type=type;this.detail=o.detail;}}};
  vm.createContext(s);
  const roles=text.slice(text.indexOf('  const signedIn ='),text.indexOf('  const labName ='));
  vm.runInContext(roles+extract('getSessionContext','accountChanged')+
    extract('accountChanged','sharedChanged'),s);
  return {s,events,set(role='researcher',active=true,confirmed=true){
    s.user={id:'user-1',email:'employee@example.test',email_confirmed_at:confirmed?'2026-01-01':null,access_token:'never-copy'};
    s.staff={id:'user-1',role,active,laboratory_id:'lab-1'};
  }};
}
test('session bridge stays closed until a verified active staff profile exists',()=>{
  const f=sessionFixture();assert.equal(f.s.getSessionContext(),null);
  f.set('researcher',false);assert.equal(f.s.getSessionContext(),null);
  f.set('researcher',true,false);assert.equal(f.s.getSessionContext(),null);
  f.set();f.s.staff.id='different-user';assert.equal(f.s.getSessionContext(),null);
});
test('session bridge separates plant and catalog write roles',()=>{
  const f=sessionFixture();
  f.set('researcher');assert.equal(f.s.getSessionContext().canWrite,true);
  assert.equal(f.s.getSessionContext().canManageCatalog,false);
  f.set('sales_manager');assert.equal(f.s.getSessionContext().canWrite,false);
  assert.equal(f.s.getSessionContext().canManageCatalog,true);
  f.set('super_admin');assert.equal(f.s.getSessionContext().admin,true);
  assert.equal(f.s.getSessionContext().canWrite,true);
  assert.equal(f.s.getSessionContext().canManageCatalog,true);
});
test('account events have no client or token and returned profile is a copy',()=>{
  const f=sessionFixture();f.set();const context=f.s.getSessionContext();
  context.staff.role='super_admin';assert.equal(f.s.staff.role,'researcher');
  f.s.accountChanged();const detail=plain(f.events[0].detail);
  assert.equal(Object.hasOwn(detail,'client'),false);
  assert.deepEqual(detail.user,{id:'user-1',email:'employee@example.test'});
  assert.equal(JSON.stringify(detail).includes('never-copy'),false);
  f.s.staff=null;f.s.accountChanged();assert.equal(f.events[1].detail,null);
});
test('plant update compares revision rather than putting image payload in filters',()=>{
  const calls=[],q={};
  for(const method of ['update','eq','is','select','single'])q[method]=(...args)=>{calls.push([method,...args]);return q;};
  const s={client:{from:name=>{calls.push(['from',name]);return q;}},plantFields:'fields'};
  vm.createContext(s);
  vm.runInContext(extract('originalValues','updatePlant')+extract('updatePlant','form'),s);
  s.updatePlant({description:'changed'},{id:'plant-1',status:'draft',created_by:'user-1',laboratory_id:'lab-1',sync_revision:7,photo_url:'large-photo'});
  assert.ok(calls.some(c=>c[0]==='eq'&&c[1]==='sync_revision'&&c[2]===7));
  assert.equal(calls.some(c=>['photo_url','description','botanical_extra'].includes(c[1])),false);
});
