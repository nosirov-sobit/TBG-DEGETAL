(async()=>{
const $=s=>document.querySelector(s), root=$('#walkMount').shadowRoot, w=s=>root.getElementById(s);
const screen=s=>$('[data-screen="'+s+'"]').click();
let count=0;const check=(ok,msg)=>{if(!ok)throw Error('FAIL '+msg);count++}
let calls=0,sample='deny';
Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok,err){calls++;if(sample==='deny')err({code:1});else ok({timestamp:Date.now(),coords:{accuracy:sample==='approx'?100:4,longitude:69.316604,latitude:41.346675}})}}});
check(!root.querySelector('header').offsetHeight,'staff tools');
check(w('map').width>150,'map');
check(w('from').value==='start','default origin');
check($('#policy').href.includes('privacy.html'),'policy');
for (const lang of ['ru','en','uz']){
 const langSel=$('#language');langSel.value=lang;langSel.dispatchEvent(new Event('change'));
 check(document.documentElement.lang===lang&&$('#policy').href.endsWith('#'+lang),'translation');
 screen('catalog');check($('#catalog img').complete&&$('#catalog img').naturalWidth,'photo');
 check(!$('#walkMount').offsetWidth,'navigator not covering catalog');
 check($('#catalog .cta').href.endsWith('katalog.html#'+lang),'web catalogue');
 screen('cards');check(document.querySelectorAll('article:not([hidden])').length>=3,'profiles');
 const search=$('.search');search.value='ginkgo';search.dispatchEvent(new Event('input'));
 check(document.querySelectorAll('#cards article:not([hidden])').length===1,'search');
 $('#cards article:not([hidden]) .cta').click();
 check(w('plants').children[1].getAttribute('aria-pressed')==='true','route ginkgo');
 check(w('from').value==='start','still gate');
 check($('#surface').scrollWidth<=$('#surface').clientWidth+1,'no overflow');
 w('deep').click();check(!w('seasons').hidden,'seasons');
 w('pedestrian').click();w('eyePlay').click();
 for(let n=0;n<15&&Number(w("progress").value)===0;n++)await new Promise(ok=>setTimeout(ok,100));
 check(w('progress').value>0,'walking');w('eyePlay').click();w('flat').click();
}
check(calls===0,'location not requested');
w('here').click();$('#no').click();check(!calls,'decline');
w('here').click();$('#yes').click();
check(calls===1&&w('from').value==='start'&&w('startStatus').classList.contains('error'),'permission denied');
sample='approx';w('here').click();$('#yes').click();
check(calls===2&&w('from').value==='start'&&w('startStatus').classList.contains('error'),'approx rejected');
sample='valid';w('here').click();$('#yes').click();
check(calls===3&&w('from').value==='gpsHere','good GPS '+w('startStatus').textContent);
window.gardenClearLocation();
check(w('from').value==='start'&&!w('from').querySelector('option[value="gpsHere"]'),'gps cleared');
screen('cards');check(window.gardenBack()===true,'back to map');check(!window.gardenBack(),'close');
check(Object.keys(localStorage).every(s=>s==='language'),'no stored GPS or other data');
console.error('PASS '+count+' checks @'+innerWidth);
})().catch(e=>console.error(e.message+' '+e.stack));
