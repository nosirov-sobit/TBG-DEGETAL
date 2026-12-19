(()=>{
function ll([x,y]){
 return [69.313729+(x-482)*360/16777216, Math.atan(Math.sinh(Math.asinh(Math.tan(41.343621*Math.PI/180))-(y-428)*2*Math.PI/16777216))*180/Math.PI];
}
const sampleData=[
 {name:'Oddiy eman',latin:'Quercus robur L.',key:'oak',loc:[485,426]},
 {name:'Ikki bo‘lakli ginkgo',latin:'Ginkgo biloba L.',key:'maple',loc:[742.7,294]},
 {name:'Qora qarag‘ay',latin:'Pinus nigra J.F.Arnold',key:'pine',loc:[590,497]}
];
/* Tashkent Botanical Garden | 3.2 | walk demonstration and field recorder.
 * Local register points are projected read-only. Examples never become records.
 * Approximate path geometry © OpenStreetMap contributors, ODbL 1.0. */
window.createGardenWalk = function(host,initialLanguage,openRegistry,onMap,options) {
 'use strict';
 options=options||{};
 const root=host.attachShadow({mode:'open'});
 const showSamples=options.showSamples!==false;
 let GardenField,foot=null,voice=null,live=null,waterTimer=0,destinationPicking=false;
 root.innerHTML="<style>*{box-sizing:border-box}\n:host{--green:#104c39;--ink:#123e33;--border:#d7e2d9;--muted:#506d62;--soft:#f3f7f1;--white:#fff}\n:host{margin:0;font:15px/1.46 'Segoe UI',Arial,sans-serif;color:var(--ink);background:#fff}\nbutton,input,select{font:inherit;color:inherit}button,select,summary{cursor:pointer}\nbutton{display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:600;background:transparent;border:0;border-radius:10px;transition:background .16s}\nsvg{width:20px;height:20px;flex:none;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}\nbutton:hover,summary:hover{background:#ecf3eb}button:focus-visible,canvas:focus-visible,select:focus-visible,input:focus-visible,summary:focus-visible{outline:3px solid #278bce;outline-offset:-3px}button:disabled{opacity:.48;cursor:default}\n[hidden]{display:none!important}\nheader,nav,.brand,main,.floating,.metrics,.metrics div,.turn,.player,.twins,.readouts,.plant{display:flex;align-items:center}\nheader{padding:0 2.1vw;height:84px;justify-content:space-between;border-bottom:1px solid var(--border);background:#fff}\n.brand{gap:0}.brand img{margin-right:12px}.brand img{width:45px;height:54px;object-fit:contain}\n.title{font:600 26px/1.05 Georgia,serif;letter-spacing:-.7px}.sub{font-size:12px;letter-spacing:.05em;color:#44645a;margin-top:4px}\nnav{padding:4px;background:#edf3ed;border-radius:13px}\nnav button{padding:10px 18px}nav button[aria-pressed=true],.primary,.views button[aria-pressed=true]{background:var(--green);color:white}\nnav button span{margin-left:4px}nav button{gap:0}nav button svg{margin-right:6px}\nmain{align-items:stretch;height:calc(100vh - 84px);height:calc(100dvh - 84px);min-height:540px}\naside{order:-1;width:clamp(340px,29.5%,426px);padding:26px clamp(20px,2.1vw,36px);overflow:auto;scrollbar-width:thin;border-right:1px solid var(--border)}\nh1{font:600 clamp(28px,2.6vw,38px)/1.16 Georgia,serif;letter-spacing:-.9px;margin:6px 0 10px}\n.eyebrow{display:flex;align-items:center;gap:10px;font-weight:bold;font-size:11px;letter-spacing:2px;color:#37755c}\n.eyebrow:before{content:'';width:24px;height:2px;background:#c7994a}\n.notice{font-size:13px;margin:0 0 20px;color:#5e695d;line-height:1.45}\nlabel,.lbl{display:block;font-size:14px;font-weight:650;line-height:1.3}\nselect,input[type=text]{padding:11px 12px;border:1px solid #bccfc3;font-size:15px;border-radius:9px;margin:7px 0 17px;width:100%;background:white}\n#plants{margin:10px 0 0;display:grid;gap:7px}\nbutton.plant{width:100%;position:relative;text-align:left;justify-content:flex-start;gap:0;min-height:67px;border:1px solid var(--border);padding:5px 9px;border-radius:11px}\n.plant[aria-pressed=true]{background:#f0f7ee;border-color:#347b52;box-shadow:inset 0 0 0 .5px #347b52}\n.plant span.leaf{margin-right:9px;width:56px;height:56px;flex:none}\n.leaf svg{width:100%;height:100%;stroke:none;fill:initial}\n.plant strong{font-size:15px;display:block}\n.plant em{font:italic 14px Georgia,serif;color:var(--muted)}\n.plant:after{content:'';margin-left:auto;width:14px;height:14px;flex:none;background:white;border-radius:50%;border:1.5px solid #b5c7b7}\n.plant[aria-pressed=true]:after{box-shadow:inset 0 0 0 3px white;background:var(--green);border-color:var(--green)}\n.metrics{gap:0;margin:17px 2px 14px}.metrics div{gap:0;font-size:18px}.metrics div+div{border-left:1px solid var(--border);padding-left:16px;margin-left:16px}\n.metrics svg{margin-right:5px;color:#438366}\n.primary,.secondary,#reset,.twins button{padding:13px 8px;line-height:1.3;width:100%;min-height:46px}\n.primary{font-size:15px}.primary:hover{background:#156447}\n.player,.twins{gap:9px}\n#reset{border:1px solid var(--border);width:48px;flex:none;font-size:24px;padding:0}\n#progress{display:block;width:100%;accent-color:#216046;margin:9px 0 10px;cursor:pointer;height:19px}\n.turn{gap:13px;border-top:1px solid var(--border);padding:13px 0 0;font-size:15px}\n#arrow{font:normal 29px/1 Arial,sans-serif;min-width:38px;text-align:center;color:#186143}\n#desc,#last,details p,.message{font-size:13px;color:var(--muted)}\n#last{margin:12px 0 0}\ndetails{margin:14px 0 8px;padding:12px 0;border-top:1px solid var(--border)}\nsummary{font-size:13px;font-weight:bold;color:var(--green)}\n#visual{position:relative;isolation:isolate;flex:1;overflow:hidden;min-width:0;background:#e8efe4}\n#map{display:block;width:100%;height:100%;position:absolute;inset:0;touch-action:none;cursor:grab}\n#map:active{cursor:grabbing}\n.floating,.flag{position:absolute;gap:3px;padding:5px;background:#fffffff7;border-radius:13px;box-shadow:0 3px 15px #163f3014,0 1px 2px #133f3014;border:1px solid #ffffff70}\n.floating button{min-height:38px;min-width:39px;line-height:1;border-radius:9px;gap:6px}\n.views{right:22px;top:22px}.views button{padding:8px 14px}.views svg{width:18px}\n.flag{left:22px;top:22px;font-size:13px;font-weight:600;padding:11px 15px;display:flex;align-items:center;gap:9px;color:#634b26;background:#fffbef;border:1px solid #efe5cb}\n.flag:before{content:'';height:8px;width:8px;border-radius:50%;background:#c18736}\n.tools{flex-direction:column;right:22px;top:50%;transform:translateY(-45%)}\n.tools button,#rot button{font-size:24px;font-weight:400}\n#needle{width:31px;height:31px}\n#rot{top:82px;right:22px}\n.seasons{bottom:28px;left:50%;transform:translateX(-50%);padding:5px 6px}\n.seasons button{font-size:14px;padding:0 14px}\n.seasons button i{display:block;border-radius:50% 5% 50% 5%;height:10px;width:10px;transform:rotate(-14deg);background:#8dbd47}\n.seasons button:nth-child(2) i{background:#208054}.seasons button:nth-child(3) i{background:#de813d}.seasons button:nth-child(4) i{background:#8ab8d6}\n.seasons button[aria-pressed=true]{background:#e7f1e6;box-shadow:inset 0 0 0 1px #bcd4bf}\n.attrib,#scaleBox{position:absolute;bottom:5px;font-size:11px;color:#3b5b54;background:#ffffffb5;padding:1px 5px}\n.attrib{right:5px}.attrib a{color:inherit;text-decoration:none}#scaleBox{left:9px;display:flex;align-items:center;text-align:center}\n#scale{display:inline-block;border:solid #365d53;border-width:0 1px 2px;line-height:15px}\n.secondary,.twins button{background:var(--soft);border:1px solid var(--border);margin:9px 0 0}\n#watch[aria-pressed=true],#trackBtn[aria-pressed=true]{background:#943f31}\n.message{padding:13px;border-radius:8px;background:#f1f6f0;overflow-wrap:anywhere}\n.readouts{justify-content:space-between;font-size:12px;margin:18px 0;color:var(--muted)}\n.readouts b{display:block;color:var(--ink);font-size:18px}\n@media(min-width:761px) and (max-height:845px){\n header{height:70px}main{height:calc(100vh - 70px)}.brand img{height:46px}\n aside{padding-top:16px}h1{font-size:30px;margin:2px 0 6px}.notice{margin-bottom:10px}select{padding:8px;margin-bottom:12px}\n .plant span.leaf{width:45px;height:45px}button.plant{min-height:54px}#plants{gap:5px;margin-top:7px}\n .metrics{margin:12px 0}.turn{padding-top:8px}#progress{margin:5px 0}\n}\n@media(max-width:950px){\n .seasons button{padding:0 9px}.title{font-size:22px}\n}\n@media(max-width:760px){\n header{height:63px;padding:0 12px;gap:6px}.brand{gap:0}.brand img{margin-right:6px}.brand img{width:29px;height:38px}.title{font-size:clamp(13px,3.8vw,20px);letter-spacing:-.4px}.sub{font-size:10px;margin-top:2px}\n nav button{padding:9px 10px;font-size:12px;gap:0}nav button svg{width:16px;height:16px}nav button span{display:none}\n main{display:block;height:auto;min-height:0}\n #visual{height:48vh;height:48svh;min-height:330px;max-height:520px;border-bottom:1px solid var(--border)}\n aside{width:100%;overflow:visible;padding:17px 16px 25px;border:none}.eyebrow{display:none}h1{font-size:26px;margin:0 0 5px}.notice{font-size:12px;margin-bottom:13px;max-width:500px}\n .views{right:10px;top:10px}.flag{top:10px;left:10px;padding:8px 10px;font-size:11px}\n .floating{padding:3px;gap:2px;border-radius:10px}.floating button{min-height:33px;min-width:31px;font-size:12px}.views button{padding:6px 9px}.views svg{width:15px}\n .tools{right:9px;top:51%}.tools button,#rot button{font-size:21px}#rot{top:56px;right:10px}\n .seasons{bottom:23px}.seasons button{padding:0 9px}.attrib,#scaleBox{font-size:10px;bottom:2px}\n .selectRow{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0 12px}\n .selectRow select{width:54%;margin:0;padding:9px;font-size:14px}\n #plants{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:7px}button.plant{flex-direction:column;justify-content:flex-start;text-align:center;gap:2px;padding:4px 3px 6px}\n .plant span.leaf{margin-right:0;width:43px;height:43px}.plant strong{font-size:12px;line-height:1.2}.plant em{display:none}.plant:after{position:absolute;right:6px;top:6px;width:10px;height:10px}.plant[aria-pressed=true]:after{box-shadow:inset 0 0 0 2px white}\n .metrics{margin:12px 0}.metrics div{font-size:17px}.turn{padding-top:9px}\n}\n@media(max-width:369px){nav button svg{display:none}.seasons button{padding:0 6px}.brand img{width:26px}.views svg{display:none}nav button{padding:9px 8px}}\n@media(prefers-reduced-motion:reduce){*{transition:none!important}}\n\n\n#arrow svg{width:28px;height:28px;stroke-width:2.3}\n#arrow{display:flex;align-items:center;justify-content:center}\n#detail{margin-top:10px;padding:6px 9px;background:#eef5ee;color:var(--green);font-size:13px}\n#detail:hover{background:#dfeddd}#detail svg{width:16px;height:16px}\n#liveTurn{display:none;bottom:22px;left:50%;transform:translateX(-50%);color:white;background:#124d3e;min-height:40px;padding:7px 14px;white-space:nowrap;font-size:13px}\n#liveTurn svg{width:16px;height:16px}\n#map.pick{cursor:crosshair}\n.flag,.eyebrow,.views button,.seasons button,.primary,#detail,#liveTurn,.player,.twins,.secondary{gap:0}\n.flag:before,.eyebrow:before,.views svg,.seasons i,.primary svg,#detail svg,#liveTurn svg,.secondary svg{margin-right:6px}\n#reset,.twins button+button{margin-left:8px}\n#progress{appearance:none;-webkit-appearance:none;border:0;background:linear-gradient(to right,#2b7656 0%,#2b7656 var(--played,0%),#d8e5db var(--played,0%),#d8e5db 100%) center/100% 5px no-repeat}\n#progress::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:17px;height:17px;border:2px solid #fff;box-shadow:0 0 0 1px #29704f;border-radius:50%;background:#29704f}\n#progress::-moz-range-thumb{width:14px;height:14px;border:2px solid #fff;box-shadow:0 0 0 1px #29704f;border-radius:50%;background:#29704f}\n@media(max-width:760px){#liveTurn:not([hidden]){display:flex}#liveTurn:not([hidden]) ~ .attrib{display:block}#visual.running .seasons{display:none}.seasons button{padding:0 7px}nav button svg{margin-right:3px}.metrics div+div{margin-left:12px;padding-left:12px}.metrics svg{margin-right:3px}.views svg{margin-right:4px}}\n@media(max-width:369px){.seasons button{padding:0 5px}.seasons i{margin-right:3px}#liveTurn{font-size:12px}.flag{max-width:58%}}\n\nheader{gap:0}\nnav{margin-left:auto}\nnav b{font-weight:600}\n.shortGPS{display:none}\n#languages{display:flex;padding:3px;border:1px solid #c8d9cf;background:#fff;border-radius:13px;margin-left:18px}\n#languages button{min-height:36px;padding:0 13px;font-size:13px;line-height:1}\n#languages [aria-pressed=\"true\"]{background:#154d3b;color:white}\n#languages button+button{margin-left:2px}\n.eyebrow{text-transform:uppercase}\n.views span{margin-right:4px}\n.views button{white-space:nowrap}\n#key{bottom:26px;left:50%;transform:translateX(-50%);padding:12px 16px;font-size:13px;line-height:1.4}\n#key div{display:flex;align-items:center;white-space:nowrap}\n#key div+div{margin-left:14px}\n#key i{display:inline-block;width:20px;height:4px;background:#1160c5;border-radius:4px;margin-right:6px;flex:none}\n#key div:nth-child(2) i{background:#087453}\n#key div:last-child i{background:#fffdf5;height:6px;border:1px solid #a1a588}\n#key.fieldKey div:first-child i,#key.closeKey div:not(:last-child) i{height:10px;width:10px;border-radius:50%}\n#key.fieldKey div:nth-child(2) i{background:#6439ab}\n#key.closeKey div:nth-child(2) i{background:#104c39}\n.plant strong{line-height:1.23}.plant em{font-size:13.5px}\n.plant span+span{padding:0 5px 0 0}\n.flag{max-width:calc(100% - 328px)}\n:host([lang=ru]) h1{font-size:clamp(24px,2.08vw,32px);letter-spacing:-.6px}\n@media(min-width:761px) and (max-width:1130px){\n .flag{left:12px;top:15px;padding:9px 10px;max-width:calc(100% - 246px);font-size:12px}\n .views{top:12px;right:12px}.views button{padding:7px;font-size:12px}\n #rot{right:12px;top:74px}.tools{right:12px}.views svg{display:none}\n .title{font-size:20px}nav button{padding:9px 11px}\n .plant strong{font-size:14px}.plant span.leaf{width:45px;height:45px}\n #languages{margin-left:10px}#languages button{padding:0 8px}\n #key{font-size:12px;padding:10px}#key div+div{margin-left:8px}\n}\n@media(max-width:880px){\n nav button svg{display:none}header{padding-left:12px;padding-right:12px}\n}\n@media(max-width:760px){\n header{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:55px 43px;height:101px;position:relative;z-index:2;padding:0 11px 3px}\n .title{font-size:clamp(13px,3.65vw,20px);line-height:1.04;letter-spacing:-.35px}\n .sub{font-size:10px;line-height:1.05;letter-spacing:0}\n #languages{grid-column:2;grid-row:1;margin-left:4px;padding:2px;border-radius:10px}\n #languages button{min-height:30px;padding:0 8px;font-size:12px;border-radius:7px}\n nav{grid-column:1/3;grid-row:2;margin:0;padding:2px;border-radius:10px}\n nav button{width:50%;padding:8px 3px;min-height:34px;border-radius:8px}\n nav button svg{display:block;margin-right:4px}\n .views svg{display:none}.views{right:7px;top:8px}.views button{padding:5px 7px;font-size:11.5px}\n .flag{top:9px;left:7px;font-size:10.5px;max-width:calc(100% - 207px);line-height:1.14;padding:8px 7px;}\n .flag:before{flex:none;width:6px;height:6px;margin-right:4px}\n .selectRow{gap:5px}.selectRow label{font-size:13px}.selectRow select{width:55%;font-size:13px;padding:9px 6px}\n #key{bottom:24px;font-size:11px;padding:9px 10px}#key div+div{margin-left:8px}#key i{width:13px;margin-right:4px}\n #visual.running #key{display:none}\n .plant span+span{padding:0}button.plant{overflow-wrap:anywhere}\n #visual{height:45vh;height:45svh;min-height:340px}\n .readouts{font-size:11.5px}\n .readouts div{max-width:35%}\n #liveTurn{max-width:97%;white-space:normal}\n}\n@media(max-width:370px){\n .views button{font-size:10.5px;padding:5px 6px}.flag{max-width:calc(100% - 182px)}\n #key{font-size:10px;padding:10px 6px}#key i{width:11px;margin-right:3px}#key div+div{margin-left:6px}\n .selectRow select{width:57%;font-size:12px}.plant strong{font-size:11.5px}.plant:after{right:4px}\n #languages button{padding:0 6px}.seasons button{font-size:11px}\n}\n\n\n.views .viewLabel{margin-right:0}\n#activeScientific{display:none}\n@media(max-width:760px){\n #activeScientific{display:block;font:italic 14px Georgia,serif;color:#45695d;line-height:1.3;margin-top:6px;text-align:center}\n .metrics{margin:7px 0}aside{padding-top:13px} .notice{margin-bottom:9px}\n}\n@media(max-width:380px){.brand .sub{letter-spacing:-.3px}}\n\n:host{display:block;overflow-wrap:normal;min-width:0;max-width:100%;border-radius:14px;overflow:hidden}\nheader{display:flex;padding:8px 15px;height:auto;justify-content:center;background:#fbfdf9}\n#seasons{width:max-content;max-width:calc(100% - 10px)}\n#seasons button{white-space:nowrap;flex-shrink:0}\n#seasons i{flex:none}\n@media(max-width:340px){#seasons button{padding:0 5px;font-size:11px}#seasons i{display:none}#key div+div{margin-left:5px}#key i{width:9px;margin-right:2px}}\nheader nav{margin:0}header nav b{display:block}\nmain{height:max(560px,calc(100vh - 255px));height:max(560px,calc(100dvh - 255px))}\n@media (max-width:760px){main{height:auto}header{padding:5px}header nav{width:100%}header nav button{line-height:1.18;font-size:12px;min-height:39px;padding:4px 6px}header nav button:nth-child(1){flex:0.8}header nav button:nth-child(2){flex:1}header nav button:nth-child(3){flex:1.3}}\n@media (max-width:400px){header nav button svg{display:none}header nav button{font-size:11.5px;padding-inline:3px}}\n/* Keep the visitor route and map controls together, including on phones. */\n:host{--focus:#126447}\n#visual{background:#eff4ed}\n#plan .eyebrow{display:none}\n#plan h1{font-size:clamp(24px,2.3vw,32px);margin:0 0 5px}\n#notice{font-size:13px;line-height:1.4;margin-bottom:14px}\n#plan .selectRow{display:block;margin:0}\n.origins{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px;margin:6px 0 13px;align-items:stretch}\n#plan #from,#localSelect{min-width:0;width:100%;padding:10px 6px;font-size:14px;margin:0;height:42px}\n#here{border:1px solid #b5cebe;color:#116143;background:#eff6ee;font-size:13px;gap:5px;padding:8px 10px;line-height:1.2}\n#here:hover,#here:focus{background:#daeddd}\n#startStatus,#problem{color:#14534a;font-size:13px;line-height:1.45;padding:10px 12px;background:#eff6ee;border-radius:9px;margin:8px 0 13px}\n#startStatus.error,#problem{background:#fff1de;color:#764219}\n#localSelect{margin-top:6px}\n#localLabel,#last{overflow-wrap:anywhere;font-size:13px;line-height:1.4}\n#localLabel{color:#11543f;margin:9px 0}\n#samples{padding:0;border:none;margin:12px 0 10px}\n#samples summary{font-size:14px;color:#193e30}\n#samples.single summary{list-style:none;pointer-events:none}\n#samples.single summary::-webkit-details-marker{display:none}\n#samples.single summary::marker{content:''}\n#plan #plants{margin-top:7px;gap:5px}\n#plants .plant{padding:4px 9px;min-height:54px}\n#plants .leaf{width:46px;height:46px}\n#plants .plant strong{font-size:14px}\n#plants .plant em{font-size:13px}\n#results .metrics{font-variant-numeric:tabular-nums;justify-content:flex-start;margin:12px 0}\n#results .metrics div{font-size:18px}\n#results .turn{border:none;border-radius:10px;background:#edf3fc;padding:10px 9px;color:#153e72;font-size:14px}\n#arrow{color:#20579c}\n#results #desc{color:#325275}\n#results #last{margin-top:9px}\n#detail,#homeRoute{font-size:13px;min-height:38px;padding:7px 10px;border-radius:8px}\n#homeRoute{background:transparent;border:1px solid #c7d9cd;margin-top:8px}\n#detail:hover,#homeRoute:hover,#stepList button:hover{background:#e0f1e6}\n#stepList button{display:grid;width:100%;grid-template-columns:22px minmax(0,1fr) auto;text-align:left;font-weight:500;padding:10px 5px;border-bottom:1px solid #e4ede8;font-size:13px;gap:6px}\n#stepList button span:first-child{font-size:18px;line-height:1;color:#146242}\n#stepList button span:last-child{font-variant-numeric:tabular-nums;color:#365d51;font-weight:600}\n#plan details:not(#samples){margin:10px 0 0;padding:10px 0 0}\n#plan details p{margin:8px 0}\n#plan .primary{min-height:43px;padding:10px}\n#plan #reset{min-height:43px}\n@media(min-width:761px){aside{padding:18px clamp(16px,1.6vw,28px)}}\n@media(max-width:760px){\n #plan h1{font-size:23px}\n #notice{margin-bottom:9px;font-size:12px}\n #here{font-size:13px;max-width:140px;padding:8px}\n #plan #from,#localSelect{font-size:14px}\n #plants .plant{padding:4px 2px 8px}\n #plants .plant strong{font-size:12px}\n #plants .leaf{width:38px;height:38px}\n #plan #samples{margin:8px 0}\n #results .metrics{margin:8px 0}\n #plan .origins{margin-bottom:10px}\n .views button{font-size:12px}\n #visual{height:42svh;min-height:312px}\n #visual.running #liveTurn{display:flex;max-width:95%;text-align:left}\n}\n@media(max-width:370px){#here{max-width:110px}#here svg{display:none}.views button{font-size:11px}#plants .plant strong{font-size:11.5px}}\n\n</style>\n<svg width=\"0\" height=\"0\" style=\"position:absolute\" xmlns=\"http://www.w3.org/2000/svg\" aria-hidden=\"true\">\n<symbol id=\"walk\" viewBox=\"0 0 24 24\"><circle cx=\"14\" cy=\"4\" r=\"2\"/><path d=\"m6 12 2-4 4-1 3 5 4 1m-7-6-2 8 5 3 1 4m-6-7-1 3-4 3\"/></symbol>\n<symbol id=\"loc\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"8\"/><circle cx=\"12\" cy=\"12\" r=\"2.7\"/><path d=\"M12 1v3m0 16v3M1 12h3m16 0h3\"/></symbol>\n<symbol id=\"time\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/></symbol>\n<symbol id=\"fit\" viewBox=\"0 0 24 24\"><path d=\"M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5\"/></symbol>\n<symbol id=\"road\" viewBox=\"0 0 24 24\"><circle cx=\"6\" cy=\"18\" r=\"3\"/><circle cx=\"18\" cy=\"6\" r=\"3\"/><path d=\"M15 6H8c-5 0-5 6 0 6h8c5 0 5 6 0 6H9\"/></symbol>\n<symbol id=\"cube\" viewBox=\"0 0 24 24\"><path d=\"m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10\"/></symbol>\n<symbol id=\"save\" viewBox=\"0 0 24 24\"><path d=\"M3 16v5h18v-5M12 3v13m-5-5 5 5 5-5\"/></symbol>\n<symbol id=\"play\" viewBox=\"0 0 24 24\"><path fill=\"currentColor\" d=\"M6 4v16l13-8z\"/></symbol>\n<symbol id=\"pause\" viewBox=\"0 0 24 24\"><path stroke-width=\"4\" d=\"M8 5v14m8-14v14\"/></symbol>\n<symbol id=\"slab\" viewBox=\"0 0 24 24\"><path d=\"M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zm6-2v14m6-12v14\"/></symbol>\n</svg>\n<header><nav data-a=\"section\"><button id=\"trip\" aria-pressed=\"true\"><svg><use href=\"#road\"/></svg><b data-t=\"trip\"></b></button>\n<button id=\"field\" aria-pressed=\"false\"><svg><use href=\"#loc\"/></svg><b data-t=\"field\"></b></button>\n<button id=\"registry\" type=\"button\"><svg><use href=\"#slab\"/></svg><b data-t=\"legacy\"></b></button></nav></header>\n<main>\n<section id=\"visual\" aria-label=\"Bog‘ ichki yo‘laklarining interaktiv sinov chizmasi\">\n<canvas id=\"map\" tabindex=\"0\" role=\"img\" aria-label=\"Sinov xaritasi. Surish uchun strelkalar, aylantirish uchun Q va E, kattalashtirish uchun +, kichraytirish uchun − tugmalarini bosing.\"></canvas>\n<div class=\"floating views\" role=\"group\" data-a=\"view\"><button id=\"flat\" aria-pressed=\"false\"><svg><use href=\"#slab\"/></svg><span class=\"viewLabel\">Xarita 2D</span></button><button id=\"deep\" aria-pressed=\"true\"><svg><use href=\"#cube\"/></svg><span class=\"viewLabel\">Manzara 4D</span></button></div>\n<div class=\"flag\" id=\"flag\">Sinov xaritasi</div>\n<div class=\"floating tools\"><button id=\"north\" title=\"Shimolni tepaga qaytarish\" aria-label=\"Shimolni tepaga qaytarish\"><svg viewBox=\"0 0 32 32\" id=\"needle\"><path d=\"M16 1l7 25-7-5-7 5z\" fill=\"#174636\" stroke=\"none\"/><path d=\"M16 1v20l-7 5z\" fill=\"#d38236\" stroke=\"none\"/></svg></button><button id=\"plus\" title=\"Yaqinlashtirish\" aria-label=\"Yaqinlashtirish\">+</button><button id=\"minus\" title=\"Uzoqlashtirish\" aria-label=\"Uzoqlashtirish\">−</button><button id=\"center\" title=\"Xaritani markazga qaytarish\" aria-label=\"Xaritani markazga qaytarish\"><svg><use href=\"#fit\"/></svg></button></div>\n<div id=\"rot\" class=\"floating\"><button id=\"left\" aria-label=\"Chapga aylantirish\" title=\"Chapga aylantirish\">↶</button><button id=\"right\" aria-label=\"O‘ngga aylantirish\" title=\"O‘ngga aylantirish\">↷</button></div>\n<div class=\"floating seasons\" aria-label=\"Fasl\" id=\"seasons\"><button data-n=\"0\"><i></i><span data-t=\"season0\">Bahor</span></button><button data-n=\"1\"><i></i><span data-t=\"season1\">Yoz</span></button><button data-n=\"2\"><i></i><span data-t=\"season2\">Kuz</span></button><button data-n=\"3\"><i></i><span data-t=\"season3\">Qish</span></button></div>\n<button id=\"liveTurn\" class=\"floating\" hidden aria-label=\"Sayrni to‘xtatib turish\"><svg><use href=\"#pause\"/></svg><span></span></button>\n<div id=\"key\" class=\"floating\"><div><i></i><span id=\"key1\"></span></div><div><i></i><span id=\"key2\"></span></div><div><i></i><span id=\"key3\"></span></div></div>\n<div class=\"attrib\"><a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener noreferrer\">© OpenStreetMap contributors · ODbL</a></div>\n<div id=\"scaleBox\"><span id=\"scale\"></span></div>\n</section>\n<aside>\n<div id=\"plan\">\n<div class=\"eyebrow\" data-t=\"top\">PIYODA SAYR</div>\n<h1 data-t=\"title\">Bog‘ navigatori</h1>\n<p class=\"notice\" id=\"notice\">Yo‘laklar taxminiy, daraxtlarning joyi shartli. Yo‘nalishlar dalada tekshirilmagan.</p>\n<div class=\"selectRow\"><label for=\"from\" data-t=\"from\">Boshlanish nuqtasi</label><div class=\"origins\"><select id=\"from\"></select>\n<button type=\"button\" id=\"here\" aria-describedby=\"startStatus\"><svg aria-hidden=\"true\"><use href=\"#loc\"/></svg><span id=\"hereText\"></span></button></div></div>\n<div id=\"startStatus\" role=\"status\" hidden></div>\n<div id=\"localChoice\" hidden><label data-t=\"regTitle\" for=\"localSelect\"></label><select id=\"localSelect\"></select><div id=\"localLabel\" hidden></div></div>\n<details id=\"samples\" open><summary data-t=\"demoTitle\"></summary>\n<div id=\"plants\"></div></details><div id=\"problem\" role=\"status\" hidden></div>\n<div id=\"results\"><em id=\"activeScientific\" lang=\"la\"></em>\n<div class=\"metrics\"><div><svg><use href=\"#walk\"/></svg><b id=\"distance\"></b></div><div><svg><use href=\"#time\"/></svg><b id=\"eta\"></b></div></div>\n<div class=\"player\">\n<button class=\"primary\" id=\"go\"><svg><use href=\"#play\"/></svg><span id=\"runText\">Sayrni boshlash</span></button>\n<button id=\"reset\" aria-label=\"Sayrni boshiga qaytarish\" title=\"Sayrni boshiga qaytarish\">↺</button></div>\n<input type=\"range\" id=\"progress\" min=\"0\" max=\"1000\" value=\"0\" aria-label=\"Yo‘l bo‘ylab siljish\">\n<div class=\"turn\"><span id=\"arrow\"></span><div><strong id=\"next\"></strong><div id=\"desc\"></div></div></div>\n<div id=\"last\"></div>\n<button id=\"detail\"><svg><use href=\"#fit\"/></svg><span>Manzilni yaqindan ko‘rish</span></button>\n<button type=\"button\" id=\"homeRoute\" data-t=\"homeRoute\"></button>\n<details id=\"steps\"><summary data-t=\"routeInfo\"></summary><p data-t=\"stepHint\"></p><div id=\"stepList\"></div></details></div>\n<details><summary data-t=\"method\"></summary><p data-t=\"locationInfo\"></p><p data-t=\"help1\"></p><p data-t=\"help2\"></p></details>\n</div>\n<div id=\"record\" hidden>\n<div class=\"eyebrow\">DALA ISHLARI</div>\n<h1>Yo‘lakni yozish</h1>\n<p class=\"notice\">GPS yo‘lakni yozish uchun ishlatiladi. Jonli yo‘l ko‘rsatish o‘chirilgan. Bu namuna joylashuvni serverga yubormaydi. Yozuvni alohida faylga saqlang.</p>\n<label for=\"pathName\">Yo‘lak nomi</label>\n<input type=\"text\" id=\"pathName\" maxlength=\"120\" value=\"Bog‘ yo‘lagi 01\">\n<button id=\"watch\" class=\"primary\"><svg><use href=\"#loc\"/></svg><span id=\"watchText\">GPS’ni yoqish</span></button>\n<p class=\"message\" role=\"status\" id=\"gpsHint\">Bog‘ ichida ochiq yo‘lakka chiqing. Aniqlik radiusi 20 metrdan katta bo‘lsa, nuqta qabul qilinmaydi.</p>\n<div class=\"readouts\"><div>GPS radiusi<b id=\"accuracy\">—</b></div><div>Nuqtalar<b id=\"points\">0</b></div><div>Yo‘l uzunligi<b id=\"walked\">0 m</b></div></div>\n<button id=\"trackBtn\" class=\"primary\" disabled>Yozishni boshlash</button>\n<button id=\"saveBtn\" class=\"secondary\" disabled><svg><use href=\"#save\"/></svg>GeoJSON saqlash</button>\n<div class=\"twins\"><button id=\"readBtn\">Faylni ochish</button><button id=\"clearBtn\" disabled>Tozalash</button></div><input type=\"file\" accept=\".geojson,.json,application/json,application/geo+json\" id=\"load\" hidden>\n<details open><summary>Dalada qanday ishlatiladi?</summary>\n<p>1. Joylashuvga ruxsat bering. Telefon GPS nuqtasini topgach, «Yozishni boshlash»ni bosing.</p>\n<p>2. Yo‘lak o‘rtasidan bir maromda yuring. Oynani ochiq tuting. Chorrahada yoki daraxtni ko‘rish mumkin bo‘lgan joyda yozuvni to‘xtating.</p>\n<p>3. Yo‘lakka nom bering va faylni saqlang. «Faylni ochish» orqali shu namunada yozilgan yo‘lni ko‘ring. Bu yozuv marshrutga avtomatik qo‘shilmaydi.</p>\n<p>Mahalliy faylda GPS bloklansa, HTTPS orqali ochish kerak. Nuqta olish imkoniyati brauzer va qurilmaga bog‘liq.</p></details>\n</div>\n</aside>\n</main>";
/* Paths traced approximately on the supplied garden extract.
   © OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright
   Unverified preview data. Map axes east/south. No network or device data. */
const calcDist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const PX=2*Math.PI*6371008.8*Math.cos(41.343621*Math.PI/180)/16777216;
function xy([lon,lat]){
 const my=y=>Math.asinh(Math.tan(y*Math.PI/180));
 return [482+(lon-69.313729)*16777216/360,428+(my(41.343621)-my(lat))*16777216/(2*Math.PI)];
}
const pts={
 start:[580,169],entry:[590,187],gate:[616,238],turn:[584,251],cross:[581,266],west:[507,265],hill:[447,307],nw:[429,322],bush:[424,376],
 westJ:[390,374],end:[375,374],a1:[422,405],a2:[455,412],a3:[495,397],a4:[513,399],a5:[529,398],a6:[543,424],oak:[486,431],nw2:[373,448],
 bend:[512,356],bend2:[518,345],corner:[558,264],alley:[562,354],before:[554,392],
 rt:[569,405],rb:[565,424],bottom:[549,428],lt:[537,417],lft:[537,400],
 pond:[589,419],east:[661,432],ez:[703,470],far:[717,393],ne:[712,363],outer:[760,323],
 maple:[737,295],round:[694,323],branch:[718,324],fork:[777,241],
 top:[787,200],farE:[788,247],turnE:[797,258],topE:[832,143],nest:[705,131],
 park:[604,272],fork2:[643,284],r2:[644,315],r3:[657,299],
 south:[529,549],loop:[472,529],field:[416,486],pine:[585,499],low:[554,503],old:[538,503],curve:[628,535],sw:[389,523]
};
const paths=[];
function way(str){
 const entries=str.split(' ');
 let run=[],a;
 for(const k of entries){
   const p=pts[k]||k.split(',').map(Number);
   if(!p||p.length!==2||p.some(x=>!Number.isFinite(x)))throw Error(k);
   run.push(p);
   if(pts[k]){if(a)paths.push({a,b:k,line:run});a=k;run=[p]}
 }
}
[
'start entry gate turn cross alley before',
'entry nest 778,95 817,130 topE',
'nest top farE turnE',
'gate 632,232 660,228 712,213 751,220 765,217 778,210 top',
'gate 627,258 645,258 666,265 681,275 714,283 maple',
'cross park fork2',
'park 595,289 592,306 595,321 602,331 616,338 644,344 669,350 696,362 ne',
'fork2 635,285 627,291 625,299 627,308 633,314 r2',
'fork2 652,287 r3 654,308 r2',
'fork2 659,287 671,299 round branch',
'r2 671,318 round ne far',
'branch 728,329 732,340 730,353 721,361 ne',
'branch maple fork farE topE',
'maple 750,305 758,317 outer 760,348 758,360 748,376 738,385 730,390 far',
'turnE 776,282 776,297 786,309 803,313 815,294 812,268 turnE',
'outer 777,322 786,309 776,297 776,282 turnE',
'cross corner west 482,275 466,284 456,293 hill nw bush a1',
'corner 557,269 561,283 560,292 548,313 544,332 538,342 530,347 bend2 516,355 bend',
'west 514,281 530,283 537,289 536,312 532,322 521,324 bend2',
'west 514,281 493,287 478,299 469,312 471,324 478,335 505,338 bend2',
'hill 456,341 463,353 478,358 bend 537,351 alley',
'hill 414,336 westJ end',
'nw westJ 394,377 bush 419,384 a1 a2 469,414 481,411 a3 a4 a5 lft',
'a3 487,381 473,371 427,361 bush',
'a2 453,421 470,421 oak 498,437 510,440 522,438 a6',
'a4 519,410 lt',
'a5 530,411 lt',
'before 562,395 rt 570,415 rb 559,426 bottom a6 lt lft 545,394 before',
'rt 582,396 594,381 603,370 616,365 631,367 653,380 678,390 far',
'rt 582,411 pond east 684,447 698,460 ez',
'rb pond',
'rb 580,443 593,459 608,469 617,472 654,472 657,480 652,489 623,487 615,489 608,514 603,521 595,520 pine 581,477 579,469 572,463 565,463 560,468 low old',
'low 562,521 544,542 south',
'bottom old south',
'far 716,419 714,441 709,456 ez 677,505 665,519 649,529 curve 598,541 553,548 south',
'south 501,544 loop 444,513 field 421,455 418,433 a1',
'loop 458,537 443,544 429,548 413,565 407,573 397,572 389,565 sw',
'sw 380,503 369,495 364,504 370,521 376,525 sw',
'field 388,463 nw2 356,470 341,485 338,509 354,530 366,558 402,636 420,650 437,657 455,656 468,652 473,643 473,621 465,601 464,593 458,587 445,588 440,597 449,620 446,631 439,635 427,634 422,620 422,594 426,580 432,572 453,566 459,559 458,550 452,543 444,542 427,546 415,563 404,572 392,570 sw'
].forEach(way);
const ground=[[323,357],[441,286],[577,166],[790,71],[918,174],[872,205],[837,318],[754,412],[715,483],[725,548],[697,585],[647,619],[608,648],[583,642],[561,661],[534,651],[522,622],[499,626],[505,660],[419,684],[310,511],[373,450],[335,430],[373,374],[321,363]];
const lake=[[575,343],[587,341],[601,346],[609,353],[619,353],[611,362],[597,360],[586,364],[581,356],[582,349]];
const stops=sampleData.map(item=>({...item}));
const labels={start:'Bog‘ kirishi',before:'Markaziy maydon',pond:'Sharqiy yo‘lak',end:'G‘arbiy yo‘lak',south:'Janubiy yo‘lak',gate:'Birinchi chorraha',cross:'Markaziy xiyobon'};
const lengthOf=line=>line.slice(1).reduce((n,v,i)=>n+calcDist(line[i],v)*PX,0);
function nearest(P,edges=paths){
 let best={d:Infinity};
 for(const e of edges) for(let i=1;i<e.line.length;i++){
   const [x,y]=e.line[i-1],u=e.line[i][0]-x,v=e.line[i][1]-y;
   const f=Math.min(1,Math.max(0,((P[0]-x)*u+(P[1]-y)*v)/(u*u+v*v||1)));
   const pt=[x+u*f,y+v*f],d=calcDist(pt,P)*PX;
   if(d<best.d)best={pt,d,e,i};
 }
 return best;
}
function shortest(from,to,edges=paths){
 const graph=new Map();
 function add(a,b,line,w){
  if(!graph.has(a))graph.set(a,[]);
  graph.get(a).push({b,line,w});
 }
 for(const e of edges){const w=lengthOf(e.line);add(e.a,e.b,e.line,w);add(e.b,e.a,e.line.slice().reverse(),w)}
 if(Array.isArray(from)){
  const n=nearest(from,edges);if(!n.e)return null;
  const a=[n.pt,...n.e.line.slice(0,n.i).reverse()],b=[n.pt,...n.e.line.slice(n.i)];
  add('@',n.e.a,a,lengthOf(a));add('@',n.e.b,b,lengthOf(b));from='@';
 }
 const pending=new Set(graph.keys()),cost={[from]:0},parent={};
 while(pending.size){
  let u,low=Infinity;
  for(const key of pending)if(cost[key]<low){u=key;low=cost[key]}
  if(!u)break;
  pending.delete(u);if(u===to)break;
  for(const {b,line,w} of graph.get(u))if(pending.has(b)&&(!(b in cost)||cost[b]>low+w)){
   cost[b]=low+w;parent[b]={u,line};
  }
 }
 if(!(to in cost))return null;
 const sections=[];let k=to;
 while(k!==from){const {u,line}=parent[k];sections.unshift({a:u,b:k,line});k=u}
 let line=sections.length?[sections[0].line[0]]:[pts[to]],ds=[0],turns=[];
 for(const s of sections){
  for(const p of s.line.slice(1)){
   const m=calcDist(line[line.length-1],p)*PX;if(m<.05)continue;
   ds.push(ds[ds.length-1]+m);line.push(p);
  }
  if(s.b!==to&&graph.get(s.b).length>2)turns.push({node:s.b,d:ds[ds.length-1]});
 }
 let result={line,ds,total:ds[ds.length-1],turns:[],sections};
 for(const t of turns){
  const ang=deltaAngle(at(result,t.d-14),at(result,t.d),at(result,t.d+14));
  if(Math.abs(ang)>32 && t.d>14 && result.total-t.d>14){
   const last=result.turns[result.turns.length-1];
   if(last&&t.d-last.d<20)continue;
   result.turns.push({...t,ang});
  }
 }
 return result;
}
function at(r,d){
 if(d<=0)return r.line[0];
 if(d>=r.total)return r.line[r.line.length-1];
 const i=r.ds.findIndex(m=>m>=d),a=r.line[i-1],b=r.line[i],f=(d-r.ds[i-1])/(r.ds[i]-r.ds[i-1]);
 return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
}
function deltaAngle(a,b,c){
 const u=Math.atan2(b[1]-a[1],b[0]-a[0]),v=Math.atan2(c[1]-b[1],c[0]-b[0]);return ((v-u)*180/Math.PI+540)%360-180;
}

;(() => {
  'use strict';
  // WGS84 [longitude, latitude]. This box limits collection to the vicinity,
  // but does not certify the garden boundary or public access to a path.
  const limit = 10000;
  const fallback = {
    incomplete: 'GPS ma’lumoti to‘liq emas.',
    badTime: 'GPS vaqti mos kelmadi. Yangi o‘lchovni kuting.',
    radius: 'GPS aniqligi yetarli emas. Xatolik radiusi 20 m yoki kamroq bo‘lishini kuting.',
    outside: 'Joylashuv bog‘ xaritasi chegarasidan tashqarida.',
    badPosition: 'GPS nuqtasi yaroqsiz.',
    newPath: 'Yangi yo‘lak yozuvini boshlang.',
    tooClose: 'Oxirgi nuqtadan kamida 3 m yuring.',
    gap: 'Oraliq 45 m dan katta. Oxirgi nuqtaga qayting yoki yangi yozuv boshlang.',
    jump: 'GPS nuqtasi keskin o‘zgardi. Keyingi o‘lchovni kuting.',
    full: 'Yozuvni saqlang va yangi yo‘lak boshlang.',
    badName: 'Yo‘lak nomini tekshiring. Nomi 120 belgidan oshmasin.',
    pointCount: 'Yo‘lak 2 dan 10 000 tagacha nuqtadan iborat bo‘lishi kerak.',
    badFile: 'Fayl mos emas. Navigator saqlagan bitta yo‘lakli GeoJSON faylini tanlang.',
  };
  const bad = code => ({ok:false, code, msg:fallback[code]});
  const invalid = code => Object.assign(new Error(fallback[code]), {code});
  const stamp = t => Number.isFinite(t) && t >= 0;
  const inside = p => Array.isArray(p) && p.length === 2 &&
    Number.isFinite(p[0]) && Number.isFinite(p[1]) &&
    p[0] >= 69.3097 && p[0] <= 69.3238 && p[1] >= 41.3375 && p[1] <= 41.3508;
  const precise = a => Number.isFinite(a) && a > 0 && a <= 20;

  function accept(raw, nowMs = Date.now()) {
    const c = raw && raw.coords;
    if (!c || ![c.longitude, c.latitude, c.accuracy].every(Number.isFinite) ||
        !stamp(raw.timestamp) || !stamp(nowMs)) return bad('incomplete');
    const t = raw.timestamp;
    if (nowMs - t > 15000 || t > nowMs + 1000) return bad('badTime');
    if (!precise(c.accuracy)) return bad('radius');
    const p = [c.longitude, c.latitude];
    if (!inside(p)) return bad('outside');
    return {ok: true, p, a: c.accuracy, t};
  }

  function distance(p1, p2) {
    const rad = Math.PI / 180;
    const h = Math.sin((p2[1] - p1[1]) * rad / 2) ** 2 +
      Math.cos(p1[1] * rad) * Math.cos(p2[1] * rad) *
      Math.sin((p2[0] - p1[0]) * rad / 2) ** 2;
    return 12742000 * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function checkStep(prev, fix, live) {
    if (!fix || fix.ok !== true || !inside(fix.p) || !precise(fix.a) ||
        (live && !stamp(fix.t))) return 'badPosition';
    if (!prev) return '';
    if (!inside(prev.p) || (live && !stamp(prev.t))) return 'newPath';
    const d = distance(prev.p, fix.p);
    if (d < 3) return 'tooClose';
    if (d > 45) return 'gap';
    if (live && (fix.t <= prev.t || d > 4.5 * (fix.t - prev.t) / 1000))
      return 'jump';
    return '';
  }

  function append(track, fix) {
    if (!Array.isArray(track) || track.length >= limit) return bad('full');
    const msg = checkStep(track[track.length - 1], fix, true);
    if (msg) return bad(msg);
    track.push({ok: true, p: fix.p.slice(), a: fix.a, t: fix.t});
    return {ok: true};
  }

  function pathName(str) {
    if (typeof str !== 'string' || !str.trim() || str.length > 120 ||
        /[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(str))
      throw invalid('badName');
    return str.trim();
  }

  function validate(track) {
    if (!Array.isArray(track) || track.length < 2 || track.length > limit)
      throw invalid('pointCount');
    for (let i = 0; i < track.length; ++i) {
      const msg = checkStep(track[i - 1], track[i], false);
      if (msg) throw invalid(msg);
    }
    return track;
  }

  function file(track, name) {
    validate(track);
    return {type: 'FeatureCollection', features: [{
      type: 'Feature',
      properties: {name: pathName(name), accuracy_m: track.map(f => f.a), verified: false},
      geometry: {type: 'LineString', coordinates: track.map(f => f.p.slice())}
    }]};
  }

  function read(obj) {
    const feature = obj && obj.type === 'FeatureCollection' && Array.isArray(obj.features) &&
      obj.features.length === 1 && obj.features[0];
    const props = feature && feature.properties;
    const geometry = feature && feature.geometry;
    const pts = geometry && geometry.coordinates;
    if (!feature || feature.type !== 'Feature' || !props || props.verified !== false ||
        !geometry || geometry.type !== 'LineString' || !Array.isArray(pts) || pts.length > limit ||
        !Array.isArray(props.accuracy_m) || props.accuracy_m.length !== pts.length)
      throw invalid('badFile');
    const name = pathName(props.name);
    // Imported files contain no observation times and cannot extend a live track.
    const track = pts.map((p, i) => ({ok: true, p: Array.isArray(p) && p.length === 2 ?
      p.slice() : null, a: props.accuracy_m[i], t: null}));
    return {name, track: validate(track)};
  }

  GardenField = Object.freeze({accept, distance, append, file, read});
})();

const gardenLeaf = window.createGardenWalk.leaf;
const $=id=>root.getElementById(id);
const cv=$('map'), main=cv.getContext('2d',{willReadFrequently:true}), back=document.createElement('canvas'), ink=back.getContext('2d',{willReadFrequently:true});
let c=main,W=0,H=0,dpr=1,angle=.24,tilt=.67,zoom=1,pan=[0,0],view4=true,season=1,scale=1,middle=[],cs,sn;
let hit=[],trees=[],tabMode='trip',target=0,route,done=0,gps=null,track=[],recording=false,watchId=null;
const palettes=[
 ['#e3efdb','#afce87','#cee6a5','#9cb96c','#53a5a2',['#518c42','#82ac40','#a3bd48','#d68e9f','#448959','#70a742','#90b753','#e4afbf']],
 ['#e3eee7','#99c178','#c6df9b','#86b36d','#369fa1',['#2e7854','#508c42','#70a347','#368958','#86b54c','#216b4b','#47835a','#64993a']],
 ['#f5e9d9','#c8b36f','#e8d497','#b6ab69','#449798',['#be5829','#d88131','#af4228','#dfa42a','#e9bc3f','#a94423','#759134','#ab8639']],
 ['#e0ebf1','#d0e2eb','#f9fdff','#b2cedd','#70adcb',['#aec4cb','#d5e6ed','#9bbccc','#c5d9de','#b7cdd7','#9cb5c8','#cae0ef','#a0bbcb']]
];
function tint(col,f){
 const n=parseInt(col.slice(1),16);
 return 'rgb('+[n>>16,(n>>8)&255,n&255].map(v=>Math.round(f>0?v+(255-v)*f:v*(1+f))).join(',')+')';
}
function inside(p,poly){
 let test=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
 const a=poly[i],b=poly[j];
 if((a[1]>p[1])!==(b[1]>p[1])&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))test=!test;
 }return test;
}
const flower=[[428,363],[481,376],[492,396],[473,410],[424,404]];
const buildings=[[[599,192],[612,186],[625,215],[614,222]],[[634,196],[656,185],[671,216],[648,227]],[[574,222],[600,227],[599,237],[570,233]],[[832,158],[845,145],[859,153],[847,168]]];
// Geometry is for preview only. Keep GPS and registry coordinates off the
// route itself: the rendered walk always ends at a point on a trial path.
function trialInside(p){
 return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&
   inside(p,ground)&&!inside(p,lake)&&!buildings.some(b=>inside(p,b));
}
function trialSegment(a,b){
 if(!trialInside(a)||!trialInside(b))return false;
 const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 return ![ground,lake,...buildings].some(poly=>poly.some((p,i)=>{
  const q=poly[(i+1)%poly.length];
  return side(p,q,a)*side(p,q,b)<0&&side(a,b,p)*side(a,b,q)<0;
 }));
}
// Split at invalid segments, never join the loose ends of separate paths.
const trialEdges=paths.flatMap(({a,b,line},id)=>{
 const parts=[];
 let start=0;
 function keep(end){
  if(end>start)parts.push({a:start?'!a'+id+'.'+start:a,
   b:end===line.length-1?b:'!b'+id+'.'+end,line:line.slice(start,end+1)});
 }
 for(let i=1;i<line.length;i++){
  if(!trialSegment(line[i-1],line[i])){keep(i-1);start=i}
 }
 keep(line.length-1);
 return parts;
});
function trialLocation(point,maxGap=30){
 if(!trialInside(point)||!Number.isFinite(maxGap)||maxGap<0)return null;
 const n=nearest(point,trialEdges);
 if(!n.e||n.d>Math.min(maxGap,30)||!trialSegment(point,n.pt))return null;
 return {anchor:n.pt,gap:n.d};
}
function planToPoint(from,point){
 const dest=trialLocation(point);
 if(!dest)return null;
 if(Array.isArray(from)){
  const start=trialLocation(from);
  if(!start)return null;
  from=start.anchor;
 }else if(typeof from!=='string'||!Object.hasOwn(pts,from))return null;
 // Cut only this edge in a private graph. shortest() can then insert
 // an arbitrary origin even on the same segment as the destination.
 const {e,i}=nearest(point,trialEdges), edges=trialEdges.slice();
 const {anchor}=dest;
 const key='!destination';
 edges.splice(edges.indexOf(e),1,
  {a:e.a,b:key,line:[...e.line.slice(0,i),anchor]},
  {a:key,b:e.b,line:[anchor,...e.line.slice(i)]});
 const route=shortest(from,key,edges);
 return route?{route,...dest}:null;
}

// Preview a single validated fix stream. Never add its coordinates to the
// shared graph, bridge gaps, or draw a leg from the path to the tree.
function planRecorded(track,view){
 const fail=error=>({error});
 if(!Array.isArray(track)||track.length>10000)return fail('badTrack');
 if(track.length<2)return fail('shortTrack');
 if(!trialInside(view))return fail('outsideTrack');
 const line=[];
 for(let i=0;i<track.length;i++){
  const fix=track[i],prev=track[i-1];
  if(!fix||!Array.isArray(fix.p)||fix.p.length!==2||!fix.p.every(Number.isFinite)||
     !Number.isFinite(fix.a)||fix.a<=0||fix.a>20)return fail('badTrack');
  const p=xy(fix.p);
  if(!trialInside(p))return fail('outsideTrack');
  if(i){
   const d=GardenField.distance(prev.p,fix.p);
   // GeoJSON round trips have no timestamps. Live fixes do.
   if(!Number.isFinite(d)||d<3||d>45||
      (fix.t!=null&&prev.t!=null&&!(d<=4.5*(fix.t-prev.t)/1000)))return fail('badTrack');
   if(!trialSegment(line[i-1],p))return fail('outsideTrack');
  }
  line.push(p);
 }
 if(calcDist(line[0],pts.start)>calcDist(line[line.length-1],pts.start))line.reverse();
 const gateGap=calcDist(line[0],pts.start)*PX;
 if(gateGap>20||!trialSegment(pts.start,line[0]))return fail('farGate');
 const n=nearest(view,[{line}]);
 if(n.d>12||!trialSegment(view,n.pt))return fail('farView');
 const trimmed=[...line.slice(0,n.i),n.pt];
 if(lengthOf(trimmed)<3)return fail('shortTrack');
 const route=shortest('start','!view',[{a:'start',b:'!view',line:trimmed}]);
 if(!route)return fail('badTrack');
 // Evaluate turns over 14 m either side of a fix, not noisy 3 m steps.
 // The two cursors only advance so even long recordings are linear.
 const sample=()=>{
  let i=1;
  return d=>{
   while(route.ds[i]<d)i++;
   const a=route.line[i-1],b=route.line[i],f=(d-route.ds[i-1])/(route.ds[i]-route.ds[i-1]);
   return [a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])];
  };
 };
 const before=sample(),after=sample();
 for(let i=1;i<route.line.length-1;i++){
  const d=route.ds[i];
  if(d<=14||route.total-d<=14)continue;
  const a=before(d-14),b=route.line[i],c=after(d+14),ang=deltaAngle(a,b,c);
  if(Math.abs(ang)<40||Math.abs(ang)>145||Math.min(calcDist(a,b),calcDist(b,c))*PX<9)continue;
  const last=route.turns[route.turns.length-1];
  if(last&&d-last.d<20){
   if(Math.abs(ang)<=Math.abs(last.ang))continue;
   route.turns.pop();
  }
  route.turns.push({node:'fieldBend',d,ang});
 }
 return {route,gap:n.d,gateGap};
}

function plantGrove(){
 let seed=103;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let y=78;y<682;y+=9.6)for(let x=319;x<918;x+=9.6){
   const p=[x+rand()*9.6,y+rand()*9.6],v=Math.sin(.045*x+.047*y)+Math.cos(.09*y)+Math.sin(.067*x-.035*y);
   if(!inside(p,ground)||inside(p,flower)||inside(p,lake)||calcDist(p,[553,410])<21||buildings.some(b=>inside(p,b))||nearest(p).d<11.5||stops.some(s=>calcDist(p,s.loc)<11)||rand()>.55+v*.16)continue;
   const tall=rand()<.28;
   trees.push({p,w:3.6+rand()*4.4,h:tall?14+rand()*13:9+rand()*9,ix:Math.floor(rand()*8),tall,seed:rand()});
 }
}
function project([a,b],z=0){
 const x=a-582,y=b-381;
 return [middle[0]+scale*(cs*x-sn*y),middle[1]+scale*((sn*x+cs*y)*tilt-z*Math.sqrt(1-tilt*tilt))];
}
function camera(){
 cs=Math.cos(angle);sn=Math.sin(angle);
 const gx=ground.map(([x,y])=>cs*(x-582)-sn*(y-381)),gy=ground.map(([x,y])=>(sn*(x-582)+cs*(y-381))*tilt);
 const left=Math.min(...gx),top=Math.min(...gy),right=Math.max(...gx),bottom=Math.max(...gy);
 const small=W<600;
 const sf=Math.min((W-(small?38:85))/(right-left),(H-(view4?(small?135:165):(small?111:108)))/(bottom-top));
 scale=Math.max(.23,sf)*zoom;
 middle=[W/2-(small?9:14)+pan[0]-scale*(left+right)/2,H/2+pan[1]-scale*(top+bottom)/2];
 $('needle').style.transform='rotate('+angle+'rad)';
 const units=[5,10,20,25,50,100,200,500,1000].filter(u=>u*scale/PX<Math.min(103,W*.23));
 const unit=units[units.length-1]||5;
 $('scale').textContent=metres(unit);$('scale').style.width=(unit*scale/PX)+'px';
}
function resize(){
 W=cv.clientWidth;H=cv.clientHeight;dpr=Math.min(2,devicePixelRatio||1);
 if(!W||!H)return;
 for(const buf of [cv,back]){buf.width=Math.round(W*dpr);buf.height=Math.round(H*dpr)}
 pan=[0,0];drawBase();if(tabMode==='field')focusGps();else if(tabMode==='book'&&book.points)notebookFocus(book.points);else if(closeView)frameStop();else if(live?.wanted&&live.fix&&live.following)followLiveCamera(true);
}
function poly(points,fill,stroke,w=1,close=true){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 if(close)c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
function groundShape(p,col,edge,w=1,z=0){poly(p.map(v=>project(v,z)),col,edge,w)}
function line(p,col,w,z=0){poly(p.map(v=>project(v,z)),null,col,w,false)}
function dot(p,r,col,edge,w=1,ratio=1){
 c.beginPath();c.ellipse(p[0],p[1],r,r*ratio,0,0,2*Math.PI);c.fillStyle=col;c.fill();
 if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
}
function block(shape,height,roof,side){
 const base=shape.map(v=>project(v)),top=shape.map(v=>project(v,height));
 for(let i=0;i<shape.length;i++){
  const j=(i+1)%shape.length;
  if(top[j][0]<top[i][0])poly([base[i],base[j],top[j],top[i]],i%2?side:tint(side,-.16));
 }
 poly(top,roof);
}
function paintBase(){
 if(!view4){drawPlan();return}
 const cols=palettes[season],s=scale;
 const bg=c.createLinearGradient(0,0,W,H);
 bg.addColorStop(0,tint(cols[0],.44));bg.addColorStop(1,tint(cols[0],-.045));
 c.fillStyle=bg;c.fillRect(0,0,W,H);
 c.save();c.globalAlpha=.21;
 const gr=Math.max(20,48*s);
 for(let i=-Math.ceil((W+H)/gr);i<Math.ceil((W+H)/gr);i++){
  poly([[i*gr,0],[i*gr+H*.54,H]],null,'#b6ccbe',.8,false);
  poly([[i*gr,0],[i*gr-H*1.84,H]],null,'#b6ccbe',.8,false);
 }c.restore();
 c.save();c.shadowColor='#123d3752';c.shadowOffsetY=10;c.shadowBlur=24;
 groundShape(ground,cols[3],null,0,view4?-13:0);c.restore();
 if(view4)for(let i=-14;i<0;i+=2)groundShape(ground,i<-9?'#606d4c':i<-5?'#819366':'#9db777',null,0,i);
 const grad=c.createLinearGradient(0,0,W,H);grad.addColorStop(0,cols[1]);grad.addColorStop(.52,cols[2]);grad.addColorStop(1,cols[1]);
 groundShape(ground,grad,'#72966f',.9);
 c.save();c.clip();
 let n=3137;function rand(){n=Math.imul(n,48271)>>>0;return n/4294967296}
 for(let i=0;i<400;i++){
   const p=project([306+rand()*615,72+rand()*621]);
   dot(p,(rand()*24+3)*s,i%2?'#4162330a':'#ffffef15',null,0,tilt);
 }
 for(const t of trees)naturalShadow(t);
 groundShape(lake,cols[4],'#ebfeee',1.4*s);
 line([[584,345],[590,345],[597,349],[600,354]],'#bdf6ed',1.2*s);
 groundShape(flower,'#84a954','#fff3cd',.9*s);
 for(let i=0;i<8;i++)line([[431+i*5,368+i*1.3],[429+i*5,402+i*.8]],season===3?'#ecf6fc':i%2?'#e6998b':'#e8d476',2.4*s);
 for(const [color,width] of [[season===3?'#9eb4c1':'#99a572',4.7],[season===3?'#fff':'#fffae3',3.7]]){
  for(const e of trialEdges)line(e.line,color,Math.max(1.25,s*width));
 }
 for(const p of [[553,410],[640,299],[375,374]]){
  const r=(p[0]===553?16:p[0]===375?5:14)*s;
  dot(project(p),r,'#f5e2bf','#ecf5db',s,tilt);dot(project(p),r*.58,cols[3],'#f9fae1',s*.8,tilt)
 }
 if(window.gardenObjects)window.gardenObjects.buildings({c,poly,project,buildings,scale,angle,season});
 else for(const b of buildings)block(b,8,'#e0ad80','#b77f5e');
 c.restore();
 trees.sort((a,b)=>(a.p[0]-b.p[0])*sn+(a.p[1]-b.p[1])*cs);
 for(const t of trees)naturalTree(t,cols);
 if(view4){
  const gate=pts.start;for(let dx of [-6,6])block([[gate[0]+dx-1.5,168],[gate[0]+dx+1.5,168],[gate[0]+dx+1.5,171],[gate[0]+dx-1.5,171]],13,'#fff6d4','#b58859');
  line([[573,169],[587,169]],'#83623d',3*s,13);
 }
}
function drawBase(){
 if(!W||!H)return;
 if(foot?.active){paint();return}
 camera();c=ink;c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';paintBase();c=main;paint();
}
function capsule(x,y,w,h,r){
 c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
}
function pin(p,txt,color,index,shift=0){
 const narrow=W<600;
 const [x,y]=project(p),sz=narrow?11.5:13;
 c.font='bold '+sz+'px Arial,sans-serif';
 const bw=Math.min(W-12,Math.ceil(c.measureText(txt).width)+20),bh=narrow?25:30;
 let xx=Math.max(4,Math.min(W-bw-4,x-bw/2+shift)),yy=y-bh-(narrow?14:21);
 if(x<0||x>W||y<0||y>H)return;
 if(tabMode==='trip'){
  let best=Infinity;
  const gap=narrow?14:21;
  for(const off of [0,-.29,.29])for(const below of [false,true]){
   const x1=Math.max(4,Math.min(W-bw-4,x-bw/2+off*bw)),y1=below?y+gap:y-bh-gap,x2=x1+bw,y2=y1+bh;
   const intersects=(a,b,u,v)=>x2+3>a&&x1<u+3&&y2+3>b&&y1<v+3;
   let score=(below?2:0)+Math.abs(off)*10;
   if(y1<5||y2>H-8||intersects(W-(narrow?54:83),H*.5-(narrow?61:78),W,H*.5+(narrow?83:96))||
     intersects(0,0,narrow?126:155,narrow?47:73)||intersects(W-(narrow?180:285),0,W,view4?(narrow?101:141):(narrow?54:78))||
     intersects(W*.5-(narrow?120:166),H-(narrow?65:80),W*.5+(narrow?120:166),H))score+=650;
   if(hit.some(h=>intersects(h.x,h.y,h.x+h.w,h.y+h.h)))score+=520;
   for(const q of route.screen){
    if(q[0]>x1-5&&q[0]<x2+5&&q[1]>y1-5&&q[1]<y2+5)score+=25;
   }
   if(score<best){best=score;xx=x1;yy=y1}
  }
  if(best>=500&&index!==target){dot([x,y],5,color,'#175139',1.4);hit.push({x:x-10,y:y-10,w:20,h:20,index});return}
 }
 c.save();c.shadowColor='#14352b40';c.shadowBlur=8;c.shadowOffsetY=3;
 capsule(xx,yy,bw,bh,8);c.fillStyle=color;c.fill();c.restore();
 poly([[x,y],[Math.min(xx+bw-6,Math.max(xx+6,x)),yy>y?yy+1:yy+bh-1]],null,color,2,false);
 dot([x,y],5,color,'white',2);
 c.fillStyle=color==='#ffffff'?'#174735':'white';
 c.textAlign='center';c.textBaseline='middle';c.fillText(txt,xx+bw/2,yy+bh/2+1,bw-12);
 hit.push({x:xx,y:yy,w:bw,h:bh,index},{x:x-10,y:y-10,w:20,h:20,index});
}
// Mark the actual two measurements without implying a route between them.
function drawNotebook(){
 if(track.length>1){
  const trace=track.map(f=>xy(f.p));line(trace,'#fff',6);line(trace,'#6439ab',3);
 }
 const records=book.markers;
 for(const r of records){
  for(const key of ['view','tree']){
   const pt=r[key];if(!pt)continue;
   const p=project(xy(pt.p)), tree=key==='tree', col=tree?'#0a623c':'#105cbd';
   if(book.editing()&&pt.a)dot(p,pt.a*scale/PX,tree?'#0a623c23':'#105cbd24',col,1,tilt);
   dot(p,book.editing()?11:6,col,'#fff',2);
   if(book.editing()){
    c.font='bold 12px Arial';c.fillStyle='white';c.textAlign='center';c.textBaseline='middle';
    c.fillText(tree?'1':'2',p[0],p[1]);
   }
  }
 }
 if(!records.length&&!track.length){
  line([pts.start,pts.entry,pts.gate],'#fff',7);line([pts.start,pts.entry,pts.gate],'#185eb5',4);
  pin(pts.gate,L('gate'),'#116349',-1,57);
  pin(pts.start,L('start'),'#1253a8',-1,-45);
 }
}
function selectPathDestination(key){
 if(!Object.hasOwn(labels,key))return;
 localStop={id:'path:'+key,name:L(key),latin:'',loc:pts[key],pathDestination:true,destinationKey:key};
 target=-1;plan();
}
function drawRegistryMarkers(){
 if(tabMode!=='trip'||!localList.length)return;
 const selected=registryFocus||(target===-1&&!localStop?.pathDestination?localStop?.id:null);
 const labels=[];
 for(const record of localList){
  if(!record.loc)continue;
  const point=project(record.loc),[x,y]=point;
  if(!point.every(Number.isFinite)||x<0||x>W||y<0||y>H)continue;
  const active=record.id===selected;
  dot(point,active?7:4.5,active?'#12654b':'#fffef5','#12654b',active?2.4:1.7);
  hit.push({x:x-13,y:y-13,w:26,h:26,recordId:record.id});
  // At wide zoom every tree remains a dot; only a small number of readable
  // labels are shown. Real coordinates are never snapped to a path.
  if((!active&&scale/PX<1.5)||labels.length>=20||(route&&target===-1&&localStop?.id===record.id))continue;
  const text=shortName(record.name,W<600?23:36);
  c.font=(active?'bold ':'')+(W<600?11:12)+'px Arial,sans-serif';
  const width=Math.min(190,c.measureText(text).width+14),height=24;
  const box={x:Math.min(W-width-5,Math.max(5,x-width/2)),y:y-34,w:width,h:height};
  if(box.y<62||box.y+height>H-25||labels.some(b=>box.x<b.x+b.w+4&&box.x+box.w+4>b.x&&box.y<b.y+b.h+3&&box.y+box.h+3>b.y))continue;
  capsule(box.x,box.y,width,height,6);c.fillStyle=active?'#12654b':'#fffef5';c.fill();
  c.fillStyle=active?'white':'#164c39';c.textAlign='center';c.textBaseline='middle';
  c.fillText(text,box.x+width/2,box.y+height/2,width-10);
  hit.push({...box,recordId:record.id});labels.push(box);
 }
}
function drawLiveMarker(){
 const fix=live?.fix;
 if(!fix||tabMode!=='trip')return;
 const p=project(fix.point),fresh=live.active&&Date.now()-fix.timestamp<30000;
 const approximate=fix.accuracy>35;
 const color=fresh?(approximate?'#af6b17':'#087add'):'#718078',r=fix.accuracy*scale/PX;
 dot(p,r,fresh?(approximate?'#d58e2828':'#147fd528'):'#71807822',color,1.2,tilt);
 dot(p,12,'#ffffff',color,2);
 const heading=live.result?.heading;
 if(Number.isFinite(heading)){
  c.save();c.translate(p[0],p[1]);c.rotate(heading*Math.PI/180+angle);
  poly([[0,-10],[7,8],[0,4],[-7,8]],color,null,1,true);c.restore();
 }else dot(p,7,color,'white',2);
}
function paint(){
 if(foot?.active&&route){hit=[];foot.draw({c:main,W,H,dpr});return}
 c=main;c.setTransform(1,0,0,1,0,0);c.drawImage(back,0,0);
 c.setTransform(dpr,0,0,dpr,0,0);c.lineCap='round';c.lineJoin='round';hit=[];
 if(view4&&window.gardenObjects){
  window.gardenObjects.water({c,poly,project,lake,scale,angle,season,time:reduced?0:performance.now()});
  const [x,y]=project([595,352]);
  if(!reduced&&!playing&&!document.hidden&&!waterTimer&&host.clientWidth&&x>-25*scale&&x<W+25*scale&&y>-25*scale&&y<H+25*scale){
   waterTimer=setTimeout(()=>{waterTimer=0;if(!document.hidden&&view4&&!foot?.active&&!playing&&host.clientWidth)paint()},scale>1.45?85:350);
  }
 }
 if(tabMode==='book'){drawNotebook();return}
 if(tabMode==='field'){
  if(track.length){
   const polyline=track.map(f=>xy(f.p));
   line(polyline,'#fff',7);line(polyline,'#6439ab',4);
   dot(project(polyline[0]),6,'#6439ab','#fff',2);
   if(!recording&&polyline.length>1)pin(polyline[polyline.length-1],L('finish'),'#6439ab',-1);
  }
  if(gps){
   const p=xy(gps.p),o=project(p);
   dot(o,gps.a*scale/PX,'#1080eb36','#0d68ab',1.3,tilt);dot(o,7,'#0878dd','#fff',3);
  }
  return;
 }
 if(!route||picking||destinationPicking){drawRegistryMarkers();drawLiveMarker();return;}
 const active=currentStop(),p=at(route,done),dive=route.line.filter((_,i)=>route.ds[i]<done).concat([p]);
 const width=W<600?4:5.5;
 line(route.line,'#09433275',width+5);
 line(route.line,'#ffffff',width+3.5);
 line(route.line,'#1160c5',width);
 if(done>0) line(dive,'#087453',width);
 for(const t of route.turns)dot(project(pts[t.node]||at(route,t.d)),width*.78,t.d<done?'#067b59':'#1160c5','white',1.4);
 for(let i=36;i<route.total-20;i+=62){
   if(route.turns.some(t=>Math.abs(t.d-i)*scale/PX<16))continue;
   if(scale<1&&i%124>40)continue;
   const a=project(at(route,i)),b=project(at(route,i+1));
   c.save();c.translate(...a);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));poly([[-2,-2],[1,0],[-2,2]],null,'white',1.5,false);c.restore();
 }
 dot(project(route.line[route.line.length-1]),5,'#fff','#155daf',2);
 if(closeView){
  const treeAt=project(active.loc),stopAt=project(active.view||route.line[route.line.length-1]);
  const dy=treeAt[1]<=stopAt[1]?-1:1;
  function marker(point,offset,text,color){
   const [x,y]=point;
   c.font='bold '+(W<600?12:14)+'px Arial,sans-serif';
   const w=Math.min(W-24,c.measureText(text).width+24),h=32;
   const a=Math.min(W-w-12,Math.max(12,x-w/2)),b=y+offset-h/2;
   poly([[x,y],[x,b+h/2]],null,'white',5,false);poly([[x,y],[x,b+h/2]],null,color,2.4,false);
   capsule(a,b,w,h,9);c.fillStyle=color;c.fill();c.strokeStyle='white';c.lineWidth=1.7;c.stroke();
   c.fillStyle='white';c.textAlign='center';c.textBaseline='middle';c.fillText(text,a+w/2,b+h/2,w-12);
   dot(point,7,color,'white',2);
  }
  marker(treeAt,dy*66,shortName(active.name,W<600?19:36),'#104c39');marker(stopAt,-dy*66,L('watchPoint'),'#104faf');
  drawRegistryMarkers();
  return;
 }
 if(!route.samples)route.samples=Array.from({length:81},(_,i)=>at(route,route.total*i/80));
 route.screen=route.samples.map(p=>project(p));
 const origin=route.line[0], dest=active.loc;
 const a=project(origin),b=project(dest);
 const tight=Math.abs(a[0]-b[0])<127&&Math.abs(a[1]-b[1])<50;
 pin(dest,target===-1?shortName(active.name,W<600?15:30):W<600?L('short'+target):active.name,'#0d4434',target);
 if(!tight)pin(origin,active.recorded?book.T('gateStart'):$('from').value==='start'?L('enter'):L('origin'),'#1253a8',-1);
 else dot(a,6,'#1955b2','white',2);
 if(showSamples&&target!==-1)for(let i=0;i<3;i++)if(i!==target)pin(stops[i].loc,L('short'+i),'#ffffff',i);
 if(gpsStart&&previousFrom==='gpsHere'&&!live?.fix){
  const center=project(gpsStart.point);
  dot(center,gpsStart.a*scale/PX,'#137ec426','#096dba',1.3,tilt);
  dot(center,7,'#0785d8','#fff',2.5);
 }
 const dotAt=project(p);
 if(done>0&&!live?.wanted){
  dot(dotAt,13,'#187ad84a');dot(dotAt,7,'#2073dc','white',3);
 }
 drawRegistryMarkers();drawLiveMarker();
}


