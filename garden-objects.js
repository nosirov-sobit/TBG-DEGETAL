/* Decorative details for the oblique view. All geometry stays separate from routing. */
(() => {
  'use strict';
  const mix = (a,b,t) => [a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])];
  const length = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const tau = 2*Math.PI;

  function buildings({c,poly,project,buildings:plots,scale:s,season}) {
    c.save();
    c.lineJoin='round';
    const snow=season===3;
    const huts=plots.map((shape,i)=>{
      // Put the two short gables at edges 0 and 2 even on irregular plots.
      const p=length(shape[0],shape[1])>length(shape[1],shape[2])?
        shape.slice(1).concat([shape[0]]) : shape;
      const base=p.map(v=>project(v));
      return {p,base,height:[6.5,8,5,6][i]||6,depth:base.reduce((s,q)=>s+q[1],0)};
    }).sort((a,b)=>a.depth-b.depth);
    for(const {base,height} of huts){
      // A cast shadow plus a darker contact line, with the sun at upper left.
      const dx=s*height*.65,dy=s*height*.46;
      // Shift only the sun-facing silhouette’s opposite chain. Connect the
      // endpoints back to the footprint so the shadow stays attached as we turn.
      const cast=[];
      base.forEach(([x,y],i)=>{
        const [a,b]=base[(i+1)%4];
        if((a-x)*dy<(b-y)*dx)cast.push([x+dx,y+dy],[a+dx,b+dy]);
        else cast.push([x,y],[a,b]);
      });
      poly(cast,'#273d4240','#2d424210',s*1.5);
      poly(cast,null,'#273d4212',s*.68);
      poly(base,'#37413766','#233f3940',s*.85);
    }
    for(const {p,base,height:h} of huts){
      const eave=p.map(v=>project(v,h));
      for(let i=0;i<4;i++){
        const j=(i+1)%4, a=base[i], b=base[j];
        if(b[0]>=a[0])continue;
        const face=[a,b,eave[j],eave[i]];
        const lit=a[1]<b[1], cream=lit?'#ffefcf':'#dcc19d';
        poly(face,lit?'#ebd4ad':'#b69877');
        const point=(u,v)=>mix(mix(a,b,u),mix(eave[i],eave[j],u),v);
        const panel=(u,U,v,V,color)=>poly([point(u,v),point(U,v),point(U,V),point(u,V)],color);
        panel(0,1,0,.11,'#826d59');
        panel(0,1,.82,1,'#5d40295e');
        panel(0,1,.92,1,'#714a3d');
        if(a[0]-b[0]<5)continue;
        panel(0,.04,.11,.82,cream);
        panel(.96,1,.11,.82,cream);
        const n=length(p[i],p[j])>21?5:3;
        for(let k=0;k<n;k++){
          const u=(k+.5)/n, door=i%2&&k===(n-1)/2, w=(door ? .27 : .21)/n;
          panel(u-w-.014,u+w+.014,door ? .1 : .23,.765,cream);
          panel(u-w,u+w,door ? .1 : .30,.707,door?'#654638':'#385860');
          if(s>1.8){
            panel(u-w,u+w,.56,.654,door?'#af9165':'#87b4b7');
            if(!door)panel(u-.006,u+.006,.30,.708,cream);
          }
        }
      }
      const width=(length(p[0],p[1])+length(p[2],p[3]))/2;
      const near=mix(p[0],p[1],.5),far=mix(p[2],p[3],.5);
      const hip=Math.min(.43,.41*width/length(near,far)),rise=width*.235;
      const r=project(mix(near,far,hip),h+rise),t=project(mix(far,near,hip),h+rise);
      const ridges=[[r,r],[r,t],[t,t],[t,r]];
      const colors=snow?['#a2b8c8','#bdd2df','#e2eef3','#f7fcff']:
        ['#934a35','#b85d3d','#ce7650','#e4915b'];
      const order=[0,1,2,3].sort((i,j)=>
        eave[i][1]+eave[(i+1)%4][1]-eave[j][1]-eave[(j+1)%4][1]);
      for(const i of order){
        const a=eave[i],b=eave[(i+1)%4],[u,v]=ridges[i];
        const light=((b[0]-a[0])-(b[1]-a[1]))/length(a,b);
        const color=colors[light<-.65?0:light<0?1:light<.7?2:3];
        poly([a,b,v,u],color,color,.42);
        if(s>1.9&&!snow){
          const rows=Math.ceil(width*.47);
          for(let k=1;k<rows;k++)
            poly([mix(a,u,k/rows),mix(b,v,k/rows)],null,'#663d302f',.13*s,false);
        }
        poly([a,u],null,snow?'#f6fdff':'#f4ab77',.29*s,false);
      }
      poly([r,t],null,snow?'#ffffff':'#f6b47c',.58*s,false);
    }
    c.restore();
  }

  // Three evenly spaced swimmers on an ellipse inside the mapped pond.
  function swan(c,project,s,phase){
    const path=a=>project([594+8.8*Math.cos(a)-1.5*Math.sin(a),352.9+3*Math.cos(a)+4.2*Math.sin(a)]);
    const [x,y]=path(phase), [x1,y1]=path(phase+.02);
    const bearing=Math.atan2(y1-y,x1-x);
    const side=Math.cos(bearing)<0?-1:1;
    c.save();
    c.translate(x,y); c.scale(s,s);
    c.lineCap='round';
    c.save(); c.rotate(bearing);
    for(const dir of [-1,1]){
      c.beginPath();c.moveTo(-.3,.55*dir);
      c.quadraticCurveTo(-1.3,.67*dir,-3.8,1.72*dir);
      c.strokeStyle='#daffff95';c.lineWidth=.135;c.stroke();
    }
    function ellipse(x,y,w,h,fill){
      c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=fill;c.fill();
    }
    ellipse(-.1,.15,1.56,.79,'#12414f73');
    ellipse(0,0,1.34,.64,'#eef8ff');
    c.beginPath();c.moveTo(-1.8,-.16);c.quadraticCurveTo(.1,-1.1,.66,-.08);
    c.quadraticCurveTo(-.28,.61,-1.8,-.16);c.fillStyle='#fffef4';c.fill();
    c.restore();
    c.translate(Math.cos(bearing)*.86,Math.sin(bearing)*.86);
    c.scale(side,1);
    c.beginPath();c.moveTo(-.05,.02);
    c.bezierCurveTo(.78,-.4,-.53,-1.56,.51,-1.58);
    c.lineWidth=.36;c.strokeStyle='#fffdf4';c.stroke();
    ellipse(.56,-1.57,.31,.246,'#fffdf4');
    c.beginPath();c.moveTo(.8,-1.64);c.lineTo(1.23,-1.37);c.lineTo(.78,-1.4);
    c.fillStyle='#fa9228';c.fill();
    ellipse(.66,-1.64,.069,.069,'#15444e');
    c.restore();
  }

  function water({c,poly,project,lake,scale:s,season,time=0}){
    const shore=lake.map(p=>project(p));
    const xs=shore.map(p=>p[0]),ys=shore.map(p=>p[1]);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const w=right-left,h=bottom-top;
    if(right< -s||bottom< -s||left>c.canvas.width+s||top>c.canvas.height+s||w<=0||h<=0)return;
    c.save();
    const ice=season===3;
    const grad=c.createLinearGradient(left,top,left+w*.24,bottom);
    const tones=ice?['#527e97','#81b6cc','#a1dae3','#d4f5ff']:
      ['#185e63','#168688','#39b4af','#83d9c5'];
    tones.forEach((color,i)=>grad.addColorStop([0,.38,.72,1][i],color));
    c.lineJoin='round';c.lineCap='round';
    poly(shore,grad,ice?'#fbffff':'#ddf3d1',s*1.12);
    c.clip();
    poly(shore,null,'#1c555b40',s*2.5);
    poly(shore,null,'#e5fff5bd',s*.7);
    const sec=time*.001;
    const count=s<1?13:s<2?25:55;
    for(let k=0;k<count;k++){
      const x=left+w*((k*.618034+.18)%1)+s*.64*Math.sin(sec*.62+k);
      const y=top+h*((k*.4721+.07)%1);
      const f=.5+.5*Math.sin(k*5.2+sec*1.18);
      const span=s*(.75+f*1.76);
      c.globalAlpha=.12+f*.42;
      c.beginPath();c.moveTo(x-span,y);
      c.quadraticCurveTo(x,y+s*.29,x+span,y);
      c.strokeStyle=k%4?'#d8ffff':'#15646d';c.lineWidth=Math.max(.48,.18*s);c.stroke();
    }
    c.globalAlpha=1;
    if(s>1.45){
      c.globalAlpha=Math.min(1,(s-1.45)*2);
      for(let i=0;i<3;i++)swan(c,project,s,sec*.133+i*tau/3);
    }
    c.restore();
  }

  window.gardenObjects={buildings,water};
})();
