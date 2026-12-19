const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
let JSDOM,VirtualConsole;
try{({JSDOM,VirtualConsole}=require('jsdom'));}
catch{({JSDOM,VirtualConsole}=require(path.join(process.env.TBG_TEST_RUNTIME||path.resolve(__dirname,'../../test_runtime'),'node_modules/jsdom')));}
const root=path.resolve(__dirname,'..');
const problems=[];
const vc=new VirtualConsole();vc.on('jsdomError',e=>problems.push(e.message));
const dom=new JSDOM(fs.readFileSync(path.join(root,'mobile.html'),'utf8'),{
 url:'https://appassets.androidplatform.net/assets/mobile.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc});
const w=dom.window,frames=new Map();let raf=0,listener,watchCount=0;
w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
w.ResizeObserver=class{observe(){}disconnect(){}};
w.requestAnimationFrame=fn=>{const id=++raf;frames.set(id,fn);return id};w.cancelAnimationFrame=id=>frames.delete(id);
Object.defineProperties(w.HTMLElement.prototype,{
 clientWidth:{get(){return this.hidden?0:412}},clientHeight:{get(){return this.hidden?0:500}},
 offsetHeight:{get(){return this.id==='top'?60:this.id==='dock'?64:this.id==='dataStatus'?37:500}}
});
w.HTMLElement.prototype.getBoundingClientRect=function(){return {x:0,y:0,left:0,top:0,right:412,bottom:500,width:412,height:500}};
w.HTMLElement.prototype.scrollIntoView=function(){};
w.HTMLCanvasElement.prototype.setPointerCapture=function(){};
w.HTMLCanvasElement.prototype.getContext=function(){
 const own={canvas:this,measureText:text=>({width:String(text).length*7}),getImageData:(x,y,width,height)=>({data:new Uint8ClampedArray(Math.max(4,width*height*4))}),
 createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),createPattern:()=>({})};
 return new Proxy(own,{get(target,key){return key in target?target[key]:()=>{}},set(target,key,value){target[key]=value;return true}});
};
w.navigator.geolocation={watchPosition(){watchCount++;return watchCount},clearWatch(){}};
w.GardenData={subscribe(fn){listener=fn},start(){},refresh:async()=>{}};
try{
 for(const script of w.document.querySelectorAll('script[src]')){
  const name=script.getAttribute('src');if(name==='shared-config.js'||name==='shared-data.js')continue;
  w.eval(fs.readFileSync(path.join(root,name),'utf8')+'\n//# sourceURL='+name);
 }
 assert.equal(typeof listener,'function');
 const first={plants:[],catalog:{products:[],settings:{}},status:'loading',updatedAt:null,revision:0};
 const query=selector=>w.document.querySelector(selector);
 listener(first);
 const catalogInput=query('#catalog input');
 catalogInput.value='Ko‘chat';catalogInput.dispatchEvent(new w.Event('input'));
 listener({...first,status:'error',errorKind:'inactive'});
 assert.equal(query('#catalog input'),catalogInput);
 for(const selector of ['#cards .empty-state','#catalog .empty-state','#syncText'])assert.match(query(selector).textContent,/faollashtirilmagan/);
 const language=query('#language');
 language.value='ru';language.dispatchEvent(new w.Event('change'));
 listener({...first,status:'error',errorKind:'denied'});
 assert.match(query('#catalog .empty-state').textContent,/Доступ к данным запрещён/);
 language.value='en';language.dispatchEvent(new w.Event('change'));
 listener({...first,status:'error',errorKind:'network'});
 assert.match(query('#cards .empty-state').textContent,/Check your connection/);
 language.value='uz';language.dispatchEvent(new w.Event('change'));
 const plants=[{id:'tree-1',name:'Ginkgo biloba L.',uzName:'Ginkgo',family:'Ginkgoaceae',inv:'001',lat:41.343,lng:69.315},
  {id:'tree-2',name:'Acer campestre',uzName:'Zarang',lat:41.344,lng:69.314},{id:'tree-3',name:'No location',lat:null,lng:null}];
 const catalog={settings:{phone:'+998901234567',telegram:'garden_bot'},products:[{id:'shop-1',name:'Ko‘chat',active:true,price:100000,stock:3}]};
 listener({plants,catalog,status:'live',updatedAt:'2026-12-19T08:00:00Z',revision:1});
 const shadow=w.document.getElementById('walkMount').shadowRoot;
 assert.equal(shadow.getElementById('localSelect').options.length,4);
 assert.equal(w.document.querySelectorAll('#cards article').length,3);
 assert.equal(w.document.querySelectorAll('#catalog article').length,1);
 const search=query('#catalog input');
 assert.equal(search.value,'Ko‘chat');
 listener({plants,catalog,status:'loading',updatedAt:'2026-12-19T08:00:00Z',revision:1});
 listener({plants,catalog,status:'offline',errorKind:'denied',updatedAt:'2026-12-19T08:00:00Z',revision:1});
 assert.equal(query('#catalog input'),search);
 assert.equal(query('#catalog article').hidden,false);
 assert.match(query('#syncText').textContent,/ruxsat berilmadi.*Saqlangan nusxa/);
 assert.equal(w.document.querySelectorAll('#dock [data-screen]').length,4);
 assert.equal(watchCount,0,'sync must not start GPS automatically');
 const route=[...w.document.querySelectorAll('#cards button')].find(x=>x.textContent==='Yo‘nalish');route.click();
 assert.equal(shadow.getElementById('localLabel').textContent.includes('Ginkgo'),true);
 listener({plants:[plants[1]],catalog,status:'live',updatedAt:'2026-12-19T08:01:00Z',revision:2});
 assert.equal(w.document.querySelectorAll('#cards article').length,1);
 assert.equal(shadow.getElementById('localSelect').options.length,2);
 assert.equal(shadow.getElementById('problem').hidden,false,'removed selected tree must clear its route');
 assert.equal(watchCount,0);
 const queued=[...frames.values()];frames.clear();for(const f of queued)f(16);
 assert.deepEqual(problems,[]);
 console.log(JSON.stringify({passed:true,realDOM:true,canvasSimulated:true,browserRendered:false,checks:['full mobile initialization','shared records in all views','four visitor tabs','no automatic GPS start','selected tree routing','selected tree deletion','layout callbacks']},null,2));
}catch(e){console.error(JSON.stringify({passed:false,error:e.message,stack:String(e.stack).split('\n').slice(0,6),problems},null,2));process.exitCode=1}
finally{dom.window.close()}
