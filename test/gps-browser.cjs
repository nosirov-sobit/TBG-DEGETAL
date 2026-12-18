'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assets = path.resolve(process.argv[2] || 'android/app/build/generated/guide');
const proof = path.resolve(process.env.GPS_PROOF || 'proof/gps-browser');
fs.mkdirSync(proof, { recursive: true });
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.png':'image/png', '.webp':'image/webp', '.svg':'image/svg+xml', '.json':'application/json' };
const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    const name = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const file = path.resolve(assets, '.' + name);
    if (!file.startsWith(assets + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404); res.end(); return;
    }
    res.writeHead(200, { 'Content-Type':types[path.extname(file)] || 'application/octet-stream',
      'Cache-Control':'no-store',
      'Content-Security-Policy':process.env.GPS_TEST_CSP || "default-src 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; form-action 'none'; base-uri 'none'; object-src 'none'" });
    fs.createReadStream(file).pipe(res);
  } catch (_) { res.writeHead(400); res.end(); }
});
const checks = [], errors = [];
let browser, page;
function pass(name) { checks.push(name); console.log('PASS ' + name); }
async function until(fn, label, ms = 7000) {
  const end = Date.now() + ms;
  do { if (await fn()) return; await page.waitForTimeout(100); } while (Date.now() < end);
  throw new Error('Timed out: ' + label);
}
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  browser = await chromium.launch({ headless:true });
  const context = await browser.newContext({
    viewport:{width:390,height:844}, deviceScaleFactor:1, isMobile:true, hasTouch:true,
    reducedMotion:'reduce', locale:'en-US'
  });
  await context.addInitScript(() => {
    let next = 0, once = 0;
    const active = new Map(), all = new Map(), cleared = [];
    const fix = (lat, lon, accuracy) => ({
      timestamp:Date.now(),
      coords:{latitude:lat,longitude:lon,accuracy,altitude:null,
        altitudeAccuracy:null,heading:null,speed:null}
    });
    Object.defineProperty(navigator, 'geolocation', { configurable:true, value:{
      watchPosition(ok, bad, options) {
        const id = ++next, entry = {ok,bad,options};
        active.set(id,entry); all.set(id,entry); return id;
      },
      clearWatch(id) { active.delete(id); cleared.push(id); },
      getCurrentPosition() { once++; throw new Error('Single-fix API used by live navigator'); }
    }});
    window.__gps = {
      push(lat,lon,accuracy) {
        const value = fix(lat,lon,accuracy);
        for (const entry of [...active.values()]) entry.ok(value);
      },
      deny() { for (const entry of [...active.values()]) entry.bad({code:1,message:'Denied in test'}); },
      late(id,lat,lon,accuracy) { all.get(id).ok(fix(lat,lon,accuracy)); },
      hidden(value) {
        Object.defineProperty(document,'hidden',{configurable:true,value});
        Object.defineProperty(document,'visibilityState',{configurable:true,value:value?'hidden':'visible'});
        document.dispatchEvent(new Event('visibilitychange'));
      },
      info() { return {active:[...active.keys()],cleared:[...cleared],once,started:next}; }
    };
  });
  page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:' + server.address().port + '/index.html', {waitUntil:'networkidle'});
  const host = page.locator('#walkMount'), here = host.locator('#here');
  const status = host.locator('#phoneStatus'), badge = host.locator('#phoneBadge');
  const map = host.locator('#map'), ask = page.locator('#ask');
  const state = () => host.getAttribute('data-phone');
  const info = () => page.evaluate(() => window.__gps.info());
  const push = (lat,lon,a) => page.evaluate(v => window.__gps.push(...v), [lat,lon,a]);
  const expectMode = mode => until(async () => (await state()) === mode, mode);
  const shot = async name => {
    await page.waitForTimeout(220);
    await page.screenshot({path:path.join(proof,name+'.png'),fullPage:true});
    return map.screenshot({path:path.join(proof,name+'-map.png')});
  };
  const start = async () => {
    await page.locator('#dock [data-screen="route"]').click();
    await here.click();
    await until(() => ask.isVisible(), 'location disclosure');
    assert.equal((await info()).active.length, 0, 'No location access before disclosure is accepted');
    await page.locator('#yes').click();
    await expectMode('waiting');
    assert.equal((await info()).active.length, 1);
    assert.equal(await here.isEnabled(), true, 'Waiting must be cancellable');
  };
  assert.equal((await info()).started, 0, 'No GPS request on initial launch');
  pass('no automatic location request');
  await start();
  const firstId = (await info()).active[0];

  // Actual device position must remain visible even when it cannot support routing.
  await push(41.3475032961154,69.31604642858886,80);
  await expectMode('approximate');
  assert.equal(await status.getAttribute('role'),'status');
  assert.equal(Number(await status.getAttribute('data-accuracy')),80);
  assert.equal(await badge.isVisible(),true);
  const poor1 = await shot('01-accuracy-80m');
  await push(41.34668175068647,69.31660432806396,80);
  await expectMode('approximate');
  const poor2 = await shot('02-accuracy-80m-moved');
  assert.notDeepEqual(poor1,poor2,'Raw GPS overlay must move while precise routing remains unavailable');
  pass('80 m fixes remain visible and successive fixes move the raw map overlay');

  await push(41.34668175068647,69.31660432806396,8);
  await expectMode('route');
  assert.equal(Number(await status.getAttribute('data-accuracy')),8);
  assert.equal(await host.locator('#visual').evaluate(el=>el.classList.contains('running')),false);
  assert.equal(Number(await host.locator('#progress').inputValue()),0);
  await shot('03-accuracy-8m-route');
  pass('precise fix enables route without starting virtual playback');

  await host.locator('#deep').click();
  await expectMode('route');
  assert.equal((await info()).active.length,1);
  assert.equal(await badge.isVisible(),true);
  await shot('04-live-4d');
  pass('4D switch preserves a visible live location session');
  await host.locator('#flat').click();
  await page.locator('#language').selectOption('ru');
  assert.match(await here.innerText(),/[А-Яа-яЁё]/,'Russian stop label must be localized');
  assert.match(await here.innerText(),/GPS|ГПС/i);
  assert.equal((await info()).started,1,'Language changes must not restart tracking');
  await page.locator('#language').selectOption('uz');
  pass('language change preserves and localizes the active session');

  await push(41.3111,69.2797,8);
  await expectMode('outside');
  await shot('05-outside-map');
  assert.equal((await info()).active.length,1,'Outside-map status should still permit fresh fixes');
  pass('outside-map location is explicit');

  await here.click();
  await until(async()=> (await state())===null && (await info()).active.length===0,'explicit stop');
  assert.equal(await ask.isVisible(),false,'Stop must bypass the consent prompt');
  assert.equal(await badge.isVisible(),false,'A stopped session must not retain a live badge');
  await page.evaluate(id=>window.__gps.late(id,41.3475032961154,69.31604642858886,8),firstId);
  await page.waitForTimeout(200);
  assert.equal(await state(),null,'Late fix cannot restart a stopped session');
  pass('stop clears watcher and ignores a late callback');

  await start();
  await page.evaluate(()=>window.__gps.deny());
  await until(async()=> (await info()).active.length===0,'permission refusal');
  assert.equal(await here.isEnabled(),true);
  assert.equal(await state(),null);
  assert.ok((await status.innerText()).trim().length>0,'Permission refusal needs an explanation');
  pass('permission refusal leaves a usable control and an explanation');

  await start();
  await push(41.3475032961154,69.31604642858886,80);
  await expectMode('approximate');
  const leavingId = (await info()).active[0];
  await page.locator('#dock [data-screen="cards"]').click();
  await until(async()=> (await info()).active.length===0,'leaving Navigator');
  await page.evaluate(id=>window.__gps.late(id,41.3475032961154,69.31604642858886,8),leavingId);
  await page.locator('#dock [data-screen="route"]').click();
  assert.equal(await state(),null);
  assert.equal((await info()).active.length,0,'Returning must not restart tracking');
  pass('leaving Navigator clears location and return does not resume it');

  await start();
  const hiddenId = (await info()).active[0];
  await page.evaluate(()=>window.__gps.hidden(true));
  await until(async()=> (await info()).active.length===0,'page visibility hide');
  await page.evaluate(id=>window.__gps.late(id,41.3475032961154,69.31604642858886,8),hiddenId);
  await page.evaluate(()=>window.__gps.hidden(false));
  assert.equal(await state(),null);
  assert.equal((await info()).active.length,0,'Becoming visible must not resume GPS');
  pass('hidden document stops GPS and becoming visible does not resume it');

  await start();
  const hidingId = (await info()).active[0];
  await page.evaluate(()=>window.gardenClearLocation());
  await until(async()=> (await info()).active.length===0,'native lifecycle clear');
  await page.evaluate(id=>window.__gps.late(id,41.3475032961154,69.31604642858886,8),hidingId);
  assert.equal(await state(),null);
  pass('native lifecycle clearing also rejects late callbacks');

  await start();
  await until(async()=> (await state())!=='waiting','independent no-fix watchdog',35000);
  assert.equal(await here.isEnabled(),true);
  assert.ok((await status.innerText()).trim().length>0,'Timeout needs an explanation');
  await shot('06-no-fix-timeout');
  if ((await info()).active.length) await here.click();
  pass('no-fix waiting ends with a usable control');
  await until(async()=> (await state())===null && (await info()).active.length===0,'timeout cleanup');
  await start();
  await push(41.34668175068647,69.31660432806396,8);
  await expectMode('route');
  assert.equal(await here.isEnabled(),true,'Fresh fix must clear any previous pending state');
  assert.equal(Number(await status.getAttribute('data-accuracy')),8);
  await here.click();
  await until(async()=> (await state())===null && (await info()).active.length===0,'final cleanup');
  pass('fresh session recovers from timeout without stale pending state');

  assert.equal((await info()).once,0);
  assert.deepEqual(errors,[],'Unexpected page exceptions');
  fs.writeFileSync(path.join(proof,'checks.json'),JSON.stringify({checks,errors},null,2));
})().catch(async err => {
  console.error(err);
  if (page) await page.screenshot({path:path.join(proof,'failure.png'),fullPage:true}).catch(()=>{});
  fs.writeFileSync(path.join(proof,'checks.json'),JSON.stringify({checks,errors,failure:String(err)},null,2));
  process.exitCode=1;
}).finally(async()=>{
  if (browser) await browser.close();
  server.close();
});
