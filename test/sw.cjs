const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const events={}, location=new URL('https://nosirov-sobit.github.io/TBG-DEGETAL/service-worker.js');
const pages=new Map();let offline=false;
const cache={put:(k,r)=>pages.set(k,r.clone()),match:k=>pages.get(k)?.clone(),addAll:async assets=>{for(let p of assets)if(p.endsWith('.html'))pages.set(p,new Response('initial'))}, add:async()=>{}};
const self={location,addEventListener:(n,f)=>events[n]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../service-worker.js','utf8'),{URL,self,caches:{open:async()=>cache,keys:async()=>[],match:cache.match},Response,Promise,fetch:async r=>{if(offline)throw Error();return new Response(new URL(r.url).pathname.split('/').pop()||'index.html')}});
(async()=>{
 for(let e of ['install','activate'])await new Promise((ok,fail)=>events[e]({waitUntil:p=>p.then(ok,fail)}));
 async function visit(path){let p;events.fetch({request:{url:new URL(path,location).href,mode:'navigate',method:'GET'},respondWith:q=>p=q});if(p)return (await p).text()}
 for(offline of [false,true]){
   for(let path of ['./','privacy.html','katalog.html','privacy.html#en','katalog.html?lang=ru','index.html?code=temporary','./'])assert.equal(await visit(path),path==='./'?'index.html':path.split(/[?#]/)[0])
 }
 assert.equal(await visit('not-real.html'),undefined);
 assert.deepEqual(Array.from(pages.keys()).sort(),['./index.html','./katalog.html','./privacy.html']);
 console.log('PASS: offline and online navigation, separate pages, no query strings cached');
})().catch(e=>{console.error(e);process.exitCode=1});
