/* Crater Lake, unmade. Needs THREE r128, OrbitControls, weight.js and window.CRATER (data.js).
   Grid cells are 20 m. World units are km, y is up. Heights are metres above sea level. */
(function () {
'use strict';
var D = window.CRATER, N = D.N, CELL = D.cell / 1000, SURF = D.surf, FLOOR = D.hyp[0][0], VMAX = D.hyp[D.hyp.length - 1][2];
var EX = 1.5, PEAK = 3660, ROCK = 2400, YEARS = 740;
var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
var $ = function (i) { return document.getElementById(i); };
var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
var ss = function (a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
var nf = function (v, d) { return v.toLocaleString('en-US', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); };
var ft = function (m) { return nf(m * 3.28084); };
var mY = function (m) { return (m - 1200) / 1000 * EX; };
var S = { view: 'story', t: 100, lvl: FLOOR, top: PEAK, te: 23, labels: true, spot: null };
var z, lakeMask, tcone, hrim, missing = 0;

/* ---------- story clock: 0-22 mountain, 22-44 eruption and collapse, 44-50 empty, 50-100 filling ---------- */
function volOf(L) { var h = D.hyp, i = 0; if (L <= FLOOR) return 0; while (i < h.length - 2 && h[i + 1][0] < L) i++; return h[i][2] + (h[i + 1][2] - h[i][2]) * clamp((L - h[i][0]) / (h[i + 1][0] - h[i][0]), 0, 1); }
function areaOf(L) { var h = D.hyp, i = 0; if (L <= FLOOR) return 0; while (i < h.length - 2 && h[i + 1][0] < L) i++; return h[i][1] + (h[i + 1][1] - h[i][1]) * clamp((L - h[i][0]) / (h[i + 1][0] - h[i][0]), 0, 1); }
function levelOf(V) { var h = D.hyp, i = 0; if (V <= 0) return FLOOR - 5; while (i < h.length - 2 && h[i + 1][2] < V) i++; return h[i][0] + (h[i + 1][0] - h[i][0]) * clamp((V - h[i][2]) / (h[i + 1][2] - h[i][2]), 0, 1); }
function timed() { return S.view === 'story' || S.view === 'weight'; }
function stand() { return 1 - ss(32, 44, S.t); }                       // how much of the mountain is left
function level() { return S.view === 'drain' ? S.lvl : S.view === 'mountain' ? SURF : levelOf(clamp((S.t - 50) / 50, 0, 1) * VMAX); }
function plume() { return S.view === 'story' ? ss(21, 26, S.t) * (1 - ss(42, 47, S.t)) : 0; }
function yearNow() { return clamp((S.t - 50) / 50, 0, 1) * YEARS; }
var T80 = 50 + 50 * volOf(SURF - 80) / VMAX;
function skyline(t) { return t < 32 ? PEAK : t < 44 ? PEAK + (FLOOR - PEAK) * ss(32, 44, t) : t < 50 ? FLOOR : Math.max(FLOOR, levelOf((t - 50) / 50 * VMAX)); }

/* ---------- words ---------- */
var STAGES = { story: [[8, 'The mountain'], [30, 'Eruption'], [47, 'Empty caldera'], [T80, 'Last island eruption'], [100, 'Today']], drain: [[SURF, 'Full'], [SURF - 80, '80 m down'], [1600, 'Half empty'], [FLOOR, 'Drained']], mountain: [[2700, 'Low guess'], [PEAK, 'Best estimate, 3,660 m'], [3900, 'High guess']] };
STAGES.weight = STAGES.story;
function story() {
  var t = S.t, L = level();
  if (S.view === 'mountain') return ['Before 7,700 years ago', 'The mountain that is not there', 'Slide the summit up and down. The glowing shell continues the slopes that still stand outside the rim. Geologists put the top near 12,000 feet, or about 3,660 m.'];
  if (S.view === 'drain') return [L <= FLOOR + 2 ? 'Drained' : nf(SURF - L) + ' m below today', L <= FLOOR + 2 ? 'The bottom of the deepest lake in the U.S.' : 'Pull the plug', L <= FLOOR + 2 ? 'Wizard Island turns out to be only the tip of a much larger volcano. Merriam Cone, in the north, probably never reached the surface.' : 'Lower the water and drowned volcanoes appear: first the shoulders of Wizard Island, then the central platform, then Merriam Cone.'];
  if (S.view === 'weight') return t < 22 ? ['Before', 'A mountain at rest', 'The crust has long since settled under Mount Mazama. We measure from here.'] : t < 50 ? ['7,700 years ago', 'The weight comes off', 'Lose a mountaintop and the crust lifts. The blue dome is the ground springing up.'] : ['About ' + nf(yearNow()) + ' years after', 'Then a lake presses back', 'Water refills the hole, but it weighs far less than the rock that left. The ground stays high.'];
  if (t < 22) return ['Before 7,700 years ago', 'Mount Mazama', 'A cluster of overlapping volcanoes, about 420,000 years in the making. The summit stood near 12,000 feet.'];
  if (t < 32) return ['7,700 years ago', 'The biggest eruption in a million Cascade years', 'Ash and pumice rose about 50 km. The volcano threw out about 50 cubic kilometers of magma.'];
  if (t < 44) return ['7,700 years ago', 'The mountain falls in', 'With the magma chamber emptied, nothing held the summit up. It dropped into the space below.'];
  if (t < 50) return ['Just after', 'An empty, steaming pit', 'What was left was a caldera about 8 km wide and more than a kilometer deep. No river runs into it.'];
  if (t < 99.5) return ['About ' + nf(yearNow()) + ' years after', Math.abs(t - T80) < 3 ? 'Wizard Island goes quiet' : 'Filled by rain and snow', Math.abs(t - T80) < 3 ? 'Wizard Island stopped erupting when the lake was 80 m lower than now. Lava that met the water froze into a different kind of rock, which marks the old level.' : 'Only rain and snow fed the lake. Estimates of the filling time run from about 420 to 740 years. This clock uses the slow one.'];
  return ['Today', 'A lake with no way in or out', 'Rain and snow add water. Evaporation and a leaky layer in the northeast wall take it away. The two balance, so the lake holds its level.'];
}
function row(k, v, u, s) { return '<div><dt>' + k + '</dt><dd><b>' + v + '</b> ' + u + (s ? '<small>' + s + '</small>' : '') + '</dd></div>'; }
function metres(v) { v = Math.abs(v); return v >= 1 ? '<b>' + nf(v, 1) + '</b> m' : v >= .01 ? '<b>' + nf(v * 100) + '</b> cm' : '<b>0</b> cm'; }
function panel() {
  var s = story(), L = level(), V = volOf(L), h;
  if (!tour.on) { $('when').textContent = s[0]; $('ttl').textContent = s[1]; $('say').textContent = s[2]; }
  if (S.view === 'mountain') h = row('Summit', nf(S.top), 'm', ft(S.top) + ' ft') + row('Above today’s lake', nf(S.top - SURF), 'm') + row('Missing rock', nf(missing), 'km³') + row('The lake would fit in it', nf(missing / VMAX, 1), 'times');
  else if (S.view === 'weight') h = row('Rock removed', nf(missing * ROCK / 1000 * (1 - stand())), 'billion tonnes') + row('Water added', nf(V, 1), 'billion tonnes') + '<div><dt>Ground ' + (sagNow > 0.005 ? 'pressed down' : 'lifted') + '</dt><dd>' + metres(sagNow) + '</dd></div>';
  else if (S.view === 'story' && S.t < 44) h = row('Summit', nf(skyline(S.t)), 'm', ft(skyline(S.t)) + ' ft');
  else h = row('Lake surface', V ? nf(L) : '–', V ? 'm' : S.view === 'drain' ? 'no water left' : 'no lake yet', V ? ft(L) + ' ft' : '') + row('Greatest depth', nf(Math.max(0, L - FLOOR)), 'm', ft(Math.max(0, L - FLOOR)) + ' ft') + row('Water', nf(V, 1), 'km³', nf(V / VMAX * 100) + '%') + row('Area', nf(areaOf(L), 1), 'km²');
  $('stats').innerHTML = h; $('stiff').hidden = S.view !== 'weight'; if (S.view === 'weight') stiffText(); spotText();
}
function stiffText() {
  $('te').value = S.te; $('te-v').textContent = S.te + ' km thick'; $('te-n').textContent = S.te < 19 ? 'A thin, warm plate, which may suit volcano country. It moves more, close to the load.' : S.te <= 27 ? 'The value found at Lake Bonneville. Hot crust here may well be thinner.' : 'A thick, stiff plate. It hardly moves.';
  $('b-r').style.width = clamp(Math.abs(sagNow) / 80 * 100, .6, 100) + '%'; $('b-rv').innerHTML = metres(sagNow); $('b-l').textContent = sagNow > .005 ? 'Here, down' : 'Here, up';
}

/* ---------- timeline ---------- */
function rng() { return timed() ? [0, 100, .5] : S.view === 'drain' ? [FLOOR, SURF, 1] : [2600, 3900, 10]; }
function getT() { return timed() ? S.t : S.view === 'drain' ? S.lvl : S.top; }
function setT(v) { if (timed()) S.t = v; else if (S.view === 'drain') S.lvl = v; else S.top = v; }
function frac(v) { var r = rng(), f = (v - r[0]) / (r[1] - r[0]); return S.view === 'drain' ? 1 - f : f; }
function curve(v) { if (timed()) return 96 - (skyline(v) - 1200) / 2600 * 92; if (S.view === 'drain') return 96 - volOf(v) / VMAX * 88; return 96 - (v - 2600) / 1300 * 80; }
function drawChart() {
  var r = rng(), p = [], i, v; for (i = 0; i <= 200; i++) { v = r[0] + (r[1] - r[0]) * i / 200; p.push([frac(v) * 1000, curve(v)]); } p.sort(function (a, b) { return a[0] - b[0]; });
  var d = 'M' + p.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L'); $('c-line').setAttribute('d', d); $('c-area').setAttribute('d', d + 'L1000 100L0 100Z');
  $('e0').textContent = timed() ? 'Mountain. Not to scale in time' : S.view === 'drain' ? 'Full' : '2,600 m'; $('e1').textContent = timed() ? 'Today. The line is the height of summit, then lake' : S.view === 'drain' ? 'Drained. The line is water left' : '3,900 m summit';
  var e = $('range'); e.min = r[0]; e.max = r[1]; e.step = r[2]; e.style.direction = S.view === 'drain' ? 'rtl' : 'ltr'; $('rlab').textContent = timed() ? 'Moment in the story' : S.view === 'drain' ? 'Lake level in meters' : 'Summit height in meters';
  var box = $('stages'); box.textContent = ''; STAGES[S.view].forEach(function (s) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = s[1]; b.dataset.v = s[0]; b.onclick = function () { stopPlay(); endTour(); glide(s[0]); say(); }; box.appendChild(b); });
}
function cursor() {
  var v = getT(); $('cur').style.left = clamp(frac(v), 0, 1) * 100 + '%'; $('cur').firstChild.style.top = clamp(curve(v), 0, 100) + '%'; $('range').value = v;
  $('range').setAttribute('aria-valuetext', story()[0] + ', ' + story()[1]);
  Array.prototype.forEach.call($('stages').children, function (b) { b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.v - v) < (timed() ? .6 : 3))); });
}
var live; function say() { clearTimeout(live); live = setTimeout(function () { var s = story(); $('live').textContent = s.join('. '); }, 1200); }
var play = null, gl = null;
function stopPlay() { play = null; gl = null; $('play').textContent = '▶'; $('play').setAttribute('aria-label', 'Play'); }
function glide(v, sec) { if (still) { setT(v); apply(); return; } gl = { a: getT(), b: v, t: 0, d: sec || 2.4 }; }
$('play').onclick = function () {
  if (play) return stopPlay(); endTour(); gl = null; var r = rng(), to = S.view === 'drain' ? r[0] : r[1], fr = S.view === 'drain' ? r[1] : r[0]; if (Math.abs(getT() - to) < 1) setT(fr);
  play = { to: to, r: (to - fr) / (timed() ? 26 : 12) }; $('play').textContent = '❚❚'; $('play').setAttribute('aria-label', 'Pause');
};
$('range').oninput = function (e) { stopPlay(); endTour(); setT(+e.target.value); apply(); say(); };

