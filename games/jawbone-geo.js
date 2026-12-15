/* JAWBONE RIDGE — the geometry.
 *
 * Kept in its own file because it is the part that has to be right. An
 * Osborne Firefinder gives you a BEARING, not a position: a line running
 * out from a known tower. One line locates nothing. Two lines crossing
 * locate a fire, and how well they locate it depends entirely on the
 * angle they cross at.
 *
 * The two towers are real and so are their coordinates:
 *
 *   Smith Peak Lookout   37.8008 N, 120.1002 W, 3,855 ft (Jawbone Ridge quad)
 *   Duckwall Mountain    37.9688 N, 120.1196 W, 5,823 ft (Duckwall Mtn quad)
 *   North Mountain       37.9027 N, 119.8980 W, 5,725 ft (Cherry Lake South)
 *
 * North Mountain is the answer to the baseline problem. It stands 13.1
 * miles north-east of Smith Peak, well off the Smith-Duckwall line, so a
 * fire down the Tuolumne canyon that gives Smith and Duckwall a cut
 * angle of zero gives Smith and North a cut of 44 to 90 degrees. On that
 * axis it is the difference between a fix good to four and a half miles
 * and one good to a fifth of one. It is nineteen road miles into the
 * backcountry, though, and nobody there is taking a first-season kid's
 * word for anything until he has earned it.
 *
 * They sit 11.66 miles apart at 354.8 degrees true -- very nearly a
 * north-south baseline, with the Tuolumne River canyon in between and
 * Duckwall standing 1,968 feet higher, which is why the shot clears.
 *
 * That baseline is the game. A fire east or west of the line between the
 * towers gives two bearings crossing near a right angle and a tight fix.
 * A fire north or south ALONG that line gives two nearly parallel lines
 * and a fix you could not find with a map and a week. The worst axis runs
 * straight down the Tuolumne canyon, which is exactly where fires like to
 * be. None of that is invented; it falls out of where the towers are.
 */
