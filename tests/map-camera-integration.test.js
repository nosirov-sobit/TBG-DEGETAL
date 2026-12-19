'use strict';
// Real map projection, scale calculation, camera adapter and button handlers;
// only rendering, animation scheduling and DOM boundaries are simulated.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.existsSync(path.resolve(__dirname,'../walk-32.js'))?path.resolve(__dirname,'..'):fs.existsSync(path.resolve(__dirname,'../assets/walk-32.js'))
  ?path.resolve(__dirname,'../assets'):path.resolve(__dirname,'../TBG_GPS_source/assets');
const walk=fs.readFileSync(path.join(source,'walk-32.js'),'utf8');
function part(start,end){
  const a=walk.indexOf(start),b=walk.indexOf(end,a);
  assert.ok(a>=0&&b>a,`locate actual ${start}`);return walk.slice(a,b);
}
const near=(a,b,tolerance=.00001)=>assert.ok(Math.abs(a-b)<tolerance,`${a} ≠ ${b}`);
function fixture(width=412,height=500){
  let now=0,nextFrame=0,paints=0;
  const pending=new Map(),elements=new Map();
  const element=id=>{
    if(!elements.has(id))elements.set(id,{id,style:{},dataset:{},setAttribute(k,v){this[k]=v;}});
    return elements.get(id);
  };
  const ctx={console,Math,Number,Date,document:{hidden:false},
    W:width,H:height,PX:2*Math.PI*6371008.8*Math.cos(41.343621*Math.PI/180)/16777216,
    angle:0,originAngle:0,tilt:1,zoom:1,pan:[0,0],scale:1,middle:[],cs:1,sn:0,
    view4:false,done:0,reduced:false,foot:null,closeView:false,tabMode:'trip',
    opening:0,begin:0,$:element,cv:{clientWidth:width,clientHeight:height},
    performance:{now:()=>now},route:{turns:[{d:28}],total:250},
    live:{wanted:true,active:true,following:true,guidance:true,
      fix:{point:[580,250],accuracy:27,timestamp:1800000000000},
      result:{speed:1.1,heading:90,routeHeading:90,remaining:250}},
    metres:n=>Math.round(n)+' m',
    drawBase(){ctx.camera();paints++;},
    leaveDetail(){},mapHint(){},focusGps(){},resize(){},
    setOn(id,value){element(id).setAttribute('aria-pressed',String(value));},
    centerAt(){throw Error('camera module should be available');},
    requestAnimationFrame(fn){const id=++nextFrame;pending.set(id,fn);return id;},
    cancelAnimationFrame(id){pending.delete(id);}
  };
  ctx.window=ctx;
  ctx.live.setFollow=value=>{ctx.live.following=value;if(!value)ctx.cancelFollowAnimation();};
  ctx.live.recenter=()=>{ctx.live.following=true;ctx.followLiveCamera(true);};
  vm.createContext(ctx);
  const ground=walk.match(/const ground=(\[.*?\]);/);
  assert.ok(ground);
  vm.runInContext('var ground='+ground[1]+';',ctx);
  vm.runInContext(fs.readFileSync(path.join(source,'live-camera.js'),'utf8'),ctx);
  vm.runInContext(part('function project([a,b],z=0){','function resize(){'),ctx);
  vm.runInContext(part('const liveCamera=window.GardenLiveCamera?.createCamera();','function mapHint(){'),ctx);
  vm.runInContext(part('function mode(d){','cv.onpointerdown='),ctx);
  return {ctx,elements,pending,
    get paints(){return paints;},
    pose:()=>vm.runInContext('followPose',ctx),
    flush(time){now=time;const callbacks=[...pending.values()];pending.clear();for(const fn of callbacks)fn(now);},
    setNow(time){now=time;}
  };
}