/* ---------- scene ---------- */
var R, scene, cam, ctl, U, terrain, water, ghost, ash, fab, sagNow = 0, loadKey = '', ready = false, AIRC = new THREE.Color(), DAY = new THREE.Color(0xcdd9e8), ASHC = new THREE.Color(0x4a4442), DARK = new THREE.Color(0x070914);
function wx(x) { return (x - N / 2) * CELL; }
function at(a, x, y) { return a[clamp(y | 0, 0, N - 1) * N + clamp(x | 0, 0, N - 1)]; }
function pixels(url) { return fetch(url).then(function (r) { if (!r.ok) throw Error(url); return r.blob(); }).then(function (b) { return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); }).then(function (im) { var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0); return c; }); }
function decode(c) { var p = c.getContext('2d').getImageData(0, 0, N, N).data, i; z = new Float32Array(N * N); lakeMask = new Uint8Array(N * N); for (i = 0; i < z.length; i++) { z[i] = (p[i * 4] * 256 + p[i * 4 + 1]) / 16 + 1200; lakeMask[i] = p[i * 4 + 2] > 127 ? 1 : 0; } }
function noise(x, y) { return Math.sin(x * 1.7 + Math.sin(y * 2.3)) * .5 + Math.sin(y * 3.1 + x * 1.1) * .3 + Math.sin(x * 5.3 - y * 4.1) * .2; }
function cones() { // rebuild the summit from the slopes outside the rim
  tcone = new Float32Array(N * N); hrim = new Float32Array(N * N);
  for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var dx = x - D.cx, dy = y - D.cy, r = Math.hypot(dx, dy) * 20; if (r > 5600) continue; var q = (Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI) * 180 - .5, i = Math.floor(q), f = q - i, a = (i + 180) % 180, b = (i + 181) % 180, R0 = D.rimr[a] * (1 - f) + D.rimr[b] * f, t = 1 - r / R0; if (t <= 0) continue; var az = q / 180 * 6.2832; hrim[y * N + x] = D.rimh[a] * (1 - f) + D.rimh[b] * f + (Math.abs(Math.sin(az * 4.5 + t * 1.3)) + .6 * Math.abs(Math.sin(az * 10.5 - t * 2))) * -150 * t * (1 - t) * 2 + noise(dx * .05, dy * .05) * 40 * t * (1 - t) * 4; tcone[y * N + x] = t; }
}
function coneAt(i, top) { return tcone[i] > 0 ? Math.max(z[i], hrim[i] + (top - hrim[i]) * Math.pow(tcone[i], 1.18)) : z[i]; }
function measure() { var s = 0; for (var i = 0; i < z.length; i++) if (tcone[i] > 0) s += coneAt(i, S.view === 'mountain' ? S.top : PEAK) - z[i]; missing = s * 400 / 1e9; }

