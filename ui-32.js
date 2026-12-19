/* Garden 3.2. Keep the database vocabulary, IDs and form values independent
   of the current interface language. No automatic translation service. */
(()=>{
 'use strict';
 const dictionary=window.gardenWords||{}, translations=new Map(Object.entries(dictionary));
 const languages=['uz','ru','en'], pref='tbb.walk.language';
 const attrs=['placeholder','title','aria-label','alt'];
 const remember=new WeakMap(),fields=new WeakMap();
 const buttons=Array.from(document.querySelectorAll('[data-language]'));
 let current='uz', idx=-1, walker=null;
 const normalize=s=>s.replace(/\s+/g,' ').trim();
 const templates=[];
 for(const [source,values] of translations){
   if(!source.includes('{'))continue;
   const pieces=source.split(/\{\d+\}/);
   const seq=Array.from(source.matchAll(/\{(\d+)\}/g),m=>+m[1]);
   templates.push({pieces,seq,values,length:pieces.join('').length});
 }
 templates.sort((a,b)=>b.length-a.length);
 function match(s,t){
   // Literal delimiters avoid arbitrary backtracking on long form values.
   const p=t.pieces;
   if(s.length<t.length||!s.startsWith(p[0])||!s.endsWith(p[p.length-1]))return null;
   const args=[];let start=p[0].length;
   for(let k=1;k<p.length;k++){
     const end=k===p.length-1?s.length-p[k].length:s.indexOf(p[k],start);
     if(end<start)return null;
     args[t.seq[k-1]]=s.slice(start,end);start=end+p[k].length;
   }
   return args;
 }
 function phrase(s,depth=0){
   if(!s||idx<0||s.length>2600)return s;
   if(translations.has(s))return translations.get(s)[idx];
   if(!/[a-zA-Z‘’]/.test(s))return s;
   for(const t of templates){
     const args=match(s,t);
     if(!args)continue;
     return t.values[idx].replace(/\{(\d+)\}/g,(_,i)=>{
       const a=args[i]??'';
       return depth<2?phrase(a,depth+1):a;
     });
   }
   if(depth<2&&s.includes(' · '))return s.split(' · ').map(part=>phrase(part,depth+1)).join(' · ');
   const sign=s.match(/^([⚠✅❌✓📍🔍📌🧭📏]+\uFE0F?\s*)(.+)$/u);
   return sign&&depth<2?sign[1]+phrase(sign[2],depth+1):s;
 }
 function text(s){
   if(typeof s!=='string'||current==='uz'||!s.trim())return s;
   if(s.includes('\n')&&!translations.has(normalize(s)))return s.split('\n').map(l=>text(l)).join('\n');
   const key=normalize(s),val=phrase(key);
   if(key===val)return s;
   return s.slice(0,s.length-s.trimStart().length)+val+s.slice(s.trimEnd().length);
 }
 function put(node){
   const parent=node.parentElement, actual=node.nodeValue;
   if(!parent||!actual||!actual.trim()||parent.closest('script,style,noscript,textarea,[translate="no"],#walkMount,.brand h1,.cloudInfo strong,#cloudWho,#siteLanguages button,#homeList .card>b,#registryBody td:nth-child(2),#routeInfo>b:first-child,#passportSelect,#navSelect,#monitorSelect,.leaflet-attribution-flag'))return;
   if(parent.classList.contains('cloudInfo'))return;
   const prev=remember.get(node);
   const source=prev&&prev.done===actual?prev.source:actual;
   const done=text(source);
   if(done!==actual){
     // Native option values default to their label. Freeze the original value first.
     if(parent.tagName==='OPTION'&&!parent.hasAttribute('value'))parent.value=parent.value;
     node.nodeValue=done;
   }
   if(done!==source)remember.set(node,{source,done});else remember.delete(node);
 }
 function label(el,attr){
   const value=el.getAttribute(attr);
   if(!value||el.hasAttribute('data-language'))return;
   const values=fields.get(el)||{};
   const prev=values[attr];
   const source=prev&&prev.done===value?prev.source:value;
   const done=text(source);
   if(done!==value)el.setAttribute(attr,done);
   if(done!==source){values[attr]={source,done};fields.set(el,values)}else delete values[attr];
 }
 function scan(root){
   if(!root)return;
   if(root.nodeType===3){put(root);return}
   if(root.nodeType!==1)return;
   const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
   let n;
   while((n=tw.nextNode()))put(n);
   for(const attr of attrs)label(root,attr);
   root.querySelectorAll('[title],[alt],[aria-label],[placeholder]').forEach(el=>{for(const attr of attrs)label(el,attr)});
 }
 const observer=new MutationObserver(records=>{
   if(current==='uz')return;
   for(const r of records){
     if(!r.target.isConnected)continue;
     if(r.type==='attributes')label(r.target,r.attributeName);
     else if(r.type==='characterData')put(r.target);
     else r.addedNodes.forEach(n=>{if(n.isConnected)scan(n)});
   }
 });
 function choose(code,save=true){
   if(!languages.includes(code))return;
   observer.disconnect();
   current=code;idx=languages.indexOf(current)-1;document.documentElement.lang=current;
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===code)));
   if(save)try{localStorage.setItem(pref,code)}catch(_){}
   scan(document.body);
   if(current!=='uz')observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
   if(walker)walker.setLanguage(current);
 }
 function page(id,rows,onMap,preserve=false){
   const walk=id==='nav',wrap=document.querySelector('.wrap');
   wrap.classList.toggle('walk-layout',walk);
   wrap.classList.toggle('distance-layout',id==='distance');
   document.body.classList.toggle('gardenHome',id==='home');
   if(!walk){if(walker)walker.hide(preserve);return}
   if(walker)walker.show();
   else{
     const mount=document.getElementById('walkMount');
     if(!mount)return;
     try{
       walker=window.createGardenWalk(mount,current,()=>window.tab('distance'),onMap);
     }catch(err){
       console.error('Garden navigator',err);
       const note=document.createElement('p');note.textContent='Navigator yuklanmadi. Sahifani yangilang.';
       const back=document.createElement('button');
       back.type='button';back.textContent='Reyestr va tashriflar';
       back.onclick=()=>window.tab('distance');mount.replaceWith(note,back);return;
     }
   }
   walker.refreshRegistry(rows||[]);
 }
 // Localize browser dialogs synchronously. Never modify user responses.
 for(const key of ['alert','confirm','prompt']){
   const original=window[key].bind(window);
   window[key]=(question,...args)=>original(text(question),...args);
 }
 window.GardenUI=Object.freeze({page,scan,text,refreshRegistry(rows){walker?.refreshRegistry(rows)},openNotebook(active){walker?.openNotebook(active)},chooseRegistry(id){walker?.chooseRegistry(id)}});
 buttons.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.language)));
 document.querySelectorAll('button[data-tour]').forEach(b=>{
   const index=Number(b.dataset.tour);
   if(window.createGardenWalk?.leaf)b.firstElementChild.innerHTML=window.createGardenWalk.leaf(index);
   b.addEventListener('click',()=>{
     window.tab('nav');
     if(walker)walker.selectPlant(index);
     if(innerWidth<=760)document.getElementById('view-nav').scrollIntoView({block:'start'});
   });
 });
 let start='uz';try{start=localStorage.getItem(pref)||start}catch(_){}
 choose(languages.includes(start)?start:'uz',false);
})();