// Seeded miniature tree crowns. Each profile is shaded once per season, then
// reused at four resolutions so rotating the garden only blits small sprites.
const naturalTree = (()=>{
 const sprites = new Map();
 const evergreen=['345f43','37664b','447a51','2f604d','447154','436952','335a45','497952'];
 const greens=[
  ['789a45','619247','99ad44','ca93a0','459465','a3b752','658e3b','daa7a7'],
  ['478347','598638','809b39','528a3d','8da747','316c45','5c8844','719539'],
  ['b65c30','c9943d','ad4632','df9d32','d6b245','aa4c27','7d8a34','ad632a'],
  ['7993a2','8296a8','6e818a','83939c','8497a0','76929c','869ba5','8998a2']
 ];
 const sx=168,sy=210,mid=sx/2,foot=186;
 function bake(index,pine,winter){
  let state=5642+index*21312+(pine?177:0);
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const wiggle=r=>(random()*2-1)*r;
  const image=document.createElement('canvas');image.width=sx;image.height=sy;
  const q=image.getContext('2d',{willReadFrequently:true}),picture=q.createImageData(sx,sy),pixels=picture.data;
  const depth=new Float32Array(sx*sy),material=new Int8Array(depth.length);
  depth.fill(-500);
  function ball(x,y,z,r,tone){
   const ax=Math.max(0,Math.ceil(x-r)),bx=Math.min(sx-1,x+r),ay=Math.max(0,Math.ceil(y-r)),by=Math.min(sy-1,y+r);
   for(let j=ay;j<=by;j++){
    const w=r*r-(j-y)**2;
    for(let i=ax;i<=bx;i++){
     const d=w-(i-x)**2;if(d<0)continue;
     const k=j*sx+i,t=z+Math.sqrt(d);
     if(t>depth[k]){depth[k]=t;material[k]=tone}
    }
   }
  }
  function branch(a,b,w,h){
   const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])));
   for(let i=0;i<=n;i++){
    const k=i/n,m=1-k;
    ball(a[0]*m+b[0]*k,a[1]*m+b[1]*k,a[2]*m+b[2]*k,w*m+h*k,-80);
   }
  }
  if(!pine){
   const cy=94+wiggle(4),ax=mid+wiggle(4),spread=1+wiggle(.09);
   branch([mid,foot,0],[ax,cy-27,-5],5,1.5);
   for(let i=0;i<46;i++){
    const turn=i*2.4+wiggle(.22),r=(1-(i+.5)*.019)**.5;
    const x=Math.cos(turn)*r,y=Math.sin(turn)*r,z=Math.sqrt(1-r*r);
    const h=[ax+x*52*spread,cy+y*54+wiggle(3),z*46+wiggle(6)],v=[ax+x*24+wiggle(5),cy+y*21+16+wiggle(8),h[2]*.46];
    branch([mid,cy+33+wiggle(14),0],v,2.5,1.4);branch(v,h,1.5,.9);
    for(let j=0;j<10;j++){
     const a=j*2.4+wiggle(.8),s=random()*17;
     const l=[h[0]+Math.cos(a)*s,h[1]+Math.sin(a)*s,h[2]+wiggle(8)];
     let tone=wiggle(19);
     if(winter){
      branch(h,l,1,.65);
      for(let g=0;g<3;g++){
       const end=[l[0]+wiggle(9),l[1]+wiggle(6)-2,l[2]+wiggle(4)];
       branch(l,end,.75,.55);
       ball(end[0],end[1],end[2],random()*2.6+.55,tone);
      }
     }else{
      const r=6+random()*4;
      ball(...l,r,tone);
      for(let g=0;g<16;g++){
       const b=2.4*g,d=random()*r;
       ball(l[0]+Math.cos(b)*d,l[1]+Math.sin(b)*d,l[2]+Math.sqrt(r*r-d*d)*.94,random()*2.8+.9,tone+wiggle(11));
      }
     }
    }
   }
  }else{
   branch([mid,foot,0],[mid,10,0],4,.65);
   // Successive branch whorls have a low, broad skirt and an exposed leader.
   for(let j=0;j<15;j++){
    const u=1-j/15,cy=12+u*101;
    for(let i=0;i<10;i++){
     const a=i*.628+j*2.4+wiggle(.24),dx=Math.cos(a),dy=Math.sin(a);
     const len=(5+u*51)*(1+wiggle(.24)),tone=wiggle(14);
     for(let k=0;k<15;k++){
      const f=k/14,w=(1-f)*u*9+1,rx=len*f,ry=cy+rx*(dy*.46+.39)+Math.sin(f*2.7)*1.9;
      const z=dy*rx*.74+(175-ry)*.33;
      for(let s=-1;s<=1;s++){
       const l=(w+1)*s*random();
       ball(mid+dx*rx-dy*l+wiggle(1),ry+dx*l+wiggle(1.6),z+wiggle(2),w*(.37+random()*.44)+1,tone+wiggle(8));
      }
     }
    }
   }
  }
  const n=parseInt((pine?evergreen:greens[season])[index],16);
  const red=n>>16,green=n>>8&255,blue=n&255;
  for(let y=1;y<sy-1;y++)for(let x=1,k=sx*y+1;x<sx-1;x++,k++){
   const z=depth[k];if(z<-400)continue;
   const wood=material[k]===-80;
   // Cast diagonal shadows across the crown, with a cool ambient component.
   let shade=0;
   for(let t=2,max=Math.min(x,y,38);t<=max;t+=3){
    if(depth[k-t*(sx+1)]>z+t*.78){shade=1-t*.014;break}
   }
   const slope=Math.max(-1,Math.min(1,(z-depth[k-sx-1])*.28));
   const light=Math.max(0,.62-(x-mid)*.0044-(y-94)*.0046-shade*.59+slope*.17+wiggle(.105));
   const snow=winter&&(!wood||slope>.15);
   const gain=.48+light*.87,add=wood?0:material[k]+light*7;
   const j=4*k;
   if(snow){
    const lum=Math.min(255,102+light*162+add*.68);
    pixels[j]=lum-14;pixels[j+1]=lum+2;pixels[j+2]=lum+13;
   }else{
    pixels[j]=(wood?106:red)*gain+add+Math.max(0,light-.64)*48;
    pixels[j+1]=(wood?80:green)*gain+add;
    pixels[j+2]=(wood?54:blue)*gain+add*.64+shade*14;
   }
   pixels[j+3]=255;
  }
  q.putImageData(picture,0,0);
  const sizes=[image];
  for(let m=1;m<=3;m++){
   const reduced=document.createElement('canvas');
   reduced.width=Math.round(sx/2**m);reduced.height=Math.round(sy/2**m);
   reduced.getContext('2d',{willReadFrequently:true}).drawImage(sizes[m-1],0,0,reduced.width,reduced.height);
   sizes.push(reduced);
  }
  return sizes;
 }
 return function naturalTree(t,colors){
  const [x,y]=project(t.p),r=t.w*scale,dh=t.h*scale*Math.sqrt(1-tilt*tilt);
  const w=r*(t.tall?2.22:2.85),h=t.tall?dh*1.13+r*.49:dh*.73+1.78*r;
  if(x<-.5*w||x>W+w*.5||y<-h*.14||y>H+h)return;
  const id=season*16+(t.tall?8:0)+t.ix;
  if(!sprites.has(id))sprites.set(id,bake(t.ix,t.tall,season===3));
  const size=w*dpr,img=sprites.get(id)[size<24?3:size<50?2:size<98?1:0];
  c.drawImage(img,x-w*.5,y-h*foot/sy,w,h);
 };
})();

