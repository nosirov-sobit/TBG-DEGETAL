'use strict';
/* Procedural, eye-level route preview. Coordinates belong to the existing
   trial network. Decorative scenery is never written to the registry. */
window.makeTrailScene=function({PX,trialEdges,buildings,trees,lake,nearest,trialInside,at,reduced}){
 const clamp=(x,low=0,high=1)=>Math.max(low,Math.min(x,high));
 const mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t), TAU=2*Math.PI;
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*PX;
 let seed=319581;
 function rnd(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 const grounds=[],forest=[],beds=[],benches=[],tiny=[],stone=[];
 const point=(s,t,d,z=0)=>[s.a[0]+(s.tx*t-s.ty*d)/PX,s.a[1]+(s.ty*t+s.tx*d)/PX,z];
 function edge(a,b){
  const length=dist(a,b);
  return {a,b,length,tx:(b[0]-a[0])*PX/length,ty:(b[1]-a[1])*PX/length};
 }
 const strip=(s,t,u,l,r)=>[point(s,t,l),point(s,u,l),point(s,u,r),point(s,t,r)];
 const species=['oak','birch','pine','ginkgo','oak'];
 function plant(p,h,kind,ix){forest.push({p,h,kind,ix:ix%3})}
 for(const t of trees)plant(t.p,t.h,t.tall?'pine':species[t.ix%5],t.ix);
 // Each avenue is sampled independently of the camera. The same bend
 // always has the same trees on the way back, even when scrubbing.
 for(const e of trialEdges){
  for(let i=1;i<e.line.length;i++){
   const s=edge(e.line[i-1],e.line[i]);
   if(!s.length)continue;
   s.mid=point(s,s.length*.5,0);grounds.push(s);
   for(const k of [-1,1]){
    for(let d=4+rnd()*4;d<s.length;d+=9+rnd()*5){
     const p=point(s,d,k*(4.45+rnd()*2.6));
     if(!trialInside(p.slice(0,2))||nearest(p,trialEdges).d<3.8)continue;
     plant(p,10+rnd()*7,species[Math.floor(rnd()*5)],Math.floor(rnd()*3));
    }
    for(let d=1.6;d<s.length;d+=2+rnd()*1.9){
     const p=point(s,d,k*(3.63+rnd()));
     if(!trialInside(p.slice(0,2))||nearest(p,trialEdges).d<3.2)continue;
     const f=rnd();
     if(f<.04&&s.length>8&&d<s.length-2)benches.push({s,d,k,p});
     else if(f<.67)beds.push({p,kind:f<.37?'shrub':'flowers',h:f<.37?1.1+rnd()*.65:.45+rnd()*.35,ix:Math.floor(rnd()*2)});
    }
   }
  }
 }
 // Precompute pavement and verge texture patches, local to a short length of path.
 for(let i=0;i<100;i++)tiny.push([rnd(),rnd(),rnd(),rnd()]);
 for(let i=0;i<80;i++)stone.push([rnd(),rnd(),rnd()]);
 let lastSeason=-1,walls=[],lineSource,spans=[],shadow,paths=grounds;
 // Only test overlapping path margins where a verge may meet a junction.
 const overlaps=(a,b)=>a!==b&&dist(a.mid,b.mid)<(a.length+b.length)/2+8;
 function nearPath(p,list,r){
  const limit=r*r;
  for(const s of list){
   const x=(p[0]-s.a[0])*PX,y=(p[1]-s.a[1])*PX;
   const at=clamp(s.tx*x+s.ty*y,0,s.length);
   const u=x-at*s.tx,v=y-at*s.ty;
   if(u*u+v*v<limit)return true;
  }
  return false;
 }
 for(const a of grounds)a.adj=grounds.filter(b=>overlaps(a,b));
 function softShadow(){
  const el=document.createElement('canvas');el.width=192;el.height=96;
  const c=el.getContext('2d');c.scale(2,1);
  const g=c.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#132b25aa');g.addColorStop(.47,'#0f29216e');g.addColorStop(.88,'#17332635');g.addColorStop(1,'#162f2500');
  c.fillStyle=g;c.fillRect(0,0,96,96);return el;
 }
 const kindOf=s=>{
  const n=(s.latin+' '+s.name).toLowerCase();
  if(s.key==='pine'||/\bpinus|qarag|сосн/.test(n))return 'pine';
  if(s.key==='maple'||/ginkgo|gingko|гинкго/.test(n))return 'ginkgo';
  if(/betula|qayin|бер[её]з/.test(n))return 'birch';
  return s.kind==='Buta'?'shrub':'oak';
 };
 return function draw({c,W,H,dpr,season,route,done,stop,playing}){
  if(!W||!H||!route)return;
  if(lastSeason!==season){
   lastSeason=season;
   walls=window.trailArchitecture?.(buildings,season,PX)||[];
   if(!shadow)shadow=softShadow();
  }
  if(route!==lineSource){
   lineSource=route;spans=[];
   for(let i=1;i<route.line.length;i++){
    const s=edge(route.line[i-1],route.line[i]);
    if(s.length>.0001)spans.push({...s,mid:point(s,s.length*.5,0),d:route.ds[i-1]});
   }
  }
  const winter=season===3,fall=season===2;
  const eye=at(route,done),end=route.line[route.line.length-1],ahead=at(route,done+5),behind=at(route,done-3);
  let yaw=Math.atan2(ahead[1]-behind[1],ahead[0]-behind[0]);
  const remain=route.total-done;
  if(remain<6&&dist(stop.loc,end)>1){
   const look=Math.atan2(stop.loc[1]-eye[1],stop.loc[0]-eye[0]),a=look-yaw;
   yaw+=Math.atan2(Math.sin(a),Math.cos(a))*smooth(clamp(1-remain/6));
  }
  const dx=Math.cos(yaw),dy=Math.sin(yaw),stride=done*TAU/1.54;
  const focusEase=dist(stop.loc,end)>3?smooth(clamp(1-remain/7)):0;
  const lens=Math.max(.58*H,Math.min(.73*W,1.34*H));
  const focal=mix(lens,Math.max(lens*.69,Math.min(lens,H*dist(stop.loc,end)*.044)),focusEase);
  const cx=W*.5,cy=H*(.438+.13*focusEase);
  const sway=reduced?0:Math.sin(stride)*.027;
  const height=1.63+(reduced?0:.018*Math.cos(stride*2));
  const near=.45,far=174;
  const camera=p=>{
   const x=(p[0]-eye[0])*PX,y=(p[1]-eye[1])*PX;
   return [y*dx-x*dy-sway,x*dx+y*dy,height-(p[2]||0)];
  };
  const screen=q=>[cx+q[0]*focal/q[1],cy+q[2]*focal/q[1]];
  function polygon(pts,color){
   const a=pts.map(camera);let prev=a[a.length-1],n=0;
   c.beginPath();
   function add(q){
    const p=screen(q);if(n++)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]);
   }
   for(const q of a){
    if((q[1]>=near)!==(prev[1]>=near)){
     const f=(near-prev[1])/(q[1]-prev[1]);
     add([mix(prev[0],q[0],f),near,mix(prev[2],q[2],f)]);
    }
    if(q[1]>=near)add(q);
    prev=q;
   }
   if(n<3)return false;
   c.closePath();c.fillStyle=color;c.fill();return true;
  }
  function oval(x,y,w,h,color){
   c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fillStyle=color;c.fill();
  }
  function disk(p,r,col){
   const q=camera(p);if(q[1]<near)return;
   const [x,y]=screen(q),a=focal/q[1];oval(x,y,r*a,r*a*Math.min(.8,height/q[1]),col);
  }
  function wash(y0,y1,stops){
   const g=c.createLinearGradient(0,y0,0,y1);for(const [t,col] of stops)g.addColorStop(t,col);return g;
  }
  c.setTransform(dpr,0,0,dpr,0,0);
  c.save();c.fillStyle=wash(0,cy,[[0,winter?'#88b7d7':'#64b9e3'],[.67,'#cceafa'],[1,'#fcf8e4']]);c.fillRect(0,0,W,cy+1);
  for(let i=0;i<72;i++){
   const u=(i*.61803-yaw/TAU*3+4)%1;
   oval(u*W,cy*(.13+.68*((i*1.3247)%1)),W*(.047+.025*(i%4)),cy*(.03+.021*(i%4)),'#ffffff09');
  }
  const skyX=cx+Math.sin(2.02-yaw)*focal,skyY=H*.125;
  const glow=c.createRadialGradient(skyX,skyY,0,skyX,skyY,.41*H);
  glow.addColorStop(0,'#ffffeef5');glow.addColorStop(.14,'#fffbd9a9');glow.addColorStop(1,'#fffad800');c.fillStyle=glow;c.fillRect(0,0,W,cy);
  // Distant tree line and atmospheric perspective.
  for(let i=0;i<135;i++){
   const u=(i*.61803-yaw/TAU*3+4)%1;
   const h=H*(.024+.042*((i*.3828)%1));
   oval(u*W,cy,h*.7,h,winter?'#a0b6c3':fall?'#ba965d':'#87a375');
  }
  c.fillStyle=wash(cy,H,[[0,winter?'#e4eff3':fall?'#daae66':'#c0d191'],[.22,winter?'#effaff':fall?'#bea159':'#8db84c'],[1,winter?'#d3e5ef':fall?'#b77932':'#659733']]);
  c.fillRect(0,cy,W,H-cy+1);
  if(dist(eye,[596,352])<190&&polygon(lake,winter?'#9bc7d5':'#359eaa')){
   c.save();c.clip();
   for(const [u,v,w] of tiny){
    const q=camera([575+u*46,341+v*25]);if(q[1]<near)continue;
    const [x,y]=screen(q);oval(x,y,w*focal/q[1],.72,'#dcffff80');
   }c.restore();
  }
  const visibleRoads=[];
  // Real route topology, with a decorative stone surface.
  for(const s of paths){
   const q=camera(s.mid),r=s.length*.5+4;
   if(q[1]+r<near||q[1]-r>120||Math.abs(q[0])>r+(q[1]+r)*cx/focal)continue;
   visibleRoads.push(s);
  }
  for(const [w,col] of [[2.65,winter?'#acbdcb':'#928a6b'],[2.54,winter?'#edf2f2':'#ece3cc'],[2.26,winter?'#cfdde0':'#d5c4a2']]){
   for(const s of visibleRoads){
    polygon(strip(s,-.05,s.length+.05,-w,w),col);disk(s.a,w,col);disk(s.b,w,col);
   }
  }
  for(const s of visibleRoads){
   const z=PX*((eye[0]-s.a[0])*s.tx+(eye[1]-s.a[1])*s.ty);
   const first=Math.max(0,Math.floor((z-25)/1.12)),last=Math.min(Math.floor(s.length/1.12),Math.ceil((z+25)/1.12));
   for(let i=first;i<=last;i++){
    const l=i*1.12,u=Math.min(s.length,l+1.12);
    if(u-l<.01)continue;
    const q=camera(point(s,l,0));
    if(q[1]<-1||Math.abs(q[0])>4+(q[1]+2)*cx/focal)continue;
    polygon(strip(s,l,u,-2.26,2.26),i%3?'#ffffff0f':'#66523109');
    polygon(strip(s,l,l+.014,-2.25,2.25),'#43302028');
    for(let j=-2;j<=1;j++){
     const v=j*1.13+(i%2?.55:0);
     polygon(strip(s,l,u,v,v+.014),'#74664327');
    }
    if(q[1]>14)continue;
    for(let j=0;j<20;j++){
     const [a,b,v]=stone[(j+19*i)%80],d=l+(u-l)*a;
     disk(point(s,d,4.45*b-2.23),.012+v*.016,j%2?'#43302025':'#ffffff66');
    }
    for(let j=0;j<43;j++){
     const [a,b,v,t]=tiny[(j+31*i)%100],d=l+(u-l)*a,side=(2.67+b*3.9)*(j%2?-1:1);
     const col=winter?(j%2?'#7aa2be25':'#ffffffba'):fall?(j%2?'#ad380bb0':'#ffce4890'):(j%2?'#385b1c45':'#c9e96f74');
     const spot=point(s,d,side);
     if(nearPath(spot,stop.recorded?visibleRoads:s.adj,2.72))continue;
     disk(spot,.023+v*.092,col);
     if(!winter&&q[1]<9)polygon([point(s,d,side),point(s,d+.05,side),point(s,d+.12,side+.06,.06+.07*t)],col);
    }
   }
  }
  const stack=[];
  const enqueue=(o,type,r=0)=>{
   const q=camera(o.p);
   if(q[1]<near-r||q[1]>far||Math.abs(q[0])>(q[1]+r)*cx/focal+r+(o.h||0)*.65)return;
   if(type==='plant'&&dist(o.p,stop.loc)<3.4)return;
   if(stop.recorded&&(type==='plant'||type==='bench')&&nearPath(o.p,visibleRoads,3.5))return;
   stack.push({o,q,type});
  };
  for(const t of forest)enqueue(t,'plant');
  for(const t of beds)if(dist(eye,t.p)<46)enqueue(t,'plant');
  for(const b of benches)if(dist(eye,b.p)<66)enqueue(b,'bench',1.5);
  for(const w of walls)if(w.visible(eye))enqueue(w,'wall',5);
  const isPlant=!stop.kind||/daraxt|buta|o.simlik/i.test(stop.kind);
  if(isPlant)enqueue({p:stop.loc,kind:kindOf(stop),ix:0,h:stop.kind==='Buta'?1.9:10.5},'target');
  stack.sort((a,b)=>b.q[1]-a.q[1]);
  for(const {o,q} of stack){
   if(!o.kind||q[1]<1||q[1]>68)continue;
   const [x,y]=screen(q),factor=focal/q[1],w=factor*o.h;
   c.globalAlpha=winter?.33:.47;c.drawImage(shadow,x-w*.46,y-w*.56/q[1],w*.98,w*1.18/q[1]);
   if(o.h>5){
    c.globalAlpha=winter?.12:.17;
    for(let j=0;j<6;j++){
     const v=.3+j*.05;
     c.drawImage(shadow,x+w*(v*.74-.5),y-w*v/q[1],w*.38,w*.67/q[1]);
    }
    c.globalAlpha=.5;c.drawImage(shadow,x-w*.075,y-w*.19/q[1],w*.15,w*.38/q[1]);
   }
  }
  c.globalAlpha=1;
  // The blue trail follows only the chosen route. Never draw across to the tree.
  for(const s of spans){
   if(s.d+s.length<done-.1||s.d>done+103)continue;
   const u=Math.max(0,done-s.d);
   polygon(strip(s,u,s.length,-.33,.33),'#f5ffffae');
   polygon(strip(s,u,s.length,-.295,.295),'#007ac8c9');
   for(let j=Math.ceil((s.d+u+.4)/3.9)*3.9-s.d;j<s.length-.42;j+=3.9){
    polygon([[.36,0],[0,.223],[-.12,.223],[.1,0],[-.12,-.223],[0,-.223]].map(v=>point(s,j+v[0],v[1])),'#f3ffff');
   }
  }
  if(remain<60)disk(end,.54,'#effffe');
  if(remain<60)disk(end,.39,'#1789c5');
  const fog=wash(cy-.22*H,cy+.055*H,[[0,'#eaf8ff00'],[.9,'#f7f4df6e'],[1,'#fffbec00']]);
  function bench(o){
   const {s,d,k}=o;
   function piece(x,a,b,z,t,col){
    const p=(u,v)=>point(s,d+u,k*(3.32+v),z),q=(u,v)=>point(s,d+u,k*(3.32+v),z+t);
    polygon([p(-x,a),p(x,a),q(x,a),q(-x,a)],col);
    polygon([q(-x,a),q(x,a),q(x,b),q(-x,b)],'#d49a56');
   }
   for(const sign of [-1,1]){
    const i=d+sign*.73;
    polygon([point(s,i,k*3.15),point(s,i+.085,k*3.15),point(s,i+.085,k*3.48,.97),point(s,i,k*3.48,.97)],'#1e3e35');
   }
   for(let j=0;j<3;j++)piece(.98,-.32+j*.16,-.17+j*.16,.48,.06,'#825033');
   for(let j=0;j<3;j++)piece(.98,.15,.20,.57+j*.15,.12,'#965827');
  }
  let haze=false;
  for(const {o,q,type} of stack){
   if(!haze&&q[1]<44){c.fillStyle=fog;c.fillRect(0,0,W,H);haze=true}
   c.globalAlpha=clamp(1-(q[1]-60)/140,.2,1);
   if(type==='wall'){o.render(eye,polygon);continue}
   if(type==='bench'){bench(o);continue}
   const [x,y]=screen(q),h=o.h*focal/q[1];
   const tree=window.walkFlora(o.kind,o.ix,season),w=h*tree.width/tree.height;
   if(x+w/2<0||x-w/2>W||y-h*.98>H)continue;
   c.drawImage(tree,x-w/2,y-h*.98,w,h);
  }
  c.globalAlpha=1;
  // A locator, separate from the end of the path, marks the actual record location.
  const focus=camera(stop.loc);
  if(focus[1]>1&&focus[1]<58){
   const [x,y]=screen(focus),h=clamp(focal/focus[1]*1.8,58,H*.4);
   const v=clamp(y-h,H*.26,H*.69);
   c.lineWidth=2;c.strokeStyle='#fffc';c.beginPath();c.moveTo(x,v);c.lineTo(x,y);c.stroke();
   oval(x,v,15,15,'#fffe');oval(x,v,12,12,'#0c523f');
   c.beginPath();c.moveTo(x-5,v-1);c.lineTo(x,v+4);c.lineTo(x+5,v-1);c.stroke();
   oval(x,y,5,5,'#fff');oval(x,y,3,3,'#115342');
  }
  c.restore();
 };
};
