(function () {
  var M = window.RaceMath, C = window.Calc, $ = C.$, KEY = 'bg_calc_race';
  // Everything is kept metric; the page converts for display.
  var D = { u: 'us', w: 77.1, g: 72.6, css: 115, open: 3, ftp: 200, pct: 75, pos: 'clip', gear: 9, course: 'rolling', climb: 700, mode: 'race', rd: 10, rt: '55:00', tp: 320, off: 10, t1: 5, t2: 4 };
  // Drag areas in square metres. The triathlon position is the one that fits real Victoria rides; the others follow
  // the wind-tunnel gaps between positions.
  var POS = { hoods: ['Road bike, hands on the hoods', 0.37], drops: ['Road bike, hands in the drops', 0.32], clip: ['Road bike with clip-on aero bars', 0.29], tri: ['Triathlon bike, in the aero bars', 0.26] }, ORDER = ['hoods', 'drops', 'clip', 'tri'];
  var COURSE = { victoria: 838, flat: 250, rolling: 700, hilly: 1300 };
  var PARTS = [['swim', 'Swim', '--c-swim'], ['t1', 'Swim to bike', '--c-t'], ['bike', 'Bike', '--c-bike'], ['t2', 'Bike to run', '--c-t'], ['run', 'Run', '--c-run']];
  var s = C.load(KEY, D);
  if (!POS[s.pos]) s.pos = D.pos; if (s.u !== 'us') s.u = 'metric'; if (s.course !== 'custom' && !(s.course in COURSE)) s.course = 'custom'; if (s.mode !== 'pace') s.mode = 'race';
  if (s.course in COURSE) s.climb = COURSE[s.course];
  // A link can hold anything, so every number has to be in range before it is used.
  [['w', 35, 200], ['g', 35, 200], ['css', 50, 260], ['open', -5, 15], ['ftp', 50, 550], ['pct', 55, 90], ['gear', 5, 20], ['climb', 0, 3500], ['tp', 150, 720], ['off', 0, 30], ['t1', 0, 60], ['t2', 0, 60]].forEach(function (r) { if (!(s[r[0]] >= r[1] && s[r[0]] <= r[2])) s[r[0]] = D[r[0]]; });
  s.rd = [5, 8.0467, 10, 15, 21.0975].reduce(function (a, b) { return Math.abs(b - s.rd) < Math.abs(a - s.rd) ? b : a; });
  if (M.parse(s.rt) == null) { s.rt = D.rt; s.rd = D.rd; }
  var us = function () { return s.u === 'us'; }, round = function (v, p) { var k = Math.pow(10, p || 0); return Math.round(v * k) / k; };
  // id: [state key, to display, from display, low, high (metric), decimals, words]
  var NUM = {
    w: ['w', function (v) { return us() ? v / M.LB : v; }, function (v) { return us() ? v * M.LB : v; }, 35, 200, 1, 'your weight'],
    g: ['g', function (v) { return us() ? v / M.LB : v; }, function (v) { return us() ? v * M.LB : v; }, 35, 200, 1, 'the other weight'],
    ftp: ['ftp', function (v) { return v; }, function (v) { return v; }, 50, 550, 0, 'your FTP'],
    climb: ['climb', function (v) { return us() ? v / 0.3048 : v; }, function (v) { return us() ? v * 0.3048 : v; }, 0, 3500, 0, 'the climbing'],
    t1: ['t1', function (v) { return v; }, function (v) { return v; }, 0, 60, 0, 'the first change'],
    t2: ['t2', function (v) { return v; }, function (v) { return v; }, 0, 60, 0, 'the second change']
  }, bad = {};
  function pace(css) { return us() ? css * M.YARD : css; }
  function runPace(sec) { return us() ? sec * M.MILE / 1000 : sec; }
  function units() {
    document.querySelectorAll('[data-wt]').forEach(function (e) { e.textContent = us() ? 'lb' : 'kg'; });
    document.querySelectorAll('[data-ft]').forEach(function (e) { e.textContent = us() ? 'ft' : 'm'; });
    document.querySelectorAll('[data-sw]').forEach(function (e) { e.textContent = us() ? '/100 yd' : '/100 m'; });
    document.querySelectorAll('[data-mi]').forEach(function (e) { e.textContent = us() ? '/mile' : '/km'; });
  }
  function fill() {
    Object.keys(NUM).forEach(function (id) { var n = NUM[id]; $(id).value = round(n[1](s[n[0]]), n[5]); $(id).setAttribute('aria-invalid', 'false'); });
    bad = {}; $('css').value = M.clock(pace(s.css)); $('tp').value = M.clock(runPace(s.tp)); $('rt').value = s.rt; $('rd').value = String(s.rd);
    $('pos').value = s.pos; $('course').value = s.course; $('mode').value = s.mode;
    ['pct', 'open', 'off'].forEach(function (k) { $(k).value = s[k]; }); units();
  }
  function setup() {
    return { cssPace: s.css, open: s.open, ftp: s.ftp, pct: s.pct, gear: s.gear, cda: POS[s.pos][1], climb: s.climb, weight: s.w, off: s.off, t1: s.t1 * 60, t2: s.t2 * 60,
      runHalf: s.mode === 'race' ? M.riegel(s.rd * 1000, M.parse(s.rt), M.RACE.run) : M.riegel(3600 / s.tp * 1000, 3600, M.RACE.run) };
  }
  function wt(kg) { return us() ? round(kg / M.LB) + ' lb' : round(kg, 1) + ' kg'; }
  function mins(sec) { var m = Math.round(Math.abs(sec) / 60); return m < 1 ? 'less than a minute' : m + ' minute' + (m === 1 ? '' : 's'); }
  function draw() {
    $('o-pct').textContent = s.pct + '%, ' + Math.round(s.ftp * s.pct / 100) + ' W'; $('o-open').textContent = (s.open > 0 ? s.open + '% slower' : s.open < 0 ? -s.open + '% faster' : 'the same'); $('o-off').textContent = s.off + '% slower';
    $('by-race').hidden = s.mode !== 'race'; $('by-pace').hidden = s.mode === 'race';
    var keys = Object.keys(bad).filter(function (k) { return s.mode === 'race' ? k !== 'tp' : k !== 'rt'; });
    $('err').textContent = keys.length ? 'Check ' + keys.map(function (k) { return bad[k]; }).join(' and ') + '. The times below use the last good number.' : '';
    var o = setup(), a = M.race(o, s.w), two = Math.abs(s.w - s.g) >= 0.3, b = M.race(o, s.g), max = Math.max(a.total, two ? b.total : 0);
    $('total').textContent = M.clock(a.total, true); $('at').textContent = 'at ' + wt(s.w); $('dock').textContent = M.clock(a.total, true);
    $('second').hidden = !two; $('total2').textContent = M.clock(b.total, true); $('at2').textContent = 'at ' + wt(s.g) + (two ? ', ' + mins(a.total - b.total) + (b.total < a.total ? ' sooner' : ' later') : '');
    var say = 'You’d average ' + Math.round(a.watts) + ' watts on the bike.';
    if (two) say += ' Going from ' + wt(s.w) + ' to ' + wt(s.g) + ' changes the bike by ' + mins(a.bike - b.bike) + ' and the run by ' + mins(a.run - b.run) + ', if you keep your power and fitness.';
    if (s.course === 'victoria') { var spare = Math.min(4200 - a.swim, 19800 - a.swim - a.t1 - a.bike, 30600 - a.total); say += spare > 0 ? ' You’d make all three cutoffs in the 2023 athlete guide.' : ' That misses a cutoff in the 2023 athlete guide (swim 1:10, end of bike 5:30, finish 8:30).'; }
    $('say').textContent = say;
    var bars = $('bars'); bars.replaceChildren();
    [[a, wt(s.w)]].concat(two ? [[b, wt(s.g)]] : []).forEach(function (r) {
      var box = C.el('div'), who = C.el('div', 'who'); who.append(C.el('span', '', 'At ' + r[1]), C.el('b', '', M.clock(r[0].total, true))); var bar = C.el('div', 'bar'); bar.setAttribute('aria-hidden', 'true'); bar.style.width = 100 * r[0].total / max + '%';
      PARTS.forEach(function (p) { var x = C.el('span'); x.style.flex = r[0][p[0]] + ' 0 0'; x.style.background = 'var(' + p[2] + ')'; x.title = p[1] + ' ' + M.clock(r[0][p[0]]); bar.append(x); }); box.append(who, bar); bars.append(box);
    });
    var perSwim = function (r) { return M.clock(pace(r.swim / 19)) + (us() ? '/100 yd' : '/100 m'); }, perBike = function (r) { return round(us() ? M.RACE.bike / M.MILE / (r.bike / 3600) : 90 / (r.bike / 3600), 1) + (us() ? ' mph' : ' km/h'); }, perRun = function (r) { return M.clock(runPace(r.run / 21.0975)) + (us() ? '/mile' : '/km'); }, per = { swim: perSwim, bike: perBike, run: perRun };
    $('h1').textContent = 'At ' + wt(s.w); $('h2').textContent = 'At ' + wt(s.g); $('h2').hidden = !two;
    var tb = $('splits'); tb.replaceChildren();
    PARTS.concat([['total', 'Finish']]).forEach(function (p) {
      var tr = C.el('tr', p[0] === 'total' ? 'sum' : ''); tr.append(C.el('td', '', p[1]));
      (two ? [a, b] : [a]).forEach(function (r) { var td = C.el('td', '', M.clock(r[p[0]], p[0] === 'total' || r[p[0]] >= 3600)); if (per[p[0]]) td.append(C.el('small', '', per[p[0]](r))); tr.append(td); }); tb.append(tr);
    });
    levers(o, a);
  }
  // Change one thing at a time and see what the finish does.
  function levers(o, a) {
    var kg = us() ? 10 * M.LB : 5, i = ORDER.indexOf(s.pos), L = [['Lose ' + (us() ? '10 lb' : '5 kg'), M.race(o, s.w - kg)], ['Add 10 watts to your FTP', M.race(Object.assign({}, o, { ftp: o.ftp + 10 }), s.w)]];
    if (i < 3) L.push([['', 'Ride in the drops', 'Fit clip-on aero bars and stay in them', 'Ride a triathlon bike'][i + 1], M.race(Object.assign({}, o, { cda: POS[ORDER[i + 1]][1] }), s.w)]);
    if (s.off >= 3) L.push(['Fade 3% less on the run', M.race(Object.assign({}, o, { off: o.off - 3 }), s.w)]);
    L.push(['Swim 5 seconds per 100 faster', M.race(Object.assign({}, o, { cssPace: o.cssPace - 5 / (us() ? M.YARD : 1) }), s.w)]);
    L = L.map(function (r) { return [r[0], a.total - r[1].total]; }).sort(function (x, y) { return y[1] - x[1]; });
    var box = $('lev'); box.replaceChildren();
    L.forEach(function (r) { var t = C.el('div', 't'), f = C.el('span'); f.style.width = 100 * Math.max(0, r[1]) / L[0][1] + '%'; t.append(f); box.append(C.el('span', '', r[0]), C.el('b', '', M.clock(Math.max(0, r[1]))), t); });
  }
  function go() { C.save(KEY, s); draw(); }
  fill();
  C.seg('u', s.u, function (v) { s.u = v; fill(); go(); });
  Object.keys(NUM).forEach(function (id) {
    $(id).addEventListener('input', function () {
      var n = NUM[id], v = $(id).value === '' ? NaN : n[2](Number($(id).value)), ok = isFinite(v) && v >= n[3] && v <= n[4]; $(id).setAttribute('aria-invalid', String(!ok));
      if (ok) { delete bad[id]; s[n[0]] = v; if (id === 'climb') { s.course = 'custom'; $('course').value = 'custom'; } } else bad[id] = n[6]; go();
    });
  });
  // Paces and times typed as m:ss
  [['css', function (t) { return us() ? t / M.YARD : t; }, 50, 260, 'your swim pace'], ['tp', function (t) { return us() ? t * 1000 / M.MILE : t; }, 150, 720, 'your run pace']].forEach(function (r) {
    $(r[0]).addEventListener('input', function () { var t = M.parse($(r[0]).value), v = t == null ? NaN : r[1](t), ok = v >= r[2] && v <= r[3]; $(r[0]).setAttribute('aria-invalid', String(!ok)); if (ok) { delete bad[r[0]]; s[r[0]] = v; } else bad[r[0]] = r[4]; go(); });
  });
  function raceTime() { var t = M.parse($('rt').value), k = t / s.rd, ok = t != null && k >= 140 && k <= 900; $('rt').setAttribute('aria-invalid', String(!ok)); if (ok) { delete bad.rt; s.rt = $('rt').value.trim(); } else bad.rt = 'your race time'; }
  $('rt').addEventListener('input', function () { raceTime(); go(); });
  $('rd').addEventListener('change', function () { s.rd = Number($('rd').value); $('rt').focus(); raceTime(); go(); });
  $('mode').addEventListener('change', function () { s.mode = $('mode').value; go(); }); $('pos').addEventListener('change', function () { s.pos = $('pos').value; go(); });
  $('course').addEventListener('change', function () { s.course = $('course').value; if (s.course in COURSE) { s.climb = COURSE[s.course]; $('climb').value = round(NUM.climb[1](s.climb)); delete bad.climb; $('climb').setAttribute('aria-invalid', 'false'); } go(); });
  ['pct', 'open', 'off'].forEach(function (k) { $(k).addEventListener('input', function () { s[k] = Number($(k).value); go(); }); });
  $('copy').addEventListener('click', function () { C.copy($('copy'), C.link('/calculators/race-day/', Object.keys(s).reduce(function (o, k) { o[k] = typeof s[k] === 'number' ? round(s[k], 4) : s[k]; return o; }, {}))); });
  $('reset').addEventListener('click', function () { C.forget(KEY); s = Object.assign({}, D); fill(); document.querySelectorAll('#u button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === s.u)); }); draw(); });
  draw();
})();
