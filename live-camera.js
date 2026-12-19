/* View-only camera preferences. These never alter a GPS fix or route progress. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.GardenLiveCamera=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const finite=Number.isFinite;
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
 function mix(from,to,amount){
  const t=clamp(amount,0,1);
  return {
   point:from.point.map((v,i)=>v+(to.point[i]-v)*t),
   angle:from.angle+wrap(to.angle-from.angle)*t,
   pixelsPerMetre:from.pixelsPerMetre+(to.pixelsPerMetre-from.pixelsPerMetre)*t,
   anchorY:from.anchorY+(to.anchorY-from.anchorY)*t
  };
 }
 function createCamera(){
  let previous=null;
  function frame(input,immediate=false){
   if(!input||!Array.isArray(input.point)||input.point.length!==2||!input.point.every(finite)||
    !finite(input.accuracy)||input.accuracy<0||!finite(input.width)||input.width<=0||
    !finite(input.height)||input.height<=0)return null;
   const confident=!!input.navigationConfident&&input.accuracy<=35;
   let angle=previous?.angle||0;
   if(confident){
    let heading=null;
    if(finite(input.heading)&&input.heading>=0&&finite(input.speed)&&input.speed>=.5)heading=input.heading;
    else if((!previous||!previous.confident)&&finite(input.routeHeading))heading=input.routeHeading;
    if(heading!==null){
     const desired=-heading*Math.PI/180;
     const delta=wrap(desired-angle);
     // Ignore small heading changes while walking so GPS noise does not rotate
     // the map constantly. Device/route confidence remains a separate gate.
     if(immediate||!previous||Math.abs(delta)>3*Math.PI/180)angle+=delta;
    }
   }
   const turn=finite(input.nextTurnDistance)?Math.max(0,input.nextTurnDistance):Infinity;
   let across=confident?(turn<=45?100:turn<=100?140:170):Math.max(180,input.accuracy*2.6);
   if(confident&&finite(input.speed))across+=clamp(input.speed-1.4,0,1.2)*25;
   const view={point:input.point.slice(),angle,pixelsPerMetre:input.width/across,
    anchorY:confident?.66:.5};
   previous={...view,confident};
   return view;
  }
  return Object.freeze({frame,reset(){previous=null}});
 }
 return Object.freeze({createCamera,mix});
});
