'use strict';
// Intermediate QA: run real navigation scripts with browser boundaries simulated.
// Does not replace Android hardware, WebView permission or outdoor field tests.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.existsSync(path.resolve(__dirname, '../live-controls.js'))?path.resolve(__dirname,'..'):fs.existsSync(path.resolve(__dirname, '../assets/live-controls.js'))
  ? path.resolve(__dirname, '../assets')
  : path.resolve(__dirname, '../TBG_GPS_source/assets');

function fixture() {
  let now = 1800000000000, visible = true, nextWatch = 0, nextTimer = 0;
  const watchers = new Map(), timers = new Map(), cleared = [];
  const calls = { watch: 0, once: 0, build: 0, apply: 0, progress: 0,
    quiet: 0, prepare: 0, clearRoute: 0, pending: 0, draws: [],
    cancelFollow:0,resumeFollow:0,layoutChanged:0 };
  const elements = new Map();
  let root, nav;
  class Classes {
    constructor() { this.names = new Set(); }
    toggle(name, force) {
      const enabled = force == null ? !this.names.has(name) : !!force;
      if (enabled) this.names.add(name); else this.names.delete(name);
      return enabled;
    }
    add(name) { this.names.add(name); }
    remove(name) { this.names.delete(name); }
    contains(name) { return this.names.has(name); }
  }
  class Element {
    constructor(id) {
      this.id = id; this.textContent = ''; this.hidden = false; this.disabled = false;
      this.classList = new Classes(); this.attributes = {}; this.options = [];
      this.listeners = []; this.value = ''; this.style = {}; this.children = []; this.parentNode = null;
    }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
    appendChild(child) {
      child.parentNode?.removeChild(child);
      this.children.push(child); child.parentNode=this;
      if(child.id)elements.set(child.id,child);
      return child;
    }
    removeChild(child) {
      const index=this.children.indexOf(child);
      if(index>=0)this.children.splice(index,1);
      child.parentNode=null;
      return child;
    }
    insertBefore(child,reference) {
      child.parentNode?.removeChild(child);
      const index=this.children.indexOf(reference);
      assert.ok(index>=0,'insertBefore reference belongs to this parent');
      this.children.splice(index,0,child);child.parentNode=this;
      if(child.id)elements.set(child.id,child);
      return child;
    }
    remove(){this.parentNode?.removeChild(this);}
    insertAdjacentHTML(_position, html) {
      for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
        const el = new Element(match[1]); elements.set(el.id, el);
        if(match[1]==='navigationHUD' && /id="navigationHUD" hidden/.test(html))el.hidden=true;
        (_position==='afterend'?this.parentNode||root:this).appendChild(el);
      }
    }
    add(option) { this.options.push(option); }
    addEventListener(type, listener, options) {
      this.listeners.push({ type, listener, capture: options === true || !!options?.capture });
    }
    removeEventListener(type, listener) {
      this.listeners = this.listeners.filter(x => x.type !== type || x.listener !== listener);
    }
    querySelector(selector) {
      const match = selector.match(/^\[value="([^"]+)"\]$/);
      return match ? this.options.find(o => o.value === match[1]) || null : null;
    }
    click() {
      if (this.disabled) return;
      const event = {
        target: this, currentTarget: this, type: 'click', defaultPrevented: false,
        stopped: false, immediate: false,
        preventDefault() { this.defaultPrevented = true; },
        stopPropagation() { this.stopped = true; },
        stopImmediatePropagation() { this.immediate = true; this.stopped = true; }
      };
      const run = (target, capture) => {
        event.currentTarget = target;
        for (const l of target.listeners) {
          if (l.type === 'click' && l.capture === capture && !event.immediate) l.listener(event);
        }
      };
      run(root, true);
      if (!event.stopped) {
        run(this, true);
        if (!event.immediate) this.onclick?.(event);
        if (!event.immediate) run(this, false);
      }
      if (!event.stopped) run(root, false);
    }
  }
  class Option {
    constructor(text, value) { this.textContent = text; this.value = value; }
  }
  for (const id of ['startStatus', 'visual', 'from', 'here', 'hereText', 'progress', 'next', 'map', 'plants']) {
    elements.set(id, new Element(id));
  }
  elements.get('next').textContent = 'Continue along the path';
  elements.get('from').value = 'start';
  root = new Element('root');
  root.host = new Element('host');
  root.getElementById = id => elements.get(id) || null;
  for(const el of [...elements.values()])root.appendChild(el);
  const main=new Element('main');root.appendChild(main);main.appendChild(elements.get('visual'));
  const document = new Element('document');
  document.hidden = false;
  document.createElement = tag => new Element(tag);
  const geolocation = {
    watchPosition(success, failure, options) {
      calls.watch++;
      const id = ++nextWatch;
      watchers.set(id, { success, failure, options });
      return id;
    },
    clearWatch(id) { cleared.push(id); watchers.delete(id); },
    getCurrentPosition() { calls.once++; }
  };
  class ClockDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const state = {
    lang: 'en', done: 0, view4: false,
    // A pre-existing demonstration entrance route must not impersonate GPS.
    route: { line: [[-100, 0], [200, 0]], ds: [0, 300], total: 300 },
    stop: { pathDestination: true, destinationKey: 'before' }
  };
  const api = {
    PX: 1,
    xy: ([longitude, latitude]) => [(longitude - 69.315) * 100000, (41.343 - latitude) * 100000],
    get: () => state,
    visible: () => visible && !document.hidden,
    prepare() { calls.prepare++; },
    pendingLocation() { calls.pending++; elements.get('from').value = 'gpsHere'; },
    quiet() { calls.quiet++; },
    buildRoute(fix) {
      calls.build++;
      return { route: { line: [fix.point.slice(), [200, 0]],
        ds: [0, Math.hypot(200 - fix.point[0], fix.point[1])],
        total: Math.hypot(200 - fix.point[0], fix.point[1]) } };
    },
    applyRoute(plan) { calls.apply++; state.route = plan.route; },
    clearRoute() { calls.clearRoute++; state.route = null; state.done = 0; },
    progress(result) { calls.progress++; state.done = result.progress; },
    draw(follow,immediate=false) { calls.draws.push({ follow, immediate, fix: nav?.fix, done: state.done }); },
    cancelFollow(){calls.cancelFollow++;},resumeFollow(){calls.resumeFollow++;},
    layoutChanged(){calls.layoutChanged++;},
    selectDestination() {}, pickDestination() {}, syncFoot() {}
  };
  const context = {
    console, document, navigator: { geolocation }, Option, Date: ClockDate,
    isSecureContext: true,
    setTimeout(fn, delay) {
      const id = ++nextTimer; timers.set(id, { at: now + delay, fn }); return id;
    },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn){return context.setTimeout(()=>fn(now),16);},
    cancelAnimationFrame(id){timers.delete(id);}
  };
  context.window = context;
  vm.createContext(context);
  for (const name of ['live-navigation.js', 'live-controls.js']) {
    vm.runInContext(fs.readFileSync(path.join(source, name), 'utf8'), context, { filename: name });
  }
  nav = context.createLiveGardenNav(root, api);
  // Execute the actual button binding, including any fall-through to legacy GPS.
  const walk = fs.readFileSync(path.join(source, 'walk-32.js'), 'utf8');
  const start = walk.indexOf("$('here').onclick=()=>{");
  const end = walk.indexOf('let notebookPlan=null;', start);
  assert.ok(start >= 0 && end > start, 'locate actual My location handler');
  Object.assign(context, {
    $: id => root.getElementById(id), live: nav, root,
    requestNo: 0, picking: false, previousFrom: 'start', tabMode: 'trip', placeStatus: '',
    pause() {}, mapHint() {}, drawBase() {}, statusStart() {}
  });
  vm.runInContext(walk.slice(start, end), context, { filename: 'walk-32-here-handler.js' });

  function raw(x, y, accuracy, timestamp = now) {
    return { coords: { longitude: 69.315 + x / 100000, latitude: 41.343 - y / 100000,
      accuracy, speed: null, heading: null }, timestamp };
  }
  function currentWatch() { return [...watchers.values()].at(-1); }
  function advance(ms) {
    const until = now + ms;
    for (let count = 0; count < 1000; count++) {
      const due = [...timers].filter(([, t]) => t.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      now = due[1].at; timers.delete(due[0]); due[1].fn();
      if (count === 999) throw new Error('timer loop');
    }
    now = until;
  }
  function bindActualPlanning() {
    // Simulated integration: real plan/destination/controller/API methods with
    // deterministic graph primitives and canvas/UI boundaries stubbed.
    let graphCalls = 0;
    root.host.clientWidth = 412;
    Object.defineProperty(context, 'route', { configurable: true, get: () => state.route,
      set: value => { state.route = value; } });
    Object.defineProperty(context, 'done', { configurable: true, get: () => state.done,
      set: value => { state.done = value; } });
    const makeRoute = (from, to) => {
      graphCalls++;
      assert.ok(Array.isArray(from), 'actual plan must never pass a null GPS anchor to graph');
      const total = Math.hypot(to[0] - from[0], to[1] - from[1]);
      return { route: { line: [Array.from(from), Array.from(to)], ds: [0, total], total } };
    };
    Object.assign(context, {
      host: root.host, PX: 1, xy: api.xy, lang: 'en', view4: false, innerWidth: 1024,
      localStop: { pathDestination: true, destinationKey: 'before', loc: [200, 0] },
      target: -1, gpsStart: null, routeIssue: '', notebookPlan: null,
      destinationPicking: false, customStart: null, zoom: 1, pan: [0, 0],
      voice: null, foot: null, watchId: null, track: [], trialEdges: [],
      pts: { before: [200, 0], pond: [180, 30] }, labels: { before: 'before', pond: 'pond' },
      L: key => key, currentStop: () => context.localStop,
      cancelFix() {}, pause() {}, leaveDetail() {}, mode() {}, routeUI() {}, mapHint() {},
      arrival() {}, info() {}, words() {}, walkLabel() {}, stopGps() {},
      centerAt() {}, paint() {}, drawBase() {}, resize() {},
      cancelFollowAnimation() {}, followLiveCamera() {}, liveCamera:null, followPose:null,
      nearest: point => ({ e: {}, d: 0, pt: Array.from(point) }),
      planToPoint: makeRoute, shortest: (from, to) => makeRoute(from, context.pts[to]).route
    });
    const selectorStart = walk.indexOf('function selectPathDestination(key){');
    const selectorEnd = walk.indexOf('function drawLiveMarker()', selectorStart);
    const planStart = walk.indexOf('function plan(){');
    const planEnd = walk.indexOf('function info(){', planStart);
    const apiStart = walk.indexOf('live=window.createLiveGardenNav(root,{');
    const apiOpen = walk.indexOf('{', apiStart);
    const apiEnd = walk.indexOf("\n });\n selectPathDestination('before');", apiStart);
    assert.ok(selectorStart >= 0 && selectorEnd > selectorStart && planStart >= 0 && planEnd > planStart && apiEnd > apiOpen);
    vm.runInContext(walk.slice(selectorStart, selectorEnd) + '\n' + walk.slice(planStart, planEnd) +
      '\nwindow.__planningAPI=(' + walk.slice(apiOpen, apiEnd + 3) + ');', context,
      { filename: 'actual-walk-planning.js' });
    const counts = { prepare: 'prepare', pendingLocation: 'pending', quiet: 'quiet',
      buildRoute: 'build', applyRoute: 'apply', clearRoute: 'clearRoute', progress: 'progress' };
    for (const [name, value] of Object.entries(context.__planningAPI)) {
      if (typeof value !== 'function') { api[name] = value; continue; }
      api[name] = (...args) => {
        if (counts[name]) calls[counts[name]]++;
        const result = value(...args);
        if (name === 'draw') calls.draws.push({ follow: args[0], fix: nav.fix, done: state.done });
        return result;
      };
    }
    return {
      select(key) { elements.get('navDestination').value = key; elements.get('navDestination').onchange(); },
      get gpsStart() { return context.gpsStart; },
      get graphCalls() { return graphCalls; }
    };
  }
  return {
    nav, calls, state, elements, watchers, cleared, document,
    here: () => elements.get('here').click(),
    start: () => elements.get('navStart').click(),
    raw, advance, currentWatch, bindActualPlanning,
    send(x, y, accuracy, extra = {}) {
      advance(1000);
      const value = raw(x, y, accuracy);
      Object.assign(value, extra);
      assert.ok(currentWatch(), 'GPS watch must be active');
      currentWatch().success(value);
      return value;
    },
    visible(value) { visible = value; },
    get now() { return now; }
  };
}

