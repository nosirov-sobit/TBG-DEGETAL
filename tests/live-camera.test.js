'use strict';
// Exercise the released camera policy. View interpolation never changes GPS data.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.existsSync(path.resolve(__dirname, '../live-camera.js'))?path.resolve(__dirname,'..'):fs.existsSync(path.resolve(__dirname, '../assets/live-camera.js'))
  ? path.resolve(__dirname, '../assets')
  : path.resolve(__dirname, '../TBG_GPS_source/assets');
const {createCamera,mix} = require(path.join(source, 'live-camera.js'));

const base = () => ({point:[580,250],accuracy:27,width:412,height:400,
  metresPerUnit:1.79,speed:1.1,heading:0,routeHeading:0,
  nextTurnDistance:28,navigationConfident:true});
function fixture() {
  return {camera:createCamera()};
}
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function finiteFrame(frame) {
  assert.ok(frame && Array.isArray(frame.point) && frame.point.length===2);
  for(const n of [...frame.point,frame.angle,frame.pixelsPerMetre,frame.anchorY])assert.ok(Number.isFinite(n));
  assert.ok(frame.pixelsPerMetre>0);
  assert.ok(frame.anchorY>=0 && frame.anchorY<=1);
}

test('accurate close follow shows a useful walking area and places the user below centre',()=>{
  const {camera}=fixture(),input=base(),before=structuredClone(input);
  const out=camera.frame(input,true);finiteFrame(out);
  assert.deepEqual(out.point,input.point);
  assert.deepEqual(input,before,'camera may not alter the reported GPS point or accuracy');
  const visibleMetres=input.width/out.pixelsPerMetre;
  assert.ok(visibleMetres>=70 && visibleMetres<=150,`near-turn view spans ${visibleMetres} m`);
  assert.ok(out.anchorY>=.6 && out.anchorY<=.72,'space ahead is larger than space behind');
});

test('near turns receive closer framing than a long straight section',()=>{
  const close=fixture().camera.frame(base(),true);
  const far=fixture().camera.frame({...base(),nextTurnDistance:300},true);
  finiteFrame(close);finiteFrame(far);
  assert.ok(close.pixelsPerMetre>far.pixelsPerMetre);
  assert.ok(412/far.pixelsPerMetre<=230,'walking view must not fall back to garden overview');
});

test('coarse readings show their real uncertainty within a wider centred view',()=>{
  const {camera}=fixture();
  const precise=camera.frame(base(),true);
  const rough=camera.frame({...base(),accuracy:150,navigationConfident:false,
    heading:null,routeHeading:null},true);finiteFrame(rough);
  assert.ok(rough.pixelsPerMetre<precise.pixelsPerMetre);
  assert.ok(412/rough.pixelsPerMetre>=300,'the uncertainty diameter should fit horizontally');
  assert.ok(Math.abs(rough.anchorY-.5)<.02);
  assert.deepEqual(rough.point,base().point);
});

test('eastward movement points up and stationary heading noise does not rotate the map',()=>{
  const {camera}=fixture();
  const east=camera.frame({...base(),heading:90,routeHeading:90},true);
  assert.ok(Math.abs(angleDelta(east.angle,-Math.PI/2))<.01);
  const still=camera.frame({...base(),speed:0,heading:270,routeHeading:270});
  assert.ok(Math.abs(angleDelta(still.angle,east.angle))<.01,'stationary jitter must not spin the camera');
});

test('successive headings across north do not rotate around the long arc',()=>{
  const {camera}=fixture();
  const first=camera.frame({...base(),heading:359,routeHeading:359},true);
  const next=camera.frame({...base(),heading:1,routeHeading:1});
  assert.ok(Math.abs(angleDelta(next.angle,first.angle))<5*Math.PI/180);
  assert.ok(Math.abs(angleDelta(next.angle,0))<5*Math.PI/180);
});

test('view interpolation remains between consecutive real positions and zoom targets',()=>{
  const {camera}=fixture();
  const a=camera.frame({...base(),nextTurnDistance:300},true);
  const newPoint=[586,246];
  const target=camera.frame({...base(),point:newPoint,nextTurnDistance:28});
  const b=mix(a,target,.5);finiteFrame(b);
  assert.ok(b.point[0]>a.point[0] && b.point[0]<newPoint[0]);
  assert.ok(b.point[1]<a.point[1] && b.point[1]>newPoint[1]);
  assert.ok(b.pixelsPerMetre>a.pixelsPerMetre);
  assert.ok(b.pixelsPerMetre<target.pixelsPerMetre);
  assert.deepEqual(newPoint,[586,246]);
});

test('animation interpolation wraps the angle and clamps out-of-range progress',()=>{
  const a={point:[0,0],angle:179*Math.PI/180,pixelsPerMetre:2,anchorY:.5};
  const b={point:[10,20],angle:-179*Math.PI/180,pixelsPerMetre:4,anchorY:.66};
  const mid=mix(a,b,.5);finiteFrame(mid);
  assert.ok(Math.abs(angleDelta(mid.angle,Math.PI))<.01);
  assert.deepEqual(mid.point,[5,10]);
  assert.deepEqual(mix(a,b,-2).point,a.point);
  assert.deepEqual(mix(a,b,2).point,b.point);
  assert.deepEqual(a.point,[0,0]);assert.deepEqual(b.point,[10,20]);
});

test('reset does not retain heading from a previous navigation session',()=>{
  const {camera}=fixture();
  camera.frame({...base(),heading:180,routeHeading:180},true);
  camera.reset();
  const out=camera.frame({...base(),speed:0,heading:null,routeHeading:null,
    navigationConfident:false},true);finiteFrame(out);
  assert.ok(Math.abs(angleDelta(out.angle,0))<.01);
});

test('invalid camera inputs do not produce a broken view',()=>{
  for(const patch of [{point:[NaN,3]},{point:null},{width:0},{height:0},{accuracy:NaN}]){
    const out=fixture().camera.frame({...base(),...patch},true);
    assert.equal(out,null);
  }
});
