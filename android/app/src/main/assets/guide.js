(()=>{
 'use strict';
 if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(...a){this.textContent='';this.append(...a)};
 if(!Object.hasOwn)Object.hasOwn=(a,k)=>Object.prototype.hasOwnProperty.call(a,k);
 const $=id=>document.getElementById(id),mount=$('walkMount');
 const languages=['uz','ru','en'];
 let lang='uz',screen='map';
 try{const stored=localStorage.getItem('language');if(languages.includes(stored))lang=stored}catch{}
 const t=(...v)=>v[languages.indexOf(lang)];
 const walker=window.createGardenWalk(mount,lang,()=>go('cards'),null);
 const root=mount.shadowRoot,w=id=>root.getElementById(id);
 walker.refreshRegistry([]);
 root.querySelector('header').hidden=true;
 for(const link of root.querySelectorAll('a'))link.removeAttribute('target');
 const style=document.createElement('style');
 style.textContent=`
 header,#record,#homeRoute{display:none!important}
 :host{display:block}:host([hidden]){display:none!important}
 main{height:calc(100vh - 123px);height:calc(100dvh - 123px)}
 :host(.overview) aside{display:none}
 :host(.overview) main,:host(.overview) #visual{height:calc(100vh - 123px);height:calc(100dvh - 123px);min-height:360px}
 :host(.overview) #visual{max-height:none!important}
 :host(.overview) main{min-height:0}
 :host(.overview) .tools button,:host(.overview) #rot button{width:44px;min-height:44px}
 @media(min-height:590px) and (max-width:760px){:host(.overview) #visual .views button,:host(.overview) #seasons button{min-height:40px}}
 #visual{flex:1 1 auto}#visual .attrib{font-size:10px}
 #plan h1{font-weight:600}#plan .origins{gap:8px}
 #notice{color:#715720}#plants .plant{border-radius:12px}
 @media(max-width:760px){main{height:auto}#visual{flex:none}aside{padding:16px}#visual:not(.trail){height:44vh;height:44svh}#visual.trail{height:55vh;height:55svh}}
 @media(max-height:480px){:host(.overview) main,:host(.overview) #visual{height:calc(100vh - 94px);min-height:270px}}
 `;
 root.appendChild(style);
 const phone=window.createPhoneLocation({host:mount,root,walker,t}),ask=$('ask');
 w('here').onclick=()=>{
    if(phone.active){phone.stop();return}
    if(ask.open)return;
    if(ask.showModal)ask.showModal();else if(confirm(ask.querySelector('p').textContent))phone.start();
 };
 $('yes').onclick=()=>{ask.close();phone.start()};
 $('no').onclick=()=>ask.close();
 function go(id){
   if(ask.open)ask.close();
   if(id!==screen){phone.stop(false);walker.hide()}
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
   $('policy').href=$('more').firstElementChild.href='privacy.html#'+lang;
   ask.querySelector('strong').textContent=t('Mening joyim','Моё местоположение','My location');
   ask.querySelector('p').textContent=t('Navigator ochiq turganda joyingiz va aniqlik doirasi muntazam yangilanadi. Koordinatalar faqat shu qurilmada ishlatiladi. GPSni tugma bilan to‘xtatish mumkin; boshqa bo‘limga o‘tsangiz yoki ilovani yopsangiz ham to‘xtaydi. Ruxsatsiz bog‘ kirishidan yo‘l tanlash mumkin.','Пока навигатор открыт, ваше положение и область точности будут обновляться. Координаты остаются на устройстве. GPS остановится по кнопке, при переходе в другой раздел или закрытии приложения. Без разрешения можно начать от входа.','While Directions is open, your position and accuracy circle update. Coordinates stay on this device. GPS stops when you tap Stop, leave this section or close the app. You can start at the entrance without granting access.');
   $('yes').textContent=t('Davom etish','Продолжить','Continue');
   $('no').textContent=t('Bekor qilish','Отмена','Cancel');
   const help=root.querySelector('[data-t="help2"]');
   if(help)help.textContent=help.textContent.split(/ Mahalliy reyestrdan| Растение из местного| A plant selected/)[0];
   drawPages();phone.refresh();
 }
 $('policy').addEventListener('click',()=>phone.stop(false));
 $('more').addEventListener('click',()=>phone.stop(false));
 document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>go(b.dataset.screen));
 $('language').onchange=e=>{
   if(!languages.includes(e.target.value))return;
   lang=e.target.value;try{localStorage.setItem('language',lang)}catch{}
   walker.setLanguage(lang);label();
 };
 window.gardenClearLocation=()=>{if(ask.open)ask.close();phone.stop(false);walker.hide()};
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
 function drawPages(){
   const list=$('cards');list.replaceChildren();
   el(list,'h1',t('O‘simlik pasportlari','Паспорта растений','Plant profiles'));
   el(list,'p',t('Xaritadagi uchta namuna. Daraxtlarning joyi dalada tekshirilmagan.','Три примера с карты. Расположение деревьев на местности не проверено.','Three examples from the map. Tree locations have not been field-verified.'));
   const search=el(list,'input',null,'search');search.type='search';
   search.placeholder=t('Nomi yoki oilasi bo‘yicha izlash','Поиск по названию или семейству','Search by name or family');
   search.setAttribute('aria-label',search.placeholder);
   const species=[
     [t('Oddiy eman','Дуб черешчатый','English oak'),'Quercus robur L.','Fagaceae',
       t('Barg chetlari yumaloq bo‘lakli. Barg bandi qisqa, barg asosida ikkita kichik quloqcha bor. Yong‘oq mevalari uzun bandda yetiladi.','Листья с округлыми лопастями, коротким черешком и двумя ушками у основания. Жёлуди созревают на длинной плодоножке.','Look for rounded leaf lobes, a short stalk and two small ear-like lobes at the leaf base. Acorns grow on long stalks.')],
     [t('Ikki bo‘lakli ginkgo','Гинкго двулопастный','Ginkgo'),'Ginkgo biloba L.','Ginkgoaceae',
       t('Yelpig‘ichsimon barglarining tomirlari ikkiga shoxlanadi. Kuzda barglari oltin sariq tusga kirib, to‘kiladi.','Веерообразные листья с вильчатым жилкованием осенью становятся золотисто-жёлтыми и опадают.','The veins fork repeatedly across the fan-shaped leaves. The foliage turns golden yellow in autumn before it falls.')],
     [t('Qora qarag‘ay','Сосна чёрная','Black pine'),'Pinus nigra J.F.Arnold','Pinaceae',
       t('Doim yashil daraxt. To‘q yashil, qattiq ninabarglari juft bo‘lib o‘sadi. Yetilgan qubbalari jigarrang.','Вечнозелёное дерево. Жёсткие тёмно-зелёные хвоинки собраны попарно. Зрелые шишки коричневые.','An evergreen tree with stiff, dark green needles growing in pairs. Mature cones are brown.')]
   ];
   const entries=species.map(([name,latin,family,hint],i)=>{
      const article=el(list,'article'),head=el(article,'div',null,'intro');
      head.innerHTML=window.createGardenWalk.leaf(i);
      const title=el(head,'div');el(title,'small',family);el(title,'h2',name);el(title,'em',latin).lang='la';
      el(article,'p',hint);
      const show=el(article,'button',t('Yo‘nalishni ko‘rish','Показать маршрут','View route')+'  →','cta');
      show.onclick=()=>{go('route');walker.selectPlant(i);w('flat').click();w('samples').open=true;};
      return {article,terms:[name,latin,family].join(' ').toLowerCase()};
   });
   const empty=el(list,'p',t('Mos o‘simlik topilmadi.','Совпадений нет.','No matching plants.'));empty.setAttribute('role','status');empty.hidden=true;
   search.oninput=()=>{
      const clean=v=>v.replace(/['‘’ʻʼ\x60]/g,'');
      const q=clean(search.value.toLowerCase().trim());
      for(const x of entries)x.article.hidden=!clean(x.terms).includes(q);
      empty.hidden=entries.some(x=>!x.article.hidden);
   };
   const source=el(list,'p',t('Botanik tavsiflar manbasi','Источник описаний','Botanical reference')+' · NC State Extension, Plant Toolbox');
   source.lang=lang;
   const page=$('catalog');page.replaceChildren();
   const snap=window.guideCatalogue;
   el(page,'h1',t('Ko‘chatlar katalogi','Каталог саженцев','Plant catalogue'));
   el(page,'p',t('Saqlangan nusxa','Сохранённая версия','Saved catalogue')+' · '+snap.date);
   for(const x of snap.items){
     const card=el(page,'article');
     const name=x.name.trim().toLowerCase()==='gortenziya'?t('Gortenziya','Гортензия','Hydrangea'):x.name;
     if(x.image){const img=el(card,'img',null,'product');img.alt=name;img.src=x.image}
     el(card,'small',t('Namunadagi narx','Цена в этой версии','Price in this version'));
     el(card,'h2',name);
     el(card,'strong',String(x.price).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+t(' so‘m',' сум',' UZS'));
   }
   el(page,'p',t('Narx va mavjudlik o‘zgarishi mumkin. Yangilangan katalog va bog‘ bilan bog‘lanish uchun saytni oching. Internet kerak.','Цена и наличие могут измениться. Перейдите на сайт, чтобы открыть актуальный каталог и связаться с садом. Нужен интернет.','Prices and availability may change. Open the website to check the latest catalogue and contact the garden. Internet required.'));
   el(page,'a',t('Saytdagi katalog','Каталог на сайте','Online catalogue')+'  ↗','cta').href='https://nosirov-sobit.github.io/TBG-DEGETAL/katalog.html#'+lang;
 }

 label();go('map');
})();
