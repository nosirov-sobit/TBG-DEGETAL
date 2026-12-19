'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../walk-32.js'),'utf8');
function part(a,b){const x=source.indexOf(a),y=source.indexOf(b,x);assert.ok(x>=0&&y>x);return source.slice(x,y);}
function fixture(){
 const elements=new Map(),dots=[],selected=[],centres=[];
 const el=id=>{if(!elements.has(id))elements.set(id,{options:[],hidden:false,value:'',replaceChildren(...items){this.options=items},add(item){this.options.push(item)}});return elements.get(id);};
 const canvas={setTransform(){},drawImage(){},measureText:t=>({width:t.length*7}),fill(){},fillText(){}};
 let plans=0,paints=0;
 const ctx={console,Math,Number,JSON,Set,Array,
  localList:[],localStop:null,registryFocus:null,target:0,showSamples:false,options:{onRegistrySelect:id=>selected.push(id)},
  W:1000,H:1000,dpr:1,PX:1.79,scale:1,tabMode:'trip',view4:false,foot:null,route:null,
  c:canvas,main:canvas,back:{},hit:[],picking:false,destinationPicking:false,drag:null,
  live:{fix:{point:[10,20],accuracy:12},following:true,setFollow(value){this.following=value}},
  L:key=>key,$:el,Option:class{constructor(text,value){this.text=text;this.value=value}},
  shortName:(s,n)=>s.slice(0,n),project:p=>p.slice(),
  dot(point){dots.push(Array.from(point));},capsule(){},drawLiveMarker(){},
  plan(){plans++;},showTab(){},drawBase(){paints++;},camera(){},mode(){},centerAt:p=>centres.push(Array.from(p)),
  cv:{getBoundingClientRect:()=>({left:0,top:0})}
 };
 vm.createContext(ctx);
 vm.runInContext(part('function xy([lon,lat]){','const pts='),ctx);
 vm.runInContext(part('function chooseRegistry(id){',"$('localSelect').onchange="),ctx);
 vm.runInContext(part('function drawRegistryMarkers(){','function drawLiveMarker(){'),ctx);
 vm.runInContext(part('function paint(){','// Seeded miniature tree crowns.'),ctx);
 vm.runInContext(part('cv.onpointerup=e=>{','cv.onpointercancel='),ctx);
 return {ctx,dots,selected,centres,elements,get plans(){return plans},get paints(){return paints}};
}
const a={id:'a',name:'Acer campestre',uzName:'Zarang',point:[69.314,41.344],inv:'0001'};
const b={id:'b',name:'Ginkgo biloba',point:[69.317,41.342]};

test('actual no-route paint draws every valid registry coordinate, not only the selected tree',()=>{
 const f=fixture(),c=f.ctx;c.refreshRegistry([a,b,{id:'c',name:'No point',point:[null,null]}]);c.paint();
 assert.equal(c.localList.length,3);assert.equal(f.dots.length,2);
 assert.deepEqual(f.dots[0],Array.from(c.xy(a.point)));assert.deepEqual(f.dots[1],Array.from(c.xy(b.point)));
 assert.deepEqual(Array.from(c.hit,x=>x.recordId),['a','b']);
 assert.equal(c.localList[2].loc,null);
});

test('marker clicks use stable record IDs after the list order changes',()=>{
 const f=fixture(),c=f.ctx;c.refreshRegistry([a,b]);c.refreshRegistry([b,a]);c.paint();
 const position=c.xy(a.point);c.drag={moved:0};c.cv.onpointerup({clientX:position[0],clientY:position[1]});
 assert.deepEqual(f.selected,['a']);assert.equal(c.target,0,'opening a passport does not silently switch active route');
});

test('registry updates and deletions reconcile the selected destination instead of duplicating it',()=>{
 const f=fixture(),c=f.ctx;c.refreshRegistry([a,b]);c.chooseRegistry('a');
 c.refreshRegistry([{...a,name:'Acer updated',point:[69.315,41.345]},b]);
 assert.equal(c.localList.length,2);assert.equal(c.localStop.id,'a');assert.equal(c.localStop.latin,'Acer updated');
 assert.equal(f.plans,2);
 c.refreshRegistry([]);assert.equal(c.localList.length,0);assert.equal(c.localStop.removed,true);assert.equal(c.registryFocus,null);
 assert.equal(f.plans,3);c.paint();assert.equal(c.hit.length,0);
});

test('focusing a tree uses its raw coordinate and does not overwrite current GPS or route destination',()=>{
 const f=fixture(),c=f.ctx;c.refreshRegistry([a]);const fix=structuredClone(c.live.fix),target=c.target;
 assert.equal(c.focusRegistry('a'),true);
 assert.deepEqual(f.centres[0],Array.from(c.xy(a.point)));assert.deepEqual(c.live.fix,fix);
 assert.equal(c.target,target);assert.equal(c.live.following,false);assert.equal(c.focusRegistry('missing'),false);
});

test('registry input validation rejects malformed points while preserving readable records and deduplicates IDs',()=>{
 const f=fixture(),c=f.ctx;c.refreshRegistry([a,a,{id:'p',name:'Pole',point:[69,90]},{id:'n',name:'Missing',lat:null,lng:null},{id:'s',name:'Strings',lat:'41',lng:'69'},null]);
 assert.equal(c.localList.length,4);assert.equal(c.localList.filter(r=>r.loc).length,1);
 c.refreshRegistry([{id:7,name:'Numeric ID',lat:41.343,lng:69.315}]);c.chooseRegistry(7);assert.equal(c.localStop.id,'7');
});
