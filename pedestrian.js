/* One progress value for the overhead map, walking camera and arrival card. */
window.createPedestrian=function(root,api){
 'use strict';
 const $=id=>root.getElementById(id);
 const v=$('visual');
 const i18n={
  pedestrian:['Piyoda','Пешком','Walk'],label:['Piyoda sayr','Пешая прогулка','Walking tour'],
  model:['Virtual sayr · namuna','Виртуальная прогулка · модель','Virtual walk · simulation'],
  pace:['Sayr tezligi','Скорость прогулки','Walking speed'],
  normal:['Boshlash','Начать','Start'],again:['Takrorlash','Повторить','Replay'],resume:['Davom etish','Продолжить','Resume'],pause:['Pauza','Пауза','Pause'],
  close:['Yopish','Закрыть','Close'],open:['To‘liq pasport','Полный паспорт','Full passport'],
  sample:['Namunaviy pasport','Пример паспорта','Sample passport'],
  photo:['Yo‘lakdan olingan surat','Фото с дорожки','Photo from the path'],
  gallery:['Pasportdagi surat','Фотография из паспорта','Passport photo'],
  field:['Dala daftaridagi qayd','Полевая запись','Field note'],
  passport:['Elektron pasport','Электронный паспорт','Digital passport'],
  pic:['Botanik tasvir','Иллюстрация','Illustration'],
  absent:['Surat biriktirilmagan','Фото не добавлено','No photo attached'],
  caution:['Yo‘lak va manzara shartli. Haqiqiy sayrda belgilangan yo‘lakdan yuring.','Дорожки и пейзаж условны. В саду следуйте по размеченным дорожкам.','Paths and scenery are illustrative. In the garden, stay on marked paths.'],
  speedHint:['1× tezlikda odatiy yurish sur’ati ko‘rsatiladi.','1× соответствует обычному шагу.','1× simulates an ordinary walking pace.']
 };
 const T=k=>i18n[k][{uz:0,ru:1,en:2}[api.get().lang]];
 const put=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
 const on=(id,b)=>$(id).setAttribute('aria-pressed',String(!!b));
 let active=false,arrived=false,scene=null,map4=false;
 const style=document.createElement('style');
 style.textContent=`
 .views #pedestrian{gap:0}
 #visual.showCard #trailControls,#visual.showCard #seasons,#visual.showCard #key,#visual.showCard .tools,
 #visual.trail .tools,#visual.trail #rot,#visual.trail #key,#visual.trail #scaleBox,#visual.trail #flag,#visual.trail #liveTurn{display:none!important}
 #visual.trail #map{pointer-events:none;touch-action:auto}
 #visual.trail .views{top:16px;right:16px}
 #visual.trail #seasons{bottom:24px;display:flex;left:50%;transform:translateX(-50%)}
 #trailPanel{position:absolute;top:0;bottom:0;left:0;right:0;pointer-events:none;background:linear-gradient(0deg,#05231457 0%,transparent 27%)}
 #trailHud{position:absolute;left:16px;top:16px;background:#0a4135f5;color:#fff;max-width:calc(100% - 394px);padding:13px 16px;border-radius:13px;box-shadow:0 3px 16px #091e2840}
 #trailHud small{display:block;line-height:1.3;font-size:12px;color:#c8e9d6}
 #trailFeedback{display:block;font-size:12px;max-width:280px;color:#f3eac9}#trailFeedback:not(:empty){margin-top:5px}
 #trailHud b{display:flex;align-items:center;font-size:16px;margin-top:3px;line-height:1.25;font-weight:600}
 #trailHud svg{margin-right:8px;color:#f7d684}
 #trailControls{pointer-events:auto;position:absolute;display:flex;align-items:center;bottom:86px;left:50%;transform:translateX(-50%);background:#093f34f5;border:1px solid #ffffff4d;border-radius:28px;box-shadow:0 3px 16px #0c211e33;white-space:nowrap;padding:4px;color:white}
 #trailControls button{height:39px;color:white;padding:0 16px;font-size:14px;border-radius:24px;gap:0}
 #trailControls button:hover{background:#1b654d}
 #trailControls svg{width:16px;height:16px;margin-right:8px;stroke:none;fill:currentColor}
 #trailControls #pace{min-width:62px;border-left:1px solid #ffffff55;color:#f8df9c;border-radius:0 22px 22px 0;padding:0 12px}
 #trailControls #eyeAudio{width:40px;padding:0}
 #eyeAudio svg{margin:0;width:19px;height:19px;fill:none;stroke:currentColor}
 #eyeAudio[aria-pressed=true]{color:#ffdca3}
 #soundArea{display:flex;align-items:center;flex-wrap:wrap;margin:6px 0 10px;gap:6px}
 #walkVoice{background:#eaf3ed;color:#14563e;font-size:13px;padding:8px 11px;border:1px solid #c6ddce;border-radius:9px}
 #walkVoice[aria-pressed=true]{background:#16553f;color:#fff}
 #voiceStatus{display:block;font-size:12px;color:#315847;flex:1;min-width:123px}
 #sceneHint{font-size:12px;color:#51685f;margin:0 0 10px}
 #walkPassport{position:absolute;bottom:26px;right:22px;z-index:4;overflow:auto;max-height:calc(100% - 108px);width:335px;max-width:calc(100% - 28px);background:#fffef9;border-radius:16px;box-shadow:0 12px 36px #0f281f45;border:1px solid #e4e8d9;padding:18px;color:#103b30;overflow-wrap:anywhere}
 #walkPassport .head{display:flex;align-items:center;justify-content:space-between;font-weight:650;font-size:13px;color:#427149;margin-bottom:8px}
 #passportClose{font-size:25px;line-height:1;min-width:36px;height:36px;background:#eef4ee;border-radius:50%}
 #passBody{display:flex;align-items:center}
 #passImage{flex:none;width:90px;margin-right:13px;text-align:center;font-size:11px;line-height:1.2;color:#516e5c}
 #passImage svg,#passImage img{display:block;background:#edf4e9;width:100%;height:86px;border-radius:10px;object-fit:cover;margin-bottom:5px;stroke:none;fill:initial}
 #passImage.large{width:100%;margin:0 0 10px}
 #passImage.large img{height:auto;max-height:205px;object-fit:contain}
 #passBody.withPhoto{display:block}
 #passName{font:600 22px/1.1 Georgia,serif;margin:0 0 5px}
 #passLatin{font:italic 15px Georgia,serif}
 #passInv,#passLast,#passNote,#passMissing{font-size:13px;margin-top:7px;line-height:1.4}
 #passLast,#passMissing{color:#446152}
 #passNote:empty,#passInv:empty,#passMissing:empty{display:none}
 #passOpen{width:100%;padding:9px;margin-top:12px}
 @media(max-width:1200px){
  #visual .views button{padding-inline:9px;font-size:12px}
  #trailHud{padding:11px;max-width:calc(100% - 320px)}
  #trailHud b{font-size:14px}
 }
 @media(max-width:1080px){
  #visual .views button svg{display:none}
  #visual .views{right:8px;top:10px}
  #visual .views button{padding-inline:7px;font-size:11px}
  #visual .flag{top:10px;left:8px;padding:9px;font-size:11px}
  #trailHud{top:76px;max-width:calc(100% - 33px)}
 }
 @media(max-width:760px){
  #visual.trail{height:60vh;height:60svh;min-height:372px;max-height:650px}
  #visual.trail .views{right:10px;top:9px}
  #visual .views button{min-height:34px;padding-inline:7px}
  #visual .flag{max-width:calc(100% - 221px);line-height:1.1}
  #visual .flag:before{display:none}
  #trailHud{left:10px;top:58px;padding:8px 11px}
  #trailHud small{font-size:11px}#trailHud b{font-size:13px}
  #trailControls{bottom:71px}#trailControls button{height:36px;font-size:13px}
  #visual.trail #seasons{bottom:21px}
  #walkPassport{right:10px;bottom:20px;padding:12px;max-width:calc(100% - 20px);max-height:calc(100% - 85px)}
  #passBody.withPhoto{display:flex}#passImage.large{width:40%;margin:0 12px 0 0}
  #passName{font-size:18px}#passImage.large img{max-height:112px}
 }
 @media(max-width:385px){
  #visual .views button{font-size:10px;padding-inline:5px}#visual .flag{font-size:10px;max-width:calc(100% - 204px);padding:7px 5px}
 }`;
 root.appendChild(style);
 root.querySelector('.views').insertAdjacentHTML('beforeend','<button id="pedestrian" type="button" aria-pressed="false"><svg aria-hidden="true"><use href="#walk"/></svg><span id="pedLabel"></span></button>');
 $('progress').insertAdjacentHTML('afterend','<div id="soundArea"><button id="walkVoice" type="button"></button><span id="voiceStatus" role="status"></span></div><p id="sceneHint" hidden></p>');
 v.insertAdjacentHTML('beforeend',`<div id="trailPanel" hidden>
  <div id="trailHud"><small id="trailModel"></small><b><span id="trailArrow"></span><span id="trailNext"></span></b><span id="trailFeedback"></span></div>
  <div id="trailControls">
   <button id="eyeAudio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3z"/><path id="waves"/></svg></button>
   <button id="eyePlay"><svg aria-hidden="true"><use href="#play"/></svg><span id="eyeLabel"></span></button>
   <button id="pace">2×</button>
  </div></div>
  <section id="walkPassport" hidden aria-labelledby="passName">
   <div class="head"><span id="passType"></span><button id="passportClose" type="button">×</button></div>
   <div id="passBody"><div id="passImage"></div><div><h2 id="passName"></h2><em id="passLatin" lang="la"></em><div id="passInv"></div></div></div>
   <div id="passMissing"></div><div id="passLast"></div><div id="passNote"></div><button id="passOpen" class="primary" type="button"></button>
  </section>`);
 function card(){
  const {stop:s,target}=api.get(),r=s.record,sample=target>=0||r?.demo;
  const photo=r?.photo||s.photo;
  put('passType',T(sample?'sample':r?'field':'passport'));put('passName',s.name);
  put('passLatin',s.latin||'');put('passInv',String(r?.inv||s.inv||''));
  put('passLast',$('last').textContent);put('passNote',r?.note||'');
  const box=$('passImage');box.replaceChildren();
  const valid=typeof photo==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(photo);
  box.hidden=!valid&&!sample;box.classList.toggle('large',valid);
  $('passBody').classList.toggle('withPhoto',valid);
  put('passMissing',valid||sample?'':T('absent'));
  if(valid){
   const img=document.createElement('img');img.alt=s.name;img.onerror=()=>{if(box.contains(img)){box.hidden=true;put('passMissing',T('absent'))}};
   img.src=photo;box.append(img,document.createTextNode(T(r?'photo':'gallery')));
  }else if(sample){
   box.innerHTML=window.createGardenWalk.leaf(Math.max(0,target));
   box.append(document.createTextNode(T('pic')));
  }
  $('passOpen').hidden=!!r||sample||!s.id;put('passOpen',T('open'));
  v.classList.add('showCard');$('walkPassport').hidden=false;$('walkPassport').scrollTop=0;
 }
 function close(){if(!$('walkPassport').hidden){$('walkPassport').hidden=true;v.classList.remove('showCard')}}
 function audio(){
  const enabled=$('walkVoice').getAttribute('aria-pressed')==='true';
  on('eyeAudio',enabled);$('eyeAudio').title=$('walkVoice').textContent;
  $('eyeAudio').setAttribute('aria-label',$('eyeAudio').title);
  $('waves').setAttribute('d',enabled?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6');
 }
 function update(){
  const s=api.get(),end=s.route&&s.route.total>=.1&&s.done>=s.route.total;
  if(!end){arrived=false;close()}
  else if(!arrived&&s.available){arrived=true;card()}
  if(!active)return;
  put('eyeLabel',T(s.playing?'pause':end?'again':s.done>0?'resume':'normal'));
  const use=$('eyePlay').querySelector('use'),symbol=s.playing?'#pause':'#play';
  if(use.getAttribute('href')!==symbol)use.setAttribute('href',symbol);
  put('trailNext',$('next').textContent);
  if($('trailArrow').dataset.mark!==$('arrow').dataset.mark){
   $('trailArrow').dataset.mark=$('arrow').dataset.mark;$('trailArrow').innerHTML=$('arrow').innerHTML;
  }
 }
 function translate(){
  if(active){$('map').setAttribute('aria-label',T('model'));v.setAttribute('aria-label',T('model'))}
  put('pedLabel',T('pedestrian'));put('trailModel',T('model'));
  $('pedestrian').title=T('label');$('pedestrian').setAttribute('aria-label',T('label'));
  $('passportClose').setAttribute('aria-label',T('close'));$('pace').title=T('pace');
  put('sceneHint',T('caution')+' '+T('speedHint'));
  if(!$('walkPassport').hidden)card();audio();update();
 }
 function set(b){
  const s=api.get();
  if(b&&(!s.available||s.route.total<.1))return;
  if(active===b)return;
  active=b;v.classList.toggle('trail',b);
  $('trailPanel').hidden=$('sceneHint').hidden=!b;
  if(b)map4=s.view4;
  on('pedestrian',b);on('deep',!b&&map4);on('flat',!b&&!map4);
  $('seasons').hidden=!b&&!map4;
  v.setAttribute('aria-label',b?T('model'):s.mapLabel);
  $('map').setAttribute('aria-label',b?T('model'):s.mapLabel);
  $('map').tabIndex=b?-1:0;
  if(b&&!scene)scene=window.makeTrailScene(api.world);
  update();
 }
 function sync(){
  const s=api.get();
  $('pedestrian').hidden=!s.trip;
  $('pedestrian').disabled=!s.available||s.route.total<.1;
  if($('pedestrian').disabled)set(false);
  if(!s.available)close();
 }
 $('pedestrian').onclick=()=>{api.toggle(!active);if(innerWidth<=760)v.scrollIntoView({block:'start'})};
 $('passportClose').onclick=close;
 $('passOpen').onclick=()=>{const s=api.get().stop;if(s.id&&!s.record){close();window.openPassport(s.id)}};
 $('eyePlay').onclick=()=>$('go').click();
 $('eyeAudio').onclick=()=>$('walkVoice').click();
 const refreshAudio=()=>{audio();put('trailFeedback',$('voiceStatus').textContent)};
 new MutationObserver(refreshAudio).observe($('voiceStatus'),{childList:true,subtree:true,characterData:true});
 let speed=2;
 $('pace').onclick=()=>{
  speed=speed===1?2:speed===2?4:1;
  $('pace').textContent=speed+'×';api.changeSpeed();
 };
 root.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('walkPassport').hidden)close();else if(active)api.toggle(false)}});
 return {set,update,translate,sync,close,reset(){close();arrived=false},get active(){return active},get rate(){return 1.4*speed},
  draw(options){scene({...api.get(),...options})}};
};
