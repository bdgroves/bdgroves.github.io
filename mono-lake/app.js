/* Mono Lake, lifted. Needs THREE r128, OrbitControls and window.MONO (data.js).
   Grid cells are 40 m. World units are km, y is up. Levels are feet on the lake gauge datum. */
(function () {
'use strict';
var D = window.MONO, W = D.W, H = D.H, LV = D.levels, Y0 = D.y0, Y1 = Y0 + LV.length - 1;
var EX = 3, KM = 0.0003048, L41 = 6417, GOAL = 6392, ICE = 7070, ICEMAX = 7150, NEVER = 7300;
var SLAB_EX = 60, SLAB_Y = 10.5, YR_H = 0.055, YR_Y = 3.2;
var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
var $ = function (i) { return document.getElementById(i); };
var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
var nf = function (v, d) { return v.toLocaleString('en-US', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); };
var ftY = function (ft) { return (ft - 6200) * KM * EX; };
var S = { view: 'lake', year: Y1, ice: ICE, goal: false, labels: true, lines: true, cut: false, spot: null, te: 23 };
var zft, jft;

function deep() { return S.view === 'ice-age' || S.view === 'weight'; }
function night() { return S.view === 'weight'; }
var fab, sagNow = 0, loadKey = '';
function gt(L) { return hyp(L, 2) * 1.23348e-6; } // acre-feet to billion tonnes of water
function metres(v) { return v >= 1 ? '<b>' + nf(v, 1) + '</b> m' : v >= .01 ? '<b>' + nf(v * 100, v < .1 ? 1 : 0) + '</b> cm' : '<b>' + nf(v * 1000) + '</b> mm'; }
function levelAt(y) { var i = clamp(y - Y0, 0, LV.length - 1), k = Math.min(LV.length - 2, Math.floor(i)); return LV[k] + (LV[k + 1] - LV[k]) * (i - k); }
function level() { return deep() ? S.ice : S.goal ? GOAL : levelAt(S.year); }
function hyp(L, c) { var h = D.hyp, i = 0; while (i < h.length - 2 && h[i + 1][0] < L) i++; return h[i][c] + (h[i + 1][c] - h[i][c]) * (L - h[i][0]) / (h[i + 1][0] - h[i][0]); }

/* ---------- words ---------- */
var STAGES = {
  years: [[1850, '1850'], [1919, '1919 high'], [1941, '1941 diversion'], [1981, '1981 low'], [1994, '1994 ruling'], [2026, '2026'], ['goal', 'Target 6,392 ft']],
  ice: [[6382, 'Today'], [6677, '2,035 m'], [6873, '2,095 m'], [ICE, '2,155 m high stand'], [ICEMAX, 'Map limit']]
};
function story() {
  var y = Math.round(S.year), L = level();
  if (night()) return [nf(L) + ' ft', L > 6900 ? 'How hard a lake can press' : L < 6440 ? 'Today, barely a dimple' : 'Pressing down', L < 6440 ? 'The modern lake still bends the crust, but only by centimeters. Raise the water to feel the Ice Age load come on.' : 'Each beam is lake water pushing on the crust. The glowing sheet is the crust itself, bending. Hot rock below flows out of the way.'];
  if (deep()) {
    var t = L >= 7145 ? ['As high as this map goes', 'Older shorelines sit higher still. At about 2,196 m the lake would spill over the basin’s southeast rim.'] :
      Math.abs(L - ICE) < 6 ? ['Lake Russell', 'The last great high stand came about 13,000 radiocarbon years ago, roughly 15,500 calendar years. Black Point, a volcano that erupted under this lake, is fully submerged.'] :
      Math.abs(L - 6873) < 4 || Math.abs(L - 6677) < 4 ? ['A mapped shoreline', 'Waves cut a bench at this level as the big lake rose or fell. The source gives no date for it.'] :
      L < 6430 ? ['The small lake we know', 'Raise the water to see how much of the basin it once filled. The old shorelines still show as rings on the northeast plain.'] :
      ['Filling the basin', 'Drag along the curve. It shows how fast the lake spreads as it rises.'];
    return [nf(L) + ' ft', t[0], t[1]];
  }
  if (S.goal) return ['The state’s target', '6,392 feet', 'California set this level in 1994 to protect the lake. On December 1, 2026 the water stood at 6,381.7 feet, 10.3 feet short.'];
  if (S.view === 'missing') return [y, y < 1948 && L >= L41 ? 'Nothing missing yet' : 'The water that left', y < 1948 && L >= L41 ? 'The lake is at or above its 1941 level. Move the timeline forward to watch the rust slab grow.' : 'The rust slab is what the lake held in 1941 and does not hold in ' + y + '. Below it is the water that remains, with the true shape of the lake floor.'];
  if (S.view === 'years') return [y, '177 lakes, one per year', 'Each sheet is the lake on October 1. 1850 is at the bottom. Rust layers are low years, and the waist is the diversion era.'];
  if (y === 1919) return [y, 'The highest on record', 'The gauge peaked at 6,428 feet in July 1919 after a run of wet years.'];
  if (y >= 1938 && y <= 1946) return [y, 'Los Angeles taps the creeks', 'In 1941 the city began sending the lake’s feeder streams south. The lake stood at 6,417 feet.'];
  if (y >= 1977 && y <= 1982) return [y, 'Half the lake is gone', 'Negit Island became joined to the shore, and coyotes reached the gull colony. The record low, about 6,372 feet, came in the winter of 1981 to 1982.'];
  if (y >= 1994 && y <= 1996) return [y, 'The ruling', 'In 1994 the State Water Board limited diversions and set a target of 6,392 feet.'];
  if (y === Y1) return [y, 'Mono Lake today', 'The rust ring was lake bed in 1941. Three decades after the ruling, the lake is about halfway back from its low to the target.'];
  if (y < 1912) return [y, 'Before the gauge', 'Early levels are estimates from scattered observations and rainfall records.'];
  if (y < 1938) return [y, 'A natural swing', 'With no aqueduct yet, the lake rose and fell with the snowpack.'];
  if (y < 1977) return [y, 'The long fall', 'The lake drops in most years as its streams go to the aqueduct.'];
  if (y < 1994) return [y, 'Low and salty', 'A few wet winters lift the lake. Drought takes it back down.'];
  return [y, 'A slow, uneven climb', 'Wet winters raise the lake and dry runs lower it. It has not yet reached 6,392 feet.'];
}
function row(k, v, u, s) { return '<div><dt>' + k + '</dt><dd><b>' + v + '</b> ' + u + (s ? '<small>' + s + '</small>' : '') + '</dd></div>'; }
function panel() {
  var s = story(), L = level(), a = hyp(L, 1), v = hyp(L, 2);
  if (!tour.on) { $('when').textContent = s[0]; $('ttl').textContent = s[1]; $('say').textContent = s[2]; }
  var h = row('Lake level', nf(L, deep() ? 0 : 1), 'ft', nf(L * .3048) + ' m') + row('Area', nf(a / 640), 'sq mi', nf(a * .00404686) + ' km²') + row('Volume', nf(v / 1e6, 2), 'M acre-ft', '');
  if (night()) h = row('Lake level', nf(L), 'ft', nf(L * .3048) + ' m') + row('Water weight', nf(gt(L), gt(L) < 10 ? 1 : 0), 'billion tonnes') + '<div><dt>Ground pressed down</dt><dd>' + metres(sagNow) + '</dd></div>';
  else if (S.view === 'missing') { var m = Math.max(0, hyp(L41, 2) - v); h += row('Missing since 1941', nf(m / 1e6, 2), 'M acre-ft', nf(100 * m / hyp(L41, 2)) + '%'); }
  else if (deep()) h += row('Size against today', nf(a / hyp(LV[LV.length - 1], 1), 1), 'times the area');
  else { var g = L - GOAL; h += row('Against the target', (g >= 0 ? '+' : '−') + nf(Math.abs(g), 1), 'ft'); }
  $('stats').innerHTML = h; $('stiff').hidden = !night(); $('pick').hidden = night(); if (night()) stiffText(); spotText();
}

function stiffText() {
  var te = S.te; $('te').value = te; $('te-v').textContent = te + ' km thick';
  $('te-n').textContent = te < 19 ? 'A thin plate. It dents deep, right under the lake.' : te <= 27 ? 'Close to what Lake Bonneville’s bent shorelines point to, about 23 km.' : 'A thick, stiff plate. It hardly dents, but it shares the load widely.';
  $('b-r').style.width = Math.max(.6, Math.min(100, sagNow / 80 * 100)) + '%'; $('b-rv').innerHTML = metres(sagNow);
}
function press(force) { // rebuild the load from the lake grid, then bend the plate
  if (!fab || !night()) return; var L = level(), key = Math.round(L / (play || tour.on || gl ? 6 : 1)) + '/' + S.te; if (key === loadKey && !force) return; loadKey = key;
  var q = Weight.blank(), st = 6, x, y, cell = Math.pow(st * 40, 2), list = [], n = 0, skip = L > 6700 ? 16 : L > 6440 ? 8 : 4;
  for (y = 3; y < H; y += st) for (x = 3; x < W; x += st) { if (at(jft, x, y) > L) continue; var d = L - at(zft, x, y); if (d <= 0) continue; Weight.put(q, wx(x), wz(y), d * .3048 * cell * 1000); if (++n % skip === 0) list.push([wx(x), ftY(L) - .05, wz(y), Math.min(1, .3 + d / 700)]); }
  sagNow = fab.setLoad(q, S.te); fab.setBeams(list);
}

/* ---------- timeline ---------- */
function drawChart() {
  var ice = deep(), p = [], i, n = 0;
  if (ice) for (i = 6370; i <= ICEMAX; i += 10) p.push([(i - 6370) / (ICEMAX - 6370) * 1000, 100 - hyp(i, 1) / 215000 * 100]);
  else for (i = 0; i < LV.length; i++) p.push([i / (LV.length - 1) * 1000, 100 - (LV[i] - 6366) / 66 * 100]);
  var d = 'M' + p.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L');
  $('c-line').setAttribute('d', d); $('c-area').setAttribute('d', d + 'L1000 100L0 100Z');
  var gy = 100 - (GOAL - 6366) / 66 * 100; $('c-goal').setAttribute('d', ice ? '' : 'M0 ' + gy + 'H1000');
  $('tnote').textContent = ice ? '' : 'Target 6,392 ft'; $('tnote').style.top = gy + '%';
  $('e0').textContent = ice ? '6,370 ft, small lake' : '1850'; $('e1').textContent = ice ? '7,150 ft, the curve is lake area' : '2026';
  var r = $('range'); r.min = ice ? 6370 : Y0; r.max = ice ? ICEMAX : Y1; $('rlab').textContent = ice ? 'Lake level in feet' : 'Year';
  $('play').setAttribute('aria-label', ice ? 'Play the basin filling' : 'Play the timeline');
  var box = $('stages'); box.textContent = '';
  (ice ? STAGES.ice : STAGES.years).forEach(function (s) {
    if (s[0] === 'goal' && S.view === 'years') return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = s[1]; b.dataset.v = s[0];
    b.onclick = function () { stopPlay(); endTour(); if (s[0] === 'goal') { S.goal = true; apply(true); } else glide(s[0]); say(); };
    box.appendChild(b);
  });
}
function cursor() {
  var ice = deep(), f = ice ? (S.ice - 6370) / (ICEMAX - 6370) : (S.year - Y0) / (Y1 - Y0);
  $('cur').style.left = f * 100 + '%';
  $('cur').firstChild.style.top = clamp(ice ? 100 - hyp(S.ice, 1) / 215000 * 100 : 100 - (level() - 6366) / 66 * 100, 0, 100) + '%';
  var r = $('range'), v = Math.round(ice ? S.ice : S.year); if (+r.value !== v) r.value = v;
  r.setAttribute('aria-valuetext', ice ? nf(v) + ' feet' : v + ', ' + nf(level(), 1) + ' feet');
  Array.prototype.forEach.call($('stages').children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === 'goal' ? S.goal : !S.goal && Math.abs(+b.dataset.v - (ice ? S.ice : S.year)) < .5)); });
}
var live; function say() { clearTimeout(live); live = setTimeout(function () { var s = story(); $('live').textContent = s[0] + '. ' + s[1] + '. ' + s[2] + ' Lake level ' + nf(level(), 1) + ' feet.'; }, 900); }