// Soft, season-dependent penumbra under the trees, painted below paths and signs.
const naturalShadow=(()=>{
 const cast=new Map();
 function bakeShadow(conifer,snow){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=84;
  const g=canvas.getContext('2d',{willReadFrequently:true}),col=snow?'52,79,112':'15,44,30';
  function soft(x,y,rx,ry,alpha){
   g.save();g.translate(x,y);g.rotate(.30);g.scale(rx,ry);
   const sh=g.createRadialGradient(0,0,0,0,0,1);
   for(const [pos,f] of [[0,1],[.52,.79],[.83,.24],[1,0]])sh.addColorStop(pos,'rgba('+col+','+(alpha*f)+')');
   g.fillStyle=sh;g.fillRect(-1,-1,2,2);g.restore();
  }
  soft(56,41,53,29,.16);
  soft(64,46,conifer?39:50,conifer?16:25,snow?.14:.21);
  soft(43,35,conifer?25:31,conifer?12:18,snow?.15:.21);
  soft(36,32,13,8,.4);
  return canvas;
 }
 return function naturalShadow(t){
  const [x,y]=project(t.p),z=t.w*scale*(.94+t.seed*.18);
  if(x< -3*z||x>W+2*z||y< -2*z||y>H+2*z)return;
  const key=(t.tall?1:0)+(season===3?2:0);
  if(!cast.has(key))cast.set(key,bakeShadow(t.tall,season===3));
  c.drawImage(cast.get(key),x-z*1.125,y-z,4*z,2.625*z);
 };
})();

