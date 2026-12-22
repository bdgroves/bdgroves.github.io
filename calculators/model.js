/* The math behind the race calculators. No page code in here, so it can be tested on its own:
   node calculators/model.test.js
   Metric inside: metres, seconds, kilograms, watts. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.RaceMath = make(); })(this, function () {
  var G = 9.80665, YARD = 0.9144, LB = 0.45359237, MILE = 1609.344;
  var RACE = { swim: 1900, bike: 90000, run: 21097.5 };

  /* Critical swim speed: the slope of distance against time through two hard swims
     (Wakayoshi and colleagues, 1992 and 1993). Metres per second. */
  function swimSpeed(d1, t1, d2, t2) { return (d2 - d1) / (t2 - t1); }

  /* Cycling: the power needed at a steady speed is rolling + climbing + air drag, less drivetrain loss
     (Martin and colleagues, 1998). Solved backwards for speed, since power is what a rider sets. */
  var AIR = 1.22, CRR = 0.005, DRIVE = 0.976, TOP = 60 / 3.6;
  function powerAt(v, mass, cda, grade) {
    var a = Math.atan(grade);
    return v * (0.5 * AIR * cda * v * v + mass * G * (CRR * Math.cos(a) + Math.sin(a))) / DRIVE;
  }
  function speedAt(watts, mass, cda, grade) {
    var lo = 0.2, hi = 40, i, mid;
    for (i = 0; i < 60; i++) { mid = (lo + hi) / 2; if (powerAt(mid, mass, cda, grade) > watts) hi = mid; else lo = mid; }
    return lo;
  }
  /* A course is its distance and total climbing. Half the climbing is laid out as 3% hills, with the same distance
     coming back down, held to 60 km/h; the rest is flat. Only half, because on rolling roads momentum carries a
     rider over the small rises. That share was set by the six 2018 Victoria rides in model.test.js: counting all
     838 m needs riders with a drag area near 0.20, half needs 0.26, which is a normal triathlon position. */
  var HILL = 0.03, COUNTED = 0.5;
  function bikeTime(o) {
    var climb = o.climb * COUNTED, up = Math.min(climb / HILL, o.dist / 2), flat = o.dist - 2 * up;
    var grade = up ? climb / up : 0;
    return up / speedAt(o.watts, o.mass, o.cda, grade) + flat / speedAt(o.watts, o.mass, o.cda, 0) + (up ? up / Math.min(TOP, speedAt(o.watts, o.mass, o.cda, -grade)) : 0);
  }

  /* Running: Riegel (1981). Time grows a little faster than distance. */
  function riegel(dist, time, to) { return time * Math.pow(to / dist, 1.06); }

  /* Weight and running: Cureton and colleagues loaded runners and measured 12-minute runs. 15% extra weight cost
     8% of the distance; 7.5% extra cost 5.1%. That is 0.5 to 0.7% of speed per 1% of weight; 0.6 is used here. */
  var RUN_PER_PCT = 0.6;
  function runAtWeight(time, from, to) {
    if (to <= from) return time * (1 - RUN_PER_PCT * (from / to - 1));
    return time / (1 - RUN_PER_PCT * (to / from - 1));
  }

  /* The whole day. cssPace is seconds per 100 m; runHalf is a fresh half marathon at the starting weight. */
  function race(o, weight) {
    var swim = RACE.swim / 100 * o.cssPace * (1 + o.open / 100);
    var watts = o.ftp * o.pct / 100;
    var bike = bikeTime({ watts: watts, mass: weight + o.gear, cda: o.cda, climb: o.climb, dist: RACE.bike });
    var fresh = runAtWeight(o.runHalf, o.weight, weight), run = fresh * (1 + o.off / 100);
    return { swim: swim, t1: o.t1, bike: bike, t2: o.t2, run: run, watts: watts, total: swim + o.t1 + bike + o.t2 + run };
  }

  function clock(s, long) {
    s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = function (n) { return (n < 10 ? '0' : '') + n; };
    return h || long ? h + ':' + p(m) + ':' + p(x) : m + ':' + p(x);
  }
  /* "6:05", "1:52:30" or "55" (minutes) to seconds; null if it isn't a time. */
  function parse(t) {
    var a = String(t).trim().split(':'); if (!a[0] || a.length > 3 || a.some(function (n) { return !/^\d{1,3}$/.test(n); })) return null;
    a = a.map(Number); if (a.slice(1).some(function (n) { return n > 59; })) return null;
    return a.length === 1 ? a[0] * 60 : a.length === 2 ? a[0] * 60 + a[1] : a[0] * 3600 + a[1] * 60 + a[2];
  }
  return { G: G, YARD: YARD, LB: LB, MILE: MILE, RACE: RACE, swimSpeed: swimSpeed, powerAt: powerAt, speedAt: speedAt, bikeTime: bikeTime, riegel: riegel, runAtWeight: runAtWeight, race: race, clock: clock, parse: parse };
});