var HEAD = 'precision highp float;uniform highp sampler2D uZ,uG,uK;uniform vec3 uAir;uniform float uL,uT,uM,uTop,uN,uCt,uPl;varying vec2 vUv;varying vec3 vP;float zz(vec2 u){return texture2D(uZ,u).r+1880.;}\n';
var AIR = 'vec3 air(vec3 c){float g=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(g)*vec3(.3,.36,.56)+c*.16,uN);c=mix(c,vec3(g)*vec3(.6,.55,.52),uPl*.72);return mix(c,uAir,smoothstep(38.,90.,distance(cameraPosition,vP))*.8*(1.-uN));}\n';
var CONE = 'attribute vec2 aC;varying float vC,vH;float cone(float zt){return aC.y>0.?max(zt,aC.x+(uTop-aC.x)*pow(aC.y,1.18)):zt;}';
function mat(v, f, o) { return new THREE.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: HEAD + v, fragmentShader: HEAD + AIR + f, side: THREE.DoubleSide }, o || {})); }
var PASS = 'void main(){vUv=uv;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}';
var KM1 = 'float ky(float m){return (m-1200.)/1000.*' + EX.toFixed(2) + ';}';

function grid(x0, y0, w, n) { // square patch of the raster as a mesh with cone attributes
  var p = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), c = new Float32Array(n * n * 2), id = new Uint32Array((n - 1) * (n - 1) * 6), k = 0;
  for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var x = x0 + i / (n - 1) * (w - 1), y = y0 + j / (n - 1) * (w - 1), q = j * n + i, s = (y | 0) * N + (x | 0); p[q * 3] = wx(x + .5); p[q * 3 + 1] = z[s]; p[q * 3 + 2] = wx(y + .5); uv[q * 2] = (x + .5) / N; uv[q * 2 + 1] = (y + .5) / N; c[q * 2] = hrim[s]; c[q * 2 + 1] = tcone[s]; if (i < n - 1 && j < n - 1) { id[k++] = q; id[k++] = q + n; id[k++] = q + 1; id[k++] = q + 1; id[k++] = q + n; id[k++] = q + n + 1; } }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aC', new THREE.BufferAttribute(c, 2)); g.setIndex(new THREE.BufferAttribute(id, 1)); return g;
}
function build(ground) {
  R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); if (!R.capabilities.isWebGL2) throw Error('webgl2');
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); $('gl').appendChild(R.domElement); scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(34, 1, .2, 500);
  ctl = new THREE.OrbitControls(cam, R.domElement); ctl.enableDamping = !still; ctl.dampingFactor = .09; ctl.minDistance = 3; ctl.maxDistance = 190; ctl.maxPolarAngle = 1.5;
  var h = new Uint16Array(N * N), i; for (i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(z[i] - 1880); var tz = new THREE.DataTexture(h, N, N, THREE.RedFormat, THREE.HalfFloatType); tz.minFilter = tz.magFilter = THREE.LinearFilter; tz.needsUpdate = true;
  var tg = new THREE.CanvasTexture(ground); tg.flipY = false; tg.anisotropy = R.capabilities.getMaxAnisotropy();
  var kb = new Uint8Array(N * N); for (i = 0; i < kb.length; i++) kb[i] = lakeMask[i] * 255; var tk = new THREE.DataTexture(kb, N, N, THREE.RedFormat, THREE.UnsignedByteType); tk.minFilter = tk.magFilter = THREE.LinearFilter; tk.unpackAlignment = 1; tk.needsUpdate = true;
  U = { uK: { value: tk }, uZ: { value: tz }, uG: { value: tg }, uAir: { value: AIRC }, uL: { value: SURF }, uT: { value: 0 }, uM: { value: 0 }, uTop: { value: PEAK }, uN: { value: 0 }, uCt: { value: 0 }, uPl: { value: 0 } };

  terrain = new THREE.Mesh(grid(0, 0, N, 521), mat(CONE + KM1 + 'void main(){vUv=uv;float zt=position.y,m=cone(zt);float h=mix(zt,m,uM);vC=aC.y>0.?smoothstep(0.,60.,h-zt):0.;vH=h;vP=vec3(position.x,ky(h),position.z);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
    'varying float vC,vH;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}' +
    'void main(){vec3 c=texture2D(uG,vUv).rgb;if(vC>.001){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(n.y<0.)n=-n;float li=.42+.75*max(dot(n,normalize(vec3(-.55,.62,-.5))),0.);float f=vn(vP.xz*3.)*.6+vn(vP.xz*9.)*.4;vec3 rk=mix(vec3(.33,.3,.28),vec3(.5,.45,.41),f);rk=mix(rk,vec3(.27,.33,.27),smoothstep(2500.,2150.,vH+f*200.));float sn=smoothstep(2560.,2860.,vH+f*420.-160.)*smoothstep(.45,.68,n.y);vec3 m=mix(rk,vec3(.93,.95,.98),sn)*li*1.15;c=mix(c,m,vC);}' +
    'if(uCt>0.&&vC<.01){float zt=zz(vUv);float q=zt/100.;float l=1.-smoothstep(.6,1.7,abs(fract(q+.5)-.5)/max(fwidth(q),1e-4));float ins=step(zt,1880.)*step(length(vP.xz-vec2(' + wx(D.cx).toFixed(3) + ',' + wx(D.cy).toFixed(3) + ')),5.6);c=mix(c,vec3(.75,.93,1.),l*ins*uCt*.4*step(uL,zt));}' +
    'gl_FragColor=vec4(air(c),1.);}', { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  terrain.frustumCulled = false; scene.add(terrain);
  // sides and base of the block
  var sp = [], si = [], ring = [], base = -.9, k; for (k = 0; k < N; k += 4) ring.push([k, 0]); for (k = 0; k < N; k += 4) ring.push([N - 1, k]); for (k = N - 1; k > 0; k -= 4) ring.push([k, N - 1]); for (k = N - 1; k > 0; k -= 4) ring.push([0, k]); ring.push([0, 0]);
  ring.forEach(function (q, r) { var x = wx(q[0] + .5), y = wx(q[1] + .5); sp.push(x, mY(at(z, q[0], q[1])), y, x, base, y); if (r) { var a = r * 2; si.push(a - 2, a - 1, a, a, a - 1, a + 1); } });
  var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si);
  scene.add(new THREE.Mesh(sg, mat('void main(){vP=position;vUv=vec2(0.);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', 'void main(){float b=.5+.5*sin(vP.y*24.+sin(vP.x*.7+vP.z*.6)*1.4);vec3 c=mix(vec3(.3,.27,.27),vec3(.46,.41,.39),clamp(vP.y/2.+.3,0.,1.))*(.88+.14*b);gl_FragColor=vec4(air(c),1.);}')));
  var bot = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ color: 0x0b0d18, side: THREE.DoubleSide })); bot.rotation.x = -Math.PI / 2; bot.position.y = base; scene.add(bot);
  // water
  var wg = new THREE.PlaneGeometry(11.2, 11.2); wg.rotateX(-Math.PI / 2); (function () { var p = wg.attributes.position, u = wg.attributes.uv; for (var i = 0; i < p.count; i++) { p.setX(i, p.getX(i) + wx(D.cx)); p.setZ(i, p.getZ(i) + wx(D.cy)); u.setXY(i, p.getX(i) / 26 + .5, p.getZ(i) / 26 + .5); } })();
  water = new THREE.Mesh(wg, mat(PASS, 'void main(){float zt=zz(vUv);if(zt>uL||texture2D(uK,vUv).r<.2)discard;float d=uL-zt;vec3 c=mix(vec3(.22,.62,.68),vec3(.02,.2,.55),1.-exp(-d/26.));c=mix(c,vec3(.012,.07,.3),1.-exp(-d/230.));vec2 p=vP.xz*16.;float r=sin(p.x*1.7+uT*.8+sin(p.y*1.3))*sin(p.y*2.1-uT*.6+sin(p.x*.9));vec3 v=normalize(cameraPosition-vP);vec3 hv=normalize(v+normalize(vec3(-.5,.62,-.6)));c+=vec3(.9,.95,1.)*pow(max(dot(normalize(vec3(r*.006,1.,r*.005)),hv),0.),110.)*.3;c=mix(c,vec3(.62,.75,.92),pow(1.-max(v.y,0.),4.)*.45);float s=1.-smoothstep(0.,1.6,d/max(fwidth(zt),.05));c=mix(c,vec3(.8,.95,.97),s*.55);vec3 nc=mix(vec3(.05,.4,.7),vec3(.02,.12,.42),1.-exp(-d/200.))+vec3(.5,.95,1.)*s;c=mix(air(c),nc,uN);gl_FragColor=vec4(c,mix(.72,.985,smoothstep(0.,30.,d)));}', { transparent: true }));
  scene.add(water);
  // glowing shell of the lost summit
  ghost = new THREE.Mesh(grid(Math.round(D.cx - 285), Math.round(D.cy - 285), 570, 230), mat(CONE + KM1 + 'void main(){vUv=uv;float m=cone(position.y);vH=m;vC=aC.y;vP=vec3(position.x,ky(m)+.01,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
    'varying float vC,vH;void main(){float zt=zz(vUv);if(vC<.004||vH-zt<8.)discard;vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));vec3 v=normalize(cameraPosition-vP);float f=pow(1.-abs(dot(n,v)),1.6);float q=vH/100.;float w=max(fwidth(q),1e-4);float l=1.-smoothstep(.5,1.5,abs(fract(q+.5)-.5)/w);float q5=vH/500.;float b=1.-smoothstep(.8,2.,abs(fract(q5+.5)-.5)/max(fwidth(q5),1e-4));float sc=exp(-abs(fract(vH/900.-uT*.12)-.5)*26.);vec3 c=mix(vec3(1.,.5,.2),vec3(1.,.9,.7),smoothstep(2200.,3700.,vH));gl_FragColor=vec4(c,clamp(.07+f*.42+l*.38+b*.45+sc*.25,0.,.92));}', { transparent: true, depthWrite: false }));
  ghost.frustumCulled = false; ghost.renderOrder = 5; scene.add(ghost);
  // ash column
  var pn = 5200, pp = new Float32Array(pn * 3); for (i = 0; i < pn; i++) { pp[i * 3] = Math.random(); pp[i * 3 + 1] = Math.random(); pp[i * 3 + 2] = Math.random(); }
  var ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  ash = new THREE.Points(ag, mat(KM1 + 'varying float vA,vK,vS;uniform float uPx;void main(){float k=fract(position.x+uT*.075);float a=position.y*6.2832+k*5.;float up=pow(k,.62);float um=smoothstep(.55,1.,k);float r=.35+k*1.7*(.4+position.z)+um*um*(3.+position.z*9.);float y=ky(3300.)*uM+ky(1700.)*(1.-uM)+up*13.+um*(position.z-.5)*2.2;vec3 p=vec3(' + wx(D.cx).toFixed(3) + '+cos(a)*r+k*k*3.,y,' + wx(D.cy).toFixed(3) + '+sin(a)*r);vK=k;vS=position.z;vA=uPl*smoothstep(0.,.03,k)*(1.-smoothstep(.82,1.,k));vP=p;vUv=vec2(0.);vec4 q=viewMatrix*vec4(p,1.);gl_PointSize=(.55+k*2.3)*(.6+position.y*.7)*uPx/-q.z;gl_Position=projectionMatrix*q;}',
    'varying float vA,vK,vS;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float li=.55+.45*dot(normalize(vec3(q.x,-q.y,sqrt(1.-d))),normalize(vec3(-.5,.7,.4)));vec3 c=mix(vec3(.24,.21,.2),vec3(.62,.58,.55),vS*.5+vK*.5)*li;c+=vec3(1.,.38,.08)*exp(-vK*13.)*1.3;gl_FragColor=vec4(c,(1.-d)*vA*.62);}', { transparent: true, depthWrite: false }));
  U.uPx = { value: 900 }; ash.material.uniforms = U; ash.frustumCulled = false; ash.renderOrder = 6; scene.add(ash);
  fab = new Weight.Fabric(scene, { y0: -19, perMetre: 4, full: 3.6 });
}

