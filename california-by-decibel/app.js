/* California by Decibel. Real NPS sound model (existing and natural L50, 270 m) for California's
   national parks, draped on USGS 3DEP terrain with USGS basemaps. Requires THREE r128 + OrbitControls.
   Data files (data/<park>.json) are built by scripts/park-sound/build.py on GitHub Actions. */
(function () {
  'use strict';

  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BINS = [
    { max: 3, col: '#2f78b5', label: '<3 dB' },
    { max: 6, col: '#2aa391', label: '3–<6' },
    { max: 10, col: '#e0a22e', label: '6–<10' },
    { max: Infinity, col: '#d6492f', label: '10+ dB' }
  ];
  var RAMPS = {
    existing: { min: 20, max: 60, stops: ['#1d2b3a', '#2f78b5', '#2aa391', '#e0a22e', '#d6492f', '#ffd9c2'], title: 'Sound with people (dBA)' },
    natural: { min: 15, max: 45, stops: ['#0f2233', '#1f4f7a', '#2f78b5', '#5fb4c9', '#d8f0ec'], title: 'Natural sound (dBA)' }
  };

  var state = { park: 'yosemite', sel: null, ground: 'rise', base: 'imagery', meters: true, relief: 2, boundary: true, thr: 6, peak: 0 };
  var summary = [], cache = {}, data = null;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function ramp(stops, t) {
    var n = stops.length - 1, x = clamp(t, 0, 1) * n, k = Math.min(n - 1, Math.floor(x)), f = x - k, a = hex(stops[k]), b = hex(stops[k + 1]);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  function binOf(r) { for (var i = 0; i < BINS.length; i++) if (r < BINS[i].max) return i; return BINS.length - 1; }
  function pct(v, d) { return (v * 100).toFixed(d == null ? (v > 0 && v < 0.1 ? 1 : 0) : d) + '%'; }
  function left(r) { return Math.pow(10, -Math.max(0, r) / 10); }
  function analogy(dba) {
    if (dba < 20) return 'close to the quietest places in the country';
    if (dba < 25) return 'about as quiet as a still desert night';
    if (dba < 30) return 'about as quiet as rustling leaves';
    if (dba < 35) return 'about as quiet as a whisper';
    if (dba < 42) return 'about as quiet as a library';
    if (dba < 50) return 'about as loud as light rain';
    return 'about as loud as a quiet office or more';
  }
  var liveTimer = null;
  function announce(m) { clearTimeout(liveTimer); liveTimer = setTimeout(function () { $('live').textContent = m; }, 300); }

  /* ------------------------------------------------------------------ three.js */
  var host = $('stage'), glOK = true, renderer, scene, camera, controls;
  var terrain = null, meterMesh = null, boundaryLines = null, selDot, selBeam, hoverDot;
  var groundCanvas = document.createElement('canvas'), groundTex = null, baseImgs = {};
  var meters = [], segMeter = [], S = 1;

  function initScene() {
    try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { renderer = null; }
    if (!renderer) { glOK = false; $('nogl').hidden = false; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x121611, 1);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, 1, 0.3, 2000);
    scene.add(new THREE.HemisphereLight(0xfff4e2, 0x2a2c22, 0.95));
    var sun = new THREE.DirectionalLight(0xfff0d8, 0.55); sun.position.set(-60, 90, 40); scene.add(sun);
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = 1.42; controls.autoRotateSpeed = 0.6;
    controls.screenSpacePanning = true;
    var sg = new THREE.SphereGeometry(1, 20, 14);
    selDot = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    hoverDot = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.8 }));
    var bg = new THREE.CylinderGeometry(1, 1, 1, 10); bg.translate(0, 0.5, 0);
    selBeam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
    hoverDot.visible = false;
    scene.add(selDot, selBeam, hoverDot);
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);
    wirePointer();
    requestAnimationFrame(frame);
  }
  function resize() {
    if (!glOK) return;
    var w = host.clientWidth || 600, h = host.clientHeight || 400;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  /* terrain height (world y) at block-grid coords (gx, gy), 0..w, 0..h */
  function elevAt(gx, gy) {
    var d = data.dem, fx = clamp(gx / data.w * (d.w - 1), 0, d.w - 1), fy = clamp(gy / data.h * (d.h - 1), 0, d.h - 1);
    var x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(d.w - 1, x0 + 1), y1 = Math.min(d.h - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
    var v = d.v, a = v[y0 * d.w + x0], b = v[y0 * d.w + x1], c = v[y1 * d.w + x0], e = v[y1 * d.w + x1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + e * tx) * ty;
  }
  function yAt(gx, gy) { return (elevAt(gx, gy) - data.dem.min) / data.blockM * state.relief; }
  function wx(gx) { return gx - data.w / 2; }
  function wz(gy) { return gy - data.h / 2; }

  function buildTerrain() {
    if (terrain) { scene.remove(terrain); terrain.geometry.dispose(); terrain.material.dispose(); }
    var d = data.dem, geo = new THREE.PlaneGeometry(data.w, data.h, d.w - 1, d.h - 1);
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    for (var j = 0; j < d.h; j++) for (var i = 0; i < d.w; i++) {
      var k = j * d.w + i;
      pos.setY(k, (d.v[k] - d.min) / data.blockM * state.relief);
    }
    geo.computeVertexNormals();
    if (!groundTex) { groundTex = new THREE.CanvasTexture(groundCanvas); groundTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); }
    terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: groundTex }));
    scene.add(terrain);
    // earthen skirt under the edges
    var sk = new THREE.Mesh(new THREE.BoxGeometry(data.w, 1, data.h), new THREE.MeshLambertMaterial({ color: 0x4a3b2c }));
    sk.position.y = -0.52; terrain.add(sk);
  }

  function paintGround() {
    var base = baseImgs[state.base];
    var W = base ? base.naturalWidth : 1600, H = base ? base.naturalHeight : Math.round(1600 * data.h / data.w);
    groundCanvas.width = W; groundCanvas.height = H;
    var g = groundCanvas.getContext('2d');
    if (base) g.drawImage(base, 0, 0, W, H);
    else { g.fillStyle = '#cfc4ae'; g.fillRect(0, 0, W, H); }
    if (state.base === 'imagery') { g.fillStyle = 'rgba(18,22,17,0.12)'; g.fillRect(0, 0, W, H); }
    if (state.ground !== 'none') {
      var bw = W / data.w, bh = H / data.h, vals = data[state.ground], R = RAMPS[state.ground];
      for (var j = 0; j < data.h; j++) for (var i = 0; i < data.w; i++) {
        var c = j * data.w + i, v = vals[c], ins = data.inside[c];
        if (v == null || ins <= 0) continue;
        var rgb = state.ground === 'rise' ? hex(BINS[binOf(v)].col) : ramp(R.stops, (v - R.min) / (R.max - R.min));
        g.fillStyle = 'rgba(' + (rgb[0] | 0) + ',' + (rgb[1] | 0) + ',' + (rgb[2] | 0) + ',' + (0.62 * Math.min(1, ins * 1.4)).toFixed(3) + ')';
        g.fillRect(Math.floor(i * bw), Math.floor(j * bh), Math.ceil(bw), Math.ceil(bh));
      }
    }
    if (state.boundary) {
      g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = Math.max(2, W / 600);
      g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 4;
      data.boundary.forEach(function (ring) {
        g.beginPath();
        ring.forEach(function (p, n) { var x = p[0] / data.w * W, y = p[1] / data.h * H; if (n) g.lineTo(x, y); else g.moveTo(x, y); });
        g.closePath(); g.stroke();
      });
      g.shadowBlur = 0;
    }
    if (groundTex) groundTex.needsUpdate = true;
  }

  function buildMeters() {
    if (meterMesh) { scene.remove(meterMesh); meterMesh.geometry.dispose(); meterMesh.material.dispose(); meterMesh = null; }
    meters = []; segMeter = [];
    var gsz = Math.max(1, Math.ceil(Math.max(data.w, data.h) / 34));
    for (var gj = 0; gj < data.h; gj += gsz) for (var gi = 0; gi < data.w; gi += gsz) {
      var best = -1, bv = -Infinity;
      for (var j = gj; j < Math.min(data.h, gj + gsz); j++) for (var i = gi; i < Math.min(data.w, gi + gsz); i++) {
        var c = j * data.w + i, r = data.rise[c];
        if (r != null && data.inside[c] > 0 && r > bv) { bv = r; best = c; }
      }
      if (best >= 0 && bv >= 3) meters.push({ c: best, r: bv });
    }
    meters.sort(function (a, b) { return b.r - a.r; });
    S = Math.max(data.w, data.h) / 95;
    var segs = 0; meters.forEach(function (m) { m.n = Math.max(0, Math.round(m.r)); segs += m.n; });
    if (!segs) return;
    var width = Math.max(0.45, gsz * 0.3);
    var geo = new THREE.BoxGeometry(width, S * 0.78, width); geo.translate(0, S * 0.39, 0);
    meterMesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x222222 }), segs);
    meterMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(segs * 3), 3);
    var mtx = new THREE.Matrix4(), col = new THREE.Color(), n = 0;
    meters.forEach(function (m, mi) {
      var i = m.c % data.w, j = Math.floor(m.c / data.w), base = yAt(i + 0.5, j + 0.5) + 0.05;
      for (var s = 0; s < m.n; s++) {
        mtx.makeTranslation(wx(i + 0.5), base + s * S, wz(j + 0.5));
        meterMesh.setMatrixAt(n, mtx);
        col.set(BINS[binOf(s)].col); meterMesh.instanceColor.setXYZ(n, col.r, col.g, col.b);
        segMeter[n] = mi; n++;
      }
    });
    meterMesh.instanceMatrix.needsUpdate = true; meterMesh.instanceColor.needsUpdate = true;
    meterMesh.visible = state.meters;
    scene.add(meterMesh);
  }

  function frameCamera(top) {
    var span = Math.max(data.w, data.h);
    controls.minDistance = span * 0.12; controls.maxDistance = span * 2.6;
    controls.target.set(0, yAt(data.w / 2, data.h / 2) * 0.5, 0);
    if (top) camera.position.set(0.001, span * 1.25, 0.001 + span * 0.02);
    else camera.position.set(span * 0.5, span * 0.78, span * 1.05);
    controls.update();
    scene.fog = new THREE.Fog(0x121611, span * 1.6, span * 3.4);
  }

  function placeMarkers() {
    if (!glOK || !data || state.sel == null) return;
    var c = state.sel, i = c % data.w, j = Math.floor(c / data.w), y = yAt(i + 0.5, j + 0.5);
    var m = meterFor(c), top = y + (m && state.meters ? m.n * S : 0);
    var r = Math.max(0.35, Math.max(data.w, data.h) / 140);
    selDot.scale.setScalar(r); selDot.position.set(wx(i + 0.5), top + r * 1.6, wz(j + 0.5));
    selBeam.scale.set(r * 0.12, Math.max(0.01, top + r * 0.6 - y), r * 0.12); selBeam.position.set(wx(i + 0.5), y, wz(j + 0.5));
  }
  function meterFor(c) { for (var k = 0; k < meters.length; k++) if (meters[k].c === c) return meters[k]; return null; }

  var compass = $('compass-needle');
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || !data) return;
    controls.update();
    compass.style.transform = 'rotate(' + controls.getAzimuthalAngle() + 'rad)';
    selBeam.material.opacity = 0.35 + 0.15 * Math.sin(now / 330);
    renderer.render(scene, camera);
  }

  /* picking */
  var ray, mouse;
  function pick(ev) {
    var r = renderer.domElement.getBoundingClientRect();
    mouse.x = ((ev.clientX - r.left) / r.width) * 2 - 1; mouse.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(mouse, camera);
    if (meterMesh && meterMesh.visible) {
      var hm = ray.intersectObject(meterMesh);
      if (hm.length && hm[0].instanceId != null) return meters[segMeter[hm[0].instanceId]].c;
    }
    if (!terrain) return null;
    var ht = ray.intersectObject(terrain, false);
    if (!ht.length) return null;
    var p = ht[0].point, i = Math.floor(p.x + data.w / 2), j = Math.floor(p.z + data.h / 2);
    if (i < 0 || j < 0 || i >= data.w || j >= data.h) return null;
    return j * data.w + i;
  }
  function wirePointer() {
    ray = new THREE.Raycaster(); mouse = new THREE.Vector2();
    var tip = $('tip'), down = null, raf = 0, lastEv = null;
    renderer.domElement.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; });
    renderer.domElement.addEventListener('pointerup', function (e) {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
        var c = pick(e); if (c != null) { setSel(c); host.focus({ preventScroll: true }); }
      }
      down = null;
    });
    renderer.domElement.addEventListener('pointermove', function (e) {
      lastEv = e; if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        if (!lastEv || lastEv.buttons || lastEv.pointerType === 'touch' || !data) { tip.hidden = true; hoverDot.visible = false; return; }
        var c = pick(lastEv);
        if (c == null || data.rise[c] == null) { tip.hidden = true; hoverDot.visible = false; return; }
        var i = c % data.w, j = Math.floor(c / data.w), r = Math.max(0.25, Math.max(data.w, data.h) / 220);
        hoverDot.scale.setScalar(r); hoverDot.position.set(wx(i + 0.5), yAt(i + 0.5, j + 0.5) + r, wz(j + 0.5)); hoverDot.visible = true;
        var hr = host.getBoundingClientRect(), ins = data.inside[c] > 0;
        tip.hidden = false; tip.style.left = (lastEv.clientX - hr.left + 14) + 'px'; tip.style.top = (lastEv.clientY - hr.top + 14) + 'px';
        tip.textContent = '+' + data.rise[c].toFixed(1) + ' dB added · ' + data.existing[c].toFixed(0) + ' dBA' + (ins ? '' : ' · outside park');
      });
    });
    renderer.domElement.addEventListener('pointerleave', function () { tip.hidden = true; hoverDot.visible = false; });
  }
  function zoomBy(f) {
    var off = camera.position.clone().sub(controls.target); off.multiplyScalar(f);
    off.setLength(clamp(off.length(), controls.minDistance, controls.maxDistance)); camera.position.copy(controls.target).add(off); controls.update();
  }
  function rotateBy(deg) {
    var off = camera.position.clone().sub(controls.target), a = deg * Math.PI / 180, x = off.x * Math.cos(a) - off.z * Math.sin(a), z = off.x * Math.sin(a) + off.z * Math.cos(a);
    off.x = x; off.z = z; camera.position.copy(controls.target).add(off); controls.update();
  }

  /* ------------------------------------------------------------------ audio sketch */
  var audio = { ctx: null, on: false };
  function audioInit() {
    if (audio.ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    var ctx = new AC(), len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), b = 0;
    for (var i = 0; i < len; i++) { b = 0.97 * b + (Math.random() * 2 - 1) * 0.25; d[i] = b; }
    var noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.4;
    var gNat = ctx.createGain(); gNat.gain.value = 0;
    var master = ctx.createGain(); master.gain.value = 0;
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), o3 = ctx.createOscillator();
    o1.type = o2.type = o3.type = 'sawtooth'; o1.frequency.value = 55; o2.frequency.value = 55.8; o3.frequency.value = 110.4;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200;
    var gHum = ctx.createGain(); gHum.gain.value = 0;
    noise.connect(bp); bp.connect(gNat); gNat.connect(master);
    o1.connect(lp); o2.connect(lp); o3.connect(lp); lp.connect(gHum); gHum.connect(master);
    master.connect(ctx.destination); noise.start(); o1.start(); o2.start(); o3.start();
    audio.ctx = ctx; audio.gNat = gNat; audio.gHum = gHum; audio.lp = lp; audio.master = master;
    return true;
  }
  function audioSet() {
    if (!audio.ctx || !audio.on || state.sel == null) return;
    var c = state.sel, nat = data.natural[c], imp = data.rise[c]; if (nat == null) return;
    var t = audio.ctx.currentTime, nn = clamp((nat - 15) / 30, 0, 1), ni = clamp(imp / 25, 0, 1);
    audio.gNat.gain.setTargetAtTime(0.05 + 0.3 * nn, t, 0.06);
    audio.gHum.gain.setTargetAtTime(0.22 * Math.pow(ni, 1.1), t, 0.06);
    audio.lp.frequency.setTargetAtTime(140 + 760 * ni, t, 0.08);
  }
  function setAudio(on) {
    try {
      if (on) { if (!audioInit()) { $('hear-note').textContent = 'No sound in this browser'; return; } audio.ctx.resume(); audio.on = true; audio.master.gain.setTargetAtTime(0.6, audio.ctx.currentTime, 0.05); audioSet(); }
      else { audio.on = false; if (audio.ctx) audio.master.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.05); }
    } catch (e) { on = false; audio.on = false; }
    $('hear').setAttribute('aria-pressed', on ? 'true' : 'false');
    $('hear').innerHTML = on ? '&#9724; Stop sound' : '&#9835; Hear the difference';
    $('hear-note').textContent = on ? 'Wind = natural · hum = added' : 'A sketch, not a recording';
  }

  /* ------------------------------------------------------------------ panel */
  function setSel(c, quiet) {
    state.sel = c; placeMarkers(); inspect(quiet); audioSet();
    var k = -1; meters.forEach(function (m, n) { if (m.c === c) k = n; });
    if (k >= 0) state.peak = k;
    $('peak-label').textContent = k === 0 ? 'Loudest spot' : k > 0 ? 'Loud spot ' + (k + 1) + ' of ' + meters.length : 'Your pick';
  }
  function inspect(quiet) {
    var c = state.sel, ex = data.existing[c], na = data.natural[c], r = data.rise[c];
    if (r == null) {
      $('v-exist').textContent = $('v-nat').textContent = $('v-rise').textContent = '–';
      $('left-pct').textContent = '–'; $('cell-rise').textContent = 'No model value here.'; $('cell-note').textContent = '';
      return;
    }
    var lf = left(r), ins = data.inside[c] > 0, i = c % data.w, j = Math.floor(c / data.w);
    $('v-exist').textContent = ex.toFixed(1); $('v-nat').textContent = na.toFixed(1); $('v-rise').textContent = (r >= 0 ? '+' : '') + r.toFixed(1);
    $('left-pct').textContent = pct(lf);
    var ri = $('ring-in'); ri.setAttribute('r', (48 * Math.sqrt(lf)).toFixed(2)); ri.setAttribute('fill', BINS[binOf(r)].col);
    var km = function (n) { return (n * data.blockM / 1000).toFixed(1); };
    $('cell-rise').textContent = (ins ? '' : 'Just outside the park. ') + km(i + 0.5) + ' km east, ' + km(j + 0.5) + ' km south of the map’s corner.';
    $('cell-note').textContent = 'Naturally this spot is ' + analogy(na) + '. With people it is ' + analogy(ex) + '.';
    if (!quiet) announce(data.name + '. With people ' + ex.toFixed(1) + ' dBA, natural ' + na.toFixed(1) + ' dBA, ' + r.toFixed(1) + ' dB added. ' + pct(lf) + ' of the natural listening area remains.');
  }
  function shareKey() { return 'share' + state.thr; }
  function renderRanks() {
    var key = shareKey(), list = summary.slice().sort(function (a, b) { return b[key] - a[key]; }), mx = Math.max.apply(null, list.map(function (p) { return p[key]; })) || 1;
    $('rank-h').textContent = 'Share of each park with ' + state.thr + ' dB or more added';
    var ul = $('ranks'); ul.textContent = '';
    list.forEach(function (p) {
      var li = document.createElement('li'); li.className = p.id === state.park ? 'on' : ''; li.tabIndex = 0; li.setAttribute('role', 'button');
      li.innerHTML = '<span></span><span class="bar"><i></i></span><span class="v"></span>';
      li.children[0].textContent = p.name; li.children[1].firstChild.style.width = (p[key] / mx * 100).toFixed(1) + '%'; li.children[2].textContent = pct(p[key], 1);
      li.setAttribute('aria-label', p.name + ', ' + pct(p[key], 1));
      li.addEventListener('click', function () { setPark(p.id); });
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPark(p.id); } });
      ul.appendChild(li);
    });
    var s = data ? data.stats : null;
    if (s) $('park-line').innerHTML = (LOOK[data.id] ? '<b>Look for:</b> ' + LOOK[data.id] + '<br><br>' : '') + '<b>' + data.name + '</b>: ' + pct(s[key], 1) + ' of the park has ' + state.thr + ' dB or more added. The typical (median) spot gains ' +
      s.median.toFixed(1) + ' dB, and on average ' + pct(s.listening_left_mean) + ' of the natural listening area remains. Small differences between parks are within the model’s uncertainty.';
  }
  function renderLegend() {
    var L = $('legend'), h;
    if (state.ground === 'rise' || state.ground === 'none') {
      h = '<div class="tabs">Sound people add · 1 dB per meter segment</div><div class="bins">' +
        BINS.map(function (b) { return '<span><i style="background:' + b.col + '"></i>' + b.label + '</span>'; }).join('') + '</div>';
    } else {
      var R = RAMPS[state.ground];
      h = '<div class="tabs">' + R.title + ' · meters show sound added</div><div class="ramp" style="background:linear-gradient(90deg,' + R.stops.join(',') + ')"></div>' +
        '<div class="ticks"><span>' + R.min + '</span><span>' + (R.min + R.max) / 2 + '</span><span>' + R.max + '+</span></div>';
    }
    L.innerHTML = h;
  }
  var LOOK = {
    'yosemite': 'Follow the gold: it runs along the park roads and into Yosemite Valley.',
    'sequoia-kings': 'The backcountry is one of the biggest quiet blocks on this map.',
    'joshua-tree': 'Tallest meter of all: Twentynine Palms, on the northern edge.',
    'death-valley': 'Naturally the quietest park here. The red meter is Furnace Creek.',
    'redwood': 'Look for the strip along U.S. 199 at Hiouchi.',
    'lassen': 'The loud strip is the park highway, below Lassen Peak.',
    'pinnacles': 'The smallest park here, so one model square is one colored square.',
    'channel-islands': 'The lone tall meter is not on an island. It is the visitor center at Ventura Harbor.',
    'olympic': 'The tallest meter is the piece of the park in Port Angeles. The coast strip is part of the park too.',
    'mount-rainier': 'The model rings the volcano with added sound, mostly above the roads. A real microphone in the loudest square mostly heard a creek, so read that part with care.',
    'north-cascades': 'A little added almost everywhere, and almost nothing above 6 dB.',
    'crater-lake': 'Highway 62 and the north entrance stand out. Most of the lake stays low.',
    'great-basin': 'The only park here where not one square reaches 6 dB in the model. A real microphone by the visitor center measured a bit more.'
  };
  var STATES = { CA: 'California', NV: 'Nevada', OR: 'Oregon', WA: 'Washington' };
  function renderParks() {
    var box = $('parks'); box.textContent = '';
    var last = null;
    summary.forEach(function (p) {
      if (p.state !== last) { last = p.state; var h = document.createElement('p'); h.className = 'st'; h.textContent = STATES[p.state]; box.appendChild(h); }
      var b = document.createElement('button'); b.type = 'button'; b.id = 'pb-' + p.id;
      b.innerHTML = '<i></i><span></span>'; b.children[0].style.background = BINS[binOf(p.median)].col; b.children[1].textContent = p.name;
      b.setAttribute('aria-pressed', p.id === state.park ? 'true' : 'false');
      b.addEventListener('click', function () { setPark(p.id); });
      box.appendChild(b);
    });
  }

  /* locator */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function proj(lat, lon) { var m = window.CA_MAP; return [(lon - m.lon0) * m.K * m.S, (m.lat0 - lat) * m.S]; }
  function buildLocator() {
    var svg = $('locator'), m = window.CA_MAP; if (!svg || !m) return;
    svg.setAttribute('viewBox', '0 0 ' + m.view[0] + ' ' + m.view[1]);
    ['AZ', 'UT', 'ID'].forEach(function (k) { el('path', { d: m.paths[k], 'class': 'nb' }, svg); });
    ['WA', 'OR', 'NV', 'CA'].forEach(function (k) { el('path', { d: m.paths[k], 'class': 'ca' }, svg); });
    var LEFT = { 'pinnacles': 1, 'channel-islands': 1, 'sequoia-kings': 1, 'great-basin': 1 };
    summary.forEach(function (p) {
      var xy = proj(p.center.lat, p.center.lon), g = el('g', { 'class': 'pk', id: 'pk-' + p.id, tabindex: '0', role: 'button', 'aria-label': 'Show ' + p.name }, svg);
      el('circle', { 'class': 'ring', cx: xy[0], cy: xy[1], r: 6 }, g);
      el('circle', { 'class': 'hit', cx: xy[0], cy: xy[1], r: 15 }, g);
      el('circle', { 'class': 'dot', cx: xy[0], cy: xy[1], r: 6, fill: BINS[binOf(p.median)].col }, g);
      var dy = p.id === 'sequoia-kings' ? -9 : p.id === 'pinnacles' ? 15 : 4;
      var t = el('text', { 'class': 'lbl', x: xy[0] + (LEFT[p.id] ? -10 : 10), y: xy[1] + dy, 'text-anchor': LEFT[p.id] ? 'end' : 'start' }, g);
      t.textContent = p.name.replace(' & Kings Canyon', ' & Kings').replace(' Volcanic', '');
      g.addEventListener('click', function () { setPark(p.id); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPark(p.id); } });
    });
  }
  function updateLocator() { summary.forEach(function (p) { var g = $('pk-' + p.id); if (g) g.setAttribute('class', 'pk' + (p.id === state.park ? ' on' : '')); }); }

  /* ------------------------------------------------------------------ loading */
  function loadImg(src) {
    return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; });
  }
  function loadPark(id) {
    if (cache[id]) return Promise.resolve(cache[id]);
    return fetch('data/' + id + '.json').then(function (r) { return r.json(); }).then(function (d) { var s = d.stats; ['3', '6', '10'].forEach(function (t) { s['share' + t] = s['n' + t] / s.cells; }); cache[id] = d; return d; });
  }
  function loadBase(key) {
    if (key === 'plain' || !data.tex[key]) { baseImgs[key] = null; return Promise.resolve(); }
    var src = data.tex[key];
    if (baseImgs[key] && baseImgs[key]._src === src) return Promise.resolve();
    return loadImg(src).then(function (im) { if (im) im._src = src; baseImgs[key] = im; });
  }

  var token = 0;
  function setPark(id, keepView) {
    var my = ++token; state.park = id;
    $('loading').hidden = false;
    Array.prototype.forEach.call(document.querySelectorAll('#parks button'), function (b) { b.setAttribute('aria-pressed', b.id === 'pb-' + id ? 'true' : 'false'); });
    loadPark(id).then(function (d) {
      if (my !== token) return;
      data = d; baseImgs = {};
      return loadBase(state.base).then(function () {
        if (my !== token) return;
        var s = d.stats;
        $('park-title').textContent = d.name;
        $('park-sub').textContent = pct(s[shareKey()], 1) + ' of the park has ' + state.thr + ' dB or more added · loudest spot +' + s.peak.rise.toFixed(1) + ' dB';
        $('grid-note').textContent = d.name + ': ' + s.cells.toLocaleString() + ' squares of 270 m (' + s.area_km2.toLocaleString() + ' km²). ' +
          (d.k > 1 ? 'On this map each colored square is the loudest of ' + d.k + ' × ' + d.k + ' model squares (' + (d.blockM / 1000).toFixed(2) + ' km).' : 'Each colored square is one model square.');
        if (glOK) { paintGround(); buildTerrain(); buildMeters(); if (!keepView) frameCamera(state.top); }
        else { meters = []; }
        if (!glOK) buildMetersData();
        setSel(meters.length ? meters[0].c : d.peakBlock, true);
        renderRanks(); renderLegend(); updateLocator();
        $('loading').hidden = true;
        announce(d.name + ': ' + pct(s[shareKey()], 1) + ' of the park has ' + state.thr + ' decibels or more added.');
        try { if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id); } catch (e) { /* optional */ }
      });
    });
  }
  function buildMetersData() { // for no-WebGL: still allow peak stepping
    meters = []; for (var c = 0; c < data.rise.length; c++) if (data.rise[c] != null && data.inside[c] > 0) meters.push({ c: c, r: data.rise[c], n: 0 });
    meters.sort(function (a, b) { return b.r - a.r; }); meters = meters.slice(0, 60);
  }

  function seg(id, fn) {
    var box = $(id);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; fn(b, box);
    });
  }
  function radio(box, b) { Array.prototype.forEach.call(box.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }

  function bind() {
    seg('thr', function (b, box) { radio(box, b); state.thr = +b.dataset.t; renderRanks(); if (data) $('park-sub').textContent = pct(data.stats[shareKey()], 1) + ' of the park has ' + state.thr + ' dB or more added · loudest spot +' + data.stats.peak.rise.toFixed(1) + ' dB'; });
    seg('bm', function (b, box) { radio(box, b); state.base = b.dataset.v; if (data) loadBase(state.base).then(function () { if (glOK) paintGround(); }); });
    seg('gc', function (b, box) { radio(box, b); state.ground = b.dataset.v; if (glOK && data) paintGround(); renderLegend(); });
    seg('sh', function (b) {
      var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var v = b.dataset.v;
      if (v === 'meters') { state.meters = on; if (meterMesh) meterMesh.visible = on; placeMarkers(); }
      if (v === 'boundary') { state.boundary = on; if (glOK && data) paintGround(); }
      if (v === 'relief2') { state.relief = on ? 2 : 1; if (glOK && data) { buildTerrain(); buildMeters(); placeMarkers(); } }
    });
    $('prev-peak').addEventListener('click', function () { if (meters.length) setSel(meters[(state.peak - 1 + meters.length) % meters.length].c); });
    $('next-peak').addEventListener('click', function () { if (meters.length) setSel(meters[(state.peak + 1) % meters.length].c); });
    $('hear').addEventListener('click', function () { setAudio(!audio.on); });
    $('zoom-in').addEventListener('click', function () { zoomBy(0.8); });
    $('zoom-out').addEventListener('click', function () { zoomBy(1.25); });
    $('reset').addEventListener('click', function () { state.top = false; $('topdown').setAttribute('aria-pressed', 'false'); frameCamera(false); });
    $('topdown').addEventListener('click', function (e) { state.top = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', state.top ? 'true' : 'false'); frameCamera(state.top); });
    $('spin').addEventListener('click', function (e) { var on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on ? 'true' : 'false'); if (glOK) controls.autoRotate = on && !REDUCED; });
    host.addEventListener('keydown', function (e) {
      if (!data) return;
      var c = state.sel == null ? 0 : state.sel, i = c % data.w, j = Math.floor(c / data.w), big = e.shiftKey ? 5 : 1, used = true;
      switch (e.key) {
        case 'ArrowLeft': i -= big; break; case 'ArrowRight': i += big; break;
        case 'ArrowUp': j -= big; break; case 'ArrowDown': j += big; break;
        case '+': case '=': zoomBy(0.85); e.preventDefault(); return;
        case '-': case '_': zoomBy(1.18); e.preventDefault(); return;
        case '[': $('prev-peak').click(); e.preventDefault(); return;
        case ']': $('next-peak').click(); e.preventDefault(); return;
        case ',': rotateBy(-15); e.preventDefault(); return;
        case '.': rotateBy(15); e.preventDefault(); return;
        default: used = false;
      }
      if (used) { e.preventDefault(); setSel(clamp(j, 0, data.h - 1) * data.w + clamp(i, 0, data.w - 1)); }
    });
    window.addEventListener('hashchange', function () { var id = location.hash.slice(1); if (id && id !== state.park && summary.some(function (p) { return p.id === id; })) setPark(id); });
  }

  /* camera hook for renders and deep links: CBD.view(azimuthDeg, elevationDeg, distance as a share of the park's span) */
  window.CBD = { view: function (az, elv, dist, panX, panZ) {
    if (!glOK || !data) return;
    var sp = Math.max(data.w, data.h), span = sp * (dist || 1.3), a = az * Math.PI / 180, e = elv * Math.PI / 180;
    controls.target.x = (panX || 0) * sp; controls.target.z = (panZ || 0) * sp;
    camera.position.set(controls.target.x + span * Math.cos(e) * Math.sin(a), controls.target.y + span * Math.sin(e), controls.target.z + span * Math.cos(e) * Math.cos(a));
    controls.update();
  }, ready: function () { return !!data && $('loading').hidden; } };

  fetch('data/summary.json').then(function (r) { return r.json(); }).then(function (s) {
    var order = ['CA', 'NV', 'OR', 'WA'];
    summary = s.map(function (p, i) { p._i = i; p.share3 = p.n3 / p.cells; p.share6 = p.n6 / p.cells; p.share10 = p.n10 / p.cells; return p; })
      .sort(function (a, b) { return order.indexOf(a.state) - order.indexOf(b.state) || a._i - b._i; });
    var h = location.hash.slice(1); if (summary.some(function (p) { return p.id === h; })) state.park = h;
    initScene(); bind(); renderParks(); buildLocator(); renderLegend();
    setPark(state.park);
  });
})();
