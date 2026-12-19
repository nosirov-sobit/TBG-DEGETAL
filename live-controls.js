/* Foreground GPS navigation. Coordinates remain in memory on this device. */
window.createLiveGardenNav=function(root,api){
 'use strict';
 const $=id=>root.getElementById(id);
 const text={
  start:['Navigatsiyani boshlash','Начать навигацию','Start navigation'],
  stop:['Navigatsiyani to‘xtatish','Остановить навигацию','Stop navigation'],
  destination:['Manzil','Куда идём','Destination'],
  choose:['Xaritadan manzil tanlash','Выбрать цель на карте','Choose destination on map'],
  pick:['Xaritada yo‘lak ustiga bosing.','Нажмите на дорожку на карте.','Tap a path on the map.'],
  selected:['Tanlangan manzil','Выбранная цель','Selected destination'],
  plant:['Tanlangan o‘simlik','Выбранное растение','Selected plant'],
  follow:['Meni kuzatish','Следовать за мной','Follow me'],
  refresh:['Yangilash','Обновить','Refresh'],
  following:['Xarita sizga ergashyapti','Карта следует за вами','Following your location'],
  waiting:['GPS joylashuvi aniqlanmoqda…','Определяем положение GPS…','Finding your GPS location…'],
  live:['Jonli GPS','GPS в реальном времени','Live GPS'],
  stopped:['Navigatsiya to‘xtatildi.','Навигация остановлена.','Navigation stopped.'],
  paused:['Navigatsiya pauzada. Xarita ochilganda davom etadi.','Навигация на паузе. Продолжится при открытии карты.','Navigation paused. It resumes when the map is visible.'],
  denied:['Joylashuvga ruxsat berilmadi. Android sozlamalarida aniq joylashuvga ruxsat bering.','Нет разрешения на геопозицию. Разрешите точное местоположение в настройках Android.','Location permission denied. Allow precise location in Android settings.'],
  unavailable:['GPS bu oynada ishlamaydi. Ilovani qayta oching.','GPS недоступен в этом окне. Откройте приложение заново.','GPS is unavailable here. Reopen the app.'],
  signal:['GPS signali kutilmoqda. Oxirgi joylashuv ko‘rsatilmoqda.','Ожидаем сигнал GPS. Показано последнее положение.','Waiting for GPS. Showing the last known location.'],
  noSignal:['Joylashuv hali olinmadi. Telefonda GPS yoqilganini tekshiring. Qidiruv davom etmoqda.','Координаты пока не получены. Проверьте, включено ли местоположение. Поиск продолжается.','No location yet. Check that device location is enabled. The search continues.'],
  accuracy:['Taxminiy joylashuv ko‘rsatilmoqda. Aniqroq GPS o‘lchovi kutilmoqda.','Показано приблизительное положение. Ожидаем уточнения GPS.','Showing an approximate position. Waiting for a more accurate GPS fix.'],
  estimate:['GPS o‘lchovi','Измерение GPS','GPS estimate'],
  jump:['GPS nuqtasi keskin o‘zgardi. Keyingi o‘lchov kutilmoqda.','Резкий скачок GPS. Ожидаем следующее измерение.','GPS position jumped. Waiting for the next fix.'],
  outside:['Bog‘ yo‘lagiga yaqinlashing. Joylashuvingiz yangilanmoqda.','Подойдите к дорожке сада. Положение обновляется.','Move closer to a garden path. Your location is updating.'],
  noRoute:['Bu manzilgacha tutash yo‘l topilmadi. Boshqa manzil tanlang.','До цели нет связанного маршрута. Выберите другую цель.','No connected route to this destination. Choose another.'],
  returnPath:['Yo‘lakka qayting. Joylashuvingiz yangilanmoqda.','Вернитесь на дорожку. Положение обновляется.','Return to a path. Your location is updating.'],
  rerouted:['Yo‘nalish qayta hisoblandi.','Маршрут перестроен.','Route recalculated.'],
  arrived:['Manzilga yetdingiz.','Вы достигли цели.','You have arrived.'],
  near:['Manzil yaqin. GPS aniqlashini kuting.','Цель рядом. Ожидаем уточнения GPS.','Destination nearby. Waiting for GPS confirmation.'],
  hint:['Manzilni tanlang va navigatsiyani boshlang. Yurishingiz bilan joylashuv va masofa avtomatik yangilanadi.','Выберите цель и начните навигацию. Положение и расстояние обновляются при ходьбе.','Choose a destination and start. Your position and distance update as you walk.'],
  foreground:['Navigatsiya ilova ochiq turganda ishlaydi.','Навигация работает при открытом приложении.','Navigation runs while the app is visible.'],
  minute:['daq.','мин','min'],
  metre:['m','м','m'],
  remaining:['Qolgan yo‘l','Осталось','Remaining'],
  startPoint:['Bog‘ kirishi','Вход в сад','Garden entrance'],
  before:['Markaziy maydon','Центральная площадь','Central square'],
  end:['G‘arbiy yo‘lak','Западная дорожка','West path'],
  south:['Janubiy yo‘lak','Южная дорожка','South path'],
  pond:['Sharqiy yo‘lak','Восточная дорожка','East path']
 };
 const T=k=>text[k][{uz:0,ru:1,en:2}[api.get().lang]||0];
 const set=(id,value)=>{const e=$(id);if(e&&e.textContent!==value)e.textContent=value};
 const tracker=window.GardenLiveNavigation.createTracker({metresPerUnit:api.PX,maxAccuracy:60});
 let wanted=false,active=false,suspended=false,watch=null,generation=0,fix=null,result=null;
 let following=true,notice='',timer=0,wake=null,wakeRequest=0,routeReady=false,routeVersion=0;
 let lastReroute=0,noticeUntil=0,routeNeeded=true,picking=false,rendering=false;
 const style=document.createElement('style');
 style.textContent=[
  '#liveNavigation{margin:10px 0 15px;padding:12px;border:1px solid #bfd7c7;background:#f0f7f1;border-radius:13px}',
  '#liveNavigation label{font-size:14px;margin-bottom:6px}#navDestination{margin:0 0 9px;min-height:44px;padding:9px;width:100%;font-size:14px}',
  '#navStart{width:100%;min-height:47px;padding:11px 9px;background:#11543e;color:white;border-radius:10px;font-size:15px}',
  '#navStart[aria-pressed=true]{background:#8c3e30}#navHint{font-size:12px;line-height:1.45;color:#426354;margin:8px 0 0}',
  '#mapPane{display:flex;flex:1;flex-direction:column;min-width:0;min-height:0}#mapPane>#visual{min-height:0}',
  '#navigationHUD{position:relative;flex:none;display:grid;grid-template-columns:32px minmax(0,1fr) auto;align-items:center;gap:9px;background:#fffefa;color:#174c3b;border-top:1px solid #d3e1d6;padding:10px 13px;pointer-events:none}',
  '#navigationHUD[hidden]{display:none!important}#navTurn{display:block;font-size:15px;line-height:1.35}#navMetrics{display:block;font-size:13px;margin-top:4px;color:#e4f7e7}#navState{display:block;font-size:11px;margin-top:4px;color:#d1e6dc;line-height:1.35}',
  '#navArrow{font:700 27px/1 Arial,sans-serif;text-align:center}#navMetrics{color:#4c6658;margin-top:3px}#navAccuracy{font-size:11px;white-space:nowrap;color:#526c60}#navState{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}',
  '#navFollow{position:absolute;left:12px;bottom:27px;z-index:4;min-height:42px;min-width:42px;padding:10px;background:white;border:1px solid #c2d7cb;border-radius:12px;box-shadow:0 2px 9px #103a2520}',
  '#navFollow[aria-pressed=true]{background:#11543e;color:white}#navFollow svg{width:21px;height:21px}',
  ':host(.live-active) #results .player,:host(.live-active) #progress{display:none}',
  ':host(.live-active) #flag,:host(.live-active) #key,:host(.live-active) #rot,:host(.live-active) #liveTurn{display:none!important}',
  ':host(.live-active) #visual:not(.trail) .tools{top:50%}',
  ':host(.live-active) #pace{display:none!important}',
  '#map.destination-pick{cursor:crosshair}',
  '@media(max-width:760px){#navigationHUD{padding:9px 12px;gap:8px}#navTurn{font-size:14px}#navMetrics{font-size:12px}#liveNavigation{padding:10px;margin:9px 0 12px}#navFollow{left:9px;bottom:26px}}'
 ].join('\n');
 root.appendChild(style);
 $('startStatus').insertAdjacentHTML('afterend','<section id="liveNavigation"><label id="navDestinationLabel" for="navDestination"></label><select id="navDestination"></select><button id="navStart" type="button" aria-pressed="false"></button><p id="navHint"></p></section>');
 const visual=$('visual'),mapPane=document.createElement('div');mapPane.id='mapPane';
 visual.parentNode.insertBefore(mapPane,visual);mapPane.appendChild(visual);
 mapPane.insertAdjacentHTML('beforeend','<div id="navigationHUD" hidden><span id="navArrow" aria-hidden="true">↑</span><div><strong id="navTurn"></strong><span id="navMetrics"></span></div><span id="navAccuracy"></span><span id="navState" role="status"></span></div>');
 visual.insertAdjacentHTML('beforeend','<button id="navFollow" type="button" aria-pressed="true"><svg aria-hidden="true"><use href="#loc"/></svg></button>');
 const select=$('navDestination');
 for(const key of ['before','start','end','south','pond','map'])select.add(new Option('',key));
 function clock(t){return new Date(t).toLocaleTimeString(api.get().lang==='uz'?'uz-UZ':api.get().lang==='ru'?'ru-RU':'en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})}
 function reading(){
  if(!fix)return '';
  return T(fix.accuracy>35?'estimate':'live')+' '+clock(fix.timestamp)+' · ±'+Math.ceil(fix.accuracy)+' '+T('metre');
 }
 function noticeText(){return T(notice==='signal'&&!fix?'noSignal':notice||'waiting')}
 function status(){
  if(!notice)return reading();
  return noticeText()+(fix?' '+reading():'');
 }
 function fresh(){return !!fix&&Date.now()-fix.timestamp<30000&&fix.timestamp-Date.now()<=5000}
 function guidance(){
  return !!(wanted&&active&&!suspended&&!picking&&routeReady&&!routeNeeded&&fresh()&&
   result?.accepted&&result.navigationConfident&&!result.offRoute&&
   !['waiting','paused','signal','accuracy','jump','outside','noRoute','denied','unavailable'].includes(notice));
 }
 function render(){
  if(rendering)return;
  rendering=true;
  try{
  const s=api.get(),r=s.route;
  set('navStart',T(wanted?'stop':'start'));
  $('navStart').setAttribute('aria-pressed',String(wanted));
  root.host.classList.toggle('live-active',wanted);
  const layoutChanged=$('navigationHUD').hidden!==!wanted;
  $('navigationHUD').hidden=!wanted;
  if(layoutChanged)api.layoutChanged?.();
  $('navFollow').hidden=!fix&&!wanted;
  $('navFollow').setAttribute('aria-pressed',String(following));
  $('navFollow').title=T(following?'following':'follow');
  $('navFollow').setAttribute('aria-label',T(following?'following':'follow'));
  set('navHint',picking?T('pick'):wanted?T('foreground'):T('hint'));
  if($('from'))$('from').disabled=wanted;
  if(wanted){set('hereText',T('follow'));if($('here'))$('here').disabled=false}
  else if($('hereText')?.textContent===T('follow'))set('hereText',T('refresh'));
  if(wanted){
   const confident=guidance();
   const remain=result?.arrived?0:result&&routeReady?result.remaining:r?r.total:0;
   const speed=result&&result.speed>.45?Math.min(2.2,result.speed):1.11;
    set('navTurn',picking?T('pick'):confident&&result?.arrived?T('arrived'):!confident?noticeText():$('next').textContent||T('live'));
    set('navMetrics',confident&&routeReady&&result?T('remaining')+': '+Math.round(remain)+' '+T('metre')+' · ≈ '+Math.ceil(remain/speed/60)+' '+T('minute'):'');
   set('navArrow',confident?result?.arrived?'✓':$('arrow')?.dataset?.mark||'↑':'◎');
   set('navAccuracy',fix?'±'+Math.ceil(fix.accuracy)+' '+T('metre'):'GPS');
   set('navState',status());
    if($('problem'))$('problem').hidden=true;
   const card=$('startStatus');card.hidden=false;card.textContent=status();
   card.classList.toggle('error',!!notice&&!['waiting','rerouted','arrived','paused','near'].includes(notice));
  }else if(notice){
    const card=$('startStatus');card.hidden=false;card.textContent=noticeText();
   card.classList.toggle('error',['denied','unavailable'].includes(notice));
  }
   if($('results'))$('results').hidden=!r||(wanted&&!guidance());
  $('progress').disabled=wanted||!r||r.total<.1;
  if($('eyePlay'))api.syncFoot?.();
  }finally{rendering=false}
 }
 function translate(){
  set('navDestinationLabel',T('destination'));
  for(const o of select.options)o.textContent=T(o.value==='start'?'startPoint':o.value==='map'?'choose':o.value==='custom'?'selected':o.value==='plant'?'plant':o.value);
  render();
 }
 function syncDestination(){
  const dest=api.get().stop;
  const key=dest?.pathDestination?(dest.destinationKey||'custom'):'plant';
  if(!Array.from(select.options).some(o=>o.value===key))select.add(new Option('',key));
  select.value=key;translate();
 }
 async function acquireWake(){
  const id=++wakeRequest;
  try{
   if(!navigator.wakeLock||document.hidden||!active)return;
   const lock=await navigator.wakeLock.request('screen');
   if(id!==wakeRequest||!active||document.hidden||!api.visible()){await lock.release();return}
   wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null});
  }catch(_){}
 }
 function releaseWake(){
  wakeRequest++;
  if(wake){try{wake.release().catch(()=>{})}catch(_){}wake=null}
 }
 function clearWatch(){
  generation++;clearTimeout(timer);timer=0;
  if(watch!==null){try{navigator.geolocation.clearWatch(watch)}catch(_){}watch=null}
  active=false;releaseWake();
 }
 function stale(){
  clearTimeout(timer);timer=0;
  if(!active||!fix)return;
  const gen=generation,stamp=fix.timestamp;
  timer=setTimeout(()=>{
   if(gen!==generation||!active||!wanted||!fix||fix.timestamp!==stamp)return;
   if(fresh()){stale();return}
   timer=0;notice='signal';api.quiet();render();api.draw(false);
  },Math.max(0,30000-(Date.now()-fix.timestamp)));
 }
 function projectCurrent(route){
  const p=window.GardenLiveNavigation.project(route.line,route.ds,fix.point,api.PX);
  if(!p)return null;
  const base=tracker.getState(),end=route.line[route.line.length-1];
  return {...base,accepted:true,reason:null,position:fix.point.slice(),
   projectedPosition:p.point,progress:p.progress,remaining:p.remaining,total:p.total,
   crossTrack:p.crossTrack,segmentIndex:p.segmentIndex,routeHeading:p.heading,
   endpointDistance:Math.hypot(end[0]-fix.point[0],end[1]-fix.point[1])*api.PX};
 }
 function routeFromFix(announce=false){
  if(!fix)return false;
  const plan=api.buildRoute(fix);
  if(!plan||!plan.route){
   routeReady=false;routeNeeded=true;result=null;
   notice=plan?.reason==='outside'?'outside':'noRoute';
   api.clearRoute();tracker.setRoute(null);render();return false;
  }
  tracker.setRoute(plan.route);
  result=projectCurrent(plan.route);
  if(!result){
   routeReady=false;routeNeeded=true;notice='noRoute';
   api.clearRoute();tracker.setRoute(null);render();return false;
  }
  routeReady=true;routeNeeded=false;lastReroute=Date.now();
  if(announce){notice='rerouted';noticeUntil=Date.now()+6500}
  routeVersion++;
  api.applyRoute(plan,fix);
  api.progress(result,fix);
  return true;
 }
 function receive(raw,gen){
  if(gen!==generation||!active||!wanted)return;
  const c=raw&&raw.coords;
  if(!c||!Number.isFinite(c.latitude)||!Number.isFinite(c.longitude)||
   !Number.isFinite(c.accuracy)||c.accuracy<0||c.latitude<-90||c.latitude>90||c.longitude<-180||c.longitude>180)return;
  const stamp=raw.timestamp==null?Date.now():raw.timestamp;
  if(!Number.isFinite(stamp)||Date.now()-stamp>30000||stamp-Date.now()>5000)return;
  if(fix&&stamp<=fix.timestamp)return;
  const position=api.xy([c.longitude,c.latitude]);
  if(!position||!position.every(Number.isFinite))return;
  const incoming={point:position,accuracy:c.accuracy,timestamp:stamp,
   speed:Number.isFinite(c.speed)?c.speed:null,heading:Number.isFinite(c.heading)?c.heading:null};
  // Showing an estimate is separate from authorising route guidance. Retain
  // the device's actual coordinates/radius and keep listening for improvement.
  if(c.accuracy>35){
   fix=incoming;result=null;notice='accuracy';routeNeeded=true;
   if(routeReady)api.clearRoute('gpsWait');
   routeReady=false;tracker.reset();stale();api.quiet();render();
   api.draw(following&&!picking);return;
  }
  const out=tracker.update(incoming);
  if(!out.accepted){
   if(out.reason==='out_of_order')return;
   notice=out.reason==='low_accuracy'?'accuracy':out.reason==='implausible_jump'?'jump':'signal';
   api.quiet();render();return;
  }
  // Use the engine's validated timestamp, including the fallback for platforms
  // that omit Position.timestamp. No fabricated fix is sent back to the tracker.
  fix={...incoming,timestamp:out.timestamp};result=out;stale();
  if(notice!=='rerouted'||noticeUntil<=Date.now())notice='';
  if(!out.navigationConfident)notice='accuracy';
  if(!picking&&out.navigationConfident&&(!routeReady||routeNeeded)){
   if(!routeFromFix(false)){api.draw(following);return}
  }else if(!picking&&out.navigationConfident&&out.reroute&&Date.now()-lastReroute>4000){
   if(!routeFromFix(true)){api.draw(following);return}
  }
  if(routeReady&&result?.accepted){
   if(result.arrived)notice='arrived';
   else if(result.offRoute&&!notice)notice='returnPath';
   else if(result.remaining<3&&!notice)notice='near';
   api.progress(result,fix);
  }
  render();api.draw(following&&!picking);
 }
 function beginWatch(){
  if(!wanted||active||document.hidden||!api.visible())return;
  if(!navigator.geolocation||!window.isSecureContext){wanted=false;notice='unavailable';render();return}
  suspended=false;active=true;notice='waiting';render();
  const gen=++generation;
  stale();
  try{
   const id=navigator.geolocation.watchPosition(raw=>receive(raw,gen),err=>{
    if(gen!==generation||!active)return;
    if(err?.code===1){clearWatch();wanted=false;notice='denied';api.quiet()}
    else {notice='signal';api.quiet()}
    render();
   },{enableHighAccuracy:true,maximumAge:0,timeout:15000});
   if(gen!==generation||!active){navigator.geolocation.clearWatch(id);return}
   watch=id;
   acquireWake();
  }catch(_){clearWatch();wanted=false;notice='unavailable';render()}
 }
 function start(){
  if(wanted){stop();return}
  api.prepare();
  wanted=true;suspended=false;following=true;picking=false;fix=null;result=null;routeNeeded=true;routeReady=false;noticeUntil=0;
  tracker.reset();notice='waiting';api.pendingLocation?.();api.clearRoute('gpsWait');
  render();api.draw(false);beginWatch();
 }
 function stop(){
  clearWatch();wanted=false;suspended=false;notice='stopped';picking=false;
  api.cancelFollow?.();api.quiet();render();api.draw(false);
 }
 function suspend(){
  if(!wanted)return;
  clearWatch();suspended=true;notice='paused';api.cancelFollow?.();api.quiet();render();
 }
 function resume(){if(wanted&&!active){tracker.reset();result=null;routeReady=false;routeNeeded=true;api.clearRoute('gpsWait');beginWatch()}}
 function destinationChanged(){
  if(!wanted){syncDestination();return}
  routeNeeded=true;routeReady=false;result=null;api.quiet();
  syncDestination();
  if(fresh()&&fix.accuracy<=35){
   routeFromFix(true);
  }else {
   notice=fix&&!fresh()?'signal':fix?'accuracy':'waiting';
   api.clearRoute('gpsWait');
  }
  render();api.draw(following);
 }
 function setFollow(value){following=!!value;if(!following)api.cancelFollow?.();render()}
 function recenter(){
  if(!wanted){start();return}
  following=true;render();
  if(!active)beginWatch();
  api.resumeFollow?.();
  if(fix)api.draw(true,true);
 }
 $('navStart').onclick=start;
 $('navFollow').onclick=recenter;
 select.onchange=()=>{
  if(select.value==='map'){picking=true;following=false;api.pickDestination();render();return}
  if(['custom','plant'].includes(select.value))return;
  picking=false;api.selectDestination(select.value);
 };
 translate();
 return Object.freeze({
  start,stop,suspend,resume,translate,render,syncDestination,destinationChanged,setFollow,recenter,
  finishPicking(){picking=false;following=true},
  get wanted(){return wanted},get active(){return active},get suspended(){return suspended},
  get following(){return following},get fix(){return fix},get result(){return result},
  get guidance(){return guidance()},
  get routeVersion(){return routeVersion}
 });
};