/* North-up path diagram shares geometry with the landscape. */
function drawPlan(){
 const s=scale;
 c.fillStyle='#f3f5ee';c.fillRect(0,0,W,H);
 c.save();c.lineWidth=1;c.strokeStyle='#e5ebe1';c.beginPath();
 const step=Math.max(27,Math.min(84,50*s/PX));
 for(let x=middle[0]%step;x<W;x+=step){c.moveTo(x,0);c.lineTo(x,H)}
 for(let y=middle[1]%step;y<H;y+=step){c.moveTo(0,y);c.lineTo(W,y)}
 c.stroke();c.restore();
 c.save();c.shadowBlur=20;c.shadowColor='#14372a21';c.shadowOffsetY=6;
 groundShape(ground,'#d9e8c5','#fff',5);c.restore();
 groundShape(ground,'#e4efd4','#75986c',1.25);
 c.save();c.clip();
 for(const t of trees){
  const [x,y]=project(t.p),r=s*t.w*(1+t.seed*.3);
  if(x<-3*r||x>W+3*r||y<-3*r||y>H+3*r)continue;
  dot([x,y],r*1.75,'#7cb26b24');
 }
 const foliage=['#a6cb90','#add1a1','#94c59d','#9ec695','#93bf82','#b6d6a3'];
 for(const t of trees){
  const [x,y]=project(t.p),r=s*t.w*.85;
  if(x<-r||x>W+r||y<-r||y>H+r)continue;
  const tone=foliage[t.ix%6];
  if(t.tall&&s>.8){
   const points=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6+t.seed,r1=r*(i%2?.55:1.08);return [x+r1*Math.cos(a),y+r1*Math.sin(a)]});
   poly(points,'#94bc92');
  }else dot([x,y],r,tone);
  if(s>2.5){dot([x,y],.38*r,'#fbfff830');dot([x,y],1.2,'#609467')}
 }
 groundShape(flower,'#9dc488','#789d6c',1);
 for(let i=0;i<8;i++)line([[431+i*5,368+i*1.3],[429+i*5,402+i*.8]],i%2?'#e6b090':'#f8df9f',2.7*s);
 for(const b of buildings)groundShape(b,'#dec8b4','#b79881',1);
 groundShape(lake,'#76c7d6','#4098ae',1.1);
 line([[584,345],[590,345],[597,349],[600,354]],'#c5f1f4',1.5*s);
 const mainPaths=['start','entry','gate','turn','cross','alley','before','bottom','old','rt','rb','lt','lft','west','hill','nw','corner','park','fork2','far','south'];
 for(let pass=0;pass<2;pass++){
  for(const e of trialEdges){
   const prime=mainPaths.includes(e.a)&&mainPaths.includes(e.b);
   const width=Math.max(prime?2.4:1.45,(prime?5.1:3.9)*s);
   line(e.line,pass?'#fffdf5':'#a1a588',width+(pass?0:Math.max(1.25,.82*s)));
  }
 }
 for(const [x,y,r] of [[553,410,16],[640,299,14],[375,374,5]]){
  const p=project([x,y]);
  dot(p,r*s,'#fffdf5','#b6b590',.8);
  dot(p,r*.57*s,'#9abe86','#a5b192',.85);
 }
 c.restore();
}