test('My location starts one live watch, clears entrance route, and repeat tap recenters', () => {
  const f = fixture();
  f.here();
  assert.equal(f.calls.once, 0, 'legacy one-shot GPS must not handle this button');
  assert.equal(f.calls.watch, 1);
  assert.equal(f.watchers.size, 1);
  assert.equal(f.nav.wanted, true);
  assert.equal(f.state.route, null, 'pending GPS must not retain entrance route');
  assert.equal(f.calls.pending, 1);
  assert.equal(f.elements.get('from').value, 'gpsHere');
  f.here();
  assert.equal(f.calls.watch, 1, 'repeat tap must not create a second watch');
  assert.equal(f.watchers.size, 1);
});

test('turn instructions are a separate footer after the map, with lifecycle visibility',()=>{
  const f=fixture(),visual=f.elements.get('visual'),hud=f.elements.get('navigationHUD');
  assert.equal(visual.parentNode.id,'mapPane');
  assert.equal(hud.parentNode,visual.parentNode,'instructions must be outside the map canvas container');
  assert.ok(visual.parentNode.children.indexOf(hud)>visual.parentNode.children.indexOf(visual));
  assert.equal(hud.hidden,true);
  f.start();assert.equal(hud.hidden,false);assert.ok(f.calls.layoutChanged>=1);
  f.send(10,0,27);
  assert.match(f.elements.get('navAccuracy').textContent,/±27/);
  f.nav.stop();assert.equal(hud.hidden,true);assert.ok(f.calls.layoutChanged>=2);
});