(function (root) {
  'use strict';

  var R_MI = 3958.7613;              // earth radius, miles
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;

  var TOWERS = {
    smith: {
      id: 'smith', name: 'Smith Peak', lat: 37.8007605, lon: -120.1001862,
      elev: 3855, quad: 'Jawbone Ridge',
      note: 'Your tower. On the south rim, right on the brink of the canyon drop-off.'
    },
    north: {
      id: 'north', name: 'North Mountain', lat: 37.902701, lon: -119.897958,
      elev: 5725, quad: 'Cherry Lake South',
      note: 'Nineteen road miles out and properly in the backcountry. They do not answer a first-season tower for nothing.'
    },
    duckwall: {
      id: 'duckwall', name: 'Duckwall Mountain', lat: 37.968812, lon: -120.119630,
      elev: 5823, quad: 'Duckwall Mountain',
      note: 'North across the Tuolumne, on a hundred feet of 1935 steel.'
    }
  };

  // The Tuolumne-Mariposa county line runs essentially along the latitude
  // of the Smith Peak summit here -- the tower sits on it. South of that
  // is Mariposa, and a different sheriff, and a different dispatch.
  var COUNTY_LINE_LAT = 37.8007605;

  function toRad(d) { return d * D2R; }

  /* Great-circle distance in miles. */
  function distance(a, b) {
    var la1 = toRad(a.lat), la2 = toRad(b.lat);
    var dla = la2 - la1, dlo = toRad(b.lon - a.lon);
    var h = Math.sin(dla / 2) * Math.sin(dla / 2) +
            Math.cos(la1) * Math.cos(la2) * Math.sin(dlo / 2) * Math.sin(dlo / 2);
    return 2 * R_MI * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  /* Initial true bearing from a to b, degrees 0-360. */
  function bearing(a, b) {
    var la1 = toRad(a.lat), la2 = toRad(b.lat), dlo = toRad(b.lon - a.lon);
    var y = Math.sin(dlo) * Math.cos(la2);
    var x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dlo);
    return (Math.atan2(y, x) * R2D + 360) % 360;
  }

  /* Walk out along a bearing. Used to draw a shot across the panel. */
  function project(from, brgDeg, distMi) {
    var d = distMi / R_MI, br = toRad(brgDeg);
    var la1 = toRad(from.lat), lo1 = toRad(from.lon);
    var la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(br));
    var lo2 = lo1 + Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(la1),
                               Math.cos(d) - Math.sin(la1) * Math.sin(la2));
    return { lat: la2 * R2D, lon: ((lo2 * R2D + 540) % 360) - 180 };
  }

  /* Where two bearing lines cross. Standard spherical intersection: given
   * two points and a true bearing from each, find the point both lines
   * run through. Returns null when the lines are parallel, diverging, or
   * the crossing is behind one of the observers -- all of which are real
   * outcomes a lookout can produce, not errors. */
  function intersect(p1, brg1, p2, brg2) {
    var la1 = toRad(p1.lat), lo1 = toRad(p1.lon);
    var la2 = toRad(p2.lat), lo2 = toRad(p2.lon);
    var t13 = toRad(brg1), t23 = toRad(brg2);
    var dla = la2 - la1, dlo = lo2 - lo1;

    var d12 = 2 * Math.asin(Math.sqrt(
      Math.sin(dla / 2) * Math.sin(dla / 2) +
      Math.cos(la1) * Math.cos(la2) * Math.sin(dlo / 2) * Math.sin(dlo / 2)));
    if (d12 === 0) return null;

    var ta = Math.acos(Math.min(1, Math.max(-1,
      (Math.sin(la2) - Math.sin(la1) * Math.cos(d12)) / (Math.sin(d12) * Math.cos(la1)))));
    var tb = Math.acos(Math.min(1, Math.max(-1,
      (Math.sin(la1) - Math.sin(la2) * Math.cos(d12)) / (Math.sin(d12) * Math.cos(la2)))));
    var t12 = Math.sin(lo2 - lo1) > 0 ? ta : 2 * Math.PI - ta;
    var t21 = Math.sin(lo2 - lo1) > 0 ? 2 * Math.PI - tb : tb;

    var a1 = t13 - t12, a2 = t21 - t23;
    if (Math.sin(a1) === 0 && Math.sin(a2) === 0) return null;      // same line
    if (Math.sin(a1) * Math.sin(a2) < 0) return null;               // no crossing ahead

    var a3 = Math.acos(Math.min(1, Math.max(-1,
      -Math.cos(a1) * Math.cos(a2) + Math.sin(a1) * Math.sin(a2) * Math.cos(d12))));
    var d13 = Math.atan2(Math.sin(d12) * Math.sin(a1) * Math.sin(a2),
                         Math.cos(a2) + Math.cos(a1) * Math.cos(a3));
    var la3 = Math.asin(Math.min(1, Math.max(-1,
      Math.sin(la1) * Math.cos(d13) + Math.cos(la1) * Math.sin(d13) * Math.cos(t13))));
    var dlo13 = Math.atan2(Math.sin(t13) * Math.sin(d13) * Math.cos(la1),
                           Math.cos(d13) - Math.sin(la1) * Math.sin(la3));
    var lo3 = lo1 + dlo13;
    return { lat: la3 * R2D, lon: ((lo3 * R2D + 540) % 360) - 180 };
  }

  /* The angle the two shots cross at, 0-90. This is the whole quality
   * story: 90 is a crossing you can trust, and anything under about 20
   * means the lines are lying down next to each other and the fix slides
   * for miles along their length. */
  function cutAngle(b1, b2) {
    var d = Math.abs(((b1 - b2) % 180 + 180) % 180);
    return d > 90 ? 180 - d : d;
  }

  /* How far a fix can be wrong, in miles, given each tower's bearing
   * error and the angle the shots cross at. A half-degree error a dozen
   * miles out is about a tenth of a mile across the line of sight; the
   * crossing angle then multiplies that into the along-line direction. */
  function fixUncertainty(distMi, errDeg, cutDeg) {
    var across = distMi * Math.tan(toRad(Math.max(0.05, errDeg)));
    var cut = Math.max(2, cutDeg);
    return across / Math.sin(toRad(cut));
  }

  function county(pt) {
    return pt.lat < COUNTY_LINE_LAT ? 'Mariposa' : 'Tuolumne';
  }

  root.JawboneGeo = {
    TOWERS: TOWERS,
    COUNTY_LINE_LAT: COUNTY_LINE_LAT,
    distance: distance,
    bearing: bearing,
    project: project,
    intersect: intersect,
    cutAngle: cutAngle,
    fixUncertainty: fixUncertainty,
    county: county
  };
})(typeof window !== 'undefined' ? window : globalThis);