let lang='uz';
lang=initialLanguage;
const lex={
 liveStop:['Navigatsiyani to‘xtatish','Остановить навигацию','Stop navigation'],
 liveDone:['Manzilga yetdingiz','Вы достигли цели','You have arrived'],
 pickDestination:['Manzilni yo‘lak ustidan tanlang','Выберите цель на дорожке','Choose a destination on a path'],
 selectedDestination:['Tanlangan manzil','Выбранная цель','Selected destination'],
 originGPS:['Mening joyim','Моё место','My location'],
 gpsHere:['GPS nuqtasi','Точка GPS','GPS point'],
 gpsRefresh:['Yangilash','Обновить','Refresh'],
 noRoute:["Bu manzilga tutash yo‘lak orqali yo‘l topilmadi. Boshqa manzil tanlang.", "До цели нет связанной дорожки. Выберите другую цель.", "No connected path reaches this destination. Choose another."],
 noCoords:['Bu yozuvda yaroqli koordinata yo‘q.','У этой записи нет корректных координат.','This record has no valid coordinates.'],
 noLonger:['Yozuv o‘zgardi. Manzilni qayta tanlang.','Запись изменилась. Выберите цель заново.','The record changed. Select a destination again.'],
 outsideGPS:['Bog‘dagi yo‘lak yaqinida qayta urinib ko‘ring.','Попробуйте ещё раз у дорожки в саду.','Try again near a path inside the garden.'],
 unchanged:['Boshlanish joyi o‘zgarmadi.','Точка старта не изменилась.','The starting point is unchanged.'],
 gpsDenied:['Joylashuvga ruxsat berilmadi.','Доступ к геопозиции запрещён.','Location permission denied.'],
 gpsWait:['Joylashuv aniqlanmoqda…','Определяем ваше местоположение…','Finding your location…'],
 gpsPrecision:['GPS aniqligi yetarli emas. Ochiq joyda qayta urining.','Низкая точность GPS. Повторите под открытым небом.','GPS accuracy is too low. Try again under open sky.'],
 gpsFail:['GPS nuqtasi olinmadi.','Координаты GPS недоступны.','GPS position unavailable.'],
 gpsSnap:['GPS nuqtasi','Разовый замер','One-time fix'],
 gpsGap:['Yo‘lakkacha','До дорожки','To path'],
 regTitle:['Mahalliy reyestr','Местный реестр','Local registry'],
 chooseLocal:['Reyestrdan manzil tanlang','Выберите цель из реестра','Select from registry'],
 demoTitle:['Namunaviy o‘simliklar','Примеры растений','Sample plants'],
 trialTitle:["Piyoda yo‘nalishi", "Пеший маршрут", "Walking route"],
 sampleNotice:["O‘simlik ma’lumotlari keyin kiritiladi. Hozir manzilni yo‘lakdan tanlashingiz mumkin.", "Данные растений будут добавлены позже. Пока выберите цель на дорожке.", "Plant data will be added later. Choose a destination on a path."],
 registryNotice:['Reyestrdagi o‘simlikni xaritadan yoki ro‘yxatdan tanlang.','Выберите растение из реестра на карте или в списке.','Choose a registered plant on the map or from the list.'],
 emptyRegistry:['Hozircha reyestrda o‘simliklar ko‘rinmayapti. Manzilni yo‘lakdan tanlashingiz mumkin.','Растения реестра пока не отображаются. Можно выбрать цель на дорожке.','No registry plants are shown yet. You can choose a destination on a path.'],
 localNotice:["Manzilga bog‘ yo‘laklari bo‘ylab yo‘l ko‘rsatiladi.", "Маршрут к цели проходит по дорожкам сада.", "Directions follow the garden paths."],
 routeInfo:['Yo‘l tafsilotlari','Маршрут по шагам','Route steps'],
 homeRoute:['Bosh xaritada ko‘rish','На основной карте','View on main map'],
 toRight:['O‘ngga burilish','Поворот направо','Right turn'],
 toLeft:['Chapga burilish','Поворот налево','Left turn'],
 stepHint:['Masofa boshlanish nuqtasidan hisoblangan. Burilishni xaritada ko‘rish uchun qatorni bosing.','Расстояния указаны от старта. Нажмите на шаг, чтобы увидеть поворот на карте.','Distances are from the start. Tap a step to see it on the map.'],
 locationInfo:["«Navigatsiyani boshlash» GPS joylashuvingizni avtomatik yangilaydi. «Meni kuzatish» xaritani sizga qaytaradi.", "«Начать навигацию» включает автоматическое обновление GPS. Кнопка «Следовать за мной» возвращает карту к вашему положению.", "Start navigation enables automatic GPS updates. Follow me recentres the map on your position."],

 legacy:['Reyestr va tashriflar','Реестр и визиты','Registry & visits'],
 sub:['Toshkent Botanika bog‘i','Ташкентский ботанический сад','Visitor map'],
 trip:['Yo‘nalish','Маршрут','Route'],field:['GPS yozuvi','GPS-трек','GPS track'],
 fieldSmall:['GPS','GPS','GPS'],
 flat:['Xarita','Карта','Map'],deep:['Manzara','Пейзаж','Landscape'],
 flag:["Bog‘ xaritasi", "Карта сада", "Garden map"],gpsFlag:['GPS · Dala sinovi','GPS · Тест','GPS · Field test'],
 closer:['Yo‘lakka yaqinroq bosing','Нажмите ближе к дорожке','Tap closer to a path'],
 pickFlag:['Yo‘lak ustiga bosing','Нажмите на дорожку','Tap a path'],
 stopFlag:['Sinov · Manzil','Демо · Цель','Demo · Arrival'],
 close:['Manzilni yaqindan ko‘rish','Показать цель крупнее','Zoom in on destination'],
 all:['Butun yo‘lni ko‘rish','Весь маршрут','Show full route'],
 top:['Piyoda sayr','Пеший маршрут','Walking route'],
 title:['Bog‘ navigatori','Навигатор по саду','Garden navigator'],
 notice:["Bog‘ yo‘laklari bo‘ylab jonli navigatsiya. O‘simlik ma’lumotlari keyin kiritiladi.", "Навигация в реальном времени по дорожкам сада. Растения будут добавлены позже.", "Live navigation on garden paths. Plant data will be added later."],
 from:['Boshlanish nuqtasi','Откуда начать?','Starting point'],
 question:['Qaysi o‘simlikni ko‘rmoqchisiz?','Какое растение хотите увидеть?','Which plant would you like to see?'],
 plant0:['Oddiy eman','Дуб черешчатый','English oak'],
 plant1:['Ikki bo‘lakli ginkgo','Гинкго двулопастный','Ginkgo'],
 plant2:['Qora qarag‘ay','Сосна чёрная','Black pine'],
 short0:['Eman','Дуб','Oak'],short1:['Ginkgo','Гинкго','Ginkgo'],short2:['Qarag‘ay','Сосна','Pine'],
 start:['Bog‘ kirishi','Вход в сад','Garden entrance'],
 before:['Markaziy maydon','Центральная площадь','Central square'],
 pond:['Sharqiy yo‘lak','Восточная дорожка','East path'],
 end:['G‘arbiy yo‘lak','Западная дорожка','West path'],
 south:['Janubiy yo‘lak','Южная дорожка','South path'],
 gate:['Birinchi chorraha','Первый перекрёсток','First junction'],
 cross:['Markaziy xiyobon','Центральная аллея','Central avenue'],
 pick:['Xaritadan tanlash…','Выбрать на карте…','Choose on map…'],
 selected:['Tanlangan nuqta','Выбранная точка','Selected point'],
 enter:['Kirish','Вход','Entrance'],origin:['Boshlanish','Старт','Start'],finish:['Yo‘lak oxiri','Конец трека','End of track'],
 watchPoint:['Kuzatuv nuqtasi','Точка обзора','Viewing point'],
 empty:['Bu yo‘laklar tutashmagan.','Эти дорожки не соединены.','These paths are not connected.'],
 already:['Manzil shu yerda','Вы у цели','At destination'],
 replay:['Qayta ko‘rish','Повторить','Replay'],
 resume:['Davom ettirish','Продолжить','Resume'],
 go:['Virtual sayrni boshlash','Начать виртуальную прогулку','Start virtual walk'],
 pause:['To‘xtatib turish','Пауза','Pause'],
 reset:['Sayrni boshiga qaytarish','Вернуться к началу маршрута','Reset walk'],
 progress:['Yo‘l bo‘ylab siljish','Переместиться по маршруту','Move along the route'],
 done:['Namunaviy sayr tugadi','Прогулка завершена','Demo walk complete'],
 goal:['Manzil','Цель','Destination'],
 ahead:['oldinda','впереди','ahead'],behind:['orqada','позади','behind you'],leftSide:['chapda','слева','to your left'],rightSide:['o‘ngda','справа','to your right'],
 method:['Masofa va vaqt qanday hisoblandi?','Как рассчитаны расстояние и время?','How are distance and time calculated?'],
 help1:["Masofa tutash yo‘laklar bo‘ylab hisoblanadi. Jonli navigatsiyada qolgan masofa va vaqt GPS harakatiga qarab yangilanadi. Virtual sayr alohida namoyishdir.", "Расстояние рассчитано по связанным дорожкам. При навигации остаток пути и время обновляются по GPS. Виртуальная прогулка — отдельный просмотр.", "Distances follow connected paths. Live remaining distance and time update with GPS movement. The virtual walk is a separate preview."],
 help2:['2D xaritada yo‘laklar va burilishlarni ko‘ring. 4D manzarani sudrab aylantiring va faslni tanlang. Daraxtlar va fasllar tasvirlari shartli. Mahalliy reyestrdan tanlangan o‘simlik o‘z koordinatasida belgilanadi.','На карте 2D видны дорожки и повороты. В режиме 4D можно вращать сад и менять время года. Деревья и смена сезонов показаны условно. Растение из местного реестра отмечено по его координатам.','Use the 2D map for paths and turns. In the 4D landscape, drag to rotate the garden and choose a season. The seasonal scenery is illustrative. A plant selected from the local registry is marked at its recorded coordinates.'],
 season:['Fasl','Время года','Season'],
 season0:['Bahor','Весна','Spring'],season1:['Yoz','Лето','Summer'],season2:['Kuz','Осень','Autumn'],season3:['Qish','Зима','Winter'],
 north:['Shimolni tepaga qaytarish','Ориентировать на север','Face north'],
 plus:['Yaqinlashtirish','Приблизить','Zoom in'],minus:['Uzoqlashtirish','Отдалить','Zoom out'],
 center:['Xaritani markazga qaytarish','Вернуть карту в центр','Recenter map'],
 left:['Chapga aylantirish','Повернуть влево','Rotate left'],right:['O‘ngga aylantirish','Повернуть вправо','Rotate right'],
 map:["Bog‘ yo‘laklari xaritasi. Strelkalar bilan suring, + va − bilan o‘lchamni o‘zgartiring.", "Карта дорожек сада. Стрелки перемещают карту, + и − меняют масштаб.", "Garden path map. Use arrows to pan, + and − to zoom."],
 lang:['Til','Язык','Language'],section:['Bo‘lim','Раздел','Section'],
 view:['Xarita ko‘rinishi','Вид карты','Map view'],
 remaining:['Qolgan yo‘l','Осталось','Remaining'],passed:['O‘tilgan yo‘l','Пройдено','Completed'],path:['Yo‘lak','Дорожка','Path'],
 gpsPos:['Joylashuv','Позиция','Location'],gpsPath:['GPS yozuvi','GPS-трек','GPS track'],
 closeLegend:['Kuzatuv nuqtasi','Точка обзора','Viewing point'],plantLegend:['Daraxt','Дерево','Tree'],
 metre:['m','м','m'],minute:['daq.','мин','min']
};
function L(key){return lex[key][{uz:0,ru:1,en:2}[lang]]}
function walkLabel(){
 if(live?.wanted)return L('liveStop');
 return L(playing?'pause':route&&route.total<.1?'already':route&&done===route.total?'replay':done>0?'resume':'go');
}
function formatProgress(){
 const a=metres(done),b=metres(Math.max(0,route.total-done));
 return lang==='uz'?a+' o‘tildi, '+b+' qoldi':lang==='ru'?'Пройдено '+a+', осталось '+b:a+' completed, '+b+' left';
}
function formatTurn(turn){
 const m=metres(Math.max(1,Math.round(turn.d-done))),right=turn.ang>0;
 return lang==='uz'?m+' dan keyin '+(right?'o‘ngga':'chapga'):lang==='ru'?'Через '+m+(right?' направо':' налево'):'Turn '+(right?'right':'left')+' in '+m;
}
function formatApproach(d){
 return lang==='uz'?'Kuzatuv nuqtasigacha '+metres(d):lang==='ru'?'До точки обзора '+metres(d):metres(d)+' to viewing point';
}
function arrival(){
 if(!route)return;
 const s=currentStop(), end=route.line[route.line.length-1],ang=deltaAngle(at(route,route.total-8),end,s.loc);
 if(s.pathDestination){words('last',s.name);words('activeScientific','');return}
 if(s.record&&!s.record.demo){
  // An observed side refers to the approach from the entrance. Never guess
  // a different side from the last edge or a GPS fix inside its error radius.
  const dist=GardenField.distance(s.record.tree.p,s.record.view.p);
  const uncertain=dist<=(s.record.tree.a||0)+(s.record.view.a||0);
  words('last',uncertain?book.T('precise'):book.T('spacing')+' ≈ '+metres(dist));
  words('activeScientific','');return;
 }
 const dir=route.total<.1||calcDist(end,s.loc)*PX<1?'':L(Math.abs(ang)<25?'ahead':Math.abs(ang)>155?'behind':ang<0?'leftSide':'rightSide');
 const m=metres(calcDist(s.loc,end)*PX),suffix=dir?', '+dir:'';
 if(lang==='uz'){
  const side=dir==='oldinda'?'oldinda':dir==='orqada'?'orqada':dir==='chapda'?'chap tomonda':dir==='o‘ngda'?'o‘ng tomonda':'narida';
  words('last',s.name+' kuzatuv nuqtasidan taxminan '+m+' '+side+'.');
 }else if(lang==='ru'){
  words('last',s.name+' — примерно в '+m+' от точки обзора'+suffix+'.');
 }else words('last',s.name+' is about '+m+' from the viewing point'+suffix+'.');
 words('activeScientific',target===-1?'':s.latin);
}
function setLanguage(code,save=true){
 if(!['uz','ru','en'].includes(code))return;
 lang=code;host.lang=lang;
 if(save){try{localStorage.setItem('tbb.walk.language',lang)}catch(_){}}
 
 root.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.lang===lang)));
 root.querySelectorAll('[data-t]').forEach(el=>{el.textContent=L(el.dataset.t)});
 root.querySelectorAll('[data-a]').forEach(el=>el.setAttribute('aria-label',L(el.dataset.a)));
 for(const id of ['north','plus','minus','center','left','right','reset','liveTurn']){
  const s=L(id==='liveTurn'?'pause':id);$(id).title=s;$(id).setAttribute('aria-label',s);
 }
 $('map').setAttribute('aria-label',L('map'));
 $('progress').setAttribute('aria-label',L('progress'));
 $('visual').setAttribute('aria-label',L('map'));
 $('seasons').setAttribute('aria-label',L('season'));
 for(const k of Object.keys(labels))labels[k]=L(k);
 if(target===-1&&localStop?.pathDestination)localStop.name=L(localStop.destinationKey==='custom'?'selectedDestination':localStop.destinationKey);
 for(const o of $('from').options)o.textContent=L(o.value);
 stops.forEach((s,i)=>{
  s.name=L('plant'+i);const el=$('plants').children[i];
  el.querySelector('strong').textContent=s.name;el.setAttribute('aria-label',s.name+' · '+s.latin);
 });
 for(const id of ['flat','deep']){
  const dimension=id==='flat'?'2D':'4D';
  const full=lang==='en'?dimension+' '+L(id):L(id)+' '+dimension;
  $(id).title=full;$(id).setAttribute('aria-label',full);
  $(id).querySelector('span').textContent=full;
 
 }
 $('field').setAttribute('aria-label',L('field'));
 if($('localSelect').options.length)$('localSelect').options[0].textContent=L('chooseLocal');
 book?.translate();if(target===-1&&localStop?.record?.demo)localStop.name=book.T('demo');
 const expanded=$('samples').open;routeUI();$('samples').open=expanded;
 mapHint();arrival();words('runText',walkLabel());voice?.translate();foot?.translate();if(route)info();translateGPS();live?.translate();drawBase();
}
root.querySelectorAll('[data-lang]').forEach(el=>el.onclick=()=>setLanguage(el.dataset.lang));


