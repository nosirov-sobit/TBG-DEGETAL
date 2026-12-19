/* GPS navigation maths. No permissions, storage, timers or network requests.
 * Route coordinates are east/south canvas units; distances and accuracy are metres.
 * Timestamps are Unix milliseconds; headings are clockwise degrees from north.
 * createTracker({metresPerUnit, now?}).setRoute({line, ds?, total?}); update(fix).
 * update keeps the raw position even off route. Progress is a route projection and
 * may decrease when the person turns back. setRoute resets route confirmation only;
 * reset clears the route and all GPS history. Rejected fixes never move the marker.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.GardenLiveNavigation = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function number(value) { return typeof value === 'number' && Number.isFinite(value); }
  function point(value) { return Array.isArray(value) && number(value[0]) && number(value[1]); }
  function distance(a, b, scale) { return Math.hypot(a[0] - b[0], a[1] - b[1]) * scale; }
  function degrees(value) { return ((value % 360) + 360) % 360; }
  function bearing(a, b) { return degrees(Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI); }
  function option(config, name, fallback, minimum) {
    return number(config[name]) && config[name] >= minimum ? config[name] : fallback;
  }

  function normaliseRoute(line, ds, scale) {
    if (!Array.isArray(line) || !line.length || !line.every(point)) return null;
    var path = line.map(function (p) { return [p[0], p[1]]; });
    var valid = Array.isArray(ds) && ds.length === path.length && ds[0] === 0;
    if (valid) {
      for (var i = 0; i < ds.length; i++) {
        if (!number(ds[i]) || ds[i] < 0 || (i && ds[i] < ds[i - 1])) { valid = false; break; }
      }
    }
    var cumulative = valid ? ds.slice() : [0];
    if (!valid) {
      for (var j = 1; j < path.length; j++) {
        cumulative.push(cumulative[j - 1] + distance(path[j - 1], path[j], scale));
      }
    }
    return { line: path, ds: cumulative, total: cumulative[cumulative.length - 1] };
  }

  function projection(route, location, scale, options) {
    var line = route.line, ds = route.ds;
    if (line.length === 1) {
      return {
        point: line[0].slice(), progress: 0, remaining: 0, total: 0,
        distance: distance(line[0], location, scale), crossTrack: distance(line[0], location, scale),
        segmentIndex: 0, t: 0, heading: null
      };
    }
    var candidates = [], nearest = null;
    for (var i = 0; i < line.length - 1; i++) {
      var a = line[i], b = line[i + 1], dx = b[0] - a[0], dy = b[1] - a[1];
      var lengthSquared = dx * dx + dy * dy;
      var t = lengthSquared ? Math.max(0, Math.min(1,
        ((location[0] - a[0]) * dx + (location[1] - a[1]) * dy) / lengthSquared)) : 0;
      var p = [a[0] + t * dx, a[1] + t * dy];
      var progress = ds[i] + t * (ds[i + 1] - ds[i]);
      var crossTrack = distance(p, location, scale);
      var candidate = {
        point: p, progress: progress, remaining: Math.max(0, route.total - progress),
        total: route.total, distance: crossTrack, crossTrack: crossTrack,
        segmentIndex: i, t: t, heading: lengthSquared ? bearing(a, b) : null
      };
      candidates.push(candidate);
      if (!nearest || crossTrack < nearest.distance - 0.000001) nearest = candidate;
    }
    // At intersecting or nearby paths, prefer a reachable part of the same route
    // if its distance fits the GPS uncertainty. Never force progress to increase.
    if (options && number(options.previousProgress)) {
      var previous = options.previousProgress;
      var jump = number(options.maxProgressJump) ? options.maxProgressJump : 25;
      var slack = number(options.continuitySlack) ? options.continuitySlack : 5;
      var local = null;
      candidates.forEach(function (candidate) {
        if (Math.abs(candidate.progress - previous) > jump || candidate.distance > nearest.distance + slack) return;
        if (!local || candidate.distance < local.distance - 0.01 ||
          (Math.abs(candidate.distance - local.distance) <= 0.01 &&
           Math.abs(candidate.progress - previous) < Math.abs(local.progress - previous))) local = candidate;
      });
      if (local) nearest = local;
    }
    return nearest;
  }

  function project(line, ds, location, metresPerUnit, options) {
    var scale = number(metresPerUnit) && metresPerUnit > 0 ? metresPerUnit : 1;
    if (!point(location)) return null;
    var route = normaliseRoute(line, ds, scale);
    return route ? projection(route, location, scale, options) : null;
  }

  function createTracker(config) {
    config = config || {};
    var scale = option(config, 'metresPerUnit', 1, 0.000001);
    var now = typeof config.now === 'function' ? config.now : Date.now;
    var limits = {
      maxAge: option(config, 'maxAgeMs', 30000, 0),
      maxFuture: option(config, 'maxFutureMs', 5000, 0),
      maxAccuracy: option(config, 'maxAccuracy', 60, 0),
      navigationAccuracy: option(config, 'maxNavigationAccuracy', 35, 0),
      maxSpeed: option(config, 'maxSpeed', 12, 0.1),
      offDistance: option(config, 'offRouteDistance', 20, 0),
      offAccuracyFactor: option(config, 'offRouteAccuracyFactor', 1, 0),
      offFixes: Math.ceil(option(config, 'offRouteFixes', 3, 1)),
      onDistance: option(config, 'onRouteDistance', 12, 0),
      onFixes: Math.ceil(option(config, 'onRouteFixes', 2, 1)),
      rerouteInterval: option(config, 'rerouteIntervalMs', 15000, 1000),
      arrivalRadius: option(config, 'arrivalRadius', 12, 0),
      arrivalRemaining: option(config, 'arrivalRemaining', 18, 0),
      arrivalAccuracy: option(config, 'arrivalMaxAccuracy', 20, 0),
      arrivalFixes: Math.ceil(option(config, 'arrivalFixes', 3, 1)),
      arrivalDuration: option(config, 'arrivalMinDurationMs', 1500, 0),
      headingAlpha: Math.min(1, option(config, 'headingAlpha', 0.35, 0)),
      headingSpeed: option(config, 'minHeadingSpeed', 0.5, 0),
      headingDistance: option(config, 'minHeadingDistance', 3, 0.1)
    };
    var route = null, last = null, projected = null, heading = null, speed = null;
    var headingAnchor = null, offRoute = false, arrived = false;
    var offCount = 0, onCount = 0, arrivalCount = 0, arrivalSince = null;
    var lastReroute = null, confident = false, endpointDistance = null;

    function clearConfirmation() {
      offCount = 0; onCount = 0; arrivalCount = 0; arrivalSince = null;
    }

    function state(accepted, reason, reroute) {
      return {
        accepted: accepted, reason: reason || null,
        position: last ? last.point.slice() : null,
        accuracy: last ? last.accuracy : null,
        timestamp: last ? last.timestamp : null,
        projectedPosition: projected ? projected.point.slice() : null,
        progress: projected ? projected.progress : 0,
        remaining: projected ? projected.remaining : (route ? route.total : 0),
        total: route ? route.total : 0,
        crossTrack: projected ? projected.crossTrack : null,
        segmentIndex: projected ? projected.segmentIndex : null,
        routeHeading: projected ? projected.heading : null,
        endpointDistance: endpointDistance,
        offRoute: offRoute, reroute: !!reroute, arrived: arrived,
        heading: heading, speed: speed,
        navigationConfident: confident, uncertain: !!last && !confident,
        hasRoute: !!route
      };
    }

    function reject(reason) {
      // A bad new sample cannot contribute to consecutive confident samples.
      // Old/cached samples are ignored entirely instead of disrupting good fixes.
      if (reason !== 'out_of_order' && reason !== 'stale_fix') clearConfirmation();
      return state(false, reason, false);
    }

    function setRoute(value) {
      route = value ? normaliseRoute(value.line, value.ds, scale) : null;
      projected = null; endpointDistance = null; offRoute = false; arrived = false;
      lastReroute = null; clearConfirmation();
      return state(false, null, false);
    }

    function reset() {
      route = null; last = null; projected = null; heading = null; speed = null;
      headingAnchor = null; offRoute = false; arrived = false; confident = false;
      lastReroute = null; endpointDistance = null; clearConfirmation();
      return state(false, null, false);
    }

    function update(value) {
      if (!value || !point(value.point) || !number(value.accuracy) || value.accuracy < 0) return reject('invalid_fix');
      var wallTime = now();
      var timestamp = value.timestamp == null ? wallTime : value.timestamp;
      if (!number(timestamp)) return reject('invalid_fix');
      if (wallTime - timestamp > limits.maxAge) return reject('stale_fix');
      if (timestamp - wallTime > limits.maxFuture) return reject('future_fix');
      if (last && timestamp <= last.timestamp) return reject('out_of_order');
      if (value.accuracy > limits.maxAccuracy) return reject('low_accuracy');
      var fix = { point: value.point.slice(0, 2), accuracy: value.accuracy, timestamp: timestamp };
      var moved = last ? distance(last.point, fix.point, scale) : 0;
      var elapsed = last ? (timestamp - last.timestamp) / 1000 : 0;
      if (last && moved > limits.maxSpeed * elapsed + last.accuracy + fix.accuracy + 5) return reject('implausible_jump');

      var reportedSpeed = number(value.speed) && value.speed >= 0 && value.speed <= 100 ? value.speed : null;
      var measuredSpeed = elapsed > 0 ? moved / elapsed : null;
      var meaningfulMove = last && moved >= Math.max(2, (last.accuracy + fix.accuracy) * 0.2);
      if (reportedSpeed !== null) speed = reportedSpeed;
      else if (meaningfulMove) speed = measuredSpeed;
      else if (speed !== null) speed *= 0.7;

      if (!headingAnchor || timestamp - headingAnchor.timestamp > 60000) headingAnchor = fix;
      var anchorDistance = distance(headingAnchor.point, fix.point, scale);
      var meaningfulHeading = anchorDistance >= Math.max(limits.headingDistance,
        (headingAnchor.accuracy + fix.accuracy) * 0.25);
      var candidateHeading = null;
      if (number(value.heading) && value.heading >= 0 &&
          (reportedSpeed === null || reportedSpeed >= limits.headingSpeed)) {
        candidateHeading = degrees(value.heading);
      } else if (meaningfulHeading && reportedSpeed !== 0) {
        candidateHeading = bearing(headingAnchor.point, fix.point);
        if (reportedSpeed === null) speed = anchorDistance / ((timestamp - headingAnchor.timestamp) / 1000);
      }
      if (candidateHeading !== null) {
        heading = heading === null ? candidateHeading : degrees(heading +
          limits.headingAlpha * (((candidateHeading - heading + 540) % 360) - 180));
      }
      if (meaningfulHeading) headingAnchor = fix;

      confident = fix.accuracy <= limits.navigationAccuracy;
      var reroute = false;
      if (route) {
        var previousProgress = projected ? projected.progress : null;
        projected = projection(route, fix.point, scale, {
          previousProgress: previousProgress,
          maxProgressJump: Math.max(20, moved * 2 + (fix.accuracy + (last ? last.accuracy : fix.accuracy)) * 0.5),
          continuitySlack: Math.min(12, Math.max(2, fix.accuracy * 0.5))
        });
        endpointDistance = distance(fix.point, route.line[route.line.length - 1], scale);
        var outside = projected.crossTrack > limits.offDistance + fix.accuracy * limits.offAccuracyFactor;
        var inside = projected.crossTrack <= limits.onDistance + fix.accuracy * 0.5;
        if (!confident) {
          clearConfirmation();
        } else if (outside) {
          offCount++; onCount = 0;
          if (offCount >= limits.offFixes) {
            if (!offRoute || lastReroute === null || timestamp - lastReroute >= limits.rerouteInterval) {
              reroute = true; lastReroute = timestamp;
            }
            offRoute = true;
          }
        } else if (inside) {
          onCount++; offCount = 0;
          if (onCount >= limits.onFixes) { offRoute = false; lastReroute = null; }
        } else {
          offCount = 0; onCount = 0;
        }

        var nearDestination = confident && !offRoute && fix.accuracy <= limits.arrivalAccuracy &&
          endpointDistance <= limits.arrivalRadius && projected.remaining <= limits.arrivalRemaining;
        if (!arrived && nearDestination) {
          if (!arrivalCount) arrivalSince = timestamp;
          arrivalCount++;
          if (arrivalCount >= limits.arrivalFixes && timestamp - arrivalSince >= limits.arrivalDuration) arrived = true;
        } else if (!nearDestination) {
          arrivalCount = 0; arrivalSince = null;
        }
      }
      last = fix;
      return state(true, null, reroute);
    }

    return { setRoute: setRoute, update: update, reset: reset,
      getState: function () { return state(false, null, false); } };
  }

  return { project: project, createTracker: createTracker };
});
