'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const navigation = require('../live-navigation.js');

function clockTracker(config = {}) {
  let now = 100000;
  const tracker = navigation.createTracker({ now: () => now, ...config });
  return {
    tracker,
    fix(point, accuracy = 5, extra = {}, delay = 1000) {
      now += delay;
      return tracker.update({ point, accuracy, timestamp: now, ...extra });
    },
    get now() { return now; }
  };
}

test('projection preserves metres, cumulative distance and zero-length segments', () => {
  const p = navigation.project([[0, 0], [10, 0], [10, 10]], [0, 20, 40], [12, 5], 2);
  assert.deepEqual(p.point, [10, 5]);
  assert.equal(p.progress, 30);
  assert.equal(p.remaining, 10);
  assert.equal(p.crossTrack, 4);
  assert.equal(p.heading, 180);
  assert.equal(navigation.project([[0, 0], [0, 0], [10, 0]], null, [5, 0], 1).progress, 5);
  assert.equal(navigation.project([], null, [5, 0], 1), null);
  assert.equal(navigation.project([[0, 0]], [0], [3, 4], 1).crossTrack, 5);
});

test('accepts the observed 17m accuracy and decreases progress when walking back', () => {
  const c = clockTracker();
  c.tracker.setRoute({ line: [[0, 0], [200, 0]], ds: [0, 200], total: 200 });
  assert.equal(c.fix([0, 0], 17).accepted, true);
  assert.equal(c.fix([10, 0]).progress, 10);
  assert.equal(c.fix([20, 0]).progress, 20);
  const back = c.fix([10, 0]);
  assert.equal(back.accepted, true);
  assert.equal(back.progress, 10);
  assert.equal(back.remaining, 190);
});

test('intersections do not jump to a later route branch, and still allow backtracking', () => {
  const c = clockTracker();
  c.tracker.setRoute({ line: [[0, 0], [100, 100], [0, 100], [100, 0], [200, 0]] });
  c.fix([40, 40]);
  const crossing = c.fix([50, 50]);
  assert.equal(crossing.segmentIndex, 0);
  assert.ok(Math.abs(crossing.progress - Math.sqrt(5000)) < 0.001);
  assert.ok(c.fix([45, 45]).progress < crossing.progress);
});

test('stale, duplicate, future, inaccurate and impossible fixes never move the position', () => {
  const c = clockTracker();
  c.fix([10, 0]);
  assert.equal(c.tracker.update({ point: [20, 0], accuracy: 5, timestamp: c.now - 31000 }).reason, 'stale_fix');
  assert.equal(c.tracker.update({ point: [20, 0], accuracy: 5, timestamp: c.now }).reason, 'out_of_order');
  assert.equal(c.tracker.update({ point: [20, 0], accuracy: 5, timestamp: c.now + 6000 }).reason, 'future_fix');
  assert.equal(c.fix([20, 0], 61).reason, 'low_accuracy');
  const jump = c.fix([500, 0]);
  assert.equal(jump.reason, 'implausible_jump');
  assert.deepEqual(jump.position, [10, 0]);
  assert.deepEqual(c.fix([12, 0]).position, [12, 0]);
});

test('raw location keeps moving off route; confident consecutive fixes trigger rerouting', () => {
  const c = clockTracker();
  c.tracker.setRoute({ line: [[0, 0], [200, 0]] });
  c.fix([40, 0], 10);
  const first = c.fix([40, 45], 10, {}, 5000);
  assert.equal(first.offRoute, false);
  assert.deepEqual(first.position, [40, 45]);
  assert.equal(c.fix([45, 45], 10).offRoute, false);
  const third = c.fix([50, 45], 10);
  assert.equal(third.offRoute, true);
  assert.equal(third.reroute, true);
  assert.equal(c.fix([55, 45], 10).reroute, false);
  const uncertain = c.fix([60, 60], 50);
  assert.equal(uncertain.accepted, true);
  assert.equal(uncertain.uncertain, true);
  assert.equal(uncertain.offRoute, true);
  assert.equal(uncertain.reroute, false);
  assert.equal(c.fix([65, 5], 8, {}, 5000).offRoute, true);
  assert.equal(c.fix([66, 5], 8).offRoute, false);
});

test('uncertain accepted locations do not establish off-route or arrival claims', () => {
  const c = clockTracker();
  c.tracker.setRoute({ line: [[0, 0], [100, 0]] });
  for (let i = 0; i < 5; i++) {
    const result = c.fix([50 + i, 80], 50);
    assert.equal(result.accepted, true);
    assert.equal(result.navigationConfident, false);
    assert.equal(result.offRoute, false);
    assert.equal(result.arrived, false);
  }
});

test('arrival requires physical endpoint proximity and consecutive accurate fresh fixes', () => {
  const c = clockTracker();
  c.tracker.setRoute({ line: [[0, 0], [100, 0]] });
  for (let i = 0; i < 3; i++) {
    const beyond = c.fix([150, 0]);
    assert.equal(beyond.remaining, 0);
    assert.equal(beyond.arrived, false);
  }
  for (let i = 0; i < 3; i++) assert.equal(c.fix([97, 4], 30, {}, 5000).arrived, false);
  assert.equal(c.fix([97, 4], 5).arrived, false);
  assert.equal(c.tracker.update({ point: [97, 4], accuracy: 5, timestamp: c.now }).reason, 'out_of_order');
  assert.equal(c.fix([98, 3], 5).arrived, false);
  assert.equal(c.fix([99, 2], 5).arrived, true);
});

test('circular heading smoothing crosses north correctly and null does not mean north', () => {
  const c = clockTracker();
  const first = c.fix([0, 0], 5, { heading: 350, speed: 1 });
  assert.equal(first.heading, 350);
  const north = c.fix([1, 0], 5, { heading: 10, speed: 1 });
  assert.ok(north.heading > 350 || north.heading < 10);
  const stationary = c.fix([1, 0], 5, { heading: null, speed: 0 });
  assert.equal(stationary.heading, north.heading);
  const derived = clockTracker();
  assert.equal(derived.fix([0, 0], 3, { heading: null, speed: null }).heading, null);
  const moving = derived.fix([0, -10], 3, { heading: null, speed: null }, 5000);
  assert.equal(moving.heading, 0);
  assert.equal(moving.speed, 2);
});

test('route changes retain the live fix, and reset removes GPS and route history', () => {
  const c = clockTracker();
  c.tracker.setRoute({ line: [[0, 0], [200, 0]] });
  c.fix([20, 0], 17, { heading: 90, speed: 1 });
  const nextRoute = c.tracker.setRoute({ line: [[20, 0], [20, 100]] });
  assert.deepEqual(nextRoute.position, [20, 0]);
  assert.equal(nextRoute.heading, 90);
  assert.equal(nextRoute.progress, 0);
  assert.equal(nextRoute.offRoute, false);
  assert.equal(nextRoute.arrived, false);
  const reset = c.tracker.reset();
  assert.equal(reset.position, null);
  assert.equal(reset.heading, null);
  assert.equal(reset.hasRoute, false);
  assert.equal(c.fix([1000, 1000], 17).accepted, true);
});