test('actual projection achieves close walking scale and a forward-looking anchor on phone screens',()=>{
  for(const [w,h] of [[360,330],[412,500]]){
    const f=fixture(w,h),c=f.ctx,before=structuredClone(c.live.fix);
    c.followLiveCamera(true);
    const screen=c.project(c.live.fix.point);
    near(screen[0],w/2);near(screen[1],h*.66);
    near(c.scale/c.PX,w/100);
    assert.ok(c.zoom>3 && c.zoom<=24,'absolute metre scale replaces old zoom=3');
    const ahead=c.project([c.live.fix.point[0]+10,c.live.fix.point[1]]);
    assert.ok(ahead[1]<screen[1]);near(ahead[0],screen[0]);
    assert.deepEqual(c.live.fix,before,'camera must leave the GPS data untouched');
  }
});

test('map adapter includes the coarse uncertainty diameter and centres the estimate',()=>{
  const f=fixture(),c=f.ctx;c.live.fix.accuracy=150;c.live.guidance=false;c.live.result=null;
  c.followLiveCamera(true);
  const screen=c.project(c.live.fix.point);
  near(screen[0],c.W/2);near(screen[1],c.H/2);
  assert.ok(2*150*c.scale/c.PX<=c.W);
  assert.equal(c.live.fix.accuracy,150);
});

test('camera animation interpolates the view without writing synthetic GPS or route progress',()=>{
  const f=fixture(),c=f.ctx;c.followLiveCamera(true);
  const start=Array.from(f.pose().point);
  c.live.fix={...c.live.fix,point:[586,246],timestamp:c.live.fix.timestamp+1000};
  const real=structuredClone(c.live.fix),progress=c.done;
  c.followLiveCamera();assert.equal(f.pending.size,1);
  f.flush(140);
  const middle=f.pose().point;
  assert.ok(middle[0]>start[0]&&middle[0]<real.point[0]);
  assert.ok(middle[1]<start[1]&&middle[1]>real.point[1]);
  assert.deepEqual(c.live.fix,real);assert.equal(c.done,progress);
  f.flush(280);
  near(f.pose().point[0],real.point[0]);near(f.pose().point[1],real.point[1]);
  assert.equal(f.pending.size,0);
});

test('manual north, pan, zoom and view selection pause follow and cancel pending camera work',()=>{
  for(const action of [c=>c.$('north').onclick(),c=>c.move(10,5),c=>c.adjust(1.2),
    c=>c.$('flat').onclick(),c=>c.$('deep').onclick(),
    c=>c.cv.onkeydown({key:'0',preventDefault(){}})]){
    const f=fixture(),c=f.ctx;c.followLiveCamera(true);
    c.live.fix={...c.live.fix,point:[585,250]};c.followLiveCamera();
    assert.equal(f.pending.size,1);
    action(c);
    assert.equal(c.live.following,false);
    assert.equal(f.pending.size,0);
  }
});

test('north compass preserves the world point at viewport centre and the walking scale',()=>{
  const f=fixture(),c=f.ctx;c.followLiveCamera(true);
  // This fixture faces east. The viewport centre is ahead of the user, whose
  // follow anchor is lower on the screen; verify that known world point first.
  const centre=[c.live.fix.point[0]+(c.H*.66-c.H/2)/c.scale,c.live.fix.point[1]];
  const before=c.project(centre),density=c.scale/c.PX;
  near(before[0],c.W/2);near(before[1],c.H/2);
  c.$('north').onclick();
  const after=c.project(centre);
  near(after[0],c.W/2);near(after[1],c.H/2);
  near(c.scale/c.PX,density);near(c.angle,0);
  assert.equal(c.live.following,false);
});

test('queued animation callbacks cannot redraw after stop, backgrounding or follow pause',()=>{
  for(const halt of [c=>{c.live.wanted=false;},c=>{c.live.active=false;},
    c=>{c.live.following=false;},c=>{c.document.hidden=true;}]){
    const f=fixture(),c=f.ctx;c.followLiveCamera(true);
    c.live.fix={...c.live.fix,point:[585,250]};c.followLiveCamera();
    const callback=[...f.pending.values()][0],paintCount=f.paints;
    halt(c);callback(140);
    assert.equal(f.paints,paintCount);
  }
});