let generation=0,staleTimer=0,imported=false,trackLength=0,gpsMessage='intro',customPathName=false;
// Keep status keys rather than rendered text so language changes preserve the active GPS session.
const gpsDictionary={
 eyebrow:['DALA ISHLARI','ПОЛЕВЫЕ РАБОТЫ','FIELDWORK'],
 title:['Yo‘lakni yozish','Запись трека','Record a path'],
 notice:['GPS yo‘lakni yozib olish uchun ishlatiladi. Jonli navigatsiya o‘chirilgan. Joylashuvingiz serverga yuborilmaydi. Yozuvni faylga saqlang.','GPS используется для записи трека. Навигация в реальном времени отключена. Координаты не передаются на сервер. Сохраните трек в файл.','GPS records the path you walk. Live navigation is off. Your location stays on this device. Save the track to a file.'],
 name:['Yo‘lak nomi','Название трека','Path name'],
 defaultPath:['Bog‘ yo‘lagi 01','Дорожка сада 01','Garden path 01'],
 on:['GPS’ni yoqish','Включить GPS','Enable GPS'],
 off:['GPS’ni o‘chirish','Выключить GPS','Disable GPS'],
 intro:['Bog‘dagi ochiq yo‘lakka chiqing. GPS xatolik radiusi 20 metrdan oshsa, nuqta yozilmaydi.','Выйдите на открытую дорожку в саду. Точки с радиусом погрешности более 20 м не записываются.','Stand on a path with a clear view of the sky. Points with a GPS accuracy radius over 20 m are excluded.'],
 accuracy:['GPS radiusi','Радиус GPS','GPS radius'],
 points:['Nuqtalar','Точки','Points'],
 length:['Yo‘l uzunligi','Длина трека','Distance'],
 start:['Yozishni boshlash','Начать запись','Start recording'],
 again:['Yangi yozuv boshlash','Записать новый трек','Record a new path'],
 stop:['Yozishni to‘xtatish','Остановить запись','Stop recording'],
 save:['GeoJSON saqlash','Сохранить GeoJSON','Save GeoJSON'],
 open:['Faylni ochish','Открыть файл','Open file'],
 clear:['Tozalash','Очистить','Clear'],
 help:['Dalada qanday ishlatiladi?','Как записать трек в саду?','How do I record a path?'],
 step1:['1. GPS’ni yoqing va joylashuvga ruxsat bering. Telefon joyingizni aniqlagach, «Yozishni boshlash»ni bosing.','1. Включите GPS и разрешите доступ к геолокации. Когда телефон определит ваше местоположение, нажмите «Начать запись».','1. Enable GPS and allow location access. When the phone locates you, tap “Start recording”.'],
 step2:['2. Yo‘lak o‘rtasidan bir maromda yuring. Ekranni ochiq tuting. Chorrahada yoki daraxt ko‘rinadigan joyda yozuvni to‘xtating.','2. Идите равномерным шагом по центру дорожки. Держите экран включённым. Остановите запись на развилке или там, откуда видно дерево.','2. Walk steadily along the middle of the path. Keep the screen on. Stop recording at a junction or where you can see the tree.'],
 step3:['3. Yo‘lakka nom bering va yozuvni saqlang. Uni «Faylni ochish» orqali ko‘rishingiz mumkin. Yozuv marshrutga avtomatik qo‘shilmaydi.','3. Назовите трек и сохраните его. Для просмотра нажмите «Открыть файл». Трек не добавляется в маршрут автоматически.','3. Name the path and save the track. Tap “Open file” to view it. Tracks are not added to routes automatically.'],
 secure:['Brauzer mahalliy faylda GPS’ni bloklasa, sahifani HTTPS orqali oching. GPS qurilma va brauzer ruxsatlariga bog‘liq.','Если браузер блокирует GPS в локальном файле, откройте страницу по HTTPS. Проверьте разрешения на устройстве и в браузере.','If your browser blocks GPS in a local file, open the page over HTTPS. Check location permissions on your device and in your browser.'],
 hidden:['Oyna yopilgani uchun GPS to‘xtadi. Yozilgan nuqtalar shu sahifada qoldi.','GPS остановлен при переходе в фоновый режим. Записанные точки остались на странице.','GPS stopped when the page went into the background. Recorded points remain on this page.'],
 stopped:['GPS o‘chirildi.','GPS выключен.','GPS is off.'],
 canSave:['GPS o‘chirildi. Yozuvni saqlashingiz mumkin.','GPS выключен. Трек можно сохранить.','GPS is off. You can save the track.'],
 boundary:['Nuqta bog‘ning taxminiy chegarasidan tashqarida. U yozuvga qo‘shilmadi.','Точка за пределами примерной границы сада. Она не записана.','This point is outside the estimated garden boundary and was not recorded.'],
 stale:['Joylashuv ma’lumoti eskirdi. Yangi o‘lchov kutilmoqda.','Данные о местоположении устарели. Ожидается новое измерение.','The last position is out of date. Waiting for a new reading.'],
 recording:['Yo‘lak yozilmoqda. Telefon ekranini ochiq tuting.','Идёт запись трека. Держите экран включённым.','Recording the path. Keep your screen on.'],
 ready:['Moviy nuqta joylashuvingizni, doira esa GPS xatolik radiusini ko‘rsatadi. Yozishni boshlashingiz mumkin.','Синяя точка показывает ваше положение, круг — радиус погрешности GPS. Можно начать запись.','The blue dot shows your location. The circle shows the GPS accuracy radius. You can start recording.'],
 unavailable:['Bu oynada GPS ishlamaydi. Faylni Chrome’da yoki sahifani HTTPS orqali oching.','GPS в этом окне недоступен. Откройте файл в Chrome или страницу по HTTPS.','GPS is unavailable here. Open the file in Chrome or load the page over HTTPS.'],
 denied:['Joylashuvga ruxsat berilmadi. Brauzer sozlamalarini tekshiring. Mahalliy fayl bloklansa, sahifani HTTPS orqali oching.','Нет доступа к геолокации. Проверьте разрешения браузера. Если локальный файл заблокирован, откройте страницу по HTTPS.','Location permission was denied. Check browser permissions. If local files are blocked, open the page over HTTPS.'],
 noFix:['GPS ma’lumoti olinmadi. Ochiq joyda qayta urinib ko‘ring.','Не удалось определить координаты. Повторите попытку на открытом месте.','No GPS position available. Try again in an open area.'],
 waiting:['GPS nuqtasi kutilmoqda. Joylashuvga ruxsat bering.','Ожидаются координаты GPS. Разрешите доступ к геолокации.','Waiting for a GPS position. Please allow location access.'],
 failed:['GPS ishga tushmadi. Brauzer sozlamalari va ruxsatlarni tekshiring.','Не удалось включить GPS. Проверьте настройки и разрешения браузера.','GPS could not start. Check your browser settings and permissions.'],
 replace:['Saqlanmagan yozuvni almashtirasizmi?','Заменить несохранённый трек?','Replace the unsaved track?'],
 discard:['Saqlanmagan yozuvni o‘chirasizmi?','Удалить несохранённый трек?','Discard the unsaved track?'],
 finished:['Yozuv to‘xtadi. Natijani GeoJSON fayliga saqlang.','Запись остановлена. Сохраните трек в формате GeoJSON.','Recording stopped. Save the track as a GeoJSON file.'],
 short:['Saqlash uchun kamida ikkita alohida nuqta kerak.','Для сохранения нужны хотя бы две разные точки.','At least two distinct points are required to save.'],
 wait:['Yangi GPS o‘lchovini kuting.','Дождитесь нового измерения GPS.','Wait for a new GPS reading.'],
 first:['Birinchi nuqta olindi. Yo‘lak bo‘ylab yuring.','Первая точка записана. Идите по дорожке.','First point recorded. Walk along the path.'],
 cleared:['Yo‘lak yozuvi tozalandi.','Трек удалён с карты.','Track cleared.'],
 large:['Hajmi 2 MB dan oshmagan GeoJSON faylini tanlang.','Выберите файл GeoJSON размером до 2 МБ.','Choose a GeoJSON file no larger than 2 MB.'],
 loaded:['Ochilgan yo‘lak binafsha rangda ko‘rsatilgan. Yo‘lak hali tasdiqlanmagan.','Загруженный трек показан фиолетовым. Он ещё не проверен.','The imported path appears in purple. It has not been verified.'],
 unreadable:['GeoJSON faylini o‘qib bo‘lmadi.','Не удалось прочитать файл GeoJSON.','The GeoJSON file could not be read.'],
 saving:['Yuklab olish boshlandi. Fayl saqlanganini tekshiring. Unda joylashuv ma’lumotlari bor.','Загрузка началась. Проверьте, что файл сохранён. Он содержит координаты.','Download started. Check that the file was saved. It contains location data.'],
 saveFailed:['Yozuvni saqlab bo‘lmadi. Brauzerda yuklab olishga ruxsat berilganini tekshiring.','Не удалось сохранить трек. Проверьте, разрешена ли загрузка файлов в браузере.','The track could not be saved. Check that your browser allows downloads.'],
 incomplete:['GPS ma’lumoti to‘liq emas.','Неполные данные GPS.','GPS data is incomplete.'],
 badTime:['GPS vaqti mos kelmadi. Yangi o‘lchovni kuting.','Время GPS не совпадает с текущим. Дождитесь нового измерения.','The GPS timestamp is out of sync. Wait for a new reading.'],
 radius:['GPS aniqligi yetarli emas. Xatolik radiusi 20 m yoki undan kam bo‘lishini kuting.','Точность GPS недостаточна. Дождитесь снижения радиуса погрешности до 20 м или меньше.','GPS accuracy is too low. Wait until the accuracy radius is 20 m or less.'],
 outside:['Joylashuv bog‘ xaritasi chegarasidan tashqarida.','Ваше местоположение за пределами карты сада.','Your location is outside the garden map.'],
 badPosition:['GPS nuqtasi yaroqsiz.','Недопустимая точка GPS.','Invalid GPS point.'],
 newPath:['Yangi yo‘lak yozuvini boshlang.','Начните запись нового трека.','Start recording a new path.'],
 tooClose:['Oxirgi nuqtadan kamida 3 m yuring.','Пройдите не менее 3 м от последней точки.','Walk at least 3 m from the last point.'],
 gap:['Oraliq 45 m dan katta. Oxirgi nuqtaga qayting yoki yangi yozuv boshlang.','Между точками более 45 м. Вернитесь к последней точке или начните новую запись.','The gap exceeds 45 m. Return to the last point or start a new recording.'],
 jump:['GPS nuqtasi keskin o‘zgardi. Keyingi o‘lchovni kuting.','Координаты резко изменились. Дождитесь следующего измерения.','The GPS position changed abruptly. Wait for the next reading.'],
 full:['Yozuvni saqlang va yangi yo‘lak boshlang.','Сохраните трек и начните новый.','Save this track and start a new one.'],
 badName:['Yo‘lak nomini tekshiring. Nomi 120 belgidan oshmasin.','Проверьте название трека. Допускается до 120 символов.','Check the path name. Use up to 120 characters.'],
 pointCount:['Yo‘lak 2 dan 10 000 tagacha nuqtadan iborat bo‘lishi kerak.','В треке должно быть от 2 до 10 000 точек.','The track must contain between 2 and 10,000 points.'],
 badFile:['Fayl mos emas. Navigator saqlagan bitta yo‘lakli GeoJSON faylini tanlang.','Неподходящий файл. Выберите файл GeoJSON с одним треком, сохранённый в этом навигаторе.','Unsupported file. Choose a GeoJSON file containing one track saved by this navigator.']
};
const gpsText=key=>gpsDictionary[key][lang==='ru'?1:lang==='en'?2:0];
$('pathName').addEventListener('input',()=>{customPathName=true});
function translateGPS(){
 const wrapper=$('record');
 for(const [selector,key] of [['.eyebrow','eyebrow'],['h1','title'],['.notice','notice'],['label[for=pathName]','name'],['summary','help'],['#readBtn','open'],['#clearBtn','clear']]){
  wrapper.querySelector(selector).textContent=gpsText(key);
 }
 wrapper.querySelectorAll('details p').forEach((p,i)=>p.textContent=gpsText(['step1','step2','step3','secure'][i]));
 for(const [id,key] of [['accuracy','accuracy'],['points','points'],['walked','length']]){
  $(id).parentNode.firstChild.nodeValue=gpsText(key);
 }
 $('saveBtn').lastChild.nodeValue=gpsText('save');
 if(!customPathName&&!imported&&gpsDictionary.defaultPath.includes($('pathName').value))$('pathName').value=gpsText('defaultPath');
 gpsInfo(null,false);
}
function gpsInfo(msg,repaint=true){
 words('watchText',gpsText(watchId===null?'on':'off'));
 setOn('watch',watchId!==null);
 words('accuracy',gps?metres(gps.a):'—');
 words('points',track.length);words('walked',metres(trackLength));
 if(msg)gpsMessage=msg;
 words('gpsHint',gpsText(gpsMessage));
 words('trackBtn',gpsText(recording?'stop':track.length?'again':'start'));
 setOn('trackBtn',recording);
 $('trackBtn').disabled=!recording&&!gps;
 $('saveBtn').disabled=recording||track.length<2;
 $('clearBtn').disabled=recording||track.length===0;$('readBtn').disabled=recording;
 if(repaint&&W&&H)paint();
}
function stopGps(msg){
 generation++;clearTimeout(staleTimer);
 if(watchId!==null)navigator.geolocation.clearWatch(watchId);
 recording=false;watchId=null;gps=null;
 gpsInfo(msg||(track.length>1?'canSave':track.length?'short':'stopped'));
}
function focusGps(){
 const points=track.map(f=>xy(f.p));if(gps)points.push(xy(gps.p));if(!points.length)return;
 zoom=1;pan=[0,0];camera();
 const px=points.map(pt=>project(pt));
 const x=px.map(v=>v[0]),y=px.map(v=>v[1]);
 const dx=Math.max(...x)-Math.min(...x),dy=Math.max(...y)-Math.min(...y);
 zoom=Math.min(4,(W-112)/(dx||1),(H-176)/(dy||1));
 camera();
 const sorted=points.map(pt=>project(pt)),xs=sorted.map(p=>p[0]),ys=sorted.map(p=>p[1]);
 pan=[(W-Math.min(...xs)-Math.max(...xs))/2,(H-Math.min(...ys)-Math.max(...ys))/2];drawBase();
}
function gpsTick(pos){
 clearTimeout(staleTimer);const got=GardenField.accept(pos);if(!got.ok){gps=null;gpsInfo(got.code);return}
 if(!inside(xy(got.p),ground)){
  gps=null;gpsInfo('boundary');return;
 }
 const first=!gps;gps=got;
 clearTimeout(staleTimer);
 staleTimer=setTimeout(()=>{gps=null;gpsInfo('stale')},Math.max(0,15000-(Date.now()-got.t)));
 if(first||project(xy(got.p)).some((v,i)=>v<55||v>(i?H:W)-55))focusGps();
 if(recording){
  const result=GardenField.append(track,got);
  if(result.ok){
   changed=true;
   if(track.length>1)trackLength+=GardenField.distance(track[track.length-2].p,got.p);
   gpsInfo('recording');
  }else gpsInfo(result.code);
 }else gpsInfo('ready');
}
$('watch').onclick=()=>{
 if(watchId!==null){stopGps();return}
 if(!navigator.geolocation||!window.isSecureContext){gpsInfo('unavailable');return}
 const gen=++generation;
 try{
  watchId=navigator.geolocation.watchPosition(pos=>{if(gen===generation)gpsTick(pos)},err=>{
   if(gen!==generation)return;
   clearTimeout(staleTimer);
   if(err.code===1){stopGps('denied');return}
   gps=null;gpsInfo('noFix');
  },{enableHighAccuracy:true,timeout:16000,maximumAge:0});
  gpsInfo('waiting');
 }catch(err){stopGps('failed')}
};
function replaceOK(action='replace'){return !changed||confirm(gpsText(action))}
$('trackBtn').onclick=()=>{
 if(recording){recording=false;gpsInfo(track.length>1?'finished':'short');return}
 if(!gps||!replaceOK())return;
 if(Date.now()-gps.t>15000){gps=null;gpsInfo('wait');return}
 track=[];trackLength=0;recording=true;changed=true;imported=false;GardenField.append(track,gps);
 gpsInfo('first');
};
$('clearBtn').onclick=()=>{if(!replaceOK('discard'))return;track=[];trackLength=0;changed=false;imported=false;gpsInfo('cleared')};
$('readBtn').onclick=()=>$('load').click();
$('load').onchange=async()=>{
 const f=$('load').files[0];$('load').value='';
 if(!f||recording)return;
 if(f.size>2097152){gpsInfo('large');return}
 try{
  const out=GardenField.read(JSON.parse(await f.text()));
  if(recording||!replaceOK())return;
  if(tabMode!=='field')return;stopGps();track=out.track;trackLength=track.slice(1).reduce((sum,g,i)=>sum+GardenField.distance(track[i].p,g.p),0);changed=false;imported=true;customPathName=true;$('pathName').value=out.name;
  mode(false);gpsInfo('loaded');
 }catch(err){gpsInfo(gpsDictionary[err.code]?err.code:'unreadable')}
};
$('saveBtn').onclick=()=>{
 try{
  const f=GardenField.file(track,$('pathName').value);
  const u=URL.createObjectURL(new Blob([JSON.stringify(f)],{type:'application/geo+json'}));
  const a=document.createElement('a');a.href=u;a.download=(lang==='uz'?'Bog_yolagi_':lang==='ru'?'Trek_':'Garden_path_')+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'.geojson';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),30000);changed=false;gpsInfo('saving');
 }catch(err){gpsInfo(gpsDictionary[err.code]?err.code:'saveFailed')}
};

