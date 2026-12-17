// Virtual walk only. Only fixed prompts can reach a system or network voice.
window.makeWalkVoice=function(root,get){
 'use strict';
 const button=root.getElementById('walkVoice'),status=root.getElementById('voiceStatus');
 const copy={
  uz:{off:'Ovozni yoqish',on:'Ovozni o‘chirish',ready:'Ovozli yo‘riqnoma yoqildi.',missing:'O‘zbekcha ovoz topilmadi.',failed:'Ovozni ijro etib bo‘lmadi.',tones:'Signal ko‘tarilsa o‘ngga, pasaysa chapga.',text:'Faqat matnli ko‘rsatmalar.',ahead:'To‘g‘riga yuring.',left:'Chapga buriling.',right:'O‘ngga buriling.',end:'Kuzatuv nuqtasiga yetdingiz.'},
  ru:{off:'Включить звук',on:'Выключить звук',ready:'Голосовые подсказки включены.',missing:'Голос для русского языка не найден.',failed:'Не удалось воспроизвести речь.',tones:'Звук повышается — направо, понижается — налево.',text:'Только текстовые подсказки.',ahead:'Идите прямо.',left:'Поверните налево.',right:'Поверните направо.',end:'Вы у точки наблюдения.'},
  en:{off:'Enable sound',on:'Mute',ready:'Voice guidance enabled.',missing:'No English voice available.',failed:'Speech unavailable.',tones:'A rising tone means right, a falling tone means left.',text:'Text directions only.',ahead:'Continue straight.',left:'Turn left.',right:'Turn right.',end:'You have reached the viewing point.'}
 };
 const speech=window.speechSynthesis,Audio=window.AudioContext||window.webkitAudioContext;
 let lang=get().lang,enabled=false,voice=null,failed=false,utterance=null,audio=null,tone=null;
 let path=null,lastDistance=-1,lastCue=null,walking=false,caption='';
 function render(){
  const t=copy[lang];
  button.textContent=enabled?t.on:t.off;
  button.setAttribute('aria-pressed',String(enabled));
  const hint=voice?'':(failed?t.failed:t.missing)+' '+(audio?t.tones:t.text);
  status.textContent=enabled?[hint,caption?t[caption]:voice?t.ready:''].filter(Boolean).join(' '):'';
  status.hidden=!status.textContent;
 }
 function selectVoice(){
  voice=null;failed=false;
  if(!enabled)return;
  if(speech&&window.SpeechSynthesisUtterance){
   try{
    const voices=speech.getVoices().filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);
    voice=voices.find(v=>v.localService)||voices[0]||null;
   }catch(e){failed=true}
  }
  if(!voice)prepareAudio();
 }
 function prepareAudio(){
  if(!Audio)return;
  try{
   if(!audio)audio=new Audio();
   const current=audio;
   if(current.state==='suspended')current.resume().catch(()=>{if(audio===current){audio=null;render()}});
  }catch(e){audio=null}
 }
 function silence(){
  if(utterance){utterance=null;try{speech.cancel()}catch(e){}}
  if(tone){try{tone.stop()}catch(e){}tone=null}
 }
 function chime(key){
  if(!audio)return;
  try{
   const notes={right:[440,660],left:[660,440],end:[523,659,784],ready:[523],ahead:[523]}[key];
   const osc=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime;
   osc.connect(gain);gain.connect(audio.destination);
   notes.forEach((hz,i)=>{
    const t=start+.14*i;
    osc.frequency.setValueAtTime(hz,t);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.09,t+.015);
    gain.gain.linearRampToValueAtTime(0,t+.12);
   });
   tone=osc;osc.onended=()=>{if(tone===osc)tone=null};
   osc.start(start);osc.stop(start+notes.length*.14);
  }catch(e){audio=null;render()}
 }
 function prompt(key){
  silence();caption=key==='ready'?'':key;render();
  if(!voice){chime(key);return}
  function fallback(){
   utterance=null;voice=null;failed=true;prepareAudio();render();chime(key);
  }
  try{
   const u=new window.SpeechSynthesisUtterance(copy[lang][key]);
   utterance=u;u.voice=voice;u.lang=voice.lang;
   u.onend=()=>{if(utterance===u)utterance=null};
   u.onerror=()=>{if(utterance===u)fallback()};
   speech.speak(u);
  }catch(e){fallback()}
 }
 function stop(){
  silence();walking=false;caption='';render();
 }
 function reset(){
  path=null;lastDistance=-1;lastCue=null;stop();
 }
 function translate(){
  const next=get().lang;
  if(lang!==next){lang=next;stop();selectVoice()}
  render();
 }
 function update(){
  if(!enabled)return;
  const s=get(),r=s.route;
  if(s.lang!==lang)translate();
  if(r!==path||s.done<lastDistance){reset();path=r}
  if(!r||s.available===false||document.hidden||!s.playing){
   if(walking)stop();
   return;
  }
  lastDistance=s.done;walking=true;
  // Look ahead in virtual time, even on longer, accelerated walks.
  const lead=Math.max(5,1.4*(s.rate||Math.max(14,r.total/24)));
  let key,id;
  if(s.done>=r.total){key=id='end'}
  else{
   const i=r.turns.findIndex(turn=>turn.d>s.done+.05);
   if(i!==-1&&r.turns[i].d-s.done<=lead){id=i;key=r.turns[i].ang>0?'right':'left'}
   else if(lastCue===null){key=id='ahead'}
   else if(!caption||caption==='ahead')return;
   else{caption='';render();return}
  }
  if(id===lastCue)return;
  lastCue=id;prompt(key);
 }
 button.onclick=()=>{
  enabled=!enabled;reset();
  if(!enabled&&audio){
   try{audio.close().catch(()=>{})}catch(e){}
   audio=null;
  }
  selectVoice();render();
  if(!enabled||document.hidden)return;
  const s=get();
  if(s.playing&&s.route&&s.available!==false)update();
  else prompt('ready');
 };
 if(speech&&speech.addEventListener)speech.addEventListener('voiceschanged',()=>{
  if(enabled){selectVoice();render()}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',stop);
 render();
 return {update,stop,reset,translate};
};