test('manual browsing pauses camera follow but keeps GPS, and recenter restores close follow',()=>{
  const f=fixture();f.start();f.send(10,0,12);
  f.nav.setFollow(false);
  assert.equal(f.nav.following,false);assert.equal(f.calls.cancelFollow,1);
  f.send(12,0,12);
  assert.equal(f.calls.draws.at(-1).follow,false);
  assert.equal(f.nav.active,true);assert.equal(f.watchers.size,1);
  f.here();
  assert.equal(f.nav.following,true);assert.equal(f.calls.resumeFollow,1);
  assert.equal(f.calls.draws.at(-1).follow,true);
  assert.equal(f.calls.draws.at(-1).immediate,true);
  assert.equal(f.calls.watch,1);
});

test('150 m fix is visible with uncertainty, creates no route, then 12 m fix routes', () => {
  const f = fixture(); f.start();
  f.send(10, 0, 150);
  assert.equal(f.nav.fix?.accuracy, 150, 'display the coarse coordinate');
  assert.match(f.elements.get('startStatus').textContent, /±150/);
  assert.equal(f.nav.guidance, false);
  assert.equal(f.calls.apply, 0);
  assert.equal(f.calls.progress, 0);
  assert.equal(f.state.route, null);
  assert.equal(f.watchers.size, 1, 'coarse fix must keep watching');
  assert.ok(f.calls.draws.length > 0, 'new coarse marker must be drawn');
  f.send(11, 0, 12);
  assert.equal(f.nav.fix.accuracy, 12);
  assert.equal(f.calls.apply, 1);
  assert.ok(f.state.route);
  assert.equal(f.nav.guidance, true);
  assert.equal(f.calls.watch, 1, 'precision improves within the same watch');
});

