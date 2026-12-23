/* weight.js: how a load bends the crust, and the glowing fabric that shows it.
   Physics: a thin elastic plate floating on the mantle, solved with a 2D Fourier transform.
     D * del^4(w) + rho_mantle * g * w = load      D = E * Te^3 / (12 * (1 - nu^2))
   w is the sag in metres once the mantle has finished flowing. Te is the plate thickness.
   Used by both the Mono Lake and the Crater Lake maps. Needs THREE r128. */
window.Weight = (function () {
  'use strict';
  var N = 256, DX = 1.5, SHOW = 96, E = 1e11, NU = 0.25, G = 9.81, RHO_M = 3300; // DX and world units in km
  var cosT = new Float64Array(N / 2), sinT = new Float64Array(N / 2), rev = new Uint16Array(N), i;
  for (i = 0; i < N / 2; i++) { cosT[i] = Math.cos(2 * Math.PI * i / N); sinT[i] = Math.sin(2 * Math.PI * i / N); }
  for (i = 0; i < N; i++) { var r = 0, b = 8, k = i; while (b--) { r = r << 1 | k & 1; k >>= 1; } rev[i] = r; }

  function fft1(re, im, o, s, inv) {
    var i, j, k, a, c, t, len, half, st, wr, wi, xr, xi;
    for (i = 0; i < N; i++) { j = rev[i]; if (j > i) { a = o + i * s; c = o + j * s; t = re[a]; re[a] = re[c]; re[c] = t; t = im[a]; im[a] = im[c]; im[c] = t; } }
    for (len = 2; len <= N; len <<= 1) for (half = len >> 1, st = N / len, i = 0; i < N; i += len) for (j = 0, k = 0; j < half; j++, k += st) {
      wr = cosT[k]; wi = inv ? sinT[k] : -sinT[k]; a = o + (i + j) * s; c = a + half * s;
      xr = re[c] * wr - im[c] * wi; xi = re[c] * wi + im[c] * wr; re[c] = re[a] - xr; im[c] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
  function fft2(re, im, inv) { var i; for (i = 0; i < N; i++) fft1(re, im, i * N, 1, inv); for (i = 0; i < N; i++) fft1(re, im, i, N, inv); }

  /* load: pressure in Pa on the N x N grid, centred. Returns sag in metres (down is positive). */
  function sag(load, Te) {
    var re = Float64Array.from(load), im = new Float64Array(N * N), D = E * Math.pow(Te * 1000, 3) / 12 / (1 - NU * NU), x, y;
    fft2(re, im, false);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var kx = 2 * Math.PI * (x < N / 2 ? x : x - N) / (N * DX * 1000), ky = 2 * Math.PI * (y < N / 2 ? y : y - N) / (N * DX * 1000), k2 = kx * kx + ky * ky, f = 1 / (D * k2 * k2 + RHO_M * G) / (N * N), p = y * N + x;
      re[p] *= f; im[p] *= f;
    }
    fft2(re, im, true); return re;
  }

  /* A visible patch SHOW x SHOW cells wide. o: {y0, perMetre, up:[r,g,b] etc} */
  function Fabric(scene, o) {
    var self = this, n = SHOW + 1, a0 = (N - SHOW) / 2, half = SHOW * DX / 2;
    this.now = new Float32Array(n * n); this.goal = new Float32Array(n * n); this.peak = 0; this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    var bits = new Uint16Array(n * n), tex = new THREE.DataTexture(bits, n, n, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
    var U = this.U = { uW: { value: tex }, uT: { value: 0 }, uS: { value: o.perMetre }, uY: { value: o.y0 }, uPk: { value: o.full || 2 }, uTe: { value: 23 } };
    var W = 'uniform highp sampler2D uW;uniform float uT,uS,uY,uPk,uTe;float ww(vec2 p){vec2 u=(p+' + half.toFixed(2) + ')/' + (2 * half).toFixed(2) + '*' + (SHOW / n).toFixed(6) + '+' + (0.5 / n).toFixed(6) + ';return texture2D(uW,clamp(u,0.,1.)).r;}\n';
    var RAMP = 'vec3 ramp(float w){float t=clamp(abs(w)/uPk,0.,1.);t=pow(t,.7);vec3 lo=vec3(.16,.2,.42);vec3 dn=t<.45?mix(lo,vec3(.62,.12,.55),t/.45):t<.8?mix(vec3(.62,.12,.55),vec3(1.,.42,.16),(t-.45)/.35):mix(vec3(1.,.42,.16),vec3(1.,.93,.7),(t-.8)/.2);vec3 up=t<.55?mix(lo,vec3(.05,.55,.75),t/.55):mix(vec3(.05,.55,.75),vec3(.75,1.,.95),(t-.55)/.45);return w<0.?up:dn;}\n';
    // the sheet, drawn as top and base of the plate
    var g = new THREE.PlaneGeometry(2 * half, 2 * half, SHOW * 2, SHOW * 2); g.rotateX(-Math.PI / 2);
    [0, 1].forEach(function (lay) {
      var m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, side: THREE.DoubleSide, depthWrite: !lay,
        vertexShader: W + 'varying vec3 vP;varying float vW;void main(){vP=position;vW=ww(position.xz);vP.y=uY-vW*uS' + (lay ? '-uTe*.22' : '') + ';gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
        fragmentShader: 'precision highp float;' + W + RAMP + 'varying vec3 vP;varying float vW;float gl(vec2 p,float s,float w){vec2 q=abs(fract(p/s-.5)-.5)/max(fwidth(p/s),1e-5);return 1.-min(min(q.x,q.y)/w,1.);}' +
          'void main(){float r=length(vP.xz)/' + half.toFixed(1) + ';float fade=1.-smoothstep(.5,.98,r);float l=gl(vP.xz,3.,1.3),b=gl(vP.xz,15.,1.9);vec3 c=ramp(vW);float k=pow(clamp(abs(vW)/uPk,0.,1.),.6);' +
          'float pulse=.5+.5*sin(r*26.-uT*1.6);float a=(.1+.34*k)+l*(.4+.5*k)+b*.35;c=c*(.7+l*1.1+b*.5)+c*pulse*k*.16;gl_FragColor=vec4(c,clamp(a,0.,.96)*fade' + (lay ? '*.34' : '') + ');}' }));
      m.frustumCulled = false; m.renderOrder = lay ? 1 : 2; self.group.add(m);
    });
    // mantle: motes that slide out from under the load (or in, when it is taken away)
    var pn = 2200, pp = new Float32Array(pn * 3); for (var i = 0; i < pn; i++) { pp[i * 3] = Math.random(); pp[i * 3 + 1] = Math.random(); pp[i * 3 + 2] = Math.random(); }
    var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); this.UF = { value: 0 };
    var motes = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: Object.assign({ uF: this.UF }, U), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: W + 'uniform float uF;varying float vA;void main(){float k=fract(position.x+uT*.035*sign(uF)*min(abs(uF),1.6));float r=3.+k*58.,a=position.y*6.2832+k*.35;vec2 p=vec2(cos(a),sin(a))*r;float y=uY-uTe*.22-1.5-position.z*8.-ww(p)*uS*.9;vA=sin(k*3.1416)*min(abs(uF),1.)*(1.-position.z*.6);vec4 v=viewMatrix*vec4(p.x,y,p.y,1.);gl_PointSize=(1.2+position.z*1.6)*170./-v.z;gl_Position=projectionMatrix*v;}',
      fragmentShader: 'precision highp float;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.45,.2,1.)*pow(max(1.-d,0.),2.)*vA*.8;}' }));
    motes.frustumCulled = false; motes.renderOrder = 3; this.group.add(motes);
    // beams: one per loaded cell, from the water (or the rock) down to the sheet
    var cap = o.beams || 900, bp = new Float32Array(cap * 6), bv = new Float32Array(cap * 2 * 3), bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('aV', new THREE.BufferAttribute(bv, 3)); // aV: end, strength, seed
    var beams = new THREE.LineSegments(bg, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: W + 'attribute vec3 aV;varying vec3 vV;void main(){vV=aV;vec3 p=position;if(aV.x>.5)p.y=uY-ww(p.xz)*uS;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'precision highp float;uniform float uT;varying vec3 vV;void main(){float s=abs(vV.y),dir=vV.y>0.?1.:-1.;float q=fract(vV.x*1.3-dir*uT*.45+vV.z);float p=pow(1.-abs(q*2.-1.),6.);vec3 c=dir>0.?vec3(.35,.85,1.):vec3(1.,.55,.25);gl_FragColor=vec4(c*(.12+p*1.2)*s,1.);}' }));
    beams.frustumCulled = false; beams.renderOrder = 4; this.group.add(beams);
    this.setBeams = function (list) { // [x, yTop, z, strength -1..1]
      var c = Math.min(cap, list.length), i; for (i = 0; i < c; i++) { var b = list[i], q = i * 6; bp[q] = bp[q + 3] = b[0]; bp[q + 1] = b[1]; bp[q + 4] = 0; bp[q + 2] = bp[q + 5] = b[2]; var s = (i * 0.618) % 1; bv[q] = 0; bv[q + 3] = 1; bv[q + 1] = bv[q + 4] = b[3]; bv[q + 2] = bv[q + 5] = s; }
      bg.setDrawRange(0, c * 2); bg.attributes.position.needsUpdate = bg.attributes.aV.needsUpdate = true;
    };
    this.setLoad = function (load, Te) {
      var w = sag(load, Te), x, y, m = 0; for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var v = w[(y + a0) * N + x + a0]; self.goal[y * n + x] = v; if (Math.abs(v) > Math.abs(m)) m = v; }
      self.peak = m; U.uTe.value = Te; self.moving = true; return m;
    };
    this.tick = function (dt, t, instant) {
      U.uT.value = t; if (!self.moving) return; var k = instant ? 1 : 1 - Math.exp(-dt * 2.6), d = 0, i, m = 0;
      for (i = 0; i < n * n; i++) { var e = self.goal[i] - self.now[i]; self.now[i] += e * k; d = Math.max(d, Math.abs(e)); if (Math.abs(self.now[i]) > Math.abs(m)) m = self.now[i]; bits[i] = THREE.DataUtils.toHalfFloat(self.now[i]); }
      self.UF.value = clamp(m / U.uPk.value * 1.5, -1.6, 1.6); tex.needsUpdate = true; if (d < 1e-4) self.moving = false;
    };
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  /* add mass (kg) at world x, z (km) to a load grid */
  function put(load, x, z, kg) { var i = Math.round(x / DX) + N / 2, j = Math.round(z / DX) + N / 2; if (i >= 0 && j >= 0 && i < N && j < N) load[j * N + i] += kg * G / (DX * DX * 1e6); }
  return { Fabric: Fabric, sag: sag, put: put, blank: function () { return new Float64Array(N * N); }, N: N, DX: DX };
})();
