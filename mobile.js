(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.GardenVisitorView=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const origin='https://kiravyopkjjtxqkioyes.supabase.co';
 const clean=(value,limit=500)=>typeof value==='string'?value.slice(0,limit).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim():'';
 function point(row){
  const p=Array.isArray(row?.point)?row.point:[row?.lng,row?.lat];
  return p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<90?p.slice():null;
 }
 function image(value){
  if(typeof value!=='string'||value.length>600000)return '';
  if(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(value))return value;
  try{const u=new URL(value);return u.href===value&&!/[\s<>"'\\]/.test(value)&&u.origin===origin&&!u.username&&!u.password&&!u.hash&&!u.search&&u.pathname.startsWith('/storage/v1/object/public/')?u.href:''}catch(_){return ''}
 }
 function name(row,lang='uz'){
  return clean((lang==='ru'?row.ruName:lang==='en'?row.enName:row.uzName)||row.uzName||row.name,160);
 }
 function plants(rows){
  const seen=new Set();
  return (Array.isArray(rows)?rows:[]).flatMap(row=>{
   if(!row||typeof row!=='object'||(typeof row.id==='number'&&!Number.isFinite(row.id)))return [];
   const id=clean(typeof row.id==='number'?String(row.id):row.id,160);
   if(!id||seen.has(id)||!name(row))return [];
   seen.add(id);
   return [{...row,id,name:clean(row.name,160),uzName:clean(row.uzName,160),
    ruName:clean(row.ruName,160),enName:clean(row.enName,160),family:clean(row.family,160),
    inv:clean(typeof row.inv==='number'?String(row.inv):row.inv,100),kind:clean(row.kind,100),
    description:clean(row.description||row.note,5000),point:point(row),photo:image(row.photo)}];
  });
 }
 function products(rows){
  const seen=new Set();
  return (Array.isArray(rows)?rows:[]).flatMap(row=>{
   if(!row||row.active===false||!clean(row.name,160)||(typeof row.id==='number'&&!Number.isFinite(row.id)))return [];
   const id=clean(typeof row.id==='number'?String(row.id):row.id,160);
   if(!id||seen.has(id))return [];
   seen.add(id);
   return [{...row,id,name:clean(row.name,160),latin:clean(row.latin,160),category:clean(row.category,100),
    description:clean(row.description,2000),size:clean(row.size,100),image:image(row.image),
    price:Number.isFinite(row.price)&&row.price>=0?row.price:null,
    stock:Number.isSafeInteger(row.stock)&&row.stock>=0?row.stock:null}];
  });
 }
 function contacts(settings={}){
  const raw=clean(settings.phone,40),digits=raw.replace(/\D/g,'');
  const phone=/^\+?[0-9 ()-]+$/.test(raw)&&/^\d{9,15}$/.test(digits)?'+'+digits:'';
  const username=clean(settings.telegram,100).replace(/^https:\/\/t\.me\//,'').replace(/^@/,'').replace(/\/$/,'');
  return {phone,telegram:/^[A-Za-z0-9_]{5,32}$/.test(username)?'https://t.me/'+username:''};
 }
 const search=(value)=>clean(value,10000).toLocaleLowerCase().replace(/['‘’ʻʼ\x60]/g,'');
 return Object.freeze({clean,point,image,name,plants,products,contacts,search});
});
(()=>{
 'use strict';
 if(typeof document==='undefined')return;
 if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(...a){this.textContent='';this.append(...a)};
 if(!Object.hasOwn)Object.hasOwn=(a,k)=>Object.prototype.hasOwnProperty.call(a,k);
 const $=id=>document.getElementById(id),mount=$('walkMount');
 const languages=['uz','ru','en'];
 let lang='uz',screen='map',plantQuery='',catalogQuery='',focusedPlant=null;
 let model={plants:[],catalog:{settings:{},products:[]},status:'loading',updatedAt:null},plantRows=[],productRows=[];
 let lastPlants=null,lastCatalog=null,lastRevision=null;
 const V=window.GardenVisitorView;
 try{const stored=localStorage.getItem('language');if(languages.includes(stored))lang=stored}catch{}
 const t=(...v)=>v[languages.indexOf(lang)];
 const walker=window.createGardenWalk(mount,lang,()=>go('cards'),null,{showSamples:false,onRegistrySelect:openPlant});
 const root=mount.shadowRoot,w=id=>root.getElementById(id);
 walker.refreshRegistry([]);
 root.querySelector('header').hidden=true;
 for(const link of root.querySelectorAll('a'))link.removeAttribute('target');
 const style=document.createElement('style');
 style.textContent=`
 header,#record,#homeRoute,#samples{display:none!important}
 :host{display:block}:host([hidden]){display:none!important}
 main{height:calc(100vh - var(--visitor-chrome,160px));height:calc(100dvh - var(--visitor-chrome,160px))}
 :host(.overview) aside{display:none}
 :host(.overview) main,:host(.overview) #visual{height:calc(100vh - var(--visitor-chrome,160px));height:calc(100dvh - var(--visitor-chrome,160px));min-height:280px}
 :host(.overview) #visual{max-height:none!important}
 :host(.overview) main{min-height:0}
 :host(.overview) .tools button,:host(.overview) #rot button{width:44px;min-height:44px}
 @media(min-height:590px) and (max-width:760px){:host(.overview) #visual .views button,:host(.overview) #seasons button{min-height:40px}}
 #visual{flex:1 1 auto}#visual .attrib{font-size:10px}
 #plan h1{font-weight:600}#plan .origins{gap:8px}
 #notice{color:#715720}#plants .plant{border-radius:12px}
 @media(max-width:760px){main{height:auto}#visual{flex:none}aside{padding:16px}#visual:not(.trail){height:44vh;height:44svh}#visual.trail{height:55vh;height:55svh}}
 @media(max-height:480px){:host(.overview) main,:host(.overview) #visual{height:calc(100dvh - var(--visitor-chrome,135px));min-height:180px}}
 #mapPane{display:flex;flex-direction:column;min-height:0;min-width:0;flex:1}
 #mapPane>#visual{flex:1;min-height:0}
 :host(.overview) #mapPane{height:100%;min-height:0}
 :host(.overview) #mapPane>#visual{height:auto;min-height:0;max-height:none;flex:1}
 @media(max-width:760px){
  #mapPane{flex:none;width:100%}
  #mapPane>#visual{flex:none;height:44vh;height:44svh;min-height:330px}
  :host(.live-active) #mapPane>#visual:not(.trail){height:55vh;height:55svh;min-height:330px;max-height:540px}
  :host(.overview) #mapPane{height:100%;min-height:0}
  :host(.overview) #mapPane>#visual:not(.trail){height:auto;min-height:0;max-height:none;flex:1}
 }
 `;
 root.appendChild(style);
 const orig=w('here').onclick,ask=$('ask');
 w('here').onclick=()=>{
    if(w('navStart')?.getAttribute('aria-pressed')==='true'){orig();return}
    if(ask.open)return;
    if(ask.showModal)ask.showModal();else if(confirm(ask.querySelector('p').textContent))orig();
 };
 $('yes').onclick=()=>{ask.close();orig()};
 $('no').onclick=()=>ask.close();
 function go(id){
   if(ask.open)ask.close();
   if(id!==screen&&!['map','route'].includes(id))walker.hide(true);
   screen=id;
   for(const b of document.querySelectorAll('[data-screen]'))b.setAttribute('aria-pressed',String(b.dataset.screen===id));
   mount.hidden=!['map','route'].includes(id);mount.classList.toggle('overview',id==='map');
   for(const key of ['cards','catalog'])$(key).hidden=id!==key;
   $('surface').scrollTop=0;
   if(!mount.hidden){
    if(id==='map'&&w('pedestrian').getAttribute('aria-pressed')==='true')w('deep').click();
    walker.show();requestAnimationFrame(()=>walker.show());
   }
 }
 function label(){
   document.documentElement.lang=lang;$('language').value=lang;
   const names=[t('Xarita','Карта','Map'),t('Navigator','Навигатор','Directions'),t('Pasportlar','Паспорта','Plants'),t('Katalog','Каталог','Catalogue')];
   document.querySelectorAll('#dock span').forEach((el,i)=>el.textContent=names[i]);
   const privacy=t('Maxfiylik siyosati','Политика конфиденциальности','Privacy policy');
   $('policy').setAttribute('aria-label',privacy);$('policy').title=privacy;
   $('more').firstElementChild.textContent=privacy;
   $('policy').href=$('more').firstElementChild.href='mobile-privacy.html#'+lang;
   ask.querySelector('strong').textContent=t('Mening joyim','Моё местоположение','My location');
    ask.querySelector('p').textContent=t('Xarita ochiq turganda joylashuvingiz avtomatik yangilanadi. Dastlabki taxminiy nuqta GPS xatolik doirasi bilan ko‘rsatiladi. Joylashuv faqat qurilmada ishlatiladi. «Navigatsiyani to‘xtatish» bilan kuzatuvni to‘xtatishingiz mumkin.','Положение обновляется автоматически, пока карта открыта. Первое приблизительное положение показано с кругом погрешности GPS. Координаты остаются на устройстве. Для остановки нажмите «Остановить навигацию».','Your position updates automatically while the map is visible. An initial approximate fix is shown with its GPS uncertainty circle. Coordinates stay on this device. Use Stop navigation to end tracking.');
   $('yes').textContent=t('Davom etish','Продолжить','Continue');
   $('no').textContent=t('Bekor qilish','Отмена','Cancel');
   const help=root.querySelector('[data-t="help2"]');
   if(help)help.textContent=help.textContent.split(/ Mahalliy reyestrdan| Растение из местного| A plant selected/)[0];
   $('syncRefresh').setAttribute('aria-label',t('Ma’lumotlarni yangilash','Обновить данные','Refresh data'));
   syncRegistry();renderStatus();drawPages();updateChrome();
 }
 document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>go(b.dataset.screen));
 $('language').onchange=e=>{
   if(!languages.includes(e.target.value))return;
   lang=e.target.value;try{localStorage.setItem('language',lang)}catch{}
   walker.setLanguage(lang);label();
 };
 window.gardenClearLocation=()=>{if(ask.open)ask.close();walker.suspend()};
 window.gardenBack=()=>{
   if(ask.open){ask.close();return true}
   if(!mount.hidden&&!w('walkPassport').hidden){w('passportClose').click();return true}
   if(!mount.hidden&&w('pedestrian').getAttribute('aria-pressed')==='true'){w('deep').click();return true}
   if(screen!=='map'){go('map');return true}
   return false;
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)window.gardenClearLocation();else if(!mount.hidden)walker.show()});
 function el(parent,tag,text,cls){
   const n=document.createElement(tag);if(text!=null)n.textContent=text;
   if(cls)n.className=cls;parent.appendChild(n);return n;
 }
 function updateChrome(){
  const height=['top','dataStatus','dock'].reduce((n,id)=>n+($(id).offsetHeight||0),0);
  if(height)mount.style.setProperty('--visitor-chrome',height+'px');
 }
 function syncRegistry(){
  walker.refreshRegistry(plantRows.map(row=>({...row,uzName:V.name(row,lang)})));
 }
 function syncMessage(){
  if(model.status==='offline'||model.status==='error'){
   switch(model.errorKind){
    case 'inactive':return t('Ma’lumotlar xizmati hali faollashtirilmagan.','Сервис данных ещё не активирован.','The data service is not active yet.');
    case 'denied':return t('Ma’lumotlarni olishga ruxsat berilmadi.','Доступ к данным запрещён.','Access to data was denied.');
    case 'network':return t('Serverga ulanib bo‘lmadi. Internetni tekshiring.','Нет связи с сервером. Проверьте интернет.','Cannot reach the server. Check your connection.');
    default:return t('Yangilanmadi. Keyinroq qayta urining.','Не удалось обновить данные. Повторите позже.','Update failed. Please try again later.');
   }
  }
  const messages={
   loading:t('Ma’lumotlar olinmoqda…','Загрузка данных…','Loading data…'),
   live:t('Yangilangan ma’lumotlar','Данные обновлены','Data updated'),
   cached:t('Saqlangan ma’lumotlar','Сохранённые данные','Saved data'),
   unconfigured:t('Ma’lumotlar bazasiga ulanish sozlanmagan.','Подключение к базе данных не настроено.','The data connection is not configured.')
  };
  return messages[model.status]||messages.unconfigured;
 }
 function renderStatus(){
  let text=syncMessage();
  if(model.updatedAt){
   if(['offline','error','unconfigured'].includes(model.status))text+=' '+t('Saqlangan nusxa','Сохранённая копия','Saved copy');
   const date=new Date(model.updatedAt);
   if(Number.isFinite(date.getTime()))text+=' · '+date.toLocaleString(lang==='uz'?'uz-UZ':lang==='ru'?'ru-RU':'en-GB',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  }
  $('syncText').textContent=text;$('dataStatus').dataset.state=model.status;
  $('syncRefresh').disabled=model.status==='loading';
 }
 function openPlant(id){
  focusedPlant=String(id);plantQuery='';drawPlants();go('cards');
 }
 function emptyMessage(kind){
  if(!model.updatedAt&&model.status!=='live')return syncMessage();
  return kind==='plants'?t('Hozircha e’lon qilingan o‘simliklar yo‘q.','Опубликованных растений пока нет.','No plants have been published yet.'):
   t('Hozircha sotuvga e’lon qilingan mahsulotlar yo‘q.','Опубликованных товаров пока нет.','No products have been published yet.');
 }
 function photo(parent,src,name,cls){
  if(!src)return;
  const img=el(parent,'img',null,cls);img.alt=name;img.loading='lazy';img.decoding='async';img.src=src;
  img.onerror=()=>{img.hidden=true;const note=el(parent,'p',t('Surat yuklanmadi.','Фото не загрузилось.','Photo could not be loaded.'),'photo-missing');note.setAttribute('role','status')};
 }
 function applyFilter(entries,query,empty){
  const q=V.search(query);
  for(const entry of entries)entry.article.hidden=!entry.terms.includes(q);
  empty.hidden=entries.some(entry=>!entry.article.hidden);
 }
 function drawPlants(){
  const list=$('cards');list.replaceChildren();
  el(list,'h1',t('O‘simlik pasportlari','Паспорта растений','Plant profiles'));
  el(list,'p',t('Bog‘ning umumiy reyestridan olingan ma’lumotlar.','Данные из общего реестра сада.','Data from the garden’s shared registry.'));
  if(focusedPlant){
   const back=el(list,'button',t('← Barcha o‘simliklar','← Все растения','← All plants'),'back-list');back.type='button';
   back.onclick=()=>{focusedPlant=null;drawPlants()};
  }
  const search=el(list,'input',null,'search');search.type='search';search.value=plantQuery;
  search.placeholder=t('Nomi, oilasi yoki inventar raqami','Название, семейство или инвентарный номер','Name, family or inventory number');
  search.setAttribute('aria-label',search.placeholder);
  const rows=focusedPlant?plantRows.filter(row=>row.id===focusedPlant):plantRows;
  el(list,'p',t('O‘simliklar: ','Растений: ','Plants: ')+rows.length,'record-list-count');
  if(!rows.length){
   el(list,'p',focusedPlant?t('Bu yozuv endi reyestrda mavjud emas.','Этой записи больше нет в реестре.','This record is no longer available.'):emptyMessage('plants'),'empty-state');
   search.oninput=()=>{plantQuery=search.value;if(focusedPlant){focusedPlant=null;drawPlants();$('cards').querySelector('input')?.focus()}};
   return;
  }
  const entries=rows.map(row=>{
   const article=el(list,'article');article.dataset.recordId=row.id;
   const name=V.name(row,lang);
   photo(article,row.photo,name,'product plant-photo');
   if(row.family)el(article,'small',row.family);
   el(article,'h2',name);
   if(row.name&&row.name!==name)el(article,'em',row.name).lang='la';
   if(row.inv)el(article,'p',t('Inventar raqami: ','Инвентарный номер: ','Inventory number: ')+row.inv,'record-meta');
   if(row.kind)el(article,'p',row.kind,'record-meta');
   if(row.description)el(article,'p',row.description,'record-description');
   if(row.point){
    el(article,'p',t('Joylashuv: ','Координаты: ','Coordinates: ')+row.point[1].toFixed(6)+', '+row.point[0].toFixed(6),'record-meta');
    const actions=el(article,'div',null,'actions');
    const map=el(actions,'button',t('Xaritada ko‘rish','Показать на карте','Show on map'),'cta secondary');map.type='button';
    map.onclick=()=>{go('map');walker.focusRegistry(row.id)};
    const route=el(actions,'button',t('Yo‘nalish','Маршрут','Directions'),'cta');route.type='button';
    route.onclick=()=>{go('route');walker.chooseRegistry(row.id)};
   }else el(article,'p',t('Lokatsiya hali kiritilmagan.','Координаты пока не добавлены.','Location has not been added yet.'),'record-meta');
   return {article,terms:V.search([name,row.name,row.family,row.inv,row.kind].join(' '))};
  });
  const empty=el(list,'p',t('Mos o‘simlik topilmadi.','Совпадений нет.','No matching plants.'),'empty-state');empty.setAttribute('role','status');
  applyFilter(entries,plantQuery,empty);
  search.oninput=()=>{plantQuery=search.value;if(focusedPlant){focusedPlant=null;drawPlants();$('cards').querySelector('input')?.focus()}else applyFilter(entries,plantQuery,empty)};
 }
 function contactBlock(parent){
  const contact=V.contacts(model.catalog?.settings||{});
  if(!contact.phone&&!contact.telegram)return;
  const box=el(parent,'section',null,'contacts');
  el(box,'p',t('Narx va mavjudlikni bog‘ xodimidan aniqlashtirish:','Уточнить цену и наличие у сотрудника сада:','Ask the garden about price and availability:'));
  const actions=el(box,'div',null,'actions');
  if(contact.phone){
   const a=el(actions,'a',contact.phone,'cta secondary');a.href='tel:'+contact.phone;a.setAttribute('aria-label',t('Qo‘ng‘iroq qilish: ','Позвонить: ','Call: ')+contact.phone);
  }
  if(contact.telegram){const a=el(actions,'a','Telegram','cta secondary');a.href=contact.telegram;a.rel='noreferrer noopener'}
 }
 function drawCatalog(){
  const page=$('catalog');page.replaceChildren();
  el(page,'h1',t('Ko‘chatlar katalogi','Каталог саженцев','Plant catalogue'));
  el(page,'p',t('Bog‘ xodimlari e’lon qilgan mahsulotlar, narxlar va mavjudlik.','Товары, цены и наличие, опубликованные сотрудниками сада.','Products, prices and availability published by garden staff.'));
  contactBlock(page);
  const search=el(page,'input',null,'search');search.type='search';search.value=catalogQuery;
  search.placeholder=t('Mahsulot nomi yoki turi','Название или категория товара','Product name or category');search.setAttribute('aria-label',search.placeholder);
  if(!productRows.length){
   el(page,'p',emptyMessage('catalog'),'empty-state');
   search.oninput=()=>{catalogQuery=search.value};
   return;
  }
  const format=new Intl.NumberFormat(lang==='uz'?'uz-UZ':lang==='ru'?'ru-RU':'en-GB');
  const entries=productRows.map(row=>{
   const card=el(page,'article');card.dataset.productId=row.id;
   photo(card,row.image,row.name,'product');
   if(row.category)el(card,'small',row.category);
   el(card,'h2',row.name);
   if(row.latin)el(card,'em',row.latin).lang='la';
   if(row.size)el(card,'p',row.size,'record-meta');
   if(row.description)el(card,'p',row.description,'record-description');
   el(card,'strong',row.price===null?t('Narx kiritilmagan','Цена не указана','Price not provided'):format.format(row.price)+t(' so‘m',' сум',' UZS'),'price');
   const stock=row.stock===null?t('Mavjudligini aniqlashtiring','Уточните наличие','Ask about availability'):row.stock===0?t('Hozircha qolmagan','Нет в наличии','Out of stock'):
    t('Mavjud: ','В наличии: ','In stock: ')+row.stock+t(' dona',' шт.','');
   el(card,'p',stock,'stock'+(row.stock===0?' empty':''));
   return {article:card,terms:V.search([row.name,row.latin,row.category,row.description].join(' '))};
  });
  const empty=el(page,'p',t('Mos mahsulot topilmadi.','Товаров не найдено.','No matching products.'),'empty-state');empty.setAttribute('role','status');
  applyFilter(entries,catalogQuery,empty);
  search.oninput=()=>{catalogQuery=search.value;applyFilter(entries,catalogQuery,empty)};
 }
 function drawPages(){
  const scroll=$('surface').scrollTop;
  drawPlants();drawCatalog();
  $('surface').scrollTop=scroll;
 }
 function applySnapshot(next){
  if(!next||typeof next!=='object')return;
  const changed=next.revision!==lastRevision||next.plants!==lastPlants||next.catalog!==lastCatalog;
  model=next;renderStatus();
  if(changed){
   lastRevision=next.revision;lastPlants=next.plants;lastCatalog=next.catalog;
   plantRows=V.plants(next.plants);productRows=V.products(next.catalog?.products);
   syncRegistry();drawPages();
  }else{
   // Failed first loads change only status. Keep search focus and route state intact.
   if(!plantRows.length&&!focusedPlant)$('cards').querySelector('.empty-state').textContent=emptyMessage('plants');
   if(!productRows.length)$('catalog').querySelector('.empty-state').textContent=emptyMessage('catalog');
  }
 }
 $('syncRefresh').onclick=async()=>{
  try{await window.GardenData?.refresh()}catch(_){applySnapshot({...model,status:'error',errorKind:'service'})}
 };
 label();go('map');
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(updateChrome);
  for(const id of ['top','dataStatus','dock'])observer.observe($(id));
 }else window.addEventListener('resize',updateChrome);
 requestAnimationFrame(updateChrome);
 if(window.GardenData){window.GardenData.subscribe(applySnapshot);window.GardenData.start()}
 else {model={...model,status:'unconfigured'};renderStatus();drawPages()}
})();