test('17, 25 and 35 m fixes can navigate, without field-recording 20 m gate', () => {
  for (const accuracy of [17, 25, 35]) {
    const f = fixture(); f.start(); f.send(10, 0, accuracy);
    assert.equal(f.nav.fix?.accuracy, accuracy);
    assert.equal(f.nav.guidance, true, `${accuracy} m should qualify for navigation`);
    assert.equal(f.calls.apply, 1);
  }
});

test('precision loss at 50 m or 150 m does not advance route or claim guidance', () => {
  for (const accuracy of [50, 150]) {
    const f = fixture(); f.start(); f.send(10, 0, 12); f.send(15, 0, 12);
    const before = { progress: f.calls.progress, done: f.state.done, apply: f.calls.apply };
    f.send(22, 0, accuracy);
    assert.equal(f.nav.fix?.accuracy, accuracy, 'uncertain coordinate remains visible');
    assert.equal(f.nav.guidance, false);
    assert.equal(f.calls.progress, before.progress, 'uncertain coordinate must not advance progress');
    if (f.state.route) assert.equal(f.state.done, before.done);
    else assert.equal(f.elements.get('navMetrics').textContent, '', 'removed route must have no ETA/distance');
    assert.equal(f.calls.apply, before.apply, 'uncertain coordinate must not reroute');
    assert.equal(f.watchers.size, 1);
  }
});