/* ---------- weight ---------- */
function press(force) {
  if (!fab || S.view !== 'weight') return; var key = Math.round(S.t * (play || gl || tour.on ? 1 : 2)) + '/' + S.te; if (key === loadKey && !force) return; loadKey = key;
  var q = Weight.blank(), st = 8, a = st * st * 400, L = level(), gone = 1 - stand(), list = [], n = 0;
  for (var y = 4; y < N; y += st) for (var x = 4; x < N; x += st) { var i = y * N + x; if (!(tcone[i] > 0)) continue; var rock = (coneAt(i, PEAK) - z[i]) * gone * ROCK, wat = lakeMask[i] && L > z[i] ? (L - z[i]) * 1000 : 0; if (rock < 1 && !wat) continue; Weight.put(q, wx(x), wx(y), (wat - rock) * a); n++; if (wat && n % 5 === 0) list.push([wx(x), mY(L) - .03, wx(y), .35 + wat / 1.2e6]); else if (rock > 1e5 && n % 5 === 2) list.push([wx(x), mY(z[i]) - .05, wx(y), -.2 - rock / 7e6]); }
  sagNow = fab.setLoad(q, S.te); fab.setBeams(list);
}

/* ---------- cameras ---------- */
var VIEW = { story: [[15, 11, 17], [.2, 1.1, .4]], drain: [[7.5, 9, 10.5], [.1, .4, .3]], mountain: [[13, 6.5, 17], [.1, 1.5, .3]], weight: [[34, 13, 54], [0, -8, 0]] }, ERUPT = [[24, 8, 34], [0, 6.2, 0]];
var ct = null, far = false;
function fly(c, sec) { var k = innerWidth <= 820 ? 1.45 : 1, t = new THREE.Vector3().fromArray(c[1]), p = new THREE.Vector3().fromArray(c[0]).sub(t).multiplyScalar(k).add(t); if (still || !sec) { cam.position.copy(p); ctl.target.copy(t); ctl.update(); ct = null; return; } ct = { p0: cam.position.clone(), t0: ctl.target.clone(), p: p, t: t, k: 0, d: sec }; }
function turn(a, b) { ct = null; var s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)); s.theta += a; s.phi = clamp(s.phi + b, .05, ctl.maxPolarAngle); cam.position.copy(ctl.target).add(new THREE.Vector3().setFromSpherical(s)); }
function zoom(f) { ct = null; var o = cam.position.clone().sub(ctl.target); o.setLength(clamp(o.length() * f, ctl.minDistance, ctl.maxDistance)); cam.position.copy(ctl.target).add(o); }
function pan(x, y) { ct = null; var a = ctl.getAzimuthalAngle(), v = new THREE.Vector3(x * Math.cos(a) + y * Math.sin(a), 0, -x * Math.sin(a) + y * Math.cos(a)).multiplyScalar(cam.position.distanceTo(ctl.target) * .05); cam.position.add(v); ctl.target.add(v); }
function size() { var e = $('gl'), w = e.clientWidth, h = e.clientHeight; if (!w || !R) return; R.setSize(w, h, false); cam.aspect = w / h; if (innerWidth > 820) cam.setViewOffset(w, h, -165, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); U.uPx.value = h * R.getPixelRatio() * 1.63; }