let frame=0,playing=false,begin=0,opening=0,originAngle=angle,drag=null,shadowTime=0,changed=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const words=(id,t)=>{$(id).textContent=t},setOn=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
const metres=d=>Math.round(d)+' '+L('metre');
let closeView=false,picking=false,customStart=null,previousFrom='start',oldCam=null;
const liveCamera=window.GardenLiveCamera?.createCamera();
let followPose=null,followFrame=0,followLastPaint=0;
function cancelFollowAnimation(){
 if(followFrame)cancelAnimationFrame(followFrame);
 followFrame=0;
}
function applyFollowPose(pose){
 angle=pose.angle;originAngle=angle;zoom=1;pan=[0,0];camera();
 // camera() normally fits the entire garden. Convert an absolute walking
 // scale into its fit-relative zoom, including on narrow phone screens.
 zoom=Math.min(24,Math.max(.25,pose.pixelsPerMetre*PX/scale));camera();
 const p=project(pose.point);
 pan=[W/2-p[0],H*pose.anchorY-p[1]];
 followPose=pose;drawBase();
}
function followLiveCamera(immediate=false){
 const fix=live?.fix;
 if(!fix||!W||!H)return;
 if(!liveCamera){centerAt(fix.point);return}
 const state=live.result;
 const turn=route?.turns.find(t=>t.d>done+.05);
 const target=liveCamera.frame({point:fix.point,accuracy:fix.accuracy,width:W,height:H,
  speed:state?.speed,heading:state?.heading,routeHeading:state?.routeHeading,
  nextTurnDistance:turn?turn.d-done:state?.remaining,
  navigationConfident:live.guidance},immediate);
 if(!target)return;
 cancelFollowAnimation();
 if(immediate||reduced||!followPose){applyFollowPose(target);return}
 const from=followPose,start=performance.now();followLastPaint=0;
 function tick(now){
  followFrame=0;
  if(!live?.wanted||!live.active||!live.following||document.hidden)return;
  const t=Math.min(1,Math.max(0,(now-start)/280));
  if(t===1||now-followLastPaint>=30){
   applyFollowPose(window.GardenLiveCamera.mix(from,target,1-Math.pow(1-t,3)));
   followLastPaint=now;
  }
  if(t<1)followFrame=requestAnimationFrame(tick);
 }
 followFrame=requestAnimationFrame(tick);
}
function mapHint(){
 cv.classList.toggle('pick',picking||destinationPicking);cv.classList.toggle('destination-pick',destinationPicking);foot?.sync();
 const f=tabMode==='field';
 $('key').hidden=view4||picking||tabMode==='book';
 $('key').className='floating '+(f?'fieldKey':closeView?'closeKey':'');
 words('key1',L(f?'gpsPos':closeView?'closeLegend':'remaining'));
 words('key2',L(f?'gpsPath':closeView?'plantLegend':'passed'));
 words('key3',L('path'));
 words('flag',tabMode==='book'?book.T('book'):tabMode==='field'?L('gpsFlag'):destinationPicking?L('pickDestination'):picking?L('pickFlag'):closeView?L('stopFlag'):L('flag'));
 live?.render();
 $('detail').querySelector('span').textContent=L(closeView?'all':'close');
}
function leaveDetail(){
 if(!closeView)return;
 closeView=false;zoom=1;pan=[0,0];mapHint();
}
function centerAt(where){
 pan=[0,0];camera();const a=project(where);
 pan=[W/2-a[0],H/2-a[1]];drawBase();
}
function frameStop(){
 const s=currentStop(), b=s.view||route.line[route.line.length-1];
 zoom=1;pan=[0,0];camera();
 const gap=calcDist(b,s.loc)*scale;
 zoom=Math.min(W<600?7:6,Math.max(1,(H-288)/(gap||1)),Math.max(1,(W-175)/(gap||1)));
 centerAt([(b[0]+s.loc[0])/2,(b[1]+s.loc[1])/2]);
}
$('detail').onclick=()=>{
 if(live?.wanted)live.setFollow(false);
 pause();picking=false;$('from').value=previousFrom;
 if(closeView){leaveDetail();mode(oldCam.v);angle=oldCam.a;zoom=oldCam.z;pan=oldCam.p;drawBase();return}
 oldCam={a:angle,v:view4,z:zoom,p:pan.slice()};mode(false);closeView=true;mapHint();frameStop();
 if(innerWidth<=760)$('visual').scrollIntoView({block:'start'});
};
const startKeys=['start','before','end','south','pond'];
for(const key of startKeys)$('from').add(new Option(labels[key],key));
$('from').add(new Option(L('pick'),'pick'));
stops.forEach((s,i)=>{
 const b=document.createElement('button');
 b.type='button';b.className='plant';b.setAttribute('aria-label',s.name+' · '+s.latin);
 b.innerHTML='<span class="leaf">'+gardenLeaf(i)+'</span><span><strong>'+s.name+'</strong><em lang="la">'+s.latin+'</em></span>';
 b.onclick=()=>{if(i!==target){target=i;plan()}};
 $('plants').appendChild(b);
});
// Registry markers retain their true coordinates; routing uses a nearby path.
let localStop=null,localList=[],registryFocus=null,gpsStart=null,requestNo=0,placeStatus='',routeIssue='';
const currentStop=()=>target===-1?localStop:stops[target];
const shortName=(s,max)=>s.length>max?s.slice(0,max-1)+'…':s;
const clock=t=>new Date(t).toTimeString().slice(0,5);
function chooseRegistry(id){
 const rec=localList.find(r=>r.id===String(id));
 if(!rec)return;
 showTab('trip');
 registryFocus=rec.id;localStop=rec;target=-1;plan();
}
function focusRegistry(id){
 const rec=localList.find(r=>r.id===String(id));
 if(!rec?.loc)return false;
 showTab('trip');live?.setFollow(false);registryFocus=rec.id;
 if(view4)mode(false);
 zoom=1;pan=[0,0];camera();zoom=Math.min(24,Math.max(1,3.2*PX/scale));
 centerAt(rec.loc);return true;
}
function refreshRegistry(rows){
 const seen=new Set();
 localList=(Array.isArray(rows)?rows:[]).flatMap(row=>{
  if(!row||typeof row!=='object'||(typeof row.id!=='string'&&typeof row.id!=='number'))return [];
  const id=String(row.id).trim(),label=String(row.uzName||row.name||'').trim().slice(0,160),latin=String(row.name||'').trim().slice(0,160);
  if(!id||seen.has(id)||(!label&&!latin))return [];seen.add(id);
  const point=Array.isArray(row.point)?row.point:[row.lng,row.lat];
  const valid=point.length===2&&point.every(Number.isFinite)&&Math.abs(point[0])<=180&&Math.abs(point[1])<90;
  const loc=valid?xy(point):null;
  return [{id,name:label||latin,latin:label!==latin?latin:'',loc:loc?.every(Number.isFinite)?loc:null,
   inv:row.inv,photo:row.photo,kind:row.kind,family:row.family,description:row.description}];
 });
 if(registryFocus&&!localList.some(r=>r.id===registryFocus))registryFocus=null;
 $('localSelect').replaceChildren(new Option(L('chooseLocal'),''));
 localList.forEach((item,i)=>{
  const text=[item.name,item.latin].filter(Boolean).join(' · ');
  $('localSelect').add(new Option((i+1)+'. '+text,String(i)));
 });
 $('localChoice').hidden=!localList.length;
 if(target===-1&&!localStop?.record&&!localStop?.pathDestination){
  const rec=localList.find(r=>r.id===localStop?.id);
  if(!rec){
   localStop={name:'',latin:'',loc:null,removed:true};
   plan();
  }else if(JSON.stringify(rec)!==JSON.stringify(localStop)){
   localStop=rec;plan();
  }else {localStop=rec;$('localSelect').value=String(localList.indexOf(rec))}
 }
 $('notice').textContent=L(localList.length?'registryNotice':showSamples?'sampleNotice':'emptyRegistry');
 drawBase();
}
$('localSelect').onchange=()=>{
 const val=$('localSelect').value;
 if(val===''){if(showSamples){target=0;plan()}else selectPathDestination('before');return}
 if(localList[+val])chooseRegistry(localList[+val].id);
};
function statusStart(){
 if(live?.wanted){live.render();return}
 const msg=$('startStatus'), saved=previousFrom==='gpsHere'&&gpsStart;
 const text=placeStatus?L(placeStatus)+(placeStatus==='gpsWait'?'':' '+L('unchanged')):'';
 const reading=saved?[L('gpsSnap')+' '+clock(saved.t),'±'+metres(Math.ceil(saved.a)),L('gpsGap')+' '+metres(saved.gap)].join(' · '):'';
 msg.textContent=[text,reading].filter(Boolean).join(' ');
 msg.hidden=!msg.textContent;
 msg.classList.toggle('error',!!placeStatus&&placeStatus!=='gpsWait');
 words('hereText',L(saved?'gpsRefresh':'originGPS'));
 $('here').disabled=placeStatus==='gpsWait';
}
function cancelFix(){
 requestNo++;
 placeStatus='';
 statusStart();
}
function forgetFix(){
 cancelFix();
 if(!gpsStart)return;
 gpsStart=null;
 $('from').querySelector('[value="gpsHere"]')?.remove();
 if(previousFrom==='gpsHere'){
  $('from').value='start';
  plan();
 }else statusStart();
}
$('here').onclick=()=>{
 if(live){if(live.wanted)live.recenter();else live.start();return}
 const now=++requestNo;
 if(picking){picking=false;$('from').value=previousFrom;mapHint();drawBase()}
 pause();
 const error=reason=>{if(now!==requestNo)return;placeStatus=reason;statusStart()};
 if(!window.isSecureContext||!navigator.geolocation){error('gpsFail');return}
 placeStatus='gpsWait';statusStart();
 try{
  navigator.geolocation.getCurrentPosition(raw=>{
   if(now!==requestNo||tabMode!=='trip')return;
   const fix=GardenField.accept(raw);
   if(!fix.ok){error(fix.code==='outside'?'outsideGPS':fix.code==='radius'?'gpsPrecision':'gpsFail');return}
   const point=xy(fix.p),snap=trialLocation(point,20);
   if(!snap){error('outsideGPS');return}
   gpsStart={...snap,point,a:fix.a,t:fix.t};
   if(!$('from').querySelector('[value="gpsHere"]'))$('from').add(new Option(L('gpsHere'),'gpsHere'));
   $('from').value='gpsHere';plan();
  },err=>error(err.code===1?'gpsDenied':'gpsFail'),{enableHighAccuracy:true,timeout:15000,maximumAge:0});
 }catch(_){error('gpsFail')}
};
let notebookPlan=null;
function notebookSelect(r,recorded=false){
 showTab('trip');
 $('from').value='start';
 target=-1;
 // Associate a track by reference. Replacing the active track invalidates it.
 localStop={id:'field:'+r.id,record:r,name:r.demo?book.T('demo'):r.name,latin:'',loc:xy(r.tree.p),view:xy(r.view.p),recorded:recorded?track:null};
 plan();
 root.querySelector('aside').scrollTop=0;
 if(innerWidth<=760)$('visual').scrollIntoView({block:'start'});
}
function notebookFocus(r){
 if(!W||!H||tabMode!=='book')return;
 const points=[r?.tree,r?.view].filter(Boolean).map(f=>xy(f.p));
 zoom=1;pan=[0,0];camera();
 if(!points.length){drawBase();return}
 const a=points[0],b=points[points.length-1],gap=calcDist(a,b)*scale;
 zoom=Math.min(9,Math.max(1,(Math.min(W,H)-160)/(gap||1)));
 centerAt([(a[0]+b[0])/2,(a[1]+b[1])/2]);
}
function syncBook(rows){
 if(target!==-1||!localStop?.record||localStop.record.demo)return;
 const item=rows.find(r=>r.id===localStop.record.id);
 if(!item){target=0;localStop=null;plan()}
 else if(item.updated!==localStop.record.updated){
  localStop={...localStop,record:item,name:item.name,loc:xy(item.tree.p),view:xy(item.view.p),recorded:null};plan();
 }
}
function routeUI(){
 const local=target===-1;
 const s=currentStop();
 $('notice').textContent=L(localList.length?(local&&!s.pathDestination?'localNotice':'registryNotice'):showSamples?(local?'localNotice':'sampleNotice'):'emptyRegistry');
 $('localSelect').value=local&&!s.removed&&!s.record?String(localList.indexOf(s)):'';
 $('localLabel').textContent=local?[s.name,s.latin].filter(Boolean).join(' · '):'';
 $('localLabel').hidden=!local||s.removed||!!s.record;
 $('samples').open=!local;
 $('results').hidden=!route;
 $('problem').hidden=!!route;
 $('problem').textContent=route?'':L(routeIssue||'empty');
 $('go').disabled=$('progress').disabled=!route||route.total<.1;
 $('reset').disabled=$('detail').disabled=!route;
 $('homeRoute').hidden=!onMap||!!s.record;
 book?.routeCard(s,notebookPlan);
 if(!route){
  $('steps').open=false;
  for(const id of ['distance','eta','desc','next','last','activeScientific'])words(id,'');
  $('progress').value=0;
  $('stepList').replaceChildren();
 }else{
  renderSteps();
 }
 statusStart();
}
function selectStep(d){
 if(!route)return;
 if(live?.wanted){live.setFollow(false);zoom=2.5;centerAt(at(route,d));return}
 pause();
 if(picking){picking=false;$('from').value=previousFrom;mapHint()}
 leaveDetail();done=d;info();pause();
 if(d===route.total){$('detail').click();return}
 zoom=2;centerAt(at(route,done));
 if(innerWidth<=760)$('visual').scrollIntoView({block:'start'});
}
function renderSteps(){
 const list=$('stepList');list.replaceChildren();
 function row(d,name,arrow){
  const button=document.createElement('button');
  button.type='button';
  for(const t of [arrow,name,metres(d)]){
   const span=document.createElement('span');span.textContent=t;button.appendChild(span);
  }
  button.onclick=()=>selectStep(d);list.appendChild(button);
 }
 row(0,currentStop().recorded?book.T('gateStart'):L(previousFrom),'●');
 for(const turn of route.turns){
  const right=turn.ang>0;
  row(turn.d,[labels[turn.node],L(right?'toRight':'toLeft')].filter(Boolean).join(' · '),right?'↱':'↰');
 }
 row(route.total,L('watchPoint'),'◎');
}
$('homeRoute').onclick=()=>{
 if(!route||!onMap||currentStop().record)return;
 pause();
 const geo=pt=>ll(pt).reverse();
 onMap({line:route.line.map(geo),name:currentStop().name,loc:geo(currentStop().loc),total:Math.round(route.total),sample:target});
};
function plan(){
 destinationPicking=false;live?.finishPicking();
 cancelFix();pause();voice?.reset();foot?.reset();leaveDetail();picking=false;
 if($('from').value==='pick')$('from').value=previousFrom;else previousFrom=$('from').value;
 if(previousFrom!=='gpsHere'&&gpsStart){gpsStart=null;$('from').querySelector('[value="gpsHere"]')?.remove()}
 done=0;
 const s=currentStop();
 const waitingForGPS=previousFrom==='gpsHere'&&!gpsStart;
 const from=previousFrom==='selected'?customStart:previousFrom==='gpsHere'?gpsStart?.anchor:previousFrom;
 notebookPlan=null;
 if(waitingForGPS){route=null;}
 else if(s.record){
  if(previousFrom!=='start'||s.recorded!==track)s.recorded=null;
  notebookPlan=!trialInside(s.loc)?{error:"outside"}:s.recorded?planRecorded(track,s.view):
   trialLocation(s.view,12)?planToPoint(from,s.view):null;
  route=notebookPlan?.route||null;
 }else route=target===-1?(s.loc?planToPoint(from,s.loc)?.route:null):shortest(from,s.key,trialEdges);
 routeIssue=s.removed?'noLonger':!s.loc?'noCoords':waitingForGPS?'gpsWait':!route?'noRoute':'';
 [...$('plants').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===target)));
 routeUI();mapHint();
 if(route){arrival();words('runText',walkLabel());info()}
 if(live?.wanted){live.destinationChanged();return}
 live?.syncDestination();pan=[0,0];zoom=1;drawBase();
}
function info(){
 const remain=Math.max(0,route.total-done);
 const speed=live?.wanted&&live.result?.speed>.45?Math.min(2.2,live.result.speed):4000/3600;
 words('distance',metres(remain));words('eta',(remain<.1?'0':'≈ '+Math.ceil(remain/speed/60))+' '+L('minute'));
 $('progress').value=Math.round(done/route.total*1000)||0;
 $('progress').style.setProperty('--played',($('progress').value/10)+'%');
 $('progress').setAttribute('aria-valuetext',formatProgress());
 const turn=route.turns.find(t=>t.d>done+.05);
 let arrow='↑',title,sub;
 if(remain<=.1){arrow='✓';title=L(live?.wanted?'liveDone':'done');sub=L('watchPoint')+' · '+currentStop().name}
 else if(turn){
  const right=turn.ang>0;
  arrow=right?'↱':'↰';
  title=formatTurn(turn);
  sub=(labels[turn.node]?labels[turn.node]+' · ':'')+metres(done)+' / '+metres(route.total);
 } else {title=formatApproach(remain);sub=L('goal')+' · '+currentStop().name}
 const icons={'↰':'M18 21V10a3 3 0 0 0-3-3H4m5-5-5 5 5 5','↱':'M6 21V10a3 3 0 0 1 3-3h11m-5-5 5 5-5 5','↑':'M12 21V3m-7 7 7-7 7 7','✓':'m4 12 5 5L20 6'};
 if($('arrow').dataset.mark!==arrow){
  $('arrow').dataset.mark=arrow;
  $('arrow').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[arrow]+'"/></svg>';
 }
 words('next',title);words('desc',sub);$('liveTurn').querySelector('span').textContent=title;foot?.update();voice?.update();
}
function pause(completed=false){
 playing=false;$('liveTurn').hidden=true;$('visual').classList.remove('running');cancelAnimationFrame(frame);$('go').querySelector('use').setAttribute('href','#play');
 words('runText',walkLabel());if(completed!==true)voice?.stop();foot?.update();
}
function pace(){return foot?.active?foot.rate:Math.max(14,route.total/24)}
function step(t){
 if(!playing)return;
 if(!begin)begin=t;
 const rate=pace();
 done=Math.min(route.total,opening+(t-begin)*rate/1000);
 if(t-shadowTime>45||done===route.total){
  shadowTime=t;info();
  if(!foot?.active&&view4&&!reduced&&!drag&&zoom===1&&pan[0]===0&&pan[1]===0){
   angle=originAngle+.18*Math.sin((done-opening)/route.total*Math.PI);drawBase();
  }else paint();
 }
 if(done>=route.total)pause(true);else frame=requestAnimationFrame(step);
}
$('go').onclick=()=>{
 if(live?.wanted){live.stop();return}
 if(playing){pause();return}
 if(closeView){leaveDetail();mode(oldCam.v)}
 if(picking){picking=false;$('from').value=previousFrom;mapHint()}
 zoom=1;pan=[0,0];drawBase();
 if(done>=route.total){done=0;voice?.reset();foot?.reset()}
 if(innerWidth<=760&&$('visual').getBoundingClientRect().top<0)$('visual').scrollIntoView({block:'start'});
 $('liveTurn').hidden=false;$('visual').classList.add('running');
 playing=true;originAngle=angle;begin=0;opening=done;
 $('go').querySelector('use').setAttribute('href','#pause');words('runText',L('pause'));info();
 frame=requestAnimationFrame(step);
};
$('reset').onclick=()=>{plan()};
$('liveTurn').onclick=pause;
$('from').onchange=()=>{
 if(live?.wanted)live.stop();
 cancelFix();if($('from').value!=='pick'){plan();return}
 pause();leaveDetail();picking=true;mapHint();mode(false);
 if(innerWidth<=760)$('visual').scrollIntoView({block:'start'});
};
$('progress').oninput=()=>{if(live?.wanted)return;if(closeView){leaveDetail();mode(oldCam.v)}done=(+$('progress').value/1000)*route.total;pause();info();paint()};
function seasons(n){
 season=n;
 [...$('seasons').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));
 drawBase();
}
[...$('seasons').children].forEach(el=>el.onclick=()=>seasons(+el.dataset.n));
function mode(d){
 const wasWalking=foot?.active;
 if(wasWalking){foot.set(false);opening=done;begin=0}
 leaveDetail();view4=d;angle=d?.24:0;tilt=d?.67:1;zoom=1;pan=[0,0];
 setOn('deep',d);setOn('flat',!d);$('rot').hidden=!d;$('seasons').hidden=!d;originAngle=angle;mapHint();
 if(wasWalking&&(W!==cv.clientWidth||H!==cv.clientHeight))resize();else drawBase();if(tabMode==='field')focusGps();
}
$('flat').onclick=()=>{live?.setFollow(false);mode(false)};$('deep').onclick=()=>{live?.setFollow(false);mode(true)};
function rotate(a){if(!view4)return;live?.setFollow(false);angle+=a;originAngle=angle;drawBase()}
function move(dx,dy){
 live?.setFollow(false);
 if(closeView){closeView=false;mapHint()}
 pan=[Math.max(-W*zoom*.57,Math.min(W*zoom*.57,pan[0]+dx)),Math.max(-H*zoom*.57,Math.min(H*zoom*.57,pan[1]+dy))];drawBase();
}
function adjust(f){
 live?.setFollow(false);
 if(closeView){closeView=false;mapHint()}
 const old=zoom;zoom=Math.min(24,Math.max(.25,zoom*f));
 pan=pan.map(v=>v*zoom/old);drawBase();
}
$('left').onclick=()=>rotate(-Math.PI/9);$('right').onclick=()=>rotate(Math.PI/9);
$('north').onclick=()=>{
 live?.setFollow(false);
 const u=(W/2-middle[0])/scale,v=(H/2-middle[1])/scale/tilt;
 applyFollowPose({point:[582+u*cs+v*sn,381-u*sn+v*cs],angle:0,
  pixelsPerMetre:scale/PX,anchorY:.5});
};
$('plus').onclick=()=>adjust(1.28);$('minus').onclick=()=>adjust(1/1.28);
$('center').onclick=()=>{if(live?.fix)live.recenter();else mode(view4)};
cv.onwheel=e=>{e.preventDefault();adjust(e.deltaY<0?1.12:1/1.12)};
cv.onkeydown=e=>{
 const fn={ArrowLeft:()=>move(24,0),ArrowRight:()=>move(-24,0),ArrowUp:()=>move(0,24),ArrowDown:()=>move(0,-24),q:()=>rotate(-.18),e:()=>rotate(.18),'+':()=>adjust(1.2),'-':()=>adjust(.83),'0':()=>{live?.setFollow(false);mode(view4)}}[e.key];
 if(fn){e.preventDefault();fn()}
};
cv.onpointerdown=e=>{
 if(drag)return;
 drag={x:e.clientX,y:e.clientY,moved:0};cv.setPointerCapture(e.pointerId);
};
cv.onpointermove=e=>{
 if(!drag)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
 drag.moved+=Math.hypot(dx,dy);
 if(drag.moved<4)return;
 if(view4&&zoom<=1.01&&!e.shiftKey){rotate(dx*.006)}else move(dx,dy);
};
cv.onpointerup=e=>{
 if(drag&&drag.moved<7&&tabMode==='book'&&book.picking){
  const rect=cv.getBoundingClientRect(),u=(e.clientX-rect.left-middle[0])/scale,v=(e.clientY-rect.top-middle[1])/scale/tilt;
  drag=null;book.mapPoint(ll([582+u*cs+v*sn,381-u*sn+v*cs]));return;
 }
 if(drag&&drag.moved<4&&tabMode==='trip'){
  const b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
  if(destinationPicking){
   drag=null;const u=(x-middle[0])/scale,v=(y-middle[1])/scale/tilt;
   const found=nearest([582+u*cs+v*sn,381-u*sn+v*cs],trialEdges);
   if(!found.e||found.d>Math.min(35,Math.max(18,14*PX/scale))){words('flag',L('closer'));return}
   destinationPicking=false;live?.finishPicking();
   localStop={id:'path:custom',name:L('selectedDestination'),latin:'',loc:found.pt,pathDestination:true,destinationKey:'custom'};target=-1;plan();return;
  }
  if(picking){
   drag=null;
   const u=(x-middle[0])/scale,v=(y-middle[1])/scale/tilt;
   const pickPoint=[582+u*cs+v*sn,381-u*sn+v*cs];
   const found=nearest(pickPoint,trialEdges);
   if(!found.e||found.d>Math.min(30,Math.max(16,12*PX/scale))){words('flag',L('closer'));return}
   customStart=found.pt;
   if(!$('from').querySelector('[value="selected"]'))$('from').add(new Option(L('selected'),'selected'));
   $('from').value='selected';plan();return;
  }
  const k=hit.slice().reverse().find(h=>x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h);
  if(k?.recordId){
   drag=null;registryFocus=k.recordId;
   if(typeof options.onRegistrySelect==='function')options.onRegistrySelect(k.recordId);else chooseRegistry(k.recordId);
   return;
  }
  if(k&&k.index>=0&&k.index!==target){target=k.index;plan()}
 }
 drag=null;
};
cv.onpointercancel=cv.onlostpointercapture=()=>{drag=null};
function showTab(name){
 if(tabMode===name)return;
 if(name!=='trip')live?.suspend();
 foot?.close();
 cancelFix();
 if(tabMode==='trip')lastView=closeView?oldCam.v:view4;
 picking=false;$('from').value=previousFrom;tabMode=name;pause();const field=name==='field';if(!field)stopGps();
 const trip=name==='trip';
 $('plan').hidden=!trip;$('record').hidden=!field;setOn('trip',trip);setOn('field',field);
 if(book){
  setOn('book',name==='book');
  if(name==='book')book.enter();else book.leave();
 }
 root.querySelector('aside').scrollTop=0;
 mode(trip?lastView:false);mapHint();
 if(name==='book'&&book.points)notebookFocus(book.points);
 if(trip)live?.resume();
 if(trip&&currentStop().record){
  if(currentStop().recorded&&currentStop().recorded!==track)plan();else routeUI();
 }
}
$('trip').onclick=()=>showTab('trip');$('field').onclick=()=>showTab('field');
document.addEventListener('visibilitychange',()=>{if(document.hidden){live?.suspend();cancelFix();pause();if(watchId!==null)stopGps('hidden')}else if(host.clientWidth){live?.resume();drawBase()}});
window.addEventListener('pagehide',()=>{live?.suspend();pause();cancelFix();if(watchId!==null)stopGps()});
window.addEventListener('beforeunload',e=>{if(changed){e.preventDefault();e.returnValue=''}});
window.addEventListener('resize',()=>{if(host.clientWidth)resize()});
let lastView=false;
const book=window.createFieldBook&&window.GardenNotebook?window.createFieldBook(root,{
 lang:()=>lang,visible:()=>tabMode==='book'&&host.clientWidth>0,
 selected:()=>target===-1?localStop?.record?.id:null,
 route:notebookSelect,clear:()=>{target=0;plan()},show:()=>showTab('book'),sync:syncBook,
 hasTrack:()=>track.length>=2&&!recording,inside:p=>trialInside(xy(p)),fix:GardenField.accept,distance:GardenField.distance,
 ensureFlat:()=>{if(view4){mode(false);notebookFocus(book.points)}},focus:notebookFocus,draw:drawBase,
 sample:()=>({id:'',inv:'',demo:true,tree:{p:ll([624,238])},view:{p:ll(pts.gate)},side:'left'})
}):null;
plantGrove();
if(window.createPedestrian&&window.makeTrailScene&&window.walkFlora){
 const state=()=>({lang,playing:live?.wanted?!!live.guidance:playing,live:!!live?.wanted,liveActive:!!live?.active,liveArrived:!!live?.result?.arrived,done,route,season,view4,mapLabel:L('map'),stop:currentStop(),target,trip:tabMode==='trip',available:tabMode==='trip'&&!!route&&!picking&&!destinationPicking,rate:live?.wanted?(live.result?.speed||1.11):route?pace():0});
 const changeSpeed=()=>{opening=done;begin=0};
 foot=window.createPedestrian(root,{
  get:state,world:{PX,trialEdges,buildings,trees,lake,nearest,trialInside,at,reduced},changeSpeed,
  toggle(b){
   live?.setFollow(false);
   if(closeView){leaveDetail();mode(oldCam.v)}
   foot.set(b);changeSpeed();resize();
  }
 });
 voice=window.makeWalkVoice?.(root,state);
 if(!voice)$('soundArea').hidden=$('eyeAudio').hidden=true;
}