test('precise fix after coarse relocation recovers instead of rejecting against old fix', () => {
  const f = fixture(); f.start(); f.send(10, 0, 12);
  f.send(150, 0, 150);
  assert.equal(f.nav.guidance, false);
  f.send(151, 0, 12);
  assert.equal(f.nav.fix?.accuracy, 12);
  assert.ok(Math.abs(f.nav.fix.point[0] - 151) < 0.001);
  assert.equal(f.nav.guidance, true, 'coarse-to-precise recovery must not stick on jump rejection');
});

test('stale, future, out-of-order and invalid raw fixes never move the displayed point', () => {
  const f = fixture(); f.start(); f.send(10, 0, 150);
  assert.equal(f.nav.fix?.accuracy, 150, 'start from a displayed coarse fix');
  const first = JSON.stringify(f.nav.fix), draws = f.calls.draws.length;
  const bad = [
    f.raw(20, 0, 150, f.now - 31000),
    f.raw(20, 0, 150, f.now + 6000),
    f.raw(20, 0, 150, f.now),
    f.raw(20, 0, NaN, f.now + 1),
    f.raw(20, 0, -1, f.now + 1),
    { coords: { longitude: 69.315, latitude: 91, accuracy: 150 }, timestamp: f.now + 1 }
  ];
  for (const value of bad) {
    f.currentWatch().success(value);
    assert.equal(JSON.stringify(f.nav.fix), first);
  }
  assert.equal(f.calls.draws.length, draws);
  assert.equal(f.calls.apply, 0);
});

test('implausible precise jump never moves marker or advances navigation', () => {
  const f = fixture(); f.start(); f.send(10, 0, 12);
  const first = JSON.stringify(f.nav.fix), progress = f.calls.progress;
  f.send(150, 0, 12);
  assert.equal(JSON.stringify(f.nav.fix), first);
  assert.equal(f.calls.progress, progress);
  assert.equal(f.nav.guidance, false);
});

test('old coordinates become stale even if GPS stops sending callbacks', () => {
  const f = fixture(); f.start(); f.send(10, 0, 12);
  assert.equal(f.nav.guidance, true);
  const progress = f.calls.progress;
  f.advance(30001);
  assert.equal(f.nav.guidance, false);
  assert.equal(f.calls.progress, progress);
  assert.match(f.elements.get('startStatus').textContent, /Waiting for GPS/i);
});

test('stop clears GPS and ignores success or permission callbacks already queued', () => {
  const f = fixture(); f.start(); f.send(10, 0, 12);
  const oldWatch = f.currentWatch();
  f.nav.stop();
  assert.equal(f.watchers.size, 0);
  assert.equal(f.nav.wanted, false);
  assert.equal(f.nav.active, false);
  const before = { draws: f.calls.draws.length, progress: f.calls.progress,
    fix: JSON.stringify(f.nav.fix), status: f.elements.get('startStatus').textContent };
  f.advance(1000);
  oldWatch.success(f.raw(20, 0, 12));
  oldWatch.failure({ code: 1 });
  assert.equal(f.calls.draws.length, before.draws);
  assert.equal(f.calls.progress, before.progress);
  assert.equal(JSON.stringify(f.nav.fix), before.fix);
  assert.equal(f.elements.get('startStatus').textContent, before.status);
});

