// Field notebook for the Tashkent garden. No network, staff session or plant registry access.
window.createFieldBook = function(root, api) {
 'use strict';
 const $=id=>root.getElementById(id), db=window.GardenNotebook;
 const copy={
  book:['Dala daftari','Полевой журнал','Field notes'],
  new:['Daraxt qo‘shish','Добавить дерево','Add tree'],
  intro:['Daraxtni va uni yo‘lakdan ko‘rish joyini alohida belgilang. Qaydlar shu brauzerda saqlanadi.','Отметьте дерево и точку обзора на дорожке. Записи хранятся в этом браузере.','Mark the tree and its viewpoint on the path separately. Notes stay in this browser.'],
  trial:['Kirishdan birinchi chorrahagacha','От входа до первого перекрёстка','Entrance to the first junction'],
  demo:['Sinov daraxti','Пример дерева','Sample tree'],
  try:['Namunani ko‘rish','Открыть пример','Try the example'],
  drill:['GPS talab qilinmaydi. Namuna saqlanmaydi.','Без GPS. Пример не сохраняется.','No GPS needed. The example is not saved.'],
  list:['Qaydlarim','Мои записи','My notes'],
  none:['Birinchi qayd uchun «Daraxt qo‘shish»ni bosing.','Нажмите «Добавить дерево» для первой записи.','Select Add tree for your first entry.'],
  name:['Daraxt nomi','Название дерева','Tree name'],
  inv:['Inventar raqami','Инвентарный номер','Inventory no.'],
  tree:['Daraxt joyi','Дерево','Tree position'],
  view:['Kuzatuv nuqtasi','Точка обзора','Viewpoint'],
  treeHint:['Daraxt yonida GPS tugmasini bosing.','Нажмите GPS у дерева.','Tap GPS beside the tree.'],
  viewHint:['Daraxt ko‘rinadigan yo‘lakda GPS tugmasini bosing.','Нажмите GPS на дорожке, откуда видно дерево.','Tap GPS on the path where the tree is visible.'],
  map:['Xaritadan','На карте','On map'],
  manual:['Xaritadan belgilandi','Отмечено вручную','Marked on map'],
  pickTree:['Xaritada daraxt joyini bosing.','Коснитесь дерева на карте.','Tap the tree location on the map.'],
  pickView:['Yo‘lakdagi kuzatuv nuqtasini bosing.','Выберите точку обзора на дорожке.','Tap the viewpoint on the path.'],
  gpsWait:['GPS aniqlanmoqda…','Поиск GPS…','Getting GPS fix…'],
  gpsFail:['GPS nuqtasini olib bo‘lmadi. Ruxsatni tekshiring yoki xaritadan belgilang.','Не удалось получить координаты. Проверьте разрешение или укажите точку на карте.','No GPS fix. Check permissions or mark the point on the map.'],
  outside:['Nuqta sinov hududidan tashqarida yoki to‘siq ustida. Boshqa joyni tekshiring.','Точка за границей схемы или на препятствии. Проверьте положение.','Outside the trial boundary or on an obstacle. Check the position.'],
  radius:['GPS xatolik radiusi 20 m dan yuqori. Ochiq joyda qayta o‘lchang.','Радиус погрешности GPS более 20 м. Повторите на открытом месте.','GPS error radius exceeds 20 m. Retry in an open area.'],
  precise:['Nuqtalar GPS xatolik doirasida. Yo‘lakdan ko‘rinishini surat va izoh bilan aniqlashtiring.','Точки в пределах погрешности GPS. Добавьте фото с дорожки и примечание.','Points are within GPS uncertainty. Add a path photo and a note.'],
  spacing:['Ikki nuqta oralig‘i','Между точками','Point separation'],
  side:['Kirishdan kelganda daraxt qaysi tomonda?','С какой стороны дерево, если идти от входа?','Approaching from the entrance, which side is the tree on?'],
  unknown:['Aniqlanmagan','Не указано','Unspecified'],
  left:['Chapda','Слева','Left'],right:['O‘ngda','Справа','Right'],ahead:['Oldinda','Впереди','Ahead'],
  gate:['Kirishdan kelganda','Если идти от входа','Approaching from the entrance'],
  photoLabel:['Yo‘lakdan olingan surat','Фото с дорожки','Photo from the path'],
  attach:['Surat tanlash','Выбрать фото','Choose photo'],clear:['Suratni olib tashlash','Убрать фото','Remove photo'],
  note:['Mo‘ljal va izoh','Ориентир и примечание','Landmark and notes'],
  qr:['QR-kodni ochib, yorliqni tekshirdim','QR-код открыт, этикетка проверена','I opened the QR code and checked the label'],
  qrOk:['Yorliq tekshirildi','Этикетка проверена','Label checked'],
  save:['Saqlash','Сохранить','Save'],cancel:['Bekor qilish','Отмена','Cancel'],
  saved:['Qayd shu brauzerga saqlandi.','Запись сохранена в этом браузере.','Saved in this browser.'],
  edit:['Tahrirlash','Изменить','Edit'],delete:['O‘chirish','Удалить','Delete'],
  discard:['Saqlanmagan o‘zgarishlar bekor qilinsinmi?','Отменить несохранённые изменения?','Discard unsaved changes?'],
  remove:['Shu qurilmadan qaydni o‘chirasizmi?','Удалить запись на этом устройстве?','Delete this entry on this device?'],
  deleted:['Qayd o‘chirildi.','Запись удалена.','Entry deleted.'],
  missing:['Ikkala nuqtani ham belgilang.','Отметьте обе точки.','Mark both points.'],
  transfer:['Zaxira nusxasi','Резервная копия','Backup'],
  backup:['JSON faylga saqlash','Скачать JSON','Export JSON'],
  restore:['Fayldan olish','Загрузить файл','Import file'],
  private:['Faylga surat va koordinatalar ham kiradi. Uni ishonchli joyda saqlang. GPS yo‘lagi GeoJSON fayliga alohida saqlanadi.','В файл входят фото и координаты. Храните его в надёжном месте. GPS-трек сохраняется отдельно как GeoJSON.','This file contains photos and coordinates. Store securely. Export your GPS track separately as GeoJSON.'],
  downloaded:['Yuklangan fayllar bo‘limini tekshiring.','Проверьте папку загрузок.','Check the Downloads folder.'],
  imported:['Yangi qaydlar soni','Добавлено записей','New entries added'],
  invalid:['Ma’lumotlar yoki fayl formatini tekshiring.','Проверьте данные или формат файла.','Check the details or file format.'],
  duplicate:['Bu inventar raqami bor. Mavjud qaydni tahrirlang.','Номер уже есть. Измените имеющуюся запись.','Inventory number already used. Edit the existing entry.'],
  conflict:['Bu qaydning boshqa nusxasi bor. Import bekor qilindi.','Обнаружена другая версия записи. Импорт отменён.','Another version of this entry exists. Import cancelled.'],
  storage:['Brauzer xotirasini tekshiring. Qaydlarni ochish yoki saqlash imkoni bo‘lmadi.','Проверьте хранилище браузера. Не удалось открыть или сохранить записи.','Cannot read or save notes. Check browser storage.'],
  distance:['Nuqtalar oralig‘i 100 metrdan oshmasin.','Точки должны быть не дальше 100 м друг от друга.','The points must be within 100 m of each other.'],
  size:['Surat 25 MB, zaxira 64 MB dan oshmasin.','Фото до 25 МБ, резервная копия до 64 МБ.','Photos up to 25 MB, backups up to 64 MB.'],
  photo:['JPG, PNG yoki WebP suratini tanlang.','Выберите фото JPG, PNG или WebP.','Choose a JPG, PNG or WebP photo.'],
  route:['Yo‘lni ko‘rish','Маршрут','View route'],
  via:['GPS yozuvi bo‘ylab','По GPS-треку','Use GPS track'],
  noTrack:['«GPS yozuvi»da kirishdan boshlangan yo‘lakni yozing yoki fayldan oching.','Запишите путь от входа или откройте файл во вкладке «GPS-трек».','Record a walk from the entrance or open a file under GPS track.'],
  near:['Kuzatuv nuqtasi yo‘lakdan uzoq. Joyini tekshiring yoki GPS yo‘lagini oching.','Точка обзора далеко от дорожки. Проверьте её или загрузите GPS-трек.','Viewpoint too far from a path. Check it or load a GPS track.'],
  caution:['Sinov yo‘li. Yo‘lakdan chiqmang.','Пробный маршрут. Не сходите с дорожки.','Trial route. Stay on the path.'],
  preview:['Namuna. Daraxt joyi shartli.','Пример. Место дерева условное.','Demo. The tree position is illustrative.'],
  offset:['Yo‘l oxiridan kuzatuv nuqtasigacha','От конца маршрута до точки обзора','Route end to viewpoint'],
  gap:['Yozuv boshi bilan kirish oralig‘i','От входа до начала трека','Entrance to start of track'],
  farGate:['Yozuvning bir uchi kirishdan 20 m ichida bo‘lsin.','Начало или конец трека должны быть в пределах 20 м от входа.','One end of the track must be within 20 m of the entrance.'],
  farView:['Yozuv kuzatuv nuqtasidan 12 m ichida o‘tmaydi.','Трек не проходит в пределах 12 м от точки обзора.','The track does not pass within 12 m of the viewpoint.'],
  badTrack:['GPS yozuvini tekshiring.','Проверьте GPS-трек.','Check the GPS track.'],
  shortTrack:['GPS yozuvi yetarli emas.','Слишком короткий трек.','GPS track is too short.'],
  outsideTrack:['Yozuv sinov xaritasi chegarasi yoki to‘siqlar bilan kesishadi.','Трек пересекает границу схемы или препятствие.','Track crosses the trial boundary or an obstacle.'],
  resetTrack:['Sinov yo‘lagiga qaytish','К пробной дорожке','Use trial paths'],
  changes:['Boshlanish nuqtasini o‘zgartirsangiz, sinov yo‘laklariga qaytiladi.','При смене старта используются пробные дорожки.','Changing the start switches to the trial paths.'],
  choose:['Dala daftaridan tanlash','Из полевого журнала','From field notes'],
  
  gateStart:['Yozuv boshi','Начало трека','Track start']
 };
 const T=k=>copy[k]?.[({uz:0,ru:1,en:2})[api.lang()]]||'';
 const mk=(tag,s,cl='')=>{const el=document.createElement(tag);el.textContent=s;el.className=cl;return el};
 const icon='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 3h12a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 18h16M8 3v15M11 8h6M11 12h4"/></svg>';
 const tab=mk('button','');tab.id='book';tab.type='button';tab.setAttribute('aria-pressed','false');
 tab.innerHTML=icon+'<b data-nb="book"></b>';$('registry').before(tab);
 const panel=mk('div','');panel.id='notebook';panel.hidden=true;
 root.querySelector('aside').append(panel);
 const fixRow=(prefix,k,n)=>`<section class="nbFix"><div><b><i>${n}</i><span data-nb="${k}"></span></b>
 <button type="button" id="nb${prefix}GPS"><svg aria-hidden="true"><use href="#loc"/></svg>GPS</button>
 <button type="button" id="nb${prefix}Map" data-nb="map"></button></div>
 <small id="nb${prefix}Info"></small></section>`;
 panel.innerHTML=`
 <h1 data-nb="book"></h1>
 <p class="notice" data-nb="intro"></p>
 <div id="nbMsg" role="status" hidden></div>
 <div id="nbIndex">
  <button id="nbNew" class="primary"><span aria-hidden="true">＋</span><span data-nb="new"></span></button>
  <div class="nbDemo">
   <b data-nb="trial"></b><small data-nb="drill"></small>
   <button id="nbTry"><svg aria-hidden="true"><use href="#road"/></svg><span data-nb="try"></span></button>
  </div>
  <h2><span data-nb="list"></span><span id="nbCount"></span></h2><div id="nbList"></div>
  <details id="nbBack" open><summary data-nb="transfer"></summary>
   <p data-nb="private"></p>
   <div class="twins"><button data-nb="backup" id="nbExport" disabled></button><button data-nb="restore" id="nbLoad"></button></div>
   <input type="file" hidden id="nbImport" accept=".json,application/json">
  </details>
 </div>
 <form id="nbForm" hidden><fieldset>
  <div class="nbPair">
   <label><span data-nb="name"></span><input type="text" id="nbName" required maxlength="100" placeholder="Quercus robur"></label>
   <label><span data-nb="inv"></span><input type="text" id="nbInv" required maxlength="48" placeholder="TBG-…"></label>
  </div>
  ${fixRow('Tree','tree',1)}${fixRow('View','view',2)}
  <p id="nbSpacing" hidden></p>
  <label for="nbSide" data-nb="side"></label>
  <select id="nbSide">${['unknown','left','right','ahead'].map(k=>'<option data-nb="'+k+'" value="'+k+'"></option>').join('')}</select>
  <label for="nbNote" data-nb="note"></label><textarea id="nbNote" rows="2" maxlength="280"></textarea>
  <label for="nbAttach" data-nb="photoLabel"></label><div id="nbPhotoRow"><img id="nbPhoto" hidden alt=""><button type="button" id="nbAttach" data-nb="attach"></button>
   <button type="button" id="nbClearPhoto" hidden data-nb="clear"></button></div>
  <input type="file" hidden id="nbFile" accept="image/jpeg,image/png,image/webp">
  <label id="nbCheck"><input id="nbQr" type="checkbox"><span data-nb="qr"></span></label>
  <div class="twins"><button id="nbCancel" type="button" data-nb="cancel"></button><button id="nbSave" class="primary" data-nb="save"></button></div>
 </fieldset></form>`;
 const choice=mk('div','');choice.id='nbChoice';choice.hidden=true;
 choice.innerHTML='<label for="nbSelect" data-nb="book"></label><select id="nbSelect"></select>';
 $('samples').before(choice);
 const arrival=mk('section','');arrival.id='nbArrival';arrival.hidden=true;$('last').after(arrival);
 const picker=mk('div','','floating');picker.id='nbPicker';picker.hidden=true;
 picker.innerHTML='<span role="status"></span><button data-nb="cancel" type="button"></button>';$('visual').append(picker);
 const css=mk('style',`
 #notebook,#nbArrival,#nbChoice{overflow-wrap:anywhere}
 #notebook h1{font-size:29px}#notebook h2{display:flex;align-items:center;font:600 21px Georgia,serif;gap:9px;margin:19px 0 8px}
 #notebook small,#notebook p,#nbArrival small{display:block;color:#486457;font-size:13px;line-height:1.45}
 #notebook .notice{margin-bottom:14px}
 #nbCount{border-radius:20px;background:#eaf3ec;padding:3px 9px;font:600 13px Arial,sans-serif}
 .nbDemo{padding:14px 15px;background:#eff5ef;border-radius:12px;margin:13px 0 15px}
 .nbDemo small{margin:4px 0 11px}.nbDemo button{background:white}
 #notebook button:not(.primary),#nbArrival button,#nbPicker button{border:1px solid #c9dcd1;padding:8px 10px;min-height:39px;color:#14513d;font-size:13px}
 #notebook button:hover:not(.primary), #nbArrival button:hover{background:#e3eee4}
 #notebook button[aria-pressed=true]:not(.primary){background:#104c39;color:white}
 #nbForm fieldset{border:0;margin:0;padding:0;min-inline-size:0}
 #nbForm input[type=text],#nbSide,#nbNote{margin:4px 0 11px;font:400 15px 'Segoe UI',Arial,sans-serif;padding:9px}
 #nbNote{resize:vertical;width:100%;border-radius:9px;border:1px solid #bccfc3;color:inherit}
 .nbPair{display:grid;grid-template-columns:1.45fr 1fr;gap:10px}
 .nbFix{border-top:1px solid #dee8de;padding:9px 0}
 .nbFix>div,.nbFix b,#nbCheck,#nbPhotoRow,.nbActions{display:flex;align-items:center;gap:6px}
 .nbFix b{font-size:14px;line-height:1.15;flex:1}
 .nbFix i{font:600 12px Arial,sans-serif;color:white;background:#146247;border-radius:50%;min-width:21px;line-height:21px;text-align:center}
 .nbFix+.nbFix i{background:#135dad}
 .nbFix small{margin-top:5px;font-variant-numeric:tabular-nums}
 .nbFix svg{width:16px;height:16px}
 #nbForm .nbFix button{padding:8px;gap:4px}
 #nbSpacing{margin:0 0 12px}
 #nbPhotoRow{padding-top:6px}#nbPhotoRow img{width:60px;height:50px;object-fit:cover;border-radius:7px}
 #nbCheck{margin:14px 0;font-size:13px;cursor:pointer}
 #nbQr{width:18px;height:18px;accent-color:#146247;flex:none}
 #nbForm #nbCancel{width:45%}
 #nbForm #nbSave{background:var(--green);color:#fff}
 #nbForm #nbSave:hover{background:#176548}
 #nbNew span+span,#nbTry span,.nbFix b span,.nbFix button+button,#nbCount,#nbPicker button{margin-left:6px}
 #nbCheck input{margin:0 6px 0 0}
 .nbFix>div,.nbFix b,#nbCheck,#nbPicker,.nbDemo button,#notebook h2{gap:0}
 #nbNote{display:block}
 #nbForm .nbFix button svg{margin-right:3px}
 #nbForm .nbFix button{gap:0}
 #nbArrival [data-do=via],#nbArrival [data-do=resetTrack]{background:#fff}
 #nbArrival b{display:block}
 #nbNew,#nbTry{gap:0}
 #nbPhotoRow,#nbList .nbActions{gap:0;margin-inline:-3px}
 #nbPhotoRow>*,#nbList .nbActions>*{margin:3px}
 
 #nbMsg,#nbPicker,#nbSpacing{padding:10px;background:#e9f4ed;color:#135a41;font-size:13px;border-radius:8px;margin-bottom:12px}
 #nbMsg.nbError,#nbSpacing.warn{background:#fff3df;color:#864516}
 #nbPicker{bottom:24px;left:50%;transform:translateX(-50%);width:max-content;max-width:92%;gap:8px;background:white;margin:0}
 #nbPicker button{min-width:max-content}
 #nbList article{border-top:1px solid #dbe5dc;padding:11px 0}
 .nbActions{flex-wrap:wrap;margin-top:9px}
 #nbList [data-do=delete]{color:#90341b!important}
 #nbArrival{border-left:3px solid #2e7350;padding:10px 12px;background:#eff5ef;margin:11px 0;font-size:14px}
 #nbArrival img{width:100%;max-height:230px;object-fit:contain;display:block;border-radius:8px;margin:8px 0}
 #nbArrival small,#nbArrival button{margin-top:6px}
 #nbArrival .nbText{white-space:pre-line;margin:5px 0}
 #nbChoice select{margin-bottom:8px}
 #visual.taking #map{cursor:crosshair}#visual.taking .views{display:none}
 #visual.taking #flag{max-width:74%}
 @media (max-width:810px){header nav button{padding-inline:8px}}
 @media (max-width:760px){
  header nav{display:grid;grid-template-columns:1fr 1fr 1fr 1.15fr}
  header nav button{width:100%;min-width:0;overflow-wrap:anywhere;padding-inline:3px}
  header nav button svg{display:none}#notebook h1{font-size:24px}
  #nbChoice label{font-size:13px}#nbSelect{padding:8px;font-size:14px}
  #nbForm input[type=text],#nbSide,#nbNote{font-size:16px}
 }
 @media (max-width:360px){header nav button{font-size:11px}.nbFix b{font-size:12px}#nbForm .nbFix button{padding:6px}}
 `);root.append(css);
 let rows=[],draft=null,dirty=false,pick='',pending='',gen=0,busy=false,message='',detail='',alert=false,loadSeq=0;
 const nbForm=$('nbForm'),main=$('nbIndex'), msg=$('nbMsg'),aside=root.querySelector('aside');
 const editing=()=>!!draft;
 const fmt=n=>Math.round(n*10)/10+' '+(api.lang()==='ru'?'м':'m');
 const btn=(k,cb)=>{const b=mk('button',T(k));b.type='button';b.dataset.do=k;b.onclick=cb;return b};
 const stamp=t=>new Date(t).toLocaleString({uz:'uz-UZ',ru:'ru-RU',en:'en-GB'}[api.lang()],{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
 function say(key='',problem=false,suffix=''){
  message=key;detail=suffix;alert=problem;
  msg.textContent=T(key)+suffix;msg.classList.toggle('nbError',problem);msg.hidden=!key;
  if(key&&api.visible()&&problem)msg.scrollIntoView({block:'nearest'});
 }
 function error(e){say(Object.hasOwn(copy,e?.code)?e.code:'invalid',true)}
 function top(){
  aside.scrollTop=0;
  if(api.visible()&&innerWidth<=760)panel.scrollIntoView({block:'nearest'});
 }
 function lock(value){
  busy=value;nbForm.querySelector('fieldset').disabled=value;
  for(const b of main.querySelectorAll('button'))b.disabled=value;
  $('nbExport').disabled=value||!rows.length;
 }
 function controls(){
  $('visual').classList.toggle('taking',!!pick);picker.hidden=!pick;
  picker.querySelector('span').textContent=T(pick==='tree'?'pickTree':'pickView');
  for(const k of ['tree','view']){
   const id='nb'+(k==='tree'?'Tree':'View'),point=draft?.[k];
   $(id+'Info').textContent=pending===k?T('gpsWait'):point?
     [point.source==='gps'?'GPS ±'+fmt(point.a):T('manual'),point.p[1].toFixed(6)+', '+point.p[0].toFixed(6),stamp(point.t)].join(' · '):T(k+'Hint');
   for(const type of ['GPS','Map']){
    const b=$(id+type);b.setAttribute('aria-label',T(k)+' · '+(type==='GPS'?'GPS':T('map')));
    b.setAttribute('aria-pressed',String((type==='GPS'?pending:pick)===k));
   }
  }
  const space=$('nbSpacing');space.hidden=!draft?.tree||!draft?.view;
  if(!space.hidden){
   const d=api.distance(draft.tree.p,draft.view.p);
   const warn=d<=((draft.tree.a||0)+(draft.view.a||0));
   space.textContent=T('spacing')+' · '+fmt(d)+(d>100?' — '+T('distance'):warn?' — '+T('precise'):'');
   space.classList.toggle('warn',warn||d>100);
  }
  $('nbSave').disabled=!!(pick||pending);
  const image=$('nbPhoto');image.hidden=$('nbClearPhoto').hidden=!draft?.photo;
  if(draft?.photo){if(image.src!==draft.photo)image.src=draft.photo;image.alt=T('photoLabel')}
  else image.removeAttribute('src');
 }
 function stop(){
  gen++;pending='';pick='';controls();
  if(message==='gpsWait')say();
 }
 function drawList(){
  $('nbCount').textContent=rows.length;
  const list=$('nbList');list.replaceChildren();
  if(!rows.length)list.append(mk('small',T('none')));
  for(const row of rows){
   const block=mk('article',''), tools=mk('div','','nbActions');
   block.append(mk('b',row.name+' · '+row.inv),mk('small',stamp(row.updated)+' · '+fmt(api.distance(row.view.p,row.tree.p))+' · '+(row.tree.source===row.view.source?row.tree.source==='gps'?'GPS':T('manual'):'GPS + '+T('map'))));
   tools.append(btn('route',()=>api.route(row,false)),btn('edit',()=>open(row)),btn('delete',()=>remove(row)));
   block.append(tools);list.append(block);
  }
  $('nbExport').disabled=busy||!rows.length;
  choice.hidden=!rows.length;
  $('nbSelect').replaceChildren(new Option(T('choose'),''));
  for(const row of rows)$('nbSelect').add(new Option(row.name+' · '+row.inv,row.id));
  $('nbSelect').value=api.selected()||'';
 }
 async function refresh(){
  const ticket=++loadSeq;
  try{
   const current=await db.list();
   if(ticket!==loadSeq)return;
   rows=current;drawList();api.sync(rows);
   if(api.visible())api.draw();
  }catch(e){if(ticket===loadSeq)error(e)}
 }
 function open(row=null){
  if(busy)return;
  stop();say();draft=row?{...row}:{id:crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),tree:null,view:null,photo:''};
  nbForm.reset();main.hidden=true;nbForm.hidden=false;
  $('nbName').value=row?.name||'';$('nbInv').value=row?.inv||'';
  $('nbSide').value=row?.side||'unknown';$('nbQr').checked=row?.qr||false;$('nbNote').value=row?.note||'';
  dirty=false;controls();api.focus(draft);top();
 }
 function end(){
  draft=null;dirty=false;stop();main.hidden=false;nbForm.hidden=true;nbForm.reset();top();
  if(api.visible())api.focus(null);
 }
 function place(k,point){
  if(!draft||!api.visible())return;
  if(!api.inside(point.p)){say('outside',true);return}
  draft[k]=point;dirty=true;stop();say();api.focus(draft);
  if(innerWidth<=760)$('nb'+(k==='tree'?'Tree':'View')+'Info').scrollIntoView({block:'center'});
 }
 function gps(k){
  const cancel=pending===k;stop();say();if(cancel)return;
  if(!navigator.geolocation||!window.isSecureContext){say('gpsFail',true);return}
  const token=gen;pending=k;controls();
  const fail=key=>{if(gen!==token)return;stop();say(key,true)};
  try{
   navigator.geolocation.getCurrentPosition(raw=>{
    if(gen!==token||!api.visible())return;
    const r=api.fix(raw);
    if(!r.ok){fail(r.code==='outside'||r.code==='radius'?r.code:'gpsFail');return}
    stop();place(k,{p:r.p,t:r.t,a:r.a,source:'gps'});
   },()=>fail('gpsFail'),{enableHighAccuracy:true,timeout:16000,maximumAge:0});
  }catch(_){fail('gpsFail')}
 }
 function map(k){
  const cancel=pick===k;stop();say();if(cancel)return;
  pick=k;controls();api.ensureFlat();
  $('visual').scrollIntoView({block:'nearest'});
 }
 function mapPoint(p){
  if(!pick||busy||!draft)return;
  if(!api.inside(p)){picker.querySelector('span').textContent=T('outside');return}
  place(pick,{p,t:Date.now(),a:null,source:'map'});
 }
 picker.querySelector('button').onclick=()=>{stop();api.draw()};
 root.addEventListener('keydown',event=>{if(event.key==='Escape'&&(pick||pending))stop()});
 for(const [kind,prefix] of [['tree','nbTree'],['view','nbView']]){
  $(prefix+'GPS').onclick=()=>gps(kind);$(prefix+'Map').onclick=()=>map(kind);
 }
 $('nbNew').onclick=()=>open();
 $('nbTry').onclick=()=>api.route(api.sample(),false);
 $('nbSelect').onchange=()=>{const row=rows.find(r=>r.id===$('nbSelect').value);if(row)api.route(row,false);else api.clear()};
 $('nbCancel').onclick=()=>{if(!dirty||confirm(T('discard'))){say();end()}};
 $('nbAttach').onclick=()=>$('nbFile').click();
 $('nbClearPhoto').onclick=()=>{dirty=true;draft.photo='';controls()};
 $('nbFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file||busy||!draft)return;
  lock(true);say();
  try{draft.photo=await db.photo(file);dirty=true;controls()}catch(err){error(err)}finally{lock(false)}
 };
 nbForm.oninput=()=>{dirty=true};
 nbForm.onsubmit=async e=>{
  e.preventDefault();if(!draft||busy||pick||pending)return;
  if(!draft.tree||!draft.view){say('missing',true);return}
  lock(true);say();
  try{
   await db.save({...draft,name:$('nbName').value,inv:$('nbInv').value,side:$('nbSide').value,note:$('nbNote').value,qr:$('nbQr').checked,updated:Date.now()});
   end();say('saved');await refresh();
  }catch(err){error(err)}finally{lock(false)}
 };
 async function remove(row){
  if(busy||!confirm(T('remove')+'\n'+row.inv+' · '+row.name))return;
  lock(true);
  try{await db.remove(row.id);say('deleted');await refresh()}catch(err){error(err)}finally{lock(false)}
 }
 $('nbExport').onclick=()=>{try{db.download(rows);say('downloaded')}catch(err){error(err)}};
 $('nbLoad').onclick=()=>$('nbImport').click();
 $('nbImport').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file||busy)return;
  lock(true);say();
  try{
   const data=await db.read(file);
   const added=await db.merge(data);
   say('imported',false,' · '+added);await refresh();top();
  }catch(err){error(err)}finally{lock(false)}
 };
 function routeCard(s,planned){
  const r=s?.record;
  arrival.hidden=!r;arrival.replaceChildren();
  $('nbSelect').value=r&&!r.demo?r.id:'';
  if(!r)return;
  const usingTrack=!!s.recorded;
  $('notice').textContent=(r.demo?T('preview')+' ':'')+T('caution');
  if(!planned?.route)$('problem').textContent=T(planned?.error||'near');
  const heading=mk('b',r.demo?T('demo'):r.name+' · '+r.inv);
  arrival.append(heading);
  if(r.photo){
   const img=document.createElement('img');img.alt=T('photoLabel');img.src=r.photo;arrival.append(img);
  }
  if(r.side!=='unknown')arrival.append(mk('div',T('gate')+' · '+T(r.side)));
  if(r.note)arrival.append(mk('div',r.note,'nbText'));
  if(r.qr)arrival.append(mk('small',T('qrOk')));
  if(!r.demo){
   const accuracy=k=>T(k)+' '+(r[k].source==='gps'?'±'+fmt(r[k].a):'· '+T('map'));
   arrival.append(mk('small',accuracy('tree')+' / '+accuracy('view')));
  }
  if(planned?.gap>.5)arrival.append(mk('small',T('offset')+' · '+fmt(planned.gap)));
  if(usingTrack){
   arrival.append(mk('b',T('via')));
   if(planned?.gateGap!=null)arrival.append(mk('small',T('gap')+' · '+fmt(planned.gateGap)));
   arrival.append(mk('small',T('changes')),btn('resetTrack',()=>api.route(r,false)));
  }else if(api.hasTrack())arrival.append(btn('via',()=>api.route(r,true)));
  else if(!r.demo)arrival.append(mk('small',T('noTrack')));
  if(!r.demo&&!draft)arrival.append(btn('edit',()=>{api.show();open(r)}));
  if(!planned?.route)$('problem').after(arrival);else $('last').after(arrival);
 }
 function translate(){
  root.querySelectorAll('[data-nb]').forEach(el=>el.textContent=T(el.dataset.nb));
  controls();drawList();say(message,alert,detail);
 }
 tab.onclick=api.show;
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending)stop()});
 window.addEventListener('pagehide',stop);
 window.addEventListener('beforeunload',e=>{if(dirty||busy){e.preventDefault();e.returnValue=''}});
 translate();
 return {translate,mapPoint,stop,routeCard,T,editing,refresh,dirty:()=>dirty,
  get markers(){return draft?[draft]:rows},get points(){return draft},get picking(){return pick},
  enter(){panel.hidden=false;if(!draft)refresh()},
  leave(){stop();panel.hidden=true}
 };
};
