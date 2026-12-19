'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const V=require('../mobile.js');
const code=fs.readFileSync(path.resolve(__dirname,'../mobile.js'),'utf8');
const plant=(id='p1')=>({id,name:'Ginkgo biloba L.',uzName:'Ginkgo',ruName:'Гинкго',family:'Ginkgoaceae',lat:41.343,lng:69.315,inv:'0007',description:'Public record'});
const product=()=>({id:'s1',active:true,name:'Ko‘chat',latin:'Ginkgo biloba',price:100000,stock:0,description:'Tavsif',image:''});

test('visitor plant normalization preserves identity, inventory and coordinate order without inventing missing coordinates',()=>{
 const rows=V.plants([plant(),{...plant(),id:'p2',lat:null,lng:null},{...plant(),id:'p3',point:[NaN,41]},plant(),{...plant(),id:NaN}]);
 assert.equal(rows.length,3);assert.deepEqual(rows[0].point,[69.315,41.343]);assert.equal(rows[0].inv,'0007');
 assert.equal(rows[1].point,null);assert.equal(rows[2].point,null);
 assert.equal(V.name(rows[0],'ru'),'Гинкго');
});

test('visitor images accept embedded image bytes and public storage only',()=>{
 const base='https://kiravyopkjjtxqkioyes.supabase.co';
 assert.equal(V.image(base+'/storage/v1/object/public/plants/a.jpg'),base+'/storage/v1/object/public/plants/a.jpg');
 assert.ok(V.image('data:image/png;base64,aGVsbG8='));
 for(const url of ['javascript:alert(1)','https://example.com/a.jpg',base+'/storage/v1/object/sign/plants/a.jpg',base+'/rest/v1/profiles',base.replace('https:','http:')+'/storage/v1/object/public/a.jpg','data:image/svg+xml;base64,aGVsbG8='])assert.equal(V.image(url),'');
});

test('catalogue keeps zero stock and valid zero values distinct from missing values',()=>{
 const rows=V.products([product(),{...product(),id:'s2',price:0,stock:null},{...product(),id:'s3',active:false}]);
 assert.equal(rows.length,2);assert.equal(rows[0].stock,0);assert.equal(rows[1].price,0);assert.equal(rows[1].stock,null);
});

test('visitor contacts are explicit validated phone and Telegram links',()=>{
 assert.deepEqual(V.contacts({phone:'+998 (90) 123-45-67',telegram:'@garden_bot'}),{phone:'+998901234567',telegram:'https://t.me/garden_bot'});
 assert.equal(V.contacts({telegram:'https://t.me/garden_bot'}).telegram,'https://t.me/garden_bot');
 assert.deepEqual(V.contacts({phone:'tel:123;code=1',telegram:'javascript:alert(1)'}),{phone:'',telegram:''});
});

function domFixture(){
 const ids=new Map(),events={},calls={registry:[],choose:[],focus:[],refresh:0,start:0};
 class E{
  constructor(tag='div',id=''){this.tagName=tag.toUpperCase();this.id=id;this.children=[];this.parentNode=null;this.dataset={};this.attributes={};this.className='';this._text='';this.hidden=false;this.value='';this.open=false;this.scrollTop=0;this.offsetHeight=37;this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};if(id)ids.set(id,this);}
  set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(x=>x.textContent).join('');}
  appendChild(node){node.parentNode=this;this.children.push(node);return node;}append(...nodes){for(const n of nodes)this.appendChild(n);}
  replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes);}
  setAttribute(k,v){this.attributes[k]=String(v);}getAttribute(k){return this.attributes[k]??null;}removeAttribute(k){delete this.attributes[k];}
  get firstElementChild(){return this.children[0]||null;}
  querySelectorAll(selector){const all=this.children.flatMap(c=>[c,...c.querySelectorAll('*')]);return all.filter(x=>selector==='*'||(selector.startsWith('.')?x.className.split(' ').includes(selector.slice(1)):x.tagName===selector.toUpperCase()));}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  addEventListener(){}focus(){}click(){if(!this.disabled)this.onclick?.({target:this});}showModal(){this.open=true;}close(){this.open=false;}
 }
 const body=new E('body'),document={hidden:false,documentElement:{lang:'uz'},getElementById:id=>ids.get(id),createElement:tag=>new E(tag),addEventListener:(key,fn)=>events[key]=fn};
 for(const id of ['top','language','policy','dataStatus','syncText','syncRefresh','surface','walkMount','cards','catalog','more','dock','ask','yes','no'])body.appendChild(new E(['syncRefresh','yes','no'].includes(id)?'button':'div',id));
 const more=ids.get('more');more.appendChild(new E('a'));
 const ask=ids.get('ask');ask.append(new E('strong'),new E('p'));
 const buttons=['map','route','cards','catalog'].map(name=>{const b=new E('button');b.dataset.screen=name;b.appendChild(new E('span'));ids.get('dock').appendChild(b);return b;});
 document.querySelectorAll=selector=>selector==='[data-screen]'?buttons:selector==='#dock span'?buttons.map(b=>b.firstElementChild):[];
 const shadow=new E('shadow');shadow.appendChild(new E('header'));
 const shadowIds=new Map();for(const id of ['here','navStart','pedestrian','deep','walkPassport','passportClose']){const e=new E('button');e.setAttribute('aria-pressed','false');shadowIds.set(id,e);shadow.appendChild(e);}
 shadowIds.get('here').onclick=()=>{};shadowIds.get('walkPassport').hidden=true;
 shadow.getElementById=id=>shadowIds.get(id);const query=shadow.querySelector.bind(shadow);
 shadow.querySelector=selector=>selector==='[data-t="help2"]'?null:query(selector);
 let subscriber;const walker={refreshRegistry:rows=>calls.registry.push(rows),chooseRegistry:id=>calls.choose.push(id),focusRegistry:id=>calls.focus.push(id),setLanguage(){},show(){},hide(){},suspend(){}};
 const context={console,document,Element:E,URL,Intl,Date,localStorage:{getItem(){return null},setItem(){}},
  requestAnimationFrame:fn=>{fn();return 1},addEventListener(){},confirm(){return true},
  createGardenWalk:(mount,lang,open,onMap,options)=>{mount.shadowRoot=shadow;walker.options=options;return walker},
  GardenData:{subscribe(fn){subscriber=fn;},start(){calls.start++;},async refresh(){calls.refresh++;}}};
 context.window=context;vm.createContext(context);vm.runInContext(code,context,{filename:'mobile.js'});
 return {ids,buttons,walker,calls,emit:s=>subscriber(s),E};
}
const snapshot=(plants=[plant()],catalog={settings:{phone:'+998901234567',telegram:'garden_bot'},products:[product()]})=>({plants,catalog,status:'live',updatedAt:'2026-12-19T08:00:00Z',revision:1});