/* ---------- motion of time ---------- */
var play = null, gl = null;
function stopPlay() { play = null; gl = null; $('play').textContent = '▶'; $('play').setAttribute('aria-label', 'Play'); }
function setT(v) { S.goal = false; if (deep()) S.ice = v; else S.year = v; }
function getT() { return deep() ? S.ice : S.year; }
function glide(v, sec) { if (still) { setT(v); apply(); return; } gl = { a: getT(), b: v, t: 0, d: sec || 1.6 }; S.goal = false; }
$('play').onclick = function () {
  if (play) return stopPlay(); endTour(); gl = null;
  var hi = deep() ? ICE : Y1, lo = deep() ? 6382 : Y0;
  if (getT() >= hi - .5) setT(lo);
  play = { hi: hi, r: deep() ? 60 : 6 }; $('play').textContent = '❚❚'; $('play').setAttribute('aria-label', 'Pause');
};
$('range').oninput = function (e) { stopPlay(); endTour(); setT(+e.target.value); apply(); say(); };

/* ---------- scene ---------- */
var R, scene, cam, ctl, U, terrain, water, slab, stack, pole, ray = {}, ready = false;
function wx(x) { return (x - W / 2) * .04; } function wz(y) { return (y - H / 2) * .04; }
function at(a, x, y) { return a[clamp(y | 0, 0, H - 1) * W + clamp(x | 0, 0, W - 1)]; }

