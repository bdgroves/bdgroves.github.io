// The globe that turns. The whole world is painted once as two round, equal-area halves (see `halves` in app.js).
// The graphics chip then wraps them around a ball, so turning it costs almost nothing, even on a phone.
import { RAD } from './geo.js';
import { PAGE } from './layout.js';
import { words, measure } from './draw.js';
const { W, MH } = PAGE,
  TURN = 17, // seconds for one trip around
  FAR = 75; // how far it tips toward either pole
export const REACH = 95; // degrees each half covers, a little past its edge so the two can overlap

const VERT = `#version 300 es
in vec2 at; out vec2 p; uniform vec4 box;
void main(){ p = at * 1.012; gl_Position = vec4(box.xy + at * 1.012 * box.zw, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 p; out vec4 o;
uniform sampler2D front, back; uniform vec2 tip, way; uniform float reach, px;
vec2 lay(vec3 w){ return vec2(w.x, -w.y) * sqrt(2. / max(.02, 1. + w.z)) / reach * .5 + .5; }
void main(){
  float d = length(p), edge = 1. - smoothstep(1. - 1.5 * px, 1., d); if (edge <= 0.) discard;
  vec3 v = vec3(p, sqrt(max(0., 1. - d * d)));
  float y = v.y * tip.x + v.z * tip.y, z = v.z * tip.x - v.y * tip.y;
  vec3 w = vec3(v.x * way.x + z * way.y, y, z * way.x - v.x * way.y);
  vec3 c = mix(texture(back, lay(vec3(-w.x, w.y, -w.z))).rgb, texture(front, lay(w)).rgb, smoothstep(-.06, .06, w.z));
  float s = clamp((length(p - vec2(-.35, .4)) - .6) / .95, 0., 1.) * .42;
  o = vec4(mix(c, vec3(43., 64., 82.) / 255., s) * edge, edge);
}`;

// Big names only while it moves. The full set comes back when it stops.
const NAMES = [
  ...[
    ['Pacific Ocean', -152, 22],
    ['Pacific Ocean', -122, -26],
    ['Atlantic Ocean', -42, 29],
    ['Atlantic Ocean', -15, -22],
    ['Indian Ocean', 78, -16],
    ['Southern Ocean', 20, -59],
    ['Southern Ocean', 160, -62],
    ['Southern Ocean', -100, -62],
    ['Arctic Ocean', -160, 80],
  ].map(a => [...a, 'water', 1]),
  ...[
    ['Canada', -106, 58, 1],
    ['United States', -99, 39.5, 1],
    ['Mexico', -102.5, 24],
    ['Greenland', -41, 73],
    ['Brazil', -53, -9, 1],
    ['Argentina', -66, -35],
    ['Peru', -75, -9],
    ['Colombia', -73, 4],
    ['Russia', 97, 62, 1],
    ['Kazakhstan', 67, 48],
    ['Mongolia', 103.5, 46.7],
    ['China', 103, 35, 1],
    ['India', 79, 22, 1],
    ['Iran', 54, 32.5],
    ['Saudi Arabia', 45, 24],
    ['Indonesia', 114, -1],
    ['Australia', 134, -25, 1],
    ['Algeria', 2.5, 28],
    ['Nigeria', 8, 9.5],
    ['Ethiopia', 39.5, 8.5],
    ['D.R. Congo', 23.5, -3],
    ['South Africa', 24, -29.5],
    ['France', 2.5, 46.7],
    ['Antarctica', 80, -78, 1],
  ].map(([n, lo, la, top]) => [n, lo, la, 'country', top]),
];

export const canSpin = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
};