test('actual mobile renderer retains four visitor tabs and renders shared plants/products instead of examples',()=>{
 const f=domFixture();assert.equal(f.buttons.length,4);assert.equal(f.walker.options.showSamples,false);assert.equal(f.calls.start,1);
 assert.doesNotMatch(f.ids.get('cards').textContent,/Quercus|Pinus/);assert.doesNotMatch(f.ids.get('catalog').textContent,/Gortenziya/);
 f.emit(snapshot());
 assert.match(f.ids.get('cards').textContent,/Ginkgo/);assert.match(f.ids.get('cards').textContent,/0007/);
 assert.match(f.ids.get('catalog').textContent,/Hozircha qolmagan/);
 const anchors=f.ids.get('catalog').querySelectorAll('a');
 assert.ok(anchors.some(a=>a.href==='tel:+998901234567'));assert.ok(anchors.some(a=>a.href==='https://t.me/garden_bot'));
 const row=f.calls.registry.at(-1)[0];assert.equal(row.id,'p1');assert.equal(row.point[0],69.315);assert.equal(row.point[1],41.343);
 const actions=f.ids.get('cards').querySelectorAll('button');actions.find(b=>b.textContent==='Xaritada ko‘rish').click();assert.deepEqual(f.calls.focus,['p1']);
 actions.find(b=>b.textContent==='Yo‘nalish').click();assert.deepEqual(f.calls.choose,['p1']);
});

test('status-only sync notifications preserve visible records and search controls',()=>{
 const f=domFixture(),data=snapshot();f.emit(data);
 const input=f.ids.get('cards').querySelector('input'),card=f.ids.get('cards').querySelector('article');
 input.value='Ginkgo';input.oninput();
 f.emit({...data,status:'loading'});
 assert.equal(f.ids.get('cards').querySelector('input'),input);assert.equal(f.ids.get('cards').querySelector('article'),card);
 assert.equal(f.ids.get('syncRefresh').disabled,true);
 f.emit({...data,status:'offline',errorKind:'network'});assert.equal(f.ids.get('cards').querySelector('article'),card);
 assert.match(f.ids.get('syncText').textContent,/Internetni tekshiring.*Saqlangan nusxa/);
 assert.equal(input.value,'Ginkgo');
});

test('a selected deleted plant disappears and no sample replaces its passport',()=>{
 const f=domFixture(),data=snapshot();f.emit(data);f.walker.options.onRegistrySelect('p1');
 f.emit({...data,plants:[],revision:2});
 assert.match(f.ids.get('cards').textContent,/endi reyestrda mavjud emas/);
 assert.equal(f.ids.get('cards').querySelectorAll('article').length,0);assert.equal(f.calls.registry.at(-1).length,0);
 assert.doesNotMatch(f.ids.get('cards').textContent,/Quercus|Pinus/);
});

test('missing location remains a readable passport without a false map action',()=>{
 const f=domFixture();f.emit(snapshot([{...plant(),lat:null,lng:null,name:'<img src=x onerror=alert(1)>',uzName:''}]));
 const cards=f.ids.get('cards');assert.match(cards.textContent,/Lokatsiya hali kiritilmagan/);
 assert.equal(cards.querySelectorAll('img').length,0);assert.equal(cards.querySelectorAll('button').length,0);
 assert.ok(cards.textContent.includes('<img src=x onerror=alert(1)>'),'untrusted name remains text');
});
