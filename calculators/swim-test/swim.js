(function () {
  var M = window.RaceMath, C = window.Calc, $ = C.$, KEY = 'bg_calc_swim';
  var D = { unit: 'yd', d1: 400, t1: '7:00', d2: 200, t2: '3:20' }, s = C.load(KEY, D);
  if (s.unit !== 'm' && s.unit !== 'yd') s.unit = D.unit;
  if ([300, 400, 500, 800, 1000].indexOf(s.d1) < 0) s.d1 = D.d1; if ([100, 200, 300, 400].indexOf(s.d2) < 0) s.d2 = D.d2;
  // Training paces: seconds per 100 away from test pace. A coaching rule of thumb.
  var SETS = [['Easy', 12, 20, 'warmups, drills, recovery'], ['Endurance', 5, 10, 'long repeats: 3 x 400, 3 x 500'], ['Test pace', -1, 1, '10 x 100 with 20 seconds rest'], ['Fast', -6, -3, '8 x 50 with plenty of rest']];
  function draw() {
    var a = M.parse(s.t1), b = M.parse(s.t2), u = s.unit === 'yd' ? M.YARD : 1, msg = '', d1 = s.d1, d2 = s.d2;
    $('t1').setAttribute('aria-invalid', String(a == null)); $('t2').setAttribute('aria-invalid', String(b == null));
    document.querySelectorAll('[data-u]').forEach(function (e) { e.textContent = s.unit; });
    if (a == null || b == null) msg = 'Type each time as minutes and seconds, like 6:45.';
    else if (d1 === d2) msg = 'Pick two different distances.';
    else if ((d1 - d2) * (a - b) <= 0) msg = 'The longer swim has to take longer. Check the two times.';
    var slow = d1 > d2 ? [d1, a] : [d2, b], quick = d1 > d2 ? [d2, b] : [d1, a];
    if (!msg && quick[1] / quick[0] >= slow[1] / slow[0]) msg = 'Your short swim was no faster per 100 than your long one, so this can’t find your pace. One of them wasn’t all out. Try the short one again when you’re fresh.';
    $('err').textContent = msg; $('out').hidden = !!msg;
    if (msg) { $('dock').textContent = '–'; return; }
    var v = M.swimSpeed(quick[0] * u, quick[1], slow[0] * u, slow[1]), m100 = 100 / v, y100 = 100 * M.YARD / v, here = s.unit === 'yd' ? y100 : m100;
    $('p-m').textContent = M.clock(m100); $('p-y').textContent = M.clock(y100);
    $('dock').textContent = M.clock(here) + ' per 100 ' + s.unit;
    var gap = 100 * (slow[1] / slow[0]) - 100 * (quick[1] / quick[0]);
    $('say').textContent = 'At that pace, the 1.9 km swim of a 70.3 takes ' + M.clock(1900 / v) + ' in clear water. ' + (gap < 3 ? 'You held your pace well from the short swim to the long one, which suits distance racing.' : gap > 9 ? 'You slowed ' + Math.round(gap) + ' seconds per 100 from the short swim to the long one, so endurance swims will help you most.' : 'You slowed ' + Math.round(gap) + ' seconds per 100 from the short swim to the long one, which is normal.');
    var tb = $('sets'); tb.replaceChildren();
    SETS.forEach(function (r) {
      var tr = C.el('tr', r[0] === 'Test pace' ? 'on' : ''), td = C.el('td', '', r[0]); td.append(C.el('small', '', r[3])); tr.append(td);
      tr.append(C.el('td', '', M.clock(here + r[1]) + ' to ' + M.clock(here + r[2])), C.el('td', '', M.clock((here + r[1]) / 2) + ' to ' + M.clock((here + r[2]) / 2))); tb.append(tr);
    });
    plot(quick, slow, v / u); $('race').href = '/calculators/race-day/#css=' + m100.toFixed(1);
  }
  // Distance against time: the steepness of the line is the answer.
  function plot(q, w, v) {
    var W = Math.max(280, $('plot').clientWidth || 560), H = 230, L = 46, B = 34, T = 16, R = 18, X = w[1] * 1.12, Y = w[0] * 1.15, x = function (t) { return L + (W - L - R) * t / X; }, y = function (d) { return H - B - (H - B - T) * d / Y; }, c0 = q[0] - v * q[1], n = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(n, 'svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Distance against time for your two swims, with a line through both. The slope is your pace.');
    function add(t, a, txt) { var e = document.createElementNS(n, t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (txt != null) e.textContent = txt; svg.append(e); return e; }
    [0, q[0], w[0]].forEach(function (d) { add('line', { x1: L, x2: W - R, y1: y(d), y2: y(d), style: 'stroke:var(--mist)' }); add('text', { x: L - 8, y: y(d) + 4, 'text-anchor': 'end' }, d); });
    [q, w].forEach(function (p) { add('line', { x1: x(p[1]), x2: x(p[1]), y1: y(p[0]), y2: y(0), style: 'stroke:var(--mist)' }); add('text', { x: x(p[1]), y: H - 12, 'text-anchor': 'middle' }, M.clock(p[1])); });
    var t0 = Math.max(0, -c0 / v), t1 = X;
    add('line', { x1: x(t0), y1: y(c0 + v * t0), x2: x(t1), y2: y(Math.min(Y * 1.02, c0 + v * t1)), style: 'stroke:var(--c-swim);stroke-width:2;stroke-dasharray:6 5' });
    add('line', { x1: x(q[1]), y1: y(q[0]), x2: x(w[1]), y2: y(w[0]), style: 'stroke:var(--c-swim);stroke-width:3' });
    [q, w].forEach(function (p) { add('circle', { cx: x(p[1]), cy: y(p[0]), r: 6, style: 'fill:var(--c-swim);stroke:var(--cream);stroke-width:2' }); });
    add('text', { x: x((q[1] + w[1]) / 2) + 12, y: y((q[0] + w[0]) / 2) + 18, 'class': 'ink' }, (w[0] - q[0]) + ' ' + s.unit + ' in ' + M.clock(w[1] - q[1]));
    $('plot').replaceChildren(svg);
  }
  function fill() { $('d1').value = s.d1; $('d2').value = s.d2; $('t1').value = s.t1; $('t2').value = s.t2; }
  function go() { C.save(KEY, s); draw(); }
  fill(); C.seg('unit', s.unit, function (v) { s.unit = v; go(); });
  ['d1', 'd2'].forEach(function (k) { $(k).addEventListener('change', function () { s[k] = Number($(k).value); go(); }); });
  ['t1', 't2'].forEach(function (k) { $(k).addEventListener('input', function () { s[k] = $(k).value; go(); }); });
  $('copy').addEventListener('click', function () { C.copy($('copy'), C.link('/calculators/swim-test/', s)); });
  window.addEventListener('resize', draw);
  draw();
})();