function pixels(url) {
  return fetch(url).then(function (r) { if (!r.ok) throw Error(url); return r.blob(); })
    .then(function (b) { return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); })
    .then(function (im) { var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return c; });
}
function decode(c) { var p = c.getContext('2d').getImageData(0, 0, W, H).data, o = new Float32Array(W * H); for (var i = 0; i < o.length; i++) o[i] = (p[i * 4] * 256 + p[i * 4 + 1]) / 8; return o; }
function half(a) { var h = new Uint16Array(a.length); for (var i = 0; i < a.length; i++) h[i] = THREE.DataUtils.toHalfFloat(a[i] - GOAL); var t = new THREE.DataTexture(h, W, H, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

var HEAD = 'precision highp float;uniform highp sampler2D uZ,uJ,uG;uniform float uL,uT,uLines,uDim,uTop,uCut,uIce,uFade,uN;varying vec2 vUv;varying vec3 vP;float zz(vec2 u){return texture2D(uZ,u).r+6392.;}float jj(vec2 u){return texture2D(uJ,u).r+6392.;}\n';
var AIR = 'vec3 air(vec3 c){float g=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(g)*vec3(.3,.36,.56)+c*.16,uN);return mix(c,vec3(.851,.867,.89),smoothstep(75.,170.,distance(cameraPosition,vP))*.75*(1.-uN));}\n';
function mat(v, f, o) { return new THREE.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: HEAD + v, fragmentShader: HEAD + AIR + f, side: THREE.DoubleSide }, o || {})); }
var PASS = 'void main(){vUv=uv;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}';