/* ---------- spots and labels ---------- */
function hit(cx, cy) { var r = $('gl').getBoundingClientRect(), v = new THREE.Vector3((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2, .5).unproject(cam), o = cam.position, d = v.sub(o).normalize(), L = level(); for (var t = 0; t < 120; t += .025) { var x = (o.x + d.x * t) / CELL + N / 2, y = (o.z + d.z * t) / CELL + N / 2, h = o.y + d.y * t; if (h < -2) return null; if (x < 0 || y < 0 || x >= N || y >= N) continue; var g = at(z, x, y); if (at(lakeMask, x, y) && L > g) g = L; if (h <= mY(g)) return { x: x, y: y }; } return null; }
function setSpot(s) { S.spot = s; $('spot').hidden = !s; spotText(); }
function spotText() {
  var s = S.spot; if (!s || !z) return; var h = at(z, s.x, s.y), lk = at(lakeMask, s.x, s.y), i = (s.y | 0) * N + (s.x | 0), up = tcone[i] > 0 ? coneAt(i, PEAK) - h : 0;
  $('spot').innerHTML = '<p><b>' + (s.name || 'This spot') + '</b>, ' + (lk ? 'lake floor at ' : 'ground at ') + nf(h) + ' m (' + ft(h) + ' ft). ' + (lk ? 'It lies under <b>' + nf(SURF - h) + ' m</b> of water today.' : '') + '</p><p>' + (up > 20 ? 'Before the collapse, about ' + nf(up) + ' m of mountain stood above this point.' : 'This ground was outside the collapse. It is still here.') + '</p>';
}
var LB = [];
function makeLabels() {
  D.places.forEach(function (p) { var e = document.createElement('div'); e.textContent = p.name; $('labels').appendChild(e); LB.push({ e: e, p: p }); var o = document.createElement('option'); o.value = p.id; o.textContent = p.name; $('place').appendChild(o); });
  var s = document.createElement('div'); s.className = 'tag'; $('labels').appendChild(s); LB.push({ e: s, spot: 1 }); var t = document.createElement('div'); t.className = 'tag'; $('labels').appendChild(t); LB.push({ e: t, peak: 1 });
}
function placeLabels() {
  var w = $('gl').clientWidth, h = $('gl').clientHeight, v = new THREE.Vector3(), used = [], o = cam.position, L = level(), up = timed() ? stand() : 0;
  LB.forEach(function (l) {
    var on, x, y, g; if (l.peak) { on = S.view === 'mountain'; if (on) { v.set(wx(D.cx), mY(S.top) + .45, wx(D.cy)); l.e.textContent = 'Lost summit, ' + nf(S.top) + ' m'; } }
    else { var q = l.spot ? S.spot : l.p; on = l.spot ? !!q && !q.name && S.view !== 'weight' : S.labels && S.view !== 'weight'; if (on) { x = q.x; y = q.y; g = at(z, x, y); if (at(lakeMask, x, y) && L > g) { if (!l.spot && L - g > 5) on = false; g = L; } if (up > .02 && tcone[(y | 0) * N + (x | 0)] > .02) on = false; if (l.spot) l.e.textContent = at(lakeMask, x, y) ? nf(SURF - at(z, x, y)) + ' m deep' : nf(at(z, x, y)) + ' m'; v.set(wx(x), mY(g) + .06, wx(y)); } }
    if (on && !l.peak) for (var k = 1; k < 40 && on; k++) { var f = k / 60, a = v.x + (o.x - v.x) * f, b = v.y + (o.y - v.y) * f, c = v.z + (o.z - v.z) * f, gx = a / CELL + N / 2, gy = c / CELL + N / 2; if (gx > 0 && gy > 0 && gx < N && gy < N && mY(at(z, gx, gy)) > b + .05) on = false; }
    if (on) { v.project(cam); var sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h; if (v.z > 1 || sx < 0 || sy < 0 || sx > w - 20 || sy > h) on = false; if (on && l.p) { for (var i = 0; i < used.length; i++) if (Math.abs(used[i][0] - sx) < 105 && Math.abs(used[i][1] - sy) < 19) on = false; if (on) used.push([sx, sy]); } if (on) l.e.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + (sy - 11).toFixed(1) + 'px)'; }
    l.e.style.display = on ? '' : 'none';
  });
}

/* ---------- state to screen ---------- */
function apply() {
  if (!ready) { cursor(); panel(); return; } var w = S.view === 'weight', L = level(), pl = plume();
  if (S.view === 'story' && !tour.on && (play || gl)) { var er = S.t > 19 && S.t < 39; if (er !== far) { far = er; fly(er ? ERUPT : VIEW.story, 2.2); } }
  U.uL.value = L; U.uM.value = timed() ? stand() : 0; U.uTop.value = S.view === 'mountain' ? S.top : PEAK; U.uN.value = w ? 1 : 0; U.uPl.value = pl; U.uCt.value = S.view === 'drain' ? 1 : 0; if (S.view === 'mountain') measure();
  water.visible = L > FLOOR; water.position.y = mY(L) + .003; ghost.visible = S.view === 'mountain'; ash.visible = pl > .01; fab.group.visible = w; AIRC.copy(w ? DARK : DAY); if (pl) AIRC.lerp(ASHC, pl * .85); R.setClearColor(AIRC); press(); cursor(); panel(); keep();
}
function legend() { $('key').innerHTML = { story: '<span class="f" style="--c:#0b2f86">Lake</span><span class="f" style="--c:#7d736c">Rebuilt mountain, my estimate</span>', drain: '<span style="--c:#9fd8f0">Every 100 m of depth</span>', mountain: '<span class="f" style="--c:#ff9a55">Lost summit, lines every 100 m</span>', weight: '<span class="f" style="--c:#ff8c40">Weight lifted off</span><span class="f" style="--c:#5bdcff">Water pushing down</span><span class="g u">Crust, lifted further as it brightens</span>' }[S.view]; }
function setView(v, cams, sec) {
  if (play) stopPlay(); gl = null; var was = S.view; S.view = v; if (v === 'mountain' || was === 'mountain') measure(); if (v === 'mountain' && was !== 'mountain') S.top = PEAK; if (v !== 'mountain' && z) { var k = S.top; S.top = PEAK; measure(); S.top = k; }
  document.querySelectorAll('nav button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); }); document.body.classList.toggle('night', v === 'weight'); ctl.maxPolarAngle = v === 'weight' ? 2.1 : 1.5; $('pick').hidden = v === 'weight'; if (v === 'weight') $('spot').hidden = true; else $('spot').hidden = !S.spot;
  far = false; drawChart(); legend(); fly(cams || VIEW[v], sec == null ? 1.8 : sec); loadKey = ''; apply(); try { history.replaceState(null, '', '#' + v); } catch (e) { /* optional */ }
}

/* ---------- tour ---------- */
var tour = { on: false, i: 0, t: 0, hold: false };
var TOUR = [
  { v: 'story', from: 2, to: 18, c: [[16, 7, 20], [0, 2, 0]], d: 8, w: 'Before 7,700 years ago', h: 'Start with a mountain', p: 'Mount Mazama rose to about 12,000 feet. Glaciers had carved its sides.' },
  { v: 'story', from: 21, to: 31, c: ERUPT, d: 10, w: '7,700 years ago', h: 'It empties itself', p: 'The eruption column climbed about 50 km. Ash fell across much of the Northwest.' },
  { v: 'story', from: 31, to: 48, c: [[15, 11, 18], [0, 1.4, 0]], d: 10, w: 'The collapse', h: 'And drops into the hole', p: 'With the magma gone, the summit lost its support and fell in. That made the bowl.' },
  { v: 'story', from: 50, to: 100, c: [[11, 9, 14], [0, .8, .2]], d: 12, w: 'Up to 740 years', h: 'Snow does the rest', p: 'No river feeds it. Rain and snow alone filled the hole with 18.7 cubic kilometers of water.' },
  { v: 'drain', from: SURF, to: FLOOR, c: [[5.5, 6.5, 8.5], [.1, .2, .1]], d: 13, w: 'Pull the plug', h: 'Volcanoes under the water', p: 'Eruptions went on while the lake filled. Wizard Island made it to the surface. Merriam Cone did not.' },
  { v: 'weight', from: 12, to: 100, c: [[30, 17, 54], [0, -8, 0]], d: 15, w: 'The hidden part', h: 'The ground came up', p: 'Losing the summit let the crust rise by a few meters in this model. The lake pressed back only a little.' },
  { v: 'mountain', from: PEAK, to: PEAK, c: [[12, 5.5, 16], [.1, 1.6, .3]], d: 9, w: 'Today', h: 'Look for what is missing', p: 'Stand on the rim and look up, not down. The summit was more than a kilometer and a half above the water.' }];
function step(i) { if (i >= TOUR.length) return endTour(); var s = TOUR[i]; tour.on = true; tour.i = i; tour.t = 0; if (s.v !== S.view) setView(s.v, s.c, 3); else fly(s.c, 3); setT(still ? s.to : s.from); $('when').textContent = s.w; $('ttl').textContent = s.h; $('say').textContent = s.p; $('live').textContent = s.w + '. ' + s.h + '. ' + s.p; tourUi(); apply(); }
function tourUi() { $('tour').textContent = !tour.on ? 'Take the tour' : tour.hold ? 'Resume tour' : still ? 'Tour ' + (tour.i + 1) + ' of ' + TOUR.length : 'Pause tour'; $('next').hidden = $('end').hidden = !tour.on; }
function endTour() { if (!tour.on) return; tour.on = false; tour.hold = false; tourUi(); panel(); }
$('tour').onclick = function () { if (!ready) return; if (!tour.on) { stopPlay(); setSpot(null); tour.hold = false; step(0); } else if (!still) { tour.hold = !tour.hold; tourUi(); } };
$('next').onclick = function () { tour.hold = false; step(tour.i + 1); }; $('end').onclick = endTour;

/* ---------- loop ---------- */
var last = 0;
function frame(now) {
  requestAnimationFrame(frame); var dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden) return; if (!still) U.uT.value = now / 1000;
  if (ct) { ct.k += dt / ct.d; var k = ss(0, 1, ct.k); cam.position.lerpVectors(ct.p0, ct.p, k); ctl.target.lerpVectors(ct.t0, ct.t, k); if (ct.k >= 1) ct = null; }
  if (tour.on && !tour.hold && !still) { var s = TOUR[tour.i]; tour.t += dt; setT(s.from + (s.to - s.from) * ss(1.5, s.d - 2, tour.t)); if (!ct) { var o = cam.position.clone().sub(ctl.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * .03); cam.position.copy(ctl.target).add(o); } apply(); if (tour.t > s.d) step(tour.i + 1); }
  else if (gl) { gl.t += dt / gl.d; setT(gl.a + (gl.b - gl.a) * ss(0, 1, gl.t)); if (gl.t >= 1) { setT(gl.b); gl = null; } apply(); }
  else if (play) { var v = getT() + dt * play.r; if ((play.r > 0) === (v >= play.to)) { setT(play.to); stopPlay(); apply(); say(); } else { setT(v); apply(); } }
  ctl.update(); document.querySelector('#north i').style.transform = 'rotate(' + ctl.getAzimuthalAngle() + 'rad)'; if (S.view === 'weight') fab.tick(dt, now / 1000, still); placeLabels(); R.render(scene, cam);
}

/* ---------- wiring ---------- */
function wire() {
  document.querySelectorAll('nav button').forEach(function (b) { b.onclick = function () { endTour(); setView(b.dataset.view); say(); }; });
  $('te').oninput = function (e) { S.te = +e.target.value; press(true); panel(); keep(); };
  $('t-lab').onclick = function (e) { S.labels = !S.labels; e.currentTarget.setAttribute('aria-pressed', String(S.labels)); }; $('t-reset').onclick = function () { fly(VIEW[S.view], 1); }; $('t-in').onclick = function () { zoom(.8); }; $('t-out').onclick = function () { zoom(1.25); };
  $('place').onchange = function (e) { var p = D.places.filter(function (q) { return q.id === e.target.value; })[0]; if (!p) return setSpot(null); endTour(); if (p.id === 'merriam' && S.view !== 'drain') { setView('drain', null, 0); S.lvl = FLOOR; apply(); } setSpot({ x: p.x, y: p.y, name: p.name }); var t = [wx(p.x), mY(at(z, p.x, p.y)), wx(p.y)]; fly([[t[0] + 4, t[1] + 3.4, t[2] + 5], t], 1.6); $('live').textContent = $('spot').textContent; };
  var dn = null, el = R.domElement; el.addEventListener('pointerdown', function (e) { dn = [e.clientX, e.clientY, e.button]; ct = null; if (tour.on && !still) { tour.hold = true; tourUi(); } });
  el.addEventListener('pointerup', function (e) { if (dn && !dn[2] && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 5 && S.view !== 'weight') { $('place').value = ''; setSpot(hit(e.clientX, e.clientY)); } dn = null; }); el.addEventListener('wheel', function () { ct = null; }, { passive: true });
  $('gl').addEventListener('keydown', function (e) { var s = e.shiftKey, k = e.key, m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (m) s ? pan(m[0], m[1]) : turn(m[0] * .1, m[1] * .07); else if (k === '+' || k === '=') zoom(.88); else if (k === '-' || k === '_') zoom(1.14); else if (k === 'Home') fly(VIEW[S.view], 1); else if (k === 'Enter' && S.view !== 'weight') { var v = ctl.target.clone().project(cam), r = $('gl').getBoundingClientRect(); setSpot(hit(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height)); $('live').textContent = $('spot').textContent; } else return; e.preventDefault(); });
  addEventListener('hashchange', function () { var v = location.hash.slice(1); if (VIEW[v] && v !== S.view) { endTour(); setView(v); } }); new ResizeObserver(size).observe($('gl'));
}
$('about-open').onclick = function () { $('about').showModal(); }; $('about-close').onclick = function () { $('about').close(); };
var hot = window.claude && window.claude.hot; function keep() { if (hot && hot.snapshot) hot.snapshot(function () { return { s: S }; }); }
function start(saved) {
  if (saved && saved.s) Object.assign(S, saved.s); var h = location.hash.slice(1); if (VIEW[h]) S.view = h; drawChart(); cursor(); panel(); legend();
  Promise.all([pixels('height.png'), pixels('ground.jpg')]).then(function (c) { decode(c[0]); cones(); measure(); build(c[1]); size(); makeLabels(); wire(); ready = true; $('msg').hidden = true; setView(S.view, null, 0); requestAnimationFrame(frame); })
    .catch(function (e) { console.error(e); $('msg').textContent = 'The 3D map could not start in this browser. It needs WebGL 2. The timeline and lake numbers still work.'; });
}
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
