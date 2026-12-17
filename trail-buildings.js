/* Illustrative eye-level elevations on the four mapped garden footprints.
   Map coordinates run east/south, elevation and architectural dimensions use metres. */
(() => {
  'use strict';
  const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

  window.trailArchitecture=function(buildings,season,PX){
    const output=[], snowy=season===3;
    buildings.forEach((shape,index)=>{
      // Short ends of the hip roof are sides 0 and 2.
      const p=distance(shape[0],shape[1])>distance(shape[1],shape[2])?
        shape.slice(1).concat([shape[0]]) : shape;
      const width=(distance(p[0],p[1])+distance(p[2],p[3]))*PX*.5;
      const near=lerp(p[0],p[1],.5), far=lerp(p[3],p[2],.5);
      const hip=Math.min(.435,.42*width/(distance(near,far)*PX));
      const r=lerp(near,far,hip),t=lerp(far,near,hip);
      const ridge=[[r,r],[r,t],[t,t],[t,r]];
      const floors=index===1?2:1, floor=4.25, eaves=floor*floors+.52;
      const rise=width*.20;
      for(let i=0;i<4;i++){
        const a=p[i], b=p[(i+1)%4], span=distance(a,b)*PX;
        const dx=(b[0]-a[0])/span,dy=(b[1]-a[1])/span;
        const lit=dx-dy>0;
        const wall=lit?['#f5deb3','#f0d6a9','#e6b688','#f0dfc3'][index]||'#f2ddbd':
          ['#cfb690','#cdb391','#bf906f','#cfc2ae'][index]||'#ccb79b';
        const trim=lit?'#fff6dc':'#ebdcc3', shadow=lit?'#bc9c78':'#a78e79';
        const roof=snowy?(lit?'#f6fbff':'#c3d6df'):(lit?'#c96943':'#924732');
        const [u,v]=ridge[i];
        const offset=q=>((q[0]-a[0])*dy-(q[1]-a[1])*dx)*PX*PX;
        const visible=q=>offset(q)>0;
        // Use a common detail threshold for all windows on a given wall.
        function wallDistance(q){
          const x=(q[0]-a[0])*PX,y=(q[1]-a[1])*PX;
          const along=Math.min(span,Math.max(0,(x*dx+y*dy)*PX));
          return Math.hypot(x-along*dx*PX,y-along*dy*PX);
        }
        // An odd number of bays keeps the entry centered. Sort each bay with
        // nearby trees so a long facade viewed at a shallow angle stays legible.
        const bays=Math.max(3,2*Math.round((span/5.45-1)/2)+1), w=span/bays;
        for(let k=0;k<bays;k++){
          const center=(k+.5)*w, origin=lerp(a,b,center/span);
          const L=-w/2,R=w/2, faces=[];
          const pos=(x,z)=>[origin[0]+x*dx,origin[1]+x*dy,z];
          const add=(points,color,limit=Infinity)=>faces.push({points,color,limit});
          const rect=(x,X,z,Z,color,limit)=>add([pos(x,z),pos(X,z),pos(X,Z),pos(x,Z)],color,limit);
          const arch=(x,z,Z,curve,color,limit)=>{
            const archway=[pos(-x,z),pos(x,z)];
            for(let n=0;n<=8;n++){
              const phi=Math.PI*n/8;
              archway.push(pos(x*Math.cos(phi),Z+curve*Math.sin(phi)));
            }
            add(archway,color,limit);
          };
          // Build the hip before the facade. Its slope hides behind the eave
          // when approached from close range.
          const apex1=[...lerp(u,v,k/bays),eaves+rise];
          const apex2=[...lerp(u,v,(k+1)/bays),eaves+rise];
          const base1=pos(L,eaves),base2=pos(R,eaves);
          add([base1,base2,apex2,apex1],roof);
          if(!snowy){
            for(let n=1;n<=5;n++){
              const j=n/6;
              add([lerp(base1,apex1,j),lerp(base2,apex2,j),lerp(base2,apex2,j+.023),
                lerp(base1,apex1,j+.023)],lit?'#b45638':'#7e4030',72);
            }
          }
          const roofFaces=faces.length;
          const slopeRun=-offset(lerp(apex1,apex2,.5));
          rect(L,R,0,eaves,wall);
          rect(L,R,0,.38,'#897864');
          rect(L,R,.38,.47,trim,94);
          rect(L,R,eaves-.59,eaves-.21,shadow);
          rect(L,R,eaves-.33,eaves-.16,trim);
          rect(L,R,eaves-.16,eaves,'#583a2b');
          if(snowy)rect(L,R,eaves-.05,eaves+.06,'#ffffff');
          if(floors===2){
            rect(L,R,floor-.10,floor+.13,trim);
            rect(L,R,floor-.19,floor-.10,shadow,95);
          }
          // Recessed arch and light limestone surround. All in-plane detail
          // remains inside the wall segment, independent of viewing direction.
          for(let level=0;level<floors;level++){
            const z=level*floor;
            const door=level===0&&k===(bays-1)/2&&(i%2===1||i===2);
            const x=door?1.27:Math.min(1.16,w*.24), low=z+(door ? .04 : .91), top=z+2.96;
            const frame=door?'#3f4e3e':'#355453';
            arch(x+.20,low-.055,top,.79,trim,170);
            arch(x+.055,low,top,.64,'#876e58',83);
            arch(x,low+.025,top,.56,frame);
            arch(x-.12,low+.13,top,.42,lit?'#78a8ac':'#60818d',136);
            rect(-x+.12,x-.12,low+.13,top-.11,lit?'#547e79':'#39585f',99);
            rect(-x+.12,x-.12,low+.13,low+.59,lit?'#39574e':'#2b4545',73);
            rect(-x,x,top-.12,top+.035,frame,125);
            rect(-.047,.047,low,top+.48,frame,118);
            if(!door){
              rect(-x,x,z+1.87,z+1.95,frame,81);
              rect(-x-.29,x+.29,low-.22,low-.1,shadow,111);
              rect(-x-.30,x+.30,low-.10,low+.015,trim,142);
              add([pos(-x+.19,top-.17),pos(-x+.46,top-.17),
                pos(-.13,z+2.21),pos(-.13,z+2.02)],lit?'#749795':'#4e6c70',55);
            }else{
              // Garden-green doors, inset panels, central brass pulls and
              // paired entry pilasters with a small carved pediment.
              rect(-x,x,0,1.06,'#20483d');
              for(const d of [-1,1]){
                const side=d*.62;
                rect(side-.43,side+.43,.18,.86,'#406655',84);
                rect(side-.35,side+.35,.24,.78,'#284f42',63);
                rect(side-.035,side+.035,1.05,top,'#2e5044',73);
                rect(d*.14-.032,d*.14+.032,1.02,1.43,'#ffcd70',62);
                const column=d*1.61;
                rect(column-.16,column+.16,.05,3.37,trim,122);
                rect(column+.10,column+.18,.05,3.37,shadow,74);
                rect(column-.22,column+.22,.04,.34,trim,84);
              }
              add([pos(-1.94,3.43),pos(1.94,3.43),pos(0,4.02)],trim,158);
              add([pos(-1.48,3.54),pos(1.48,3.54),pos(0,3.89)],shadow,85);
              rect(-1.88,1.88,3.29,3.43,trim,125);
              rect(-1.88,1.88,3.22,3.29,shadow,111);
              rect(-1.84,1.84,0,.13,'#ad9b84',127);
            }
          }
          if(k===0||k===bays-1){
            const x=k===0?L:R-.47;
            rect(x,x+.47,.47,eaves-.59,trim,146);
            for(let j=.82;j<eaves-.68;j+=.46)rect(x,x+.47,j,j+.034,shadow,60);
          }
          output.push({
            p:origin,faces,visible,
            render(viewer,polygon){
              const front=offset(viewer);
              if(front<=0)return;
              const dist=wallDistance(viewer);
              const eye=viewer[2]??1.68;
              const first=front*rise>(eaves-eye)*slopeRun?0:roofFaces;
              for(let j=first;j<faces.length;j++){
                const f=faces[j];
                if(dist<f.limit)polygon(f.points,f.color);
              }
            }
          });
        }
      }
    });
    return output;
  };
})();
