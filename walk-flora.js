/* Local, deterministic botanical sprites for the garden walk. */
(function () {
  'use strict';
  const cache = new Map(), brushes = new Map();
  let season;
  const surface = (w,h) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };
  function random(seed) {
    return () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296;
  }
  function ellipse(g,x,y,w,h,color,a=0) {
    g.fillStyle = color;
    g.beginPath(); g.ellipse(x,y,w,h,a,0,Math.PI*2); g.fill();
  }
  function line(g,x,y,u,v,color,width) {
    g.beginPath(); g.moveTo(x,y); g.lineTo(u,v);
    g.strokeStyle = color; g.lineWidth = width; g.stroke();
  }
  function palette(pine,gold) {
    const colors = pine
      ? ['102f30 174537 216043 42844c 79a550 b9cf78','092e30 0e4037 195441 267454 589951 a0be6a','103433 204c3d 326344 55834b 8a9f45 bec461','1f4047 375a60 5f8089 94aebb c9dfe6 ffffff']
      : ['133932 216142 4b9140 84b83c c0d956 effaaf','0c302c 174e36 30713a 579c37 9bc849 e0ec83',
         gold ? '713824 a9541d db891a f8b616 ffdd45 fff8a4' : '542729 843126 b34719 e27116 f6a92c ffdf75',
         '304451 526471 74909f b2c9d3 e6f3fa ffffff'];
    return colors[season].split(' ').map(x => '#'+x);
  }
  // Reuse the small, individually lit sprays across the crown, not whole trees.
  function foliage(pine,gold,tint) {
    const key = (pine?10:gold&&season===2?5:0) + tint;
    if (brushes.has(key)) return brushes.get(key);
    const c = surface(160,132), g=c.getContext('2d'), r=random(3073+key*101), colors=palette(pine,gold);
    const tone = i => colors[Math.min(5,Math.max(0,Math.floor(i)))];
    g.lineCap='round';
    for(let j=0;j<22;j++) {
      const a=j*2.4, d=Math.sqrt(r()), x=80+46*d*Math.cos(a), y=66+36*d*Math.sin(a);
      const v=1.6+tint*0.85+(66-y)*0.022+(80-x)*0.009+r()*0.7;
      ellipse(g,x,y,19,13,tone(v-1),a);
      for(let i=0;i<34;i++){
        const b=r()*6.28, l=Math.sqrt(r()), u=x+Math.cos(b)*l*23, w=y+Math.sin(b)*l*18;
        const color=tone(v+(y-w)*0.082+(x-u)*0.028+r()*1.65-1.2);
        if(pine) line(g,u,w,u+Math.cos(b)*7,w-6-r()*6,color,1.2+r()*2.1);
        else ellipse(g,u,w,2.4+r()*4,1.3+r()*1.6,color,b);
      }
    }
    const raster=surface(160,132);
    raster.getContext('2d').drawImage(c,0,0);
    brushes.set(key,raster); return raster;
  }
  function draw(kind,seed) {
    const birch=kind==='birch', pine=kind==='pine', ginkgo=kind==='ginkgo', shrub=kind==='shrub', flowers=kind==='flowers';
    const h=shrub?238:flowers?150:720, c=surface(480,h), g=c.getContext('2d'), base=h*.98;
    g.imageSmoothingEnabled=false;
    const r=random(7313+seed*129+kind.charCodeAt(0)*41);
    const snow=season===3;
    g.lineCap='round';
    function spray(x,y,w,h,t,angle=0) {
      const b=foliage(pine||shrub,ginkgo||birch,t);
      if(angle) { g.save(); g.translate(x,y); g.rotate(angle); x=0; y=0; }
      g.drawImage(b,x-w/2,y-h/2,w,h); if(angle) g.restore();
    }
    function flowersAt(x,y,s,color) {
      ellipse(g,x+.6*s,y+1*s,s*2,s*2,'#54243f55');
      for(let j=0;j<5;j++){
        const a=j*1.257;
        ellipse(g,x+Math.cos(a)*s,y+Math.sin(a)*s,1.4*s,.94*s,color,a);
      }
      ellipse(g,x,y,.72*s,.72*s,'#ffce49');
    }
    if(flowers) {
      const col=palette(false,false);
      const blossom=[['#fff6fb','#e76088','#f8909b'],['#cfb5ff','#9754c7','#fff9db'],['#ffcc3f','#f06b36','#fae4aa']][season];
      for(let j=0;j<90;j++) {
        const x=40+r()*400,y=base-4-r()*13, u=x+(r()-.5)*27, v=y-(20+r()*106)*(1-j/150);
        line(g,x,y,u,v,snow?'#897669':col[1],1.8);
        for(let i=0;i<8;i++){
          const d=r()*.86, a=i%2?-1:1;
          ellipse(g,x+(u-x)*d+7*a,y+(v-y)*d-5,10+r()*6,2+r()*3,col[Math.floor(r()*4+1)],-.7*a);
        }
        if(!snow) flowersAt(u,v,2+r()*2.7,blossom[Math.floor(r()*3)]);
        else ellipse(g,u,v,4,2,'#fff');
      }
      return c;
    }
    if(shrub) {
      for(let j=0;j<48;j++) {
        const x=70+r()*340, y=base-44-(1-j/48)*(132-75*Math.pow((240-x)/188,2))*r();
        spray(x,y,100+r()*44,81+r()*24,Math.max(0,Math.round(2-(y-50)/90+r()*1.5-.8)));
        if(!season) for(let i=0;i<4;i++) flowersAt(x-24+r()*48,y-r()*33,1.3+r(),i%2?'#f597ad':'#fff3ef');
      }
      return c;
    }
    const trunk=birch?22:pine||ginkgo?27:42;
    const bend=(seed-1)*15;
    function axis(y) {return 240+(base-y)/base*(bend+Math.sin(y/98+seed)*14);}
    function limb(x,y,u,v,w,k) {
      const l=Math.hypot(u-x,v-y)||1, dx=(y-v)/l, dy=(u-x)/l;
      const bark=birch&&w>3?['#eddcc3','#fff8df','#a3a799','#545f5b']:['#886144','#a7835e','#624335','#342b2a'];
      if(w<3) { line(g,x,y,u,v,'#594236',w); return; }
      const grad=g.createLinearGradient(x-dx*w/2,y-dy*w/2,x+dx*w/2,y+dy*w/2);
      [0,.18,.55,1].forEach((a,i)=>grad.addColorStop(a,bark[i]));
      g.fillStyle=grad; g.beginPath();
      g.moveTo(x-dx*w*.5,y-dy*w*.5); g.lineTo(u-dx*k*.5,v-dy*k*.5);
      g.lineTo(u+dx*k*.5,v+dy*k*.5); g.lineTo(x+dx*w*.5,y+dy*w*.5); g.fill();
      if(snow&&Math.abs(x-u)>Math.abs(y-v)*.7) line(g,x,y-w*.4,u,v-k*.4,'#e9f5fc',w*.38);
    }
    let last=base;
    for(let i=1;i<=32;i++){
      const y=base-i*655/32, x=axis(last), u=axis(y);
      const w=trunk*(1-(i-1)*.029), k=trunk*(1-i*.029);
      limb(x,last+1,u,y-1,w*(i===1?1.85:1),k);
      for(let j=0;j<w*.23;j++){
        const f=r()-.5, z=last-r()*18;
        if(birch) line(g,x+f*w,z,x+f*w+4,z-1,'#352e28a0',r()*2.8+.5);
        else line(g,x+f*w,last,u+f*k+r()*3-1.5,z,r()>.5?'#331f2266':'#f4ca844f',r()*1.8+.6);
      }
      last=y;
    }
    if(pine) {
      for(let i=0;i<18;i++){
        const y=base-110-i*29, radius=(166-i*8.5)*(.75+r()*.3);
        for(let j=0;j<3;j++){
          const a=(j===2?1.57:3.14*j)+r()*.46, d=radius*Math.cos(a), tip=y+Math.sin(a)*radius*.21-10-r()*22;
          limb(axis(y),y,axis(y)+d,tip,4+r()*4,1);
          for(let t=.34;t<1.1;t+=.33) {
            const s=(.54+.52*t)*(.55+radius/345);
            spray(axis(y)+d*t,y+(tip-y)*t-18*t,114*s,90*s,Math.round(2*t-.45+r()*.36),-Math.sign(d)*t*.48);
          }
        }
      }
      spray(axis(62),61,40,120,2); return c;
    }
    const tips=[], branch=random(1331+seed*79+kind.length*82);
    function twig(x,y,a,len,w,n) {
      const u=Math.min(463,Math.max(17,x+Math.sin(a)*len)), v=Math.max(22+Math.pow((u-240)/24,2),y-Math.cos(a)*len);
      limb(x,y,u,v,w,w*.66);
      if(n>0) {
        twig(u,v,a-.18-r()*.54,len*.71,w*.66,n-1);
        twig(u,v,a+.18+r()*.54,len*.72,w*.66,n-1);
      } else if(snow) {
        if(r()>.42) line(g,x,y-1,u,v-1,'#f3f8ff',1.1);
      } else tips.push([u,v]);
    }
    for(let i=0;i<24;i++){
      const t=i/23, y=base-186-t*336+branch()*38, x=axis(y), side=(i%2?1:-1);
      const width=birch?118:ginkgo?119:155;
      const reach=width*(.49+.54*branch())*Math.pow(1-t,ginkgo ? .53 : .29)*side;
      const u=axis(y)+reach, v=Math.max(49,y-61-branch()*71-(ginkgo?32:0));
      const mx=x+reach*(.15+branch()*.6), my=y-(y-v)*(.3+branch()*.37);
      const w=(1-t*.87)*trunk*.45;
      limb(x,y,mx,my,w,w*.65); limb(mx,my,u,v,w*.68,3);
      twig(u,v,side*(birch?1.14:ginkgo ? .24 : .63),19+branch()*15,2.8,snow?3:1);
      twig(mx,my,side*.26,33+branch()*22,3.8,snow?3:1);
    }
    if(snow) return c;
    tips.push([axis(65),65]);
    const leaf=random(3891+seed);
    tips.sort((a,b)=>b[1]-a[1]);
    for(const [x,y] of tips){
      const u=Math.min(419,Math.max(61,x)), v=Math.max(62+Math.pow((u-240)/17,2),y);
      const width=(birch?81:ginkgo?103:122)*(.79+leaf()*.45);
      const tint=Math.max(0,Math.min(2,Math.floor(2.05-v/420+(240-u)/460+leaf()*1.8-.65)));
      spray(u,v,width,birch?104:ginkgo?99:width*.85,tint,0);
    }
    return c;
  }
  function clear(){ cache.clear(); brushes.clear(); }
  function flora(kind,seed=0,s=1) {
    if(s!==season) {clear(); season=s;}
    const key=kind+seed;
    if(!cache.has(key)) cache.set(key,draw(kind,seed));
    return cache.get(key);
  }
  flora.clear=clear;
  window.walkFlora=flora;
})();