function build(ground) {
  R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  if (!R.capabilities.isWebGL2) throw Error('webgl2');
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); R.setClearColor(0xd9dde3); $('gl').appendChild(R.domElement);
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(34, 1, .3, 500);
  ctl = new THREE.OrbitControls(cam, R.domElement); ctl.enableDamping = !still; ctl.dampingFactor = .09; ctl.minDistance = 5; ctl.maxDistance = 190; ctl.maxPolarAngle = 1.5;
  // creeks and highway go straight onto the photo so they drape
  var g = ground.getContext('2d'), k = ground.width / W; g.lineJoin = g.lineCap = 'round';
  function path(p) { g.beginPath(); for (var i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i] * k, p[i + 1] * k); g.stroke(); }
  D.road.forEach(function (p) { g.strokeStyle = '#3a3230'; g.lineWidth = 5; path(p); g.strokeStyle = '#f6efe2'; g.lineWidth = 2.4; path(p); });
  g.strokeStyle = '#2f7f96'; g.lineWidth = 3.4; D.creeks.forEach(function (c) { path(c.p); });
  var tg = new THREE.CanvasTexture(ground); tg.flipY = false; tg.anisotropy = R.capabilities.getMaxAnisotropy(); tg.needsUpdate = true;
  U = { uZ: { value: half(zft) }, uJ: { value: half(jft) }, uG: { value: tg }, uL: { value: 6382 }, uT: { value: 0 }, uLines: { value: 1 }, uDim: { value: 0 }, uTop: { value: 176 }, uCut: { value: 9 }, uIce: { value: 0 }, uFade: { value: 0 }, uN: { value: 0 } };

  // terrain
  var nx = 484, ny = 501, pos = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2), id = new Uint32Array((nx - 1) * (ny - 1) * 6), i, j, n = 0;
  for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var x = i / (nx - 1) * (W - 1), y = j / (ny - 1) * (H - 1), q = j * nx + i; pos[q * 3] = wx(x + .5); pos[q * 3 + 1] = ftY(at(zft, x, y)); pos[q * 3 + 2] = wz(y + .5); uv[q * 2] = (x + .5) / W; uv[q * 2 + 1] = (y + .5) / H;
    if (i < nx - 1 && j < ny - 1) { id[n++] = q; id[n++] = q + nx; id[n++] = q + 1; id[n++] = q + 1; id[n++] = q + nx; id[n++] = q + nx + 1; } }
  var tgeo = new THREE.BufferGeometry(); tgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tgeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); tgeo.setIndex(new THREE.BufferAttribute(id, 1));
  terrain = new THREE.Mesh(tgeo, mat(PASS, 'float ln(float j,float L,float w){float f=max(fwidth(j),.02);return (1.-smoothstep(w,w+1.,abs(j-L)/f))*step(f,60.);}void main(){vec3 c=texture2D(uG,vUv).rgb;float j=jj(vUv);' +
    'float ex=smoothstep(uL,uL+.6,j)*(1.-smoothstep(6416.6,6417.,j))*(1.-uIce);c=mix(c,vec3(.71,.26,.16)*(.55+.6*dot(c,vec3(.333))),ex*.62*uLines);' +
    'if(uLines>.5){if(uIce<.5){c=mix(c,vec3(1.,.97,.9),ln(j,6428.,.5)*.8);if(uL<6391.8)c=mix(c,vec3(.09,.13,.18),ln(j,6392.,.6)*.9);}else{c=mix(c,vec3(1.,.97,.9),ln(j,7070.,.6)*.9);c=mix(c,vec3(1.,.97,.9),max(ln(j,6873.,.3),ln(j,6677.,.3))*.55);}}' +
    'float gr=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(gr)*.55+.4,uDim);gl_FragColor=vec4(air(c),1.);}', { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  scene.add(terrain);
  // cut sides of the block
  var sp = [], si = [], base = -1.6, ring = [];
  for (i = 0; i < nx; i++) ring.push(i); for (j = 1; j < ny; j++) ring.push(j * nx + nx - 1); for (i = nx - 2; i >= 0; i--) ring.push((ny - 1) * nx + i); for (j = ny - 2; j >= 0; j--) ring.push(j * nx);
  ring.forEach(function (q, r) { sp.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2], pos[q * 3], base, pos[q * 3 + 2]); if (r) { var a = r * 2; si.push(a - 2, a - 1, a, a, a - 1, a + 1); } });
  var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si);
  scene.add(new THREE.Mesh(sg, mat('void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', 'void main(){float h=vP.y;float b=.5+.5*sin(h*9.+sin(vP.x*.35+vP.z*.3)*1.2);vec3 c=mix(vec3(.36,.3,.27),vec3(.55,.48,.42),clamp(h/7.+.25,0.,1.))*(.9+.12*b);c*=mix(.72,1.,smoothstep(-1.6,1.,h));c=mix(c,vec3(.62),uDim*.6);gl_FragColor=vec4(air(c),1.);}')));

  // water surface
  var qg = new THREE.PlaneGeometry(W * .04, H * .04); qg.rotateX(-Math.PI / 2); (function () { var u = qg.attributes.uv; for (var i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); })();
  water = new THREE.Mesh(qg, mat(PASS, 'void main(){float j=jj(vUv);if(j>uL)discard;float d=max(uL-zz(vUv),0.);vec3 c=mix(vec3(.42,.68,.66),vec3(.09,.37,.43),1.-exp(-d/28.));c=mix(c,vec3(.05,.2,.31),1.-exp(-d/260.));' +
    'vec2 p=vP.xz*5.;float r=sin(p.x*1.7+uT*.7+sin(p.y*1.3))*sin(p.y*2.1-uT*.5+sin(p.x*.9));vec3 v=normalize(cameraPosition-vP);vec3 nn=normalize(vec3(r*.006,1.,r*.005));vec3 hv=normalize(v+normalize(vec3(-.5,.62,-.6)));c+=vec3(.9,.95,1.)*pow(max(dot(nn,hv),0.),90.)*.22;c=mix(c,vec3(.8,.87,.92),pow(1.-max(v.y,0.),4.)*.5);' +
    'float s=1.-smoothstep(0.,1.6,(uL-j)/max(fwidth(j),.03));c=mix(c,vec3(.93,.96,.95),s*.7);vec3 nc=mix(vec3(.05,.42,.62),vec3(.02,.13,.36),1.-exp(-d/220.))+vec3(.5,.95,1.)*s*.9;c=mix(air(c),nc,uN);gl_FragColor=vec4(c,mix(.82,.97,smoothstep(0.,14.,d))*(1.-uFade));}', { transparent: true }));
  scene.add(water);

  // lifted lake: four skins on one grid
  var bx = 412, by = 562, bw = 590, bh = 432, lg = new THREE.PlaneGeometry(bw * .04, bh * .04, bw / 2, bh / 2), lu = lg.attributes.uv, lp = lg.attributes.position;
  lg.rotateX(-Math.PI / 2); for (i = 0; i < lp.count; i++) { var u0 = bx + lu.getX(i) * bw, v0 = by + (1 - lu.getY(i)) * bh; lp.setX(i, wx(u0)); lp.setZ(i, wz(v0)); lu.setXY(i, u0 / W, v0 / H); }
  slab = new THREE.Group();
  [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(function (m) {
    var lost = m[0], top = m[1], hi = lost ? '6417.' : 'min(uL,6417.)', lo = lost ? 'min(uL,6417.)' : '0.';
    var y = top ? hi : 'min(max(zz(uv),' + lo + '),' + hi + ')';
    slab.add(new THREE.Mesh(lg, mat('void main(){vUv=uv;float L=' + y + ';vP=position;vP.y=' + SLAB_Y.toFixed(1) + '+(L-6382.)*' + (KM * SLAB_EX).toFixed(6) + (lost ? '+.55' : '') + ';gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
      'void main(){float j=jj(vUv);if(j>' + hi + (lost ? '||uL>6416.9' : '') + ')discard;float z=zz(vUv);vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(n.y<0.)n=-n;' + (top ? '' : 'n=-n;') + 'float li=.72+.28*dot(n,normalize(vec3(-.5,.7,.45)));vec3 c;' +
      (lost ? (top ? 'c=mix(vec3(.8,.38,.25),vec3(.66,.21,.13),smoothstep(6417.,6372.,z));' : 'c=vec3(.6,.2,.13);') + 'if(z<uL-1.)c*=' + (top ? '1.' : '.82') + ';'
            : (top ? 'c=mix(vec3(.45,.7,.7),vec3(.07,.27,.37),1.-exp(-(uL-z)/60.));' : 'c=mix(vec3(.38,.66,.68),vec3(.05,.24,.35),smoothstep(6385.,6235.,z));')) +
      (top ? '' : 'float ct=abs(fract(z/20.+.5)-.5)/max(fwidth(z/20.),1e-4);c=mix(vec3(1.),c,' + (lost ? '1.' : '.72+.28*smoothstep(.6,1.6,ct)') + ');li=.62+.5*dot(n,normalize(vec3(.35,-.2,.8)));li=clamp(li,.6,1.15);') +
      'gl_FragColor=vec4(c*li,1.);}')));
  }); slab.children.forEach(function (m) { m.frustumCulled = false; }); scene.add(slab);

  // one sheet per year (two passes each to close the gaps)
  var ig = new THREE.InstancedBufferGeometry(), pg = new THREE.PlaneGeometry(1, 1), lev = [], idx = [], SUB = 2;
  ig.index = pg.index; ig.setAttribute('position', pg.attributes.position); ig.setAttribute('uv', pg.attributes.uv);
  for (i = LV.length * SUB - 1; i >= 0; i--) { lev.push(LV[Math.floor(i / SUB)]); idx.push(i / SUB); }
  ig.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(lev), 1)); ig.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(idx), 1)); ig.instanceCount = lev.length;
  stack = new THREE.Mesh(ig, mat('attribute float aL,aI;varying float vL,vI;void main(){vL=aL;vI=aI;vec2 g=vec2(' + bx + '.,' + by + '.)+uv*vec2(' + bw + '.,' + bh + '.);vUv=g/vec2(' + W + '.,' + H + '.);vP=vec3((g.x-' + W / 2 + '.)*.04,' + YR_Y + '+aI*' + YR_H + ',(g.y-' + H / 2 + '.)*.04);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
    'varying float vL,vI;vec3 rp(float l){vec3 a=vec3(.62,.2,.12),b=vec3(.88,.62,.42),c=vec3(.42,.68,.68),d=vec3(.06,.27,.4);return l<6386.?mix(a,b,smoothstep(6372.,6386.,l)):l<6404.?mix(b,c,smoothstep(6386.,6404.,l)):mix(c,d,smoothstep(6404.,6428.,l));}' +
    'void main(){if(vI>uTop+.6||vUv.y>uCut)discard;float j=jj(vUv);if(j>vL)discard;vec3 c=rp(vL);float yr=floor(vI);float top=step(uTop-.01,vI);float e=1.-smoothstep(0.,3.,(vL-j)/max(fwidth(j),.03));c*=mix(.8,1.,e);c*=.94+.06*step(1.,mod(yr,2.));if(mod(yr,10.)<.5)c*=.8;c=mix(c,mix(c,vec3(1.),.12+.25*exp(-(vL-zz(vUv))/25.)),top);gl_FragColor=vec4(c,1.);}'));
  stack.frustumCulled = false; scene.add(stack);

  fab = new Weight.Fabric(scene, { y0: -7, perMetre: 8, full: 2.6 });
  var bot = new THREE.Mesh(new THREE.PlaneGeometry(W * .04, H * .04), new THREE.MeshBasicMaterial({ color: 0x0b0d18, side: THREE.DoubleSide })); bot.rotation.x = -Math.PI / 2; bot.position.y = -1.6; scene.add(bot);

  // striped pole
  var pc = document.createElement('canvas'); pc.width = 2; pc.height = 2; var pt = pc.getContext('2d'); pt.fillStyle = '#fff'; pt.fillRect(0, 0, 2, 1); pt.fillStyle = '#b5432a'; pt.fillRect(0, 1, 2, 1);
  var ptx = new THREE.CanvasTexture(pc); ptx.magFilter = THREE.NearestFilter; ptx.minFilter = THREE.NearestFilter; ptx.wrapT = THREE.RepeatWrapping; var cg = new THREE.CylinderGeometry(.09, .09, 1, 10, 1, true); cg.translate(0, .5, 0);
  pole = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: ptx })); pole.visible = false; scene.add(pole);
}