test('suspend releases GPS; hidden resume does nothing; visible resume owns one new watch', () => {
  const f = fixture(); f.start(); f.send(10, 0, 12);
  const oldWatch = f.currentWatch(), first = JSON.stringify(f.nav.fix);
  f.document.hidden = true; f.nav.suspend();
  assert.equal(f.nav.wanted, true);
  assert.equal(f.nav.suspended, true);
  assert.equal(f.watchers.size, 0);
  f.nav.resume();
  assert.equal(f.watchers.size, 0);
  oldWatch.success(f.raw(40, 0, 12, f.now + 1));
  assert.equal(JSON.stringify(f.nav.fix), first);
  f.document.hidden = false; f.nav.resume(); f.nav.resume();
  assert.equal(f.calls.watch, 2);
  assert.equal(f.watchers.size, 1);
  assert.equal(f.nav.active, true);
  f.send(12, 0, 12);
  assert.equal(f.nav.guidance, true);
});

test('permission denial stops tracking; timeout keeps watch for later recovery', () => {
  const denied = fixture(); denied.start();
  denied.currentWatch().failure({ code: 1 });
  assert.equal(denied.nav.wanted, false);
  assert.equal(denied.nav.active, false);
  assert.equal(denied.watchers.size, 0);
  assert.match(denied.elements.get('startStatus').textContent, /permission denied/i);
  const timeout = fixture(); timeout.start();
  timeout.currentWatch().failure({ code: 3 });
  assert.equal(timeout.watchers.size, 1);
  assert.equal(timeout.nav.active, true);
  assert.equal(timeout.nav.guidance, false);
  timeout.send(10, 0, 12);
  assert.equal(timeout.nav.guidance, true);
});

test('field recording still rejects over-20 m samples independently of live display', () => {
  const walk = fs.readFileSync(path.join(source, 'walk-32.js'), 'utf8');
  const start = walk.indexOf(';(() => {');
  const end = walk.indexOf('const gardenLeaf', start);
  assert.ok(start >= 0 && end > start, 'locate actual field-recording validation');
  const context = vm.createContext({});
  vm.runInContext('var GardenField;\n' + walk.slice(start, end), context);
  const stamp = 1800000000000;
  const raw = accuracy => ({ coords: { longitude: 69.315, latitude: 41.343, accuracy }, timestamp: stamp });
  assert.equal(context.GardenField.accept(raw(17), stamp).ok, true);
  assert.equal(context.GardenField.accept(raw(20), stamp).ok, true);
  assert.equal(context.GardenField.accept(raw(25), stamp).code, 'radius');
  assert.equal(context.GardenField.accept(raw(150), stamp).code, 'radius');
});

test('actual plan and destination handlers tolerate pending GPS with no anchor', () => {
  const f = fixture(), planning = f.bindActualPlanning();
  f.here();
  assert.equal(planning.gpsStart, null);
  assert.equal(f.state.route, null);
  planning.select('pond');
  assert.equal(planning.graphCalls, 0, 'no route calculation before GPS anchor exists');
  assert.equal(f.state.route, null);
  assert.equal(f.watchers.size, 1);
  f.send(10, 0, 150);
  planning.select('before');
  assert.equal(planning.graphCalls, 0);
  assert.equal(f.state.route, null);
  assert.equal(f.nav.guidance, false);
  f.send(11, 0, 12);
  assert.ok(f.state.route);
  assert.equal(f.nav.guidance, true);
});

test('actual destination change cannot retain an old-anchor route after precision loss', () => {
  const f = fixture(), planning = f.bindActualPlanning();
  f.here(); f.send(10, 0, 12);
  assert.ok(f.state.route); assert.ok(planning.gpsStart?.anchor);
  f.send(12, 0, 150);
  assert.equal(f.state.route, null);
  planning.select('pond');
  assert.equal(f.state.route, null, 'destinationChanged must clear the route produced from the old anchor');
  assert.equal(f.nav.guidance, false);
  assert.equal(f.elements.get('navMetrics').textContent, '');
  assert.equal(f.watchers.size, 1);
  f.send(13, 0, 12);
  assert.ok(f.state.route);
  assert.equal(f.nav.guidance, true);
  assert.equal(f.calls.watch, 1);
});