if(window.createLiveGardenNav&&window.GardenLiveNavigation){
 live=window.createLiveGardenNav(root,{
  PX,xy,
  get:()=>({lang,route,done,stop:currentStop(),view4}),
  visible:()=>!document.hidden&&!host.hidden&&host.clientWidth>0&&tabMode==='trip',
  quiet:()=>voice?.stop(),syncFoot:()=>foot?.update(),
  cancelFollow:cancelFollowAnimation,
  resumeFollow(){if(view4||foot?.active)mode(false);followPose=null},
  layoutChanged(){requestAnimationFrame(()=>{if(host.clientWidth)resize()})},
  prepare(){
   cancelFollowAnimation();liveCamera?.reset();followPose=null;
   pause();cancelFix();if(watchId!==null)stopGps();
   destinationPicking=false;picking=false;leaveDetail();mode(false);zoom=3;
   voice?.reset();foot?.reset();
  },
  pendingLocation(){
   gpsStart=null;
   if(!$('from').querySelector('[value="gpsHere"]'))$('from').add(new Option(L('originGPS'),'gpsHere'));
   $('from').querySelector('[value="gpsHere"]').textContent=L('originGPS');
   $('from').value=previousFrom='gpsHere';
  },
  buildRoute(fix){
   const n=nearest(fix.point,trialEdges),s=currentStop();
   if(!n.e||n.d>60)return {reason:'outside'};
   let next;
   if(target===-1)next=(s.view||s.loc)?planToPoint(n.pt,s.view||s.loc)?.route:null;
   else next=shortest(n.pt,s.key,trialEdges);
   if(!next)return {reason:'noRoute'};
   return {route:next,anchor:n.pt,gap:n.d};
  },
  applyRoute(plan,fix){
   route=plan.route;done=0;routeIssue='';
   gpsStart={point:fix.point,anchor:plan.anchor,gap:plan.gap,a:fix.accuracy,t:fix.timestamp};
   if(!$('from').querySelector('[value="gpsHere"]'))$('from').add(new Option(L('gpsHere'),'gpsHere'));
   $('from').value=previousFrom='gpsHere';
   routeUI();arrival();voice?.reset();foot?.reset();info();mapHint();
  },
  clearRoute(reason='noRoute'){route=null;done=0;routeIssue=reason;routeUI();mapHint()},
  progress(state,fix){
   if(!route)return;
   done=state.arrived?route.total:Math.min(state.progress,Math.max(0,route.total-.2));
   if(gpsStart){gpsStart.point=fix.point;gpsStart.a=fix.accuracy;gpsStart.t=fix.timestamp}
   info();words('runText',walkLabel());
  },
  draw(follow,immediate=false){
   if(follow&&live?.fix&&!foot?.active){
    followLiveCamera(immediate);
   }else {cancelFollowAnimation();paint()}
  },
  selectDestination:selectPathDestination,
  pickDestination(){
   pause();leaveDetail();picking=false;destinationPicking=true;mode(false);mapHint();
   if(innerWidth<=760)$('visual').scrollIntoView({block:'start'});
  }
 });
 selectPathDestination('before');
}
if(typeof ResizeObserver==='function'){
 new ResizeObserver(()=>{if(host.clientWidth&&(cv.clientWidth!==W||cv.clientHeight!==H))resize()}).observe($('visual'));
}
if(!showSamples&&target>=0)selectPathDestination('before');
plan();mode(false);seasons(season);resize();setLanguage(lang,false);



 book?.refresh();
 $('registry').onclick=openRegistry;
 return Object.freeze({
  refreshRegistry,chooseRegistry,focusRegistry,openNotebook(active){if(book)showTab(active?'book':'trip')},
  selectPlant(index){if(showSamples&&index>=0&&index<stops.length){showTab('trip');target=index;plan()}},
  setLanguage:code=>setLanguage(code,false),
  show(){if(cv.clientWidth!==W||cv.clientHeight!==H)resize();else drawBase();live?.resume();if(live?.wanted&&live.fix&&live.following)live.recenter()},
  suspend(){live?.suspend();pause()},
  hide(preserve=false){live?.suspend();book?.stop();pause();drag=null;cancelFix();if(watchId!==null)stopGps('hidden')}
 });
};

/* Transparent, self-contained botanical symbols for the three demonstration stops. */
window.createGardenWalk.leaf = (function () {
  const oak = `
    <g transform="translate(41 35) rotate(34)">
      <path d="M0 23Q1 35 -4 50" fill="none" stroke="#795d2f" stroke-width="2.4"/>
      <path fill="#418346" d="M0 -34C-10 -35 -6 -23 -10 -23C-13 -23 -14 -29 -20 -26C-27 -21 -15 -13 -18 -10C-21 -8 -27 -16 -30 -8C-32 -1 -20 2 -19 5C-18 9 -24 4 -25 11C-26 18 -14 15 -11 21C-10 24 -16 24 -12 29Q-8 33 0 28Q7 33 11 30C15 27 9 24 11 21C13 17 27 18 24 9C22 4 16 10 17 5C18 1 34 -3 28 -10C24 -15 17 -5 15 -10C13 -14 29 -19 21 -25C16 -29 11 -20 9 -23C7 -25 10 -34 0 -34Z"/>
      <path fill="#1d6341" d="M0 -34C10 -34 7 -25 9 -23C11 -20 16 -29 21 -25C29 -19 13 -14 15 -10C17 -5 24 -15 28 -10C34 -3 18 1 17 5C16 10 22 4 24 9C27 18 13 17 11 21C9 24 15 27 11 30Q7 33 0 28Q-2 -1 0 -34Z"/>
      <path d="M0 29Q-2 2 0 -29M-1 -9Q-12 -15 -19 -22M-1 5Q-12 2 -25 -7M0 18Q-14 15 -20 10M0 -8Q12 -13 19 -21M0 5Q14 2 25 -7M0 19Q12 16 20 11" fill="none" stroke="#c9dd8d" stroke-width="1.35"/>
    </g>
    <g transform="translate(63 63) rotate(22)">
      <path d="M-2 -8Q3 -19 -3 -26" stroke="#725634" stroke-width="2.6" fill="none"/>
      <path fill="#b76228" d="M-11 -4C-12 11 -6 15 0 19C8 16 13 10 11 -5Z"/>
      <path fill="#df9240" d="M-11 -4Q-12 11 0 17Q6 7 4 -4Z"/>
      <path d="M-7 1Q-7 9 -3 12" stroke="#f4ca78" stroke-width="2.7" fill="none"/>
      <path fill="#694532" d="M-14 -4Q-12 -15 0 -15Q13 -14 14 -4Q0 5 -14 -4Z"/>
      <path d="M-9 -9l2 2 2-2M-3 -12l2 2 2-2M4 -9l2 2 2-2M-4 -5l2 2 2-2" stroke="#bb8753" stroke-width="1.7" fill="none"/>
    </g>`;
  const ginkgo = `
    <path d="M36 49Q44 64 28 82M48 59Q40 75 28 82" stroke="#99652a" stroke-width="2.3" fill="none"/>
    <path fill="#d49315" d="M37 56C31 44 10 43 5 35L7 31L4 28L7 25L6 21L13 17L12 14L20 11L22 8L26 8L32 26L31 7L38 5L41 8L47 7L51 11L55 10L57 15L61 17L61 22C45 28 40 42 37 56Z"/>
    <path fill="none" stroke="#ffda54" stroke-width="1.25" d="M37 51Q31 37 10 32M37 51Q31 35 9 24M37 51Q30 31 16 17M37 50Q30 28 24 12M37 52Q35 36 36 11M37 51Q38 24 45 11M37 51Q39 28 54 15"/>
    <path fill="#ffce29" stroke="#dd9b19" stroke-width=".9" d="M45 66Q42 52 21 44L21 40L25 38L24 33L30 32L30 28L37 27L39 23L45 24L49 20L55 22L54 42L61 22L68 25L70 29L75 28L76 33L80 34L79 39L83 41L81 47L83 52L79 55L76 60Q60 54 45 66Z"/>
    <path fill="#f5b015" d="M45 66Q53 54 82 48L83 52L79 55L76 60Q60 54 45 66Z"/>
    <path fill="none" stroke="#be7713" stroke-width="1" opacity=".78" d="M45 65Q44 50 26 41M45 65Q43 46 29 35M45 65Q43 42 35 30M45 65Q44 40 42 27M45 65Q47 39 51 24M45 65Q52 41 64 26M45 65Q53 43 72 32M45 65Q56 46 78 37M45 65Q56 50 79 44M45 65Q59 54 77 53"/>`;
  const pine = `
    <path d="M10 79Q26 66 43 40M26 64L19 44M34 54Q44 49 56 50" fill="none" stroke="#795134" stroke-width="4.8"/>
    <g fill="none">
      <path stroke="#124c39" stroke-width="2.5" d="M23 60Q10 39 14 18M24 61Q25 31 7 27M26 62Q16 43 4 42M34 55Q28 34 36 7M33 57Q36 36 49 17M39 47Q54 24 79 22M38 49Q55 34 82 38M39 48Q57 43 77 48M35 54Q44 24 63 8"/>
      <path stroke="#2f7950" stroke-width="2.25" d="M23 60Q22 35 26 23M24 61Q18 42 6 35M27 59Q34 35 21 12M30 59Q24 26 31 10M36 51Q36 25 46 6M37 52Q48 22 73 13M38 49Q60 30 81 31M39 45Q54 18 57 8M23 63Q17 55 6 53"/>
      <path stroke="#719344" stroke-width="1.75" d="M25 61Q18 29 18 22M34 54Q31 42 40 13M40 46Q53 19 66 12M42 46Q59 32 75 27M41 47Q56 41 67 43M22 60Q14 48 7 47"/>
    </g>
    <g transform="translate(59 63) rotate(-29)">
      <path fill="#62412a" d="M0 -20C-20 -20 -16 11 -6 17Q-1 22 4 19C16 13 19 -20 0 -20Z"/>
      <path fill="#c3834e" d="M-8 -14L-3 -17L2 -14L-3 -9ZM3 -15L8 -14L11 -10L6 -9ZM-13 -8L-8 -11L-4 -7L-9 -3ZM-3 -7L2 -11L7 -7L2 -2ZM-12 0L-7 -4L-2 1L-7 5ZM-1 1L4 -3L9 1L4 6ZM-9 9L-4 5L1 9L-4 14ZM1 10L6 6L9 10L4 14ZM-4 16L0 13L4 16L0 19Z"/>
      <path fill="#e5b370" d="M-8 -14L-3 -17L2 -14L-3 -13ZM-13 -8L-8 -11L-4 -7L-9 -7ZM-12 0L-7 -4L-2 1L-7 -1ZM-9 9L-4 5L1 9L-4 8Z"/>
    </g>`;
  return function gardenLeaf(index) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 88 88" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+([oak,ginkgo,pine][index]||oak)+'</svg>';
  };
}());

window.createGardenWalk.samples=sampleData.map(s=>({point:ll(s.loc).reverse(),label:s.name}));
})();