/* ---------- cameras ---------- */
var VIEW = { lake: [[31, 21, 27], [-3, 1, 2]], missing: [[26, 17, 38], [-1, 6.4, 1]], years: [[29, 21, 40], [-1, 6, 1]], 'ice-age': [[37, 30, 37], [0, 0, -1]], weight: [[48, 19, 80], [0, -8.5, 0]] };
var ct = null;
function fly(c, sec) { var k = innerWidth <= 820 ? 1.45 : 1, t = new THREE.Vector3().fromArray(c[1]), p = new THREE.Vector3().fromArray(c[0]).sub(t).multiplyScalar(k).add(t); if (still || !sec) { cam.position.copy(p); ctl.target.copy(t); ctl.update(); ct = null; return; } ct = { p0: cam.position.clone(), t0: ctl.target.clone(), p: p, t: t, k: 0, d: sec }; }
function turn(a, b) { ct = null; var o = cam.position.clone().sub(ctl.target), s = new THREE.Spherical().setFromVector3(o); s.theta += a; s.phi = clamp(s.phi + b, .05, ctl.maxPolarAngle); cam.position.copy(ctl.target).add(new THREE.Vector3().setFromSpherical(s)); }
function zoom(f) { ct = null; var o = cam.position.clone().sub(ctl.target); o.setLength(clamp(o.length() * f, ctl.minDistance, ctl.maxDistance)); cam.position.copy(ctl.target).add(o); }
function pan(x, z) { ct = null; var a = ctl.getAzimuthalAngle(), v = new THREE.Vector3(x * Math.cos(a) + z * Math.sin(a), 0, -x * Math.sin(a) + z * Math.cos(a)).multiplyScalar(cam.position.distanceTo(ctl.target) * .05); cam.position.add(v); ctl.target.add(v); }
function size() { var e = $('gl'), w = e.clientWidth, h = e.clientHeight; if (!w || !R) return; R.setSize(w, h, false); cam.aspect = w / h; if (innerWidth > 820) cam.setViewOffset(w, h, -165, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }

/* ---------- picking and spots ---------- */
function hit(cx, cy) {
  var r = $('gl').getBoundingClientRect(), v = new THREE.Vector3((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2, .5).unproject(cam), o = cam.position, d = v.sub(o).normalize(), wl = (S.view === 'lake' || deep()) ? level() : 0;
  for (var t = 0, last = 0; t < 260; t += .06) { var x = (o.x + d.x * t) / .04 + W / 2, y = (o.z + d.z * t) / .04 + H / 2, h = o.y + d.y * t; if (h < -2) return null; if (x < 0 || y < 0 || x >= W || y >= H) continue; var j = at(jft, x, y), g = j <= wl ? wl : at(zft, x, y); if (h <= ftY(g)) return { x: x, y: y }; } return null;
}
function setSpot(s) { S.spot = s; $('spot').hidden = !s; pole.visible = false; if (!s) return; var z = at(zft, s.x, s.y), j = at(jft, s.x, s.y), top = j <= ICE ? ICE : z + 100; pole.position.set(wx(s.x), ftY(z), wz(s.y)); pole.scale.set(1, ftY(top) - ftY(z), 1); pole.material.map.repeat.y = (top - z) / 200; pole.material.map.needsUpdate = true; spotText(); show(); }
function spotText() {
  var s = S.spot; if (!s || !zft) return; var z = at(zft, s.x, s.y), j = at(jft, s.x, s.y), L = level(), wet = LV.map(function (l) { return l >= j; }), n = wet.filter(Boolean).length, last = wet.lastIndexOf(true), a = '<p><b>' + (s.name || 'This spot') + '</b>, ground at ' + nf(z) + ' ft. ';
  a += L >= j ? 'Under ' + nf(Math.max(L - z, 0)) + ' ft of water in this view.' : 'Dry in this view.'; a += '</p><p>';
  a += n === LV.length ? 'Under water every year since 1850.' : n ? 'Under water in ' + n + ' of 177 yearly readings, most recently ' + (Y0 + last) + '.' : j <= ICE ? 'Dry since 1850. At the Ice Age high stand it lay under ' + nf(ICE - z) + ' ft of water.' : 'Above even the 2,155 m Ice Age shoreline.';
  a += '</p>'; if (n && n < LV.length) a += '<svg class="strip" viewBox="0 0 177 1" preserveAspectRatio="none" role="img" aria-label="Years under water">' + '<rect width="177" height="1" fill="#e6d3c7"/>' + wet.map(function (w, i) { return w ? '<rect x="' + i + '" width="1.05" height="1" fill="#145c6b"/>' : ''; }).join('') + '</svg><div class="ends"><span>1850</span><span>blue is under water</span><span>2026</span></div>';
  $('spot').innerHTML = a;
}

/* ---------- labels ---------- */
var LB = [];
function makeLabels() {
  D.places.forEach(function (p) { var e = document.createElement('div'); e.textContent = p.name; $('labels').appendChild(e); LB.push({ e: e, id: p.id, x: wx(p.x), y: ftY(at(zft, p.x, p.y)) + .12, z: wz(p.y), v: null }); var o = document.createElement('option'); o.value = p.id; o.textContent = p.name; $('place').appendChild(o); });
  [['missing', function () { var L = level(), m = hyp(L41, 2) - hyp(L, 2); return m > 5000 && L < L41 ? 'Gone since 1941: ' + nf(m / 1e6, 2) + ' million acre-ft' : ''; }, function () { return [wx(900), SLAB_Y + 35 * KM * SLAB_EX + 2.1, wz(690)]; }],
   ['missing', function () { return 'Still here: ' + nf(hyp(level(), 2) / 1e6, 2) + ' million acre-ft'; }, function () { return [wx(860), SLAB_Y - 1.6, wz(900)]; }],
   ['years', function () { return '1850'; }, function () { return [wx(985), YR_Y, wz(790)]; }], ['years', function () { return S.year > 1945 ? '1941' : ''; }, function () { return [wx(985), YR_Y + 91 * YR_H, wz(790)]; }], ['years', function () { return S.year > 1985 ? '1981' : ''; }, function () { return [wx(940), YR_Y + 131 * YR_H, wz(790)]; }], ['years', function () { return String(Math.round(S.year)); }, function () { return [wx(965), YR_Y + (S.year - Y0) * YR_H + .3, wz(790)]; }]
  ].forEach(function (t) { var e = document.createElement('div'); e.className = 'tag'; $('labels').appendChild(e); LB.push({ e: e, v: t[0], txt: t[1], pos: t[2] }); });
}
function placeLabels() {
  var w = $('gl').clientWidth, h = $('gl').clientHeight, v = new THREE.Vector3(), used = [], o = cam.position, lift = S.view === 'missing' || S.view === 'years';
  LB.forEach(function (l) {
    var on = l.v ? l.v === S.view : S.labels && !(lift && (l.id === 'negit' || l.id === 'paoha')), t = '';
    if (on && l.v) { t = l.txt(); on = !!t; if (on) { var q = l.pos(); l.x = q[0]; l.y = q[1]; l.z = q[2]; if (l.t !== t) { l.e.textContent = t; l.t = t; } } }
    if (on) { v.set(l.x, l.y, l.z); if (!l.v) for (var k = 1; k < 45 && on; k++) { var f = k / 46, x = l.x + (o.x - l.x) * f * .5, y = l.y + (o.y - l.y) * f * .5, z = l.z + (o.z - l.z) * f * .5, gx = x / .04 + W / 2, gy = z / .04 + H / 2; if (gx > 0 && gy > 0 && gx < W && gy < H && ftY(at(zft, gx, gy)) > y + .06) on = false; }
      if (on && !l.v && deep() && at(jft, l.x / .04 + W / 2, l.z / .04 + H / 2) <= S.ice) { v.y = ftY(S.ice) + .1; } v.project(cam); var sx = (v.x + 1) / 2 * w, sy = (1 - v.y) / 2 * h; if (v.z > 1 || sx < 0 || sy < 0 || sx > w - 20 && !l.v || sy > h) on = false; if (on && l.v) sx = Math.min(sx, w - l.e.offsetWidth - (sy < 130 && w > 820 ? 250 : 12)); // clear of the buttons
      if (on && !l.v) { for (var i = 0; i < used.length; i++) if (Math.abs(used[i][0] - sx) < 105 && Math.abs(used[i][1] - sy) < 19) on = false; if (on) used.push([sx, sy]); }
      if (on) l.e.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + (sy - 11).toFixed(1) + 'px)'; }
    l.e.style.display = on ? '' : 'none';
  });
}

/* ---------- state to screen ---------- */
function show() { var v = S.view; slab.visible = v === 'missing'; stack.visible = v === 'years'; water.visible = v === 'lake' || deep(); fab.group.visible = night(); document.body.classList.toggle('night', night()); U.uN.value = night() ? 1 : 0; R.setClearColor(night() ? 0x070914 : 0xd9dde3); ctl.maxPolarAngle = night() ? 2.1 : 1.5; pole.visible = !!S.spot && (v === 'lake' || v === 'ice-age'); }
function apply() { if (!ready) return; var L = level(); U.uL.value = L; U.uIce.value = deep() ? 1 : 0; U.uLines.value = S.lines ? 1 : 0; U.uDim.value = S.view === 'missing' || S.view === 'years' ? .45 : 0; U.uTop.value = S.view === 'years' ? S.year - Y0 : 176; U.uCut.value = S.cut ? 800 / H : 9; water.position.y = ftY(L) + .006; press(); cursor(); panel(); keep(); }
function legend() {
  var k = { weight: '<span class="f" style="--c:#5bdcff">Water pushing down</span><span class="g">Crust, bent further as it brightens</span><span class="f" style="--c:#ff7333">Hot rock flowing away</span>', lake: '<span class="f" style="--c:#b5432a">Dry since 1941</span><span style="--c:#17222d">Target 6,392 ft</span><span style="--c:#fff" class="w">1919 shore</span>', 'ice-age': '<span style="--c:#fff" class="w">Mapped shorelines</span>', missing: '<span class="f" style="--c:#b5432a">Gone since 1941</span><span class="f" style="--c:#145c6b">Still here, lines every 20 ft</span>', years: '<span class="f" style="--c:#9e331f">6,372 ft</span><span class="f" style="--c:#e09e6b">6,386</span><span class="f" style="--c:#6baeae">6,404</span><span class="f" style="--c:#0f4566">6,428 ft</span>' }[S.view];
  $('key').innerHTML = (S.view === 'lake' || S.view === 'ice-age' ? '<label><input type="checkbox" id="k-lines"' + (S.lines ? ' checked' : '') + '> Shorelines</label>' : '') + k;
  if ($('k-lines')) $('k-lines').onchange = function (e) { S.lines = e.target.checked; apply(); };
}
function setView(v, cams, sec) {
  gl = null; if (play) stopPlay(); S.view = v; S.goal = false; document.querySelectorAll('nav button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
  $('t-cut').hidden = v !== 'years'; drawChart(); legend(); show(); fly(cams || VIEW[v], sec == null ? 1.6 : sec); apply(); try { history.replaceState(null, '', '#' + v); } catch (e) { /* optional */ }
}

/* ---------- tour ---------- */
var tour = { on: false, i: 0, t: 0, hold: false };
var TOUR = [
  { v: 'ice-age', from: ICE, to: ICE, c: VIEW['ice-age'], d: 9, w: 'About 15,500 years ago', h: 'It was once a much bigger lake', p: 'At its last Ice Age high, Lake Russell covered about four times the area of Mono Lake today and stood nearly 700 feet higher.' },
  { v: 'weight', from: 6382, to: ICE, c: [[42, 24, 78], [0, -8, 0]], d: 13, w: 'The hidden part', h: 'The lake bent the planet', p: 'More than 100 billion tonnes of water pressed the crust down by about two meters. Watch the sheet sink as the lake fills.' },
  { v: 'ice-age', from: ICE, to: 6407, c: [[24, 20, 34], [-1, 1, 2]], d: 9, w: 'As the ice left', h: 'The basin dried', p: 'The climate warmed and the lake shrank. Its old beaches still ring the plain.' },
  { v: 'lake', from: 1850, to: 1941, c: [[28, 15, 20], [-3, 1, 2]], d: 11, w: '1850 to 1941', h: 'Rising and falling with the snow', p: 'The lake peaked in 1919. In 1941 Los Angeles began diverting the creeks that feed it.' },
  { v: 'lake', from: 1941, to: 1981, c: [[8, 9, 19], [-4, .3, 1]], d: 11, w: '1941 to 1981', h: 'Forty-five feet down', p: 'The rust ring is newly dry lake bed. Watch the north shore reach out toward Negit Island.' },
  { v: 'lake', from: 1981, to: 1981, c: [[1.5, 3.2, 6.4], [-3.6, .3, -.6]], d: 8, w: '1981', h: 'An island no longer', p: 'With Negit joined to the shore, coyotes walked in on the gulls’ nests. In 1978 crews had tried to blast a channel through.' },
  { v: 'missing', from: 1981, to: 1981, c: VIEW.missing, d: 10, w: '1981', h: 'Half the lake, lifted out', p: 'The rust slab is the water lost since 1941: about 2.2 million acre-feet, stretched 60 times so you can see it.' },
  { v: 'years', from: 1850, to: 2026, c: VIEW.years, d: 14, w: '1850 to 2026', h: 'Every year, stacked', p: 'Each sheet is one October. The stack narrows through the diversion years and has not widened back since.' },
  { v: 'lake', from: 2026, to: 'goal', c: [[22, 14, 24], [-3, .5, 2]], d: 10, w: 'Now and next', h: 'Ten feet to go', p: 'The state’s target is 6,392 feet. In December 2026 the lake was 10.3 feet below it.' }];
function step(i) { if (i >= TOUR.length) return endTour(); var s = TOUR[i]; tour.on = true; tour.i = i; tour.t = 0; setView(s.v, s.c, 3.2); setT(still && s.to !== 'goal' ? s.to : s.from); if (still && s.to === 'goal') S.goal = true; $('when').textContent = s.w; $('ttl').textContent = s.h; $('say').textContent = s.p; $('live').textContent = s.w + '. ' + s.h + '. ' + s.p; tourUi(); apply(); }
function tourUi() { $('tour').textContent = !tour.on ? 'Take the tour' : tour.hold ? 'Resume tour' : still ? 'Tour ' + (tour.i + 1) + ' of ' + TOUR.length : 'Pause tour'; $('next').hidden = $('end').hidden = !tour.on; }
function endTour() { if (!tour.on) return; tour.on = false; tour.hold = false; tourUi(); panel(); }
$('tour').onclick = function () { if (!ready) return; if (!tour.on) { stopPlay(); setSpot(null); tour.hold = false; step(0); } else if (!still) { tour.hold = !tour.hold; tourUi(); } };
$('next').onclick = function () { tour.hold = false; step(tour.i + 1); }; $('end').onclick = endTour;
function runTour(dt) { var s = TOUR[tour.i]; tour.t += dt; var f = clamp((tour.t - 2) / (s.d - 4), 0, 1); f = f * f * (3 - 2 * f); if (s.to === 'goal') S.goal = f > .3; else setT(s.from + (s.to - s.from) * f); if (!ct) turnSlow(dt); apply(); if (tour.t > s.d) step(tour.i + 1); }
function turnSlow(dt) { var o = cam.position.clone().sub(ctl.target); o.applyAxisAngle(new THREE.Vector3(0, 1, 0), dt * .025); cam.position.copy(ctl.target).add(o); }

/* ---------- loop ---------- */
var last = 0;
function frame(now) {
  requestAnimationFrame(frame); var dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (document.hidden) return;
  if (!still) U.uT.value = now / 1000;
  if (ct) { ct.k += dt / ct.d; var k = clamp(ct.k, 0, 1); k = k * k * (3 - 2 * k); cam.position.lerpVectors(ct.p0, ct.p, k); ctl.target.lerpVectors(ct.t0, ct.t, k); if (ct.k >= 1) ct = null; }
  if (tour.on && !tour.hold && !still) runTour(dt);
  else if (gl) { gl.t += dt / gl.d; var q = clamp(gl.t, 0, 1); setT(gl.a + (gl.b - gl.a) * q * q * (3 - 2 * q)); if (gl.t >= 1) gl = null; apply(); }
  else if (play) { setT(Math.min(play.hi, getT() + dt * play.r)); apply(); if (getT() >= play.hi) { stopPlay(); say(); } }
  ctl.update(); document.querySelector('#north i').style.transform = 'rotate(' + ctl.getAzimuthalAngle() + 'rad)';
  if (night()) fab.tick(dt, now / 1000, still); placeLabels(); R.render(scene, cam);
}

/* ---------- wiring ---------- */
function wire() {
  $('te').oninput = function (e) { S.te = +e.target.value; press(true); panel(); keep(); };
  document.querySelectorAll('nav button').forEach(function (b) { b.onclick = function () { endTour(); setView(b.dataset.view); say(); }; });
  $('t-lab').onclick = function (e) { S.labels = !S.labels; e.currentTarget.setAttribute('aria-pressed', String(S.labels)); };
  $('t-cut').onclick = function (e) { S.cut = !S.cut; e.currentTarget.setAttribute('aria-pressed', String(S.cut)); apply(); };
  $('t-reset').onclick = function () { fly(VIEW[S.view], 1); }; $('t-in').onclick = function () { zoom(.8); }; $('t-out').onclick = function () { zoom(1.25); };
  $('place').onchange = function (e) { var p = D.places.filter(function (q) { return q.id === e.target.value; })[0]; if (!p) return setSpot(null); endTour(); if (S.view !== 'lake' && S.view !== 'ice-age') setView('lake'); setSpot({ x: p.x, y: p.y, name: p.name }); var t = [wx(p.x), ftY(at(zft, p.x, p.y)), wz(p.y)]; fly([[t[0] + 9, t[1] + 7, t[2] + 10], t], 1.6); $('live').textContent = $('spot').textContent; };
  var dn = null, el = R.domElement;
  el.addEventListener('pointerdown', function (e) { dn = [e.clientX, e.clientY, e.button]; ct = null; if (tour.on && !still) { tour.hold = true; tourUi(); } });
  el.addEventListener('pointerup', function (e) { if (dn && !dn[2] && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 5 && (S.view === 'lake' || deep())) { var h = hit(e.clientX, e.clientY); $('place').value = ''; setSpot(h); } dn = null; });
  el.addEventListener('wheel', function () { ct = null; }, { passive: true });
  $('gl').addEventListener('keydown', function (e) {
    var s = e.shiftKey, k = e.key, m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (m) s ? pan(m[0], m[1]) : turn(m[0] * .1, m[1] * .07); else if (k === '+' || k === '=') zoom(.88); else if (k === '-' || k === '_') zoom(1.14); else if (k === 'Home') fly(VIEW[S.view], 1);
    else if (k === 'Enter' && (S.view === 'lake' || deep())) { var v = ctl.target.clone().project(cam), r = $('gl').getBoundingClientRect(); setSpot(hit(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height)); $('live').textContent = $('spot').textContent; } else return;
    e.preventDefault();
  });
  addEventListener('hashchange', function () { var v = location.hash.slice(1); if (VIEW[v] && v !== S.view) { endTour(); setView(v); } });
  new ResizeObserver(size).observe($('gl'));
}
$('about-open').onclick = function () { $('about').showModal(); }; $('about-close').onclick = function () { $('about').close(); };
var hot = window.claude && window.claude.hot;
function keep() { if (hot && hot.snapshot) hot.snapshot(function () { return { s: S }; }); }
function start(saved) {
  if (saved && saved.s) Object.assign(S, saved.s); var h = location.hash.slice(1); if (VIEW[h]) S.view = h;
  drawChart(); cursor(); panel(); legend();
  Promise.all([pixels('height.png'), pixels('join.png'), pixels('ground.jpg')]).then(function (c) {
    zft = decode(c[0]); jft = decode(c[1]); for (var i = 0; i < zft.length; i++) { zft[i] += 6200; jft[i] = jft[i] > 7000 ? Math.max(NEVER, zft[i]) : zft[i] + jft[i]; }
    build(c[2]); size(); makeLabels(); wire(); ready = true; $('msg').hidden = true; setView(S.view, null, 0); if (S.spot) setSpot(S.spot); requestAnimationFrame(frame);
  }).catch(function (e) { console.error(e); $('msg').textContent = 'The 3D map could not start in this browser. It needs WebGL 2. The timeline and lake numbers still work.'; });
}
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})();
