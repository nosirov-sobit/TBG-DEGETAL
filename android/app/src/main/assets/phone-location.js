/* Foreground-only location display for the packaged visitor guide. */
window.createPhoneLocation = function (options) {
  'use strict';
  const {host, root, walker, t}=options;
  const w=id=>root.getElementById(id);
  const status=document.createElement('p');
  status.id='phoneStatus';status.hidden=true;status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
  w('startStatus').after(status);
  const badge=document.createElement('div');
  badge.id='phoneBadge';badge.hidden=true;badge.setAttribute('aria-hidden','true');
  w('visual').appendChild(badge);
  const origin=document.createElement('span');
  origin.id='phoneOrigin';origin.hidden=true;
  w('from').after(origin);
  const css=document.createElement('style');
  css.textContent=[
   '#phoneStatus{font-size:14px;line-height:1.5;padding:12px 13px;margin:10px 0 14px;border-radius:11px;background:#eaf4fb;color:#164d70;border:1px solid #d2e4f1}',
   '#phoneStatus[data-kind=approximate],#phoneStatus[data-kind=outside],#phoneStatus[data-kind=offpath],#phoneStatus[data-kind=stale],#phoneStatus[data-kind=denied],#phoneStatus[data-kind=timeout],#phoneStatus[data-kind=unavailable]{background:#fff4df;color:#705020;border-color:#eeddb5}',
   '#phoneBadge{position:absolute;left:12px;bottom:42px;max-width:calc(100% - 90px);padding:8px 11px;border:1px solid #c6dfed;border-radius:10px;background:#fffefb;box-shadow:0 2px 10px #143f3020;color:#155e89;font-size:12px;font-weight:650;pointer-events:none}',
   '#phoneBadge:before{content:"";display:inline-block;width:9px;height:9px;background:#087ed8;border:2px solid white;box-shadow:0 0 0 1px #82b1ca;border-radius:50%;margin-right:7px}',
   ':host([data-phone=stale]) #phoneBadge{color:#62736c}',
   ':host([data-phone=stale]) #phoneBadge:before{background:#65746f}',
   '#phoneOrigin{display:flex;align-items:center;min-height:44px;padding:8px 11px;border:1px solid #c1d5cb;border-radius:9px;background:#f3f8f1;font-weight:600;font-size:14px}',
   ':host([data-phone]) #from,:host([data-phone]) #startStatus,:host([data-phone]) .player,:host([data-phone]) #progress,:host([data-phone]) #steps,:host([data-phone]) #detail,:host([data-phone]) #soundArea,:host([data-phone]) #rot,:host([data-phone]) .legend{display:none!important}',
   ':host([data-phone]:not([data-phone=route])) #results{display:none!important}',
   ':host([data-phone]) #here{min-height:44px;background:#dcefe5;color:#154e3c}'
  ].join('\n');
  root.appendChild(css);
  let active=false,watch=null,generation=0,deadline=0,staleTimer=0;
  let kind='',fix=null;
  const WATCHDOG=30000,STALE=30000;
  const accuracy=()=>fix?'±'+Math.ceil(fix.accuracy)+' '+t('m','м','m'):'';
  const message=()=>({
    waiting:t('Joyingiz aniqlanmoqda. GPSni shu tugma bilan to‘xtatishingiz mumkin.','Определяем местоположение. Этой же кнопкой можно остановить GPS.','Finding your location. Use the same button to stop GPS.'),
    approximate:t('Joyingiz taxminan topildi. Aniqlik: ','Приблизительное местоположение найдено. Точность: ','Approximate location found. Accuracy: ')+accuracy()+'. '+t('Ko‘k doira telefon bildirgan aniqlik hududini ko‘rsatadi. Signal yaxshilanganda nuqta yangilanadi.','Синий круг показывает область точности по данным телефона. Точка обновится при улучшении сигнала.','The blue circle shows the accuracy area reported by your phone. The point updates as the signal improves.'),
    route:t('Joyingiz yangilanmoqda. Aniqlik: ','Местоположение обновляется. Точность: ','Your location is updating. Accuracy: ')+accuracy()+'. '+t('Yo‘nalish yaqin sinov yo‘lagidan hisoblandi. Yo‘laklar hali dalada tekshirilmagan.','Маршрут построен от ближайшей примерной дорожки. Дорожки ещё не проверены на местности.','The route starts at the nearby trial path. Paths have not yet been field-verified.'),
    offpath:t('Joyingiz xaritada ko‘rsatilgan. Aniqlik: ','Ваша точка показана на карте. Точность: ','Your point is shown on the map. Accuracy: ')+accuracy()+'. '+t('Nuqta sinov yo‘lagiga yetarlicha yaqin emas; bu nuqtadan yo‘nalish hisoblanmadi. GPS yangilanmoqda.','Точка недостаточно близко к примерной дорожке; маршрут отсюда не построен. GPS продолжает обновляться.','The point is not close enough to a trial path to calculate a route. GPS updates continue.'),
    outside:t('Telefon bergan nuqta sinov xaritasi hududidan tashqarida. Aniqlik: ','Точка телефона находится за пределами этой пробной карты. Точность: ','The point reported by your phone is outside this trial map. Accuracy: ')+accuracy()+'. '+t('Yangi koordinata kutilmoqda.','Ожидаем новые координаты.','Waiting for another position.'),
    stale:t('Yangi koordinata kelmadi. Kulrang nuqta — oxirgi joylashuv; hozirgi joyingiz deb qabul qilmang. GPS yangilanishini kutmoqda.','Новая координата не поступила. Серая точка — последнее местоположение, а не подтверждённая текущая позиция. Ожидаем обновление GPS.','No fresh position has arrived. The grey point is the last reading, not a confirmed current position. Waiting for a GPS update.'),
    denied:t('Joylashuvga ruxsat berilmadi. Android sozlamalarida ushbu ilovaga joylashuv ruxsatini bering va «Mening joyim»ni qayta bosing.','Доступ к местоположению не разрешён. Разрешите его этому приложению в настройках Android и снова нажмите «Моё местоположение».','Location access was not allowed. Enable location permission for this app in Android settings, then tap My location again.'),
    timeout:t('Telefon 30 soniya ichida yangi koordinata bermadi. Qayta urinish uchun «Mening joyim»ni bosing.','Телефон не передал новую координату за 30 секунд. Для повторной попытки нажмите «Моё местоположение».','The phone did not return a fresh position within 30 seconds. Tap My location to try again.'),
    unavailable:t('Telefon hozir joylashuvni aniqlay olmadi. «Mening joyim»ni bosib qayta urinishingiz mumkin.','Телефон сейчас не смог определить местоположение. Можно повторить попытку кнопкой «Моё местоположение».','The phone could not determine its location. You can retry with My location.'),
    stopped:t('GPS to‘xtatildi. Xarita yana tanlangan boshlanish nuqtasidan yo‘lni ko‘rsatadi.','GPS остановлен. Карта снова показывает маршрут от выбранной начальной точки.','GPS stopped. The map again shows a route from the selected starting point.')
  })[kind]||'';
  function refresh(){
    if(active)host.dataset.phone=kind;else host.removeAttribute('data-phone');
    status.hidden=!kind;status.dataset.kind=kind;
    status.textContent=message();
    if(fix)status.dataset.accuracy=String(fix.accuracy);else delete status.dataset.accuracy;
    badge.hidden=!active||!fix;
    badge.textContent=(kind==='stale'?t('Oxirgi nuqta','Последняя точка','Last position'):kind==='outside'?t('Xaritadan tashqarida','За пределами карты','Outside this map'):t('Mening joyim','Моё местоположение','My location'))+' · '+accuracy();
    origin.hidden=!active;
    origin.textContent=kind==='waiting'?t('GPS kutilmoqda','Ожидаем GPS','Waiting for GPS'):t('Telefon joylashuvi','Местоположение телефона','Phone location');
    w('from').disabled=active;
    w('pedestrian').disabled=active;
    w('here').disabled=false;
    w('hereText').textContent=active?t('GPSni to‘xtatish','Остановить GPS','Stop GPS'):t('Mening joyim','Моё местоположение','My location');
  }
  function stop(show=true){
    ++generation;active=false;
    clearTimeout(deadline);clearTimeout(staleTimer);deadline=staleTimer=0;
    if(watch!==null){try{navigator.geolocation.clearWatch(watch)}catch{}watch=null}
    fix=null;kind=show?'stopped':'';
    walker.endPhoneLocation();refresh();
  }
  function fail(reason){
    stop(false);kind=reason;refresh();
  }
  function markStale(){
    if(!active||!fix)return;
    kind='stale';walker.stalePhoneLocation();refresh();
  }
  function start(){
    if(active)return;
    if(!window.isSecureContext||!navigator.geolocation){fail('unavailable');return}
    ++generation;
    const token=generation;
    active=true;fix=null;kind='waiting';
    walker.beginPhoneLocation();refresh();
    deadline=setTimeout(()=>{if(active&&generation===token&&!fix)fail('timeout')},WATCHDOG);
    const success=position=>{
      if(!active||generation!==token||document.hidden)return;
      if(fix&&position?.timestamp<fix.timestamp)return;
      const next=walker.updatePhoneLocation(position);
      if(!next.ok)return;
      fix=next;kind=next.state;
      clearTimeout(deadline);deadline=0;
      clearTimeout(staleTimer);
      // Expire according to the reading's age, not merely callback arrival.
      staleTimer=setTimeout(()=>{if(active&&generation===token)markStale()},Math.max(0,STALE-(Date.now()-next.timestamp)));
      refresh();
    };
    const error=e=>{
      if(!active||generation!==token)return;
      if(e?.code===1){fail('denied');return}
      if(fix){markStale();return}
      // The independent wall-clock deadline bounds permission-dialog waiting too.
      if(e?.code!==3)fail('unavailable');
    };
    try{
      const id=navigator.geolocation.watchPosition(success,error,{enableHighAccuracy:true,maximumAge:0,timeout:20000});
      if(active&&generation===token)watch=id;else navigator.geolocation.clearWatch(id);
    }catch{if(generation===token)fail('unavailable')}
  }
  return Object.freeze({start,stop,refresh,get active(){return active}});
};