// host: the box laid over the map. on: { start, rest(lon, lat), change }.
export function makeBall(host, on) {
  const glc = document.createElement('canvas'),
    txt = document.createElement('canvas'),
    gl = glc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  host.replaceChildren(glc, txt);
  const prog = gl.createProgram();
  for (const [kind, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(prog, 'at'));
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'at'), 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const U = n => gl.getUniformLocation(prog, n),
    u = Object.fromEntries(['box', 'tip', 'way', 'reach', 'px', 'front', 'back'].map(n => [n, U(n)]));
  gl.uniform1f(u.reach, 2 * Math.sin((REACH / 2) * RAD));
  const skins = [0, 1].map(i => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [a, b] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, a, b);
    return t;
  });
  gl.uniform1i(u.front, 0);
  gl.uniform1i(u.back, 1);

  const B = { lon: 0, lat: 0, going: null, shown: false, lost: false };
  let lonA = 0,
    disc = [668, 638, 430],
    P = null,
    tags = [],
    scale = 1,
    seenOnScreen = true,
    raf = 0,
    last = 0,
    v = [0, 0];
  glc.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    B.lost = true;
    B.hide();
  });

  // halves: two canvases, the first centred on lon and the equator, the second on the far side
  B.dress = (halves, lon, view, colors) => {
    lonA = lon;
    disc = [view.tx, view.ty, view.S];
    P = colors;
    halves.forEach((c, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, skins[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
    });
    tags = [];
    if (B.shown) B.draw();
  };
  const size = () => {
    const w = Math.round(host.clientWidth * Math.min(2, devicePixelRatio || 1)) || W,
      h = Math.round((w * MH) / W);
    if (glc.width === w && glc.height === h && tags.length) return;
    glc.width = txt.width = w;
    glc.height = txt.height = h;
    scale = w / W;
    // names keep a readable size on a phone, and the lesser ones step aside there
    const css = host.clientWidth / W,
      tiny = css < 0.55,
      grow = Math.max(1, 0.66 / css);
    tags = NAMES.filter(n => !tiny || n[4]).map(([name, lo, la, kind]) => {
      const sea = kind === 'water',
        o = {
          font: sea ? 'water' : 'country',
          size: (sea ? 12.5 : 9.6) * grow,
          track: sea ? 0.01 : 0.14,
          color: sea ? P.waterText : P.country,
          halo: 0.5,
          haloColor: sea ? '#E4EFF2' : undefined,
        },
        lines = sea ? name.split(' ') : [name.toUpperCase()],
        step = o.size * 1.5,
        tw = Math.max(...lines.map(l => measure(l, o))) + 12,
        th = lines.length * step + 8,
        c = document.createElement('canvas');
      c.width = Math.ceil(tw * scale);
      c.height = Math.ceil(th * scale);
      lines.forEach((l, i) => words(c.getContext('2d'), l, tw / 2, 4 + (i + 0.5) * step, o, scale));
      return { lo, la, c };
    });
  };
  B.draw = () => {
    size();
    gl.viewport(0, 0, glc.width, glc.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const ball = (x, y, r, lon, lat) => {
      gl.uniform4f(u.box, (x / W) * 2 - 1, 1 - (y / MH) * 2, (r / W) * 2, (r / MH) * 2);
      gl.uniform2f(u.tip, Math.cos(lat * RAD), Math.sin(lat * RAD));
      gl.uniform2f(u.way, Math.cos((lon - lonA) * RAD), Math.sin((lon - lonA) * RAD));
      gl.uniform1f(u.px, 1 / (r * scale));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    ball(...disc, B.lon, B.lat);
    ball(W - 122, 126, 88, B.lon + 180, -B.lat);
    const g = txt.getContext('2d'),
      s0 = Math.sin(B.lat * RAD),
      c0 = Math.cos(B.lat * RAD);
    g.clearRect(0, 0, txt.width, txt.height);
    for (const t of tags) {
      const l = (t.lo - B.lon) * RAD,
        sp = Math.sin(t.la * RAD),
        cp = Math.cos(t.la * RAD),
        near = s0 * sp + c0 * cp * Math.cos(l);
      if (near < 0.3) continue;
      g.globalAlpha = Math.min(1, (near - 0.3) / 0.22);
      g.drawImage(
        t.c,
        Math.round((disc[0] + disc[2] * cp * Math.sin(l)) * scale - t.c.width / 2),
        Math.round((disc[1] - disc[2] * (c0 * sp - s0 * cp * Math.cos(l))) * scale - t.c.height / 2),
      );
    }
    g.globalAlpha = 1;
  };
  B.show = () => {
    if (B.shown || B.lost) return;
    B.shown = true;
    host.classList.add('on');
    B.draw();
    on.start?.();
  };
  B.hide = () => {
    B.shown = false;
    B.going = null;
    cancelAnimationFrame(raf);
    raf = 0;
    host.classList.remove('on');
    txt.getContext('2d').clearRect(0, 0, txt.width, txt.height); // its names go at once, so they never double up with the page's
    on.change?.();
  };
  const set = (lon, lat) => {
    B.lon = ((((lon + 180) % 360) + 360) % 360) - 180;
    B.lat = Math.max(-FAR, Math.min(FAR, lat));
  };
  B.at = (lon, lat = B.lat) => {
    set(lon, lat);
    B.show();
    B.draw();
  };
  const run = way => {
    B.going = way;
    last = 0;
    B.show();
    on.change?.();
    if (!raf) raf = requestAnimationFrame(tick);
  };
  // once: a single slow turn that ends where it began. on: keeps going. coast: a push that dies away.
  B.once = () => run({ kind: 'once', t: 0, from: B.lon });
  B.spin = () => run({ kind: 'on', speed: 0 });
  B.stop = () => {
    if (!B.shown) return;
    B.going = null;
    on.change?.();
    on.rest?.(B.lon, B.lat);
  };
  function tick(now) {
    raf = 0;
    const g = B.going;
    if (!g) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
    last = now;
    if (seenOnScreen) {
      if (g.kind === 'once') {
        g.t += dt;
        const e = 0.12, // ease in, hold steady, ease out
          q = Math.min(1, g.t / (TURN * 1.1)),
          s = q < e ? (q * q) / (2 * e) : q > 1 - e ? 1 - e - ((1 - q) * (1 - q)) / (2 * e) : q - e / 2;
        set(g.from - (360 * s) / (1 - e), B.lat);
        if (q === 1) {
          B.draw();
          return B.stop();
        }
      } else if (g.kind === 'on') {
        g.speed = Math.min(1, g.speed + dt * 1.5);
        set(B.lon - (360 / TURN) * g.speed * dt, B.lat);
      } else {
        const k = Math.exp(-dt * 2.6);
        v = [v[0] * k, v[1] * k];
        set(B.lon + v[0] * dt, B.lat + v[1] * dt);
        if (Math.hypot(...v) < 3) {
          B.draw();
          return B.stop();
        }
      }
      B.draw();
    }
    raf = requestAnimationFrame(tick);
  }

  // hands on
  B.grip = el => {
    let from = null;
    const deg = () => 1 / (((disc[2] * host.clientWidth) / W) * RAD);
    el.onpointerdown = e => {
      if (B.lost || !on.ready() || e.button) return;
      el.setPointerCapture(e.pointerId);
      B.going = null;
      v = [0, 0];
      from = { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false };
    };
    el.onpointermove = e => {
      if (!from) return;
      const dx = e.clientX - from.x,
        dy = e.clientY - from.y,
        dt = Math.max(1, e.timeStamp - from.t) / 1000,
        k = deg();
      if (!from.moved && Math.hypot(dx, dy) < 4) return;
      if (!from.moved) {
        from.moved = true;
        el.classList.add('held');
        B.show();
        on.change?.();
      }
      set(B.lon - dx * k, B.lat + dy * k);
      v = [v[0] * 0.6 + ((-dx * k) / dt) * 0.4, v[1] * 0.6 + ((dy * k) / dt) * 0.4];
      Object.assign(from, { x: e.clientX, y: e.clientY, t: e.timeStamp });
      B.draw();
    };
    el.onpointerup = el.onpointercancel = e => {
      if (!from) return;
      const { moved, t } = from;
      from = null;
      el.classList.remove('held');
      if (!moved) return B.shown ? B.stop() : undefined; // a tap holds it still
      if (e.timeStamp - t > 90) v = [0, 0];
      const m = Math.hypot(...v);
      if (m > 220) v = v.map(x => (x * 220) / m);
      if (m < 12) B.stop();
      else run({ kind: 'coast' });
    };
    el.onkeydown = e => {
      const s = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
      if (!s || !on.ready()) return;
      e.preventDefault();
      B.going = null;
      B.at(B.lon + s[0], B.lat + s[1]);
      clearTimeout(B.wait);
      B.wait = setTimeout(B.stop, 700);
    };
  };
  new IntersectionObserver(([e]) => {
    seenOnScreen = e.isIntersecting;
    last = 0;
  }).observe(host);
  addEventListener('resize', () => B.shown && B.draw());
  B.set = set;
  return B;
}
