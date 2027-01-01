// Puts one finished page together: map, title, globe, photo, chart, facts, credits.
import { geoPath, geoOrthographic, geoAzimuthalEqualArea, geoGraticule } from '../vendor/geo.js';
import { PAGE, GRID } from './layout.js';
const { W, MH, H } = PAGE,
  pt = s => (s * 100) / 72;
const F = { sans: 'RF Sans', serif: 'RF Serif' };
export const FONTS = {
  country: [600, '', F.sans],
  state: [500, '', F.sans],
  range: [800, '', F.sans],
  water: [400, 'italic', F.serif],
  land: [400, 'italic', F.serif],
  mountain: [500, 'italic', F.serif],
  city: [500, '', F.sans],
  peak: [500, '', F.sans],
  sans: [500, '', F.sans],
  semi: [600, '', F.sans],
  serif: [400, '', F.serif],
  serifi: [400, 'italic', F.serif],
  title: [700, '', F.serif],
};
const font = (f, size, k = 1) => {
  const [w, i, n] = FONTS[f];
  return `${i} ${w} ${pt(size) * k}px "${n}", ${n === F.serif ? 'Georgia, serif' : 'system-ui, sans-serif'}`;
};
let mc;
const M = {};
export const measure = (t, { font: f = 'sans', size, track = 0 }) => {
  const id = f + t;
  mc ||= document.createElement('canvas').getContext('2d');
  if (!(id in M)) {
    mc.font = font(f, 72);
    M[id] = mc.measureText(t).width / 72;
  }
  return M[id] * size + track * pt(size) * Math.max(0, [...t].length - 1);
};

export const LOOK = {
  landStops: [-150, 0, 300, 900, 1800, 3000, 4500, 5600, 7000],
  land: ['#D3DCC8', '#D9E0CC', '#E1E3CF', '#E7E1CD', '#E8DEC9', '#E4D9C6', '#E8E1D4', '#F3F0E9', '#FFFFFF'],
  seaStops: [-5000, -3000, -1200, -200, 0],
  sea: ['#A9C5D3', '#B4CEDA', '#C0D7E0', '#CFE1E7', '#D8E8EC'],
  rangeStops: [500, 2000, 3500, 5000, 6200, 7500],
  strength: 0.92,
  shadow: '#5A6E86',
  water: '#6E9CB3',
  waterText: '#4F7F98',
  border: '#8B867C',
  country: '#6E6960',
  physical: '#6A5D4B',
  ink: '#23211D',
  soft: '#6B665C',
  paper: '#FBFAF6',
};
const pal = (name, range, edge, text, mount, bar, lite) => ({ ...LOOK, name, range, edge, text, mount, bar, lite });
export const COLORS = {
  amber: pal(
    'Amber',
    ['#D98A2E', '#D8862C', '#DB8E37', '#E2A152', '#F0CFA0', '#FFF8EC'],
    '#8A4B12',
    '#96500F',
    '#4A2E10',
    '#D8862C',
    '#E9B878',
  ),
  brick: pal(
    'Brick',
    ['#C8644A', '#C66047', '#CB6D55', '#D68B76', '#EBC2B5', '#FFF6F2'],
    '#7A2D1A',
    '#9A3B24',
    '#47190E',
    '#C66047',
    '#E2A493',
  ),
  teal: pal(
    'Teal',
    ['#3F9A92', '#3C968E', '#4BA098', '#74B7B0', '#B9DDD9', '#F3FCFA'],
    '#155A54',
    '#146C64',
    '#0C3835',
    '#3C968E',
    '#93C9C3',
  ),
  plum: pal(
    'Plum',
    ['#94689F', '#90649B', '#9B72A5', '#B293BB', '#D8C6DD', '#FAF5FB'],
    '#4F2B5A',
    '#6F4380',
    '#341A3C',
    '#90649B',
    '#C3A8CB',
  ),
};

export const projection = (view, k) =>
  (view.mode === 'globe' ? geoOrthographic().clipAngle(90) : geoAzimuthalEqualArea().clipAngle(Math.min(150, 100)))
    .rotate([-view.lon0, -view.lat0])
    .scale(view.S * k)
    .translate([view.tx * k, view.ty * k])
    .precision(0.3);
export const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

// black-and-white cover maps, drawn at any size
export function maskOf(w, h, draw) {
  const c = canvas(w, h),
    g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000';
  draw(g);
  const d = g.getImageData(0, 0, w, h).data,
    o = new Uint8Array(w * h);
  for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + 3];
  return o;
}
export function leashShape(g, view, k, range) {
  g.beginPath();
  for (const [lo, la] of range.core) {
    const q = view.forward(lo, la);
    if (!q) continue;
    const r = (range.leash / view.kmu) * k;
    g.moveTo(q[0] * k + r, q[1] * k);
    g.arc(q[0] * k, q[1] * k, r, 0, 7);
  }
  g.fill();
}
export function rangeShape(g, view, k, range, world) {
  const path = geoPath(projection(view, k), g);
  g.save();
  if (range.clip) {
    g.beginPath();
    for (const c of range.clip) path(c);
    g.clip();
  } else if (range.only) {
    g.beginPath();
    path(world.countries.find(c => c.iso === range.only).geometry);
    g.clip();
  }
  const spots = (L, km) => {
    g.beginPath();
    for (let i = 0; i < L.length; i++) {
      const [lo, la] = L[i],
        q = view.forward(lo, la);
      if (!q) continue;
      const r = ((typeof km === 'function' ? km(L[i]) : km) / view.kmu) * k;
      g.moveTo(q[0] * k + r, q[1] * k);
      g.arc(q[0] * k, q[1] * k, r, 0, 7);
    }
    g.fill();
  };
  if (range.patches) {
    g.beginPath();
    path({ type: 'MultiPolygon', coordinates: range.patches.filter(p => p.keep).map(p => p.rings) });
    g.fill();
    if (range.thick) {
      g.strokeStyle = g.fillStyle;
      g.lineWidth = range.thick * k;
      g.lineJoin = 'round';
      g.stroke();
    }
    if (range.leash && !range.fade) {
      g.globalCompositeOperation = 'destination-in';
      spots(range.core, range.leash);
      g.globalCompositeOperation = 'source-over';
    }
  }
  if (range.dots?.length) spots(range.dots, p => (p[3] > 5000 ? Math.max(range.radius, 12) : range.radius));
  g.restore();
}

export function words(g, s, x, y, o, k) {
  // one line; x,y in units; middle baseline
  g.font = font(o.font, o.size, k);
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  const base = y * k + pt(o.size) * k * (o.shift ?? 0.34),
    tr = (o.track || 0) * pt(o.size) * k,
    w = measure(s, o) * k;
  let X = x * k - (o.align === 'l' ? 0 : o.align === 'r' ? w : w / 2);
  const run = f => {
    if (!tr) return f(s, X, base);
    let u = X;
    for (const c of s) {
      f(c, u, base);
      u += g.measureText(c).width + tr;
    }
  };
  if (o.halo) {
    g.lineJoin = 'round';
    g.strokeStyle = o.haloColor || '#FFF9EE';
    g.globalAlpha = o.halo;
    g.lineWidth = pt(o.size) * k * 0.26 + 0.8 * k;
    run((a, b, c) => g.strokeText(a, b, c));
    g.globalAlpha = 1;
  }
  g.fillStyle = o.color;
  run((a, b, c) => g.fillText(a, b, c));
}
export function wrap(s, w, o) {
  const T = s.split(' '),
    fitTo = L => {
      const out = [];
      let c = '';
      for (const t of T) {
        const n = c ? c + ' ' + t : t;
        if (measure(n, o) > L && c) {
          out.push(c);
          c = t;
        } else c = n;
      }
      return [...out, c];
    };
  let best = fitTo(w);
  for (let L = w; L > w * 0.5; L -= w * 0.0125) {
    const l = fitTo(L);
    if (l.length > best.length || Math.max(...l.map(x => measure(x, o))) > w) break;
    best = l;
  }
  return best;
}

export function vectors(g, view, k, w, P, km) {
  const path = geoPath(projection(view, k), g),
    line = (L, color, lw, a = 1, dash) => {
      g.beginPath();
      for (const f of L) path(f.geometry);
      g.strokeStyle = color;
      g.lineWidth = lw * k;
      g.globalAlpha = a;
      g.setLineDash(dash ? dash.map(d => d * k) : []);
      g.stroke();
      g.globalAlpha = 1;
      g.setLineDash([]);
    };
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const rk = km > 9000 ? 2 : km > 5500 ? 4 : km > 2500 ? 5 : 8,
    lk = km > 9000 ? 1 : km > 5500 ? 3 : km > 2500 ? 5 : 7;
  line(
    w.rivers.filter(r => r.r <= rk),
    P.water,
    0.62,
    0.55,
  );
  g.beginPath();
  for (const l of w.lakes) if (l.r <= lk) path(l.geometry);
  g.fillStyle = '#CFE2EA';
  g.fill();
  g.strokeStyle = P.water;
  g.lineWidth = 0.5 * k;
  g.stroke();
  if (km >= 420)
    line(
      w.countries.filter(c => c.iso !== 'AQ'),
      P.water,
      0.55,
      0.55,
    );
  if (km < 6500) line(w.states, P.border, 0.55, 0.55);
  g.lineCap = 'butt';
  const a = w.borders.filter(b => !b.d),
    b = w.borders.filter(b => b.d);
  line(a, '#FFFFFF', 2.6, 0.38);
  line(a, P.border, 1.1);
  line(b, '#FFFFFF', 2.8, 0.45);
  line(b, P.border, 1.25, 1, [2.6, 2.2]);
}

function labels(g, L, k, P) {
  for (const l of L) {
    if (l.kind === 'scale') {
      g.strokeStyle = P.soft;
      g.lineWidth = 1.4 * k;
      for (const [dy, len] of [
        [-3.6, l.len],
        [3.6, l.kmLen],
      ]) {
        g.beginPath();
        g.moveTo(l.x * k, (l.y + dy) * k);
        g.lineTo((l.x + len) * k, (l.y + dy) * k);
        g.stroke();
      }
      const f = n => n.toLocaleString('en-US');
      words(g, `${f(l.mi)} mi`, l.x, l.y - 14, { font: 'sans', size: 8.8, color: P.soft, align: 'l', halo: 0.4 }, k);
      words(g, `${f(l.mi)} km`, l.x, l.y + 14, { font: 'sans', size: 8.8, color: P.soft, align: 'l', halo: 0.4 }, k);
    } else if (l.kind === 'range') {
      g.strokeStyle = P.text;
      g.lineWidth = 1.7 * k;
      g.beginPath();
      g.moveTo(l.line[0] * k, l.line[1] * k);
      g.lineTo(l.line[2] * k, l.line[3] * k);
      g.stroke();
      l.lines.forEach((s, i) =>
        words(
          g,
          s,
          l.side ? l.x + l.w - 4 : l.x,
          l.y + pt(15) * (0.5 + i * 0.95) + 2,
          { font: 'range', size: 15, color: P.text, align: l.side ? 'r' : 'l', halo: 0.45 },
          k,
        ),
      );
    } else if (l.kind === 'mountain')
      for (const pass of [0, 1])
        for (const [c, x, y, r] of l.glyphs) {
          g.save();
          g.translate(x * k, y * k);
          g.rotate(r);
          g.font = font('mountain', l.size, k);
          g.textAlign = 'center';
          g.textBaseline = 'alphabetic';
          const b = pt(l.size) * k * 0.33;
          if (!pass) {
            g.lineJoin = 'round';
            g.strokeStyle = '#FFF6E6';
            g.globalAlpha = 0.6;
            g.lineWidth = pt(l.size) * k * 0.2 + 0.8 * k;
            g.strokeText(c, 0, b);
          } else {
            g.fillStyle = P.mount;
            g.fillText(c, 0, b);
          }
          g.restore();
        }
    else if (l.kind === 'city' || l.kind === 'peak') {
      const x = l.px * k,
        y = l.py * k;
      if (l.kind === 'city') {
        g.fillStyle = '#FFF9EE';
        g.beginPath();
        g.arc(x, y, 3.4 * k, 0, 7);
        g.fill();
        g.fillStyle = P.ink;
        g.beginPath();
        g.arc(x, y, 2.2 * k, 0, 7);
        g.fill();
      } else {
        const t = r => {
          g.beginPath();
          g.moveTo(x, y - r * k);
          g.lineTo(x + r * 0.95 * k, y + r * 0.8 * k);
          g.lineTo(x - r * 0.95 * k, y + r * 0.8 * k);
          g.closePath();
          g.fill();
        };
        g.fillStyle = '#FFF9EE';
        t(5.6);
        g.fillStyle = P.ink;
        t(3.8);
      }
      words(g, l.text, l.x, l.y, { ...l, align: 'l', color: P.ink, halo: 0.6 }, k);
    } else {
      const c =
          l.kind === 'water'
            ? l.onRange
              ? '#24485A'
              : P.waterText
            : l.kind === 'land'
              ? l.onRange
                ? P.mount
                : P.physical
              : l.kind === 'state'
                ? '#7F796E'
                : l.onRange
                  ? '#443B2F'
                  : P.country,
        n = l.lines.length;
      l.lines.forEach((s, i) =>
        words(
          g,
          s,
          l.x,
          l.y + (i - (n - 1) / 2) * pt(l.size) * 1.02,
          {
            ...l,
            color: c,
            halo: l.kind === 'water' ? (l.onRange ? 0.6 : 0.35) : 0.55,
            haloColor: l.kind === 'water' ? '#E4EFF2' : undefined,
          },
          k,
        ),
      );
    }
  }
}

export function globe(g, k, x, y, r, lon0, lat0, world, range, P, box) {
  const v = { mode: 'globe', lon0, lat0, S: r, tx: x, ty: y, kmu: 6371 / r },
    pr = projection(v, k),
    path = geoPath(pr, g),
    disc = () => {
      g.beginPath();
      g.arc(x * k, y * k, r * k, 0, 7);
    };
  g.save();
  for (let i = 1; i < 15; i++) {
    g.globalAlpha = 0.026;
    g.fillStyle = '#22303C';
    g.beginPath();
    g.arc((x + 4) * k, (y + 8) * k, (r + i * 1.25) * k, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  disc();
  g.fillStyle = '#CFE0E7';
  g.fill();
  disc();
  g.clip();
  g.beginPath();
  path(geoGraticule().step([30, 30])());
  g.strokeStyle = 'rgba(255,255,255,.7)';
  g.lineWidth = 0.7 * k;
  g.stroke();
  g.beginPath();
  for (const c of world.countries) path(c.geometry);
  g.fillStyle = '#F1ECE0';
  g.fill();
  g.strokeStyle = '#F1ECE0';
  g.lineWidth = 0.5 * k;
  g.stroke();
  const m = canvas(Math.ceil(2 * r * k), Math.ceil(2 * r * k)),
    q = m.getContext('2d');
  q.translate(-(x - r) * k, -(y - r) * k);
  q.fillStyle = P.bar;
  rangeShape(
    q,
    {
      ...v,
      forward: (lo, la) => {
        const p = pr([lo, la]),
          c =
            Math.sin((la * Math.PI) / 180) * Math.sin((lat0 * Math.PI) / 180) +
            Math.cos((la * Math.PI) / 180) * Math.cos((lat0 * Math.PI) / 180) * Math.cos(((lo - lon0) * Math.PI) / 180);
        return c > 0 ? [p[0] / k, p[1] / k] : null;
      },
    },
    k,
    { ...range, thick: 1.6, radius: Math.max(range.radius || 0, (6371 / r) * 1.6) },
    world,
  );
  if (range.where !== 'both') {
    q.globalCompositeOperation = range.where !== 'land' ? 'destination-out' : 'destination-in';
    const p2 = geoPath(pr, q);
    q.beginPath();
    for (const c of world.countries) p2(c.geometry);
    q.fill();
  }
  g.drawImage(m, (x - r) * k, (y - r) * k);
  const sh = g.createRadialGradient(
    (x - r * 0.35) * k,
    (y - r * 0.35) * k,
    r * 0.5 * k,
    (x - r * 0.35) * k,
    (y - r * 0.35) * k,
    r * 1.5 * k,
  );
  sh.addColorStop(0, 'rgba(43,64,82,0)');
  sh.addColorStop(1, 'rgba(43,64,82,.46)');
  g.fillStyle = sh;
  disc();
  g.fill();
  if (box) {
    g.beginPath();
    path({ type: 'LineString', coordinates: box });
    g.strokeStyle = P.ink;
    g.lineWidth = 2.1 * k;
    g.lineJoin = 'round';
    g.stroke();
  }
  g.restore();
  disc();
  g.strokeStyle = '#9DB3BF';
  g.lineWidth = 0.9 * k;
  g.stroke();
}

function chart(g, k, x, y, w, h, st, P) {
  // where the range sits, by height
  const X = m => x + (w * m) / st.top,
    max = Math.max(...st.bins),
    Y = v => y + h - (h * 0.74 * v) / max,
    step = st.step,
    v = i => st.bins[i] || 0;
  g.strokeStyle = '#DAD5CA';
  g.lineWidth = 0.8 * k;
  for (const f of st.ticks)
    if (f) {
      g.beginPath();
      g.moveTo(X(f / 3.28084) * k, y * k);
      g.lineTo(X(f / 3.28084) * k, (y + h) * k);
      g.stroke();
    }
  const area = (a, b, c) => {
    g.beginPath();
    g.moveTo(X(a) * k, (y + h) * k);
    const at = m => {
      const t = m / step - 0.5,
        i = Math.floor(t);
      return v(Math.max(0, i)) * (1 - (t - i)) + v(i + 1) * (t - i);
    };
    for (let m = a; m <= b; m += step / 2) g.lineTo(X(m) * k, Y(at(m)) * k);
    g.lineTo(X(b) * k, Y(at(b)) * k);
    g.lineTo(X(b) * k, (y + h) * k);
    g.fillStyle = c;
    g.fill();
    return at;
  };
  const at = area(0, st.top, P.lite);
  area(st.q1, st.q3, P.bar);
  g.beginPath();
  for (let m = 0; m <= st.top; m += step / 2) g.lineTo(X(m) * k, Y(at(m)) * k);
  g.strokeStyle = P.edge;
  g.lineWidth = 1.5 * k;
  g.lineJoin = 'round';
  g.stroke();
  g.strokeStyle = P.ink;
  g.lineWidth = 1.1 * k;
  g.beginPath();
  g.moveTo(x * k, (y + h) * k);
  g.lineTo((x + w) * k, (y + h) * k);
  g.stroke();
  st.ticks.forEach(f =>
    words(
      g,
      f ? f.toLocaleString('en-US') : '0 ft',
      X(f / 3.28084),
      y + h + 12,
      { font: 'sans', size: 8.4, color: P.soft, align: f ? 'c' : 'l' },
      k,
    ),
  );
  if (st.mark) {
    const [m, t] = st.mark,
      X0 = X(m),
      tw = measure(t, { font: 'serifi', size: 9.6 }),
      cx = Math.max(x + tw / 2, Math.min(x + w - tw / 2, X0));
    let peak = 0;
    for (let u = cx - tw / 2; u <= cx + tw / 2; u += 6) peak = Math.max(peak, at(Math.max(0, ((u - x) / w) * st.top)));
    const top = Math.max(y + 16, Y(peak) - 9);
    g.strokeStyle = P.ink;
    g.lineWidth = 1 * k;
    g.beginPath();
    g.moveTo(X0 * k, (y + h) * k);
    g.lineTo(X0 * k, top * k);
    g.stroke();
    g.fillStyle = P.ink;
    g.beginPath();
    g.arc(X0 * k, (y + h) * k, 3 * k, 0, 7);
    g.fill();
    g.fillStyle = P.paper;
    g.fillRect((cx - tw / 2 - 3) * k, (top - 15) * k, (tw + 6) * k, 15 * k);
    words(g, t, cx, top - 8, { font: 'serifi', size: 9.6, color: P.ink }, k);
  }
}
function monthsChart(g, k, x, y, w, h, M, P) {
  const max = Math.max(...M),
    b = w / 12,
    N = 'JFMAMJJASOND',
    top = M.indexOf(max);
  M.forEach((v, i) => {
    const H = Math.max(1.5, (h * 0.88 * v) / max);
    g.fillStyle = i === top ? P.bar : P.lite;
    g.beginPath();
    const X = (x + i * b + 2) * k,
      Y = (y + h - H) * k,
      r = Math.min(4, H) * k;
    g.roundRect(X, Y, (b - 4) * k, H * k, [r, r, 0, 0]);
    g.fill();
    words(g, N[i], x + (i + 0.5) * b, y + h + 12, { font: 'sans', size: 8.4, color: P.soft }, k);
  });
  g.strokeStyle = P.ink;
  g.lineWidth = 1.1 * k;
  g.beginPath();
  g.moveTo(x * k, (y + h) * k);
  g.lineTo((x + w) * k, (y + h) * k);
  g.stroke();
}

export function titleBlock(name, sci = '') {
  const L =
      measure(name, { font: 'title', size: 58 }) <= 690
        ? [name]
        : (() => {
            const s = (58 * 690) / measure(name, { font: 'title', size: 58 });
            if (s > 43) return [name];
            return wrap(name, 560, { font: 'title', size: 48 });
          })(),
    size = Math.min(58, ...L.map(l => (58 * 690) / measure(l, { font: 'title', size: 58 })), L.length > 1 ? 48 : 58);
  return {
    lines: L,
    size,
    w: Math.max(430, measure(sci, { font: 'serifi', size: 22 }), ...L.map(l => measure(l, { font: 'title', size }))),
    h: 50 + L.length * pt(size) * 0.98 + 88,
  };
}

export const PHOTO = [362, 270];
export function page(d, k) {
  const { sp, view, P, img, wd, w10, range, labels: L, text, photo, photoImg, facts, stats, inset, credits } = d,
    c = canvas(W * k, H * k),
    g = c.getContext('2d');
  g.fillStyle = P.paper;
  g.fillRect(0, 0, c.width, c.height);
  const km = view.kmu * W,
    t = canvas(img.width, img.height);
  t.getContext('2d').putImageData(img, 0, 0);
  g.save();
  g.beginPath();
  g.rect(0, 0, W * k, MH * k);
  g.clip();
  if (view.mode === 'globe') {
    const s = g.createLinearGradient(0, 0, 0, MH * k);
    s.addColorStop(0, '#F3F1EA');
    s.addColorStop(1, '#E6EAE8');
    g.fillStyle = s;
    g.fillRect(0, 0, W * k, MH * k);
    const X = (view.tx + 6) * k,
      Y = (view.ty + 14) * k,
      sh = g.createRadialGradient(X, Y, view.S * 0.95 * k, X, Y, (view.S + 46) * k);
    sh.addColorStop(0, 'rgba(34,48,60,.34)');
    sh.addColorStop(0.35, 'rgba(34,48,60,.13)');
    sh.addColorStop(1, 'rgba(34,48,60,0)');
    g.fillStyle = sh;
    g.beginPath();
    g.arc(X, Y, (view.S + 46) * k, 0, 7);
    g.fill();
  }
  g.imageSmoothingQuality = 'high';
  g.drawImage(t, 0, 0, W * k, MH * k);
  vectors(g, view, k, w10, P, km);
  const T = text.block;
  if (view.mode === 'globe') {
    const s = g.createRadialGradient(
      (view.tx - view.S * 0.35) * k,
      (view.ty - view.S * 0.4) * k,
      view.S * 0.6 * k,
      (view.tx - view.S * 0.35) * k,
      (view.ty - view.S * 0.4) * k,
      view.S * 1.55 * k,
    );
    s.addColorStop(0, 'rgba(43,64,82,0)');
    s.addColorStop(1, 'rgba(43,64,82,.42)');
    g.fillStyle = s;
    g.beginPath();
    g.arc(view.tx * k, view.ty * k, view.S * k, 0, 7);
    g.fill();
  } else {
    const m = canvas(60, 40),
      q = m.getContext('2d');
    q.drawImage(t, 0, 0, (t.width * (T.w + 60)) / W, (t.height * T.h) / MH, 0, 0, 60, 40);
    const a = q.getImageData(0, 0, 60, 40).data,
      s = [0, 0, 0];
    for (let i = 0; i < a.length; i += 4) for (let j = 0; j < 3; j++) s[j] += a[i + j] / 2400;
    const ww = Math.min(W * 0.72, T.w + 170),
      wh = T.h + 70,
      wash = canvas(240, 120),
      u = wash.getContext('2d'),
      I = u.createImageData(240, 120),
      sm = x => {
        x = Math.max(0, Math.min(1, x));
        return x * x * (3 - 2 * x);
      };
    for (let y = 0; y < 120; y++)
      for (let x = 0; x < 240; x++) {
        const o = (y * 240 + x) * 4;
        for (let j = 0; j < 3; j++) I.data[o + j] = Math.min(255, s[j] + 5);
        const X = Math.floor(((((x + 0.5) / 240) * ww) / W) * img.width),
          Y = Math.floor(((((y + 0.5) / 120) * wh) / MH) * img.height),
          on = d.mask ? d.mask[Y * img.width + X] / 255 : 0;
        I.data[o + 3] = 255 * (0.9 - 0.7 * on) * sm((1 - x / 240) / 0.3) * sm((1 - y / 120) / 0.36);
      }
    u.putImageData(I, 0, 0);
    g.drawImage(wash, 0, 0, ww * k, wh * k);
  }
  if (d.dots) {
    g.fillStyle = P.ink;
    g.globalAlpha = 0.5;
    for (const [lo, la] of d.dots) {
      const q = view.forward(lo, la);
      if (q && q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < MH) {
        g.beginPath();
        g.arc(q[0] * k, q[1] * k, 1.5 * k, 0, 7);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }
  labels(g, L, k, P);
  g.restore();
  let y = 50;
  T.lines.forEach(l => {
    words(g, l, 55, y + pt(T.size) * 0.5, { font: 'title', size: T.size, color: P.ink, align: 'l', shift: 0.32 }, k);
    y += pt(T.size) * 0.98;
  });
  words(g, sp.name, 60, y + 22, { font: 'serifi', size: 22, color: P.soft, align: 'l' }, k);
  if (text.line) words(g, text.line, 60, y + 66, { font: 'semi', size: text.line.length > 52 ? 13 : 15, color: P.text, align: 'l' }, k);
  globe(g, k, ...inset.at, inset.lon, inset.lat, wd, range, P, inset.box);
  if (inset.note) words(g, inset.note, inset.at[0], inset.at[1] + inset.at[2] + 20, { font: 'serifi', size: 9.6, color: P.soft }, k);

  const y0 = MH + 42;
  let x = 55,
    [pw, ph] = PHOTO;
  g.save();
  g.beginPath();
  g.rect(x * k, y0 * k, pw * k, ph * k);
  g.clip();
  if (photoImg) {
    const s = Math.max(pw / photoImg.width, ph / photoImg.height),
      w = photoImg.width * s,
      h = photoImg.height * s;
    g.drawImage(photoImg, (x - (w - pw) * (d.slide ?? 0.5)) * k, (y0 - (h - ph) * (d.slide ?? 0.32)) * k, w * k, h * k);
  } else {
    g.fillStyle = '#EAE5DA';
    g.fillRect(x * k, y0 * k, pw * k, ph * k);
    words(g, 'No open photo found yet', x + pw / 2, y0 + ph / 2, { font: 'serifi', size: 12, color: P.soft }, k);
  }
  g.restore();
  y = y0 + ph + 18;
  for (const l of wrap(text.caption, pw, { font: 'serifi', size: 11.5 }).slice(0, 2)) {
    words(g, l, x, y, { font: 'serifi', size: 11.5, color: P.ink, align: 'l' }, k);
    y += 17;
  }
  y += 1;
  if (photo)
    for (const l of [
      `Photo: ${photo.by}, ${photo.license}, cropped.${/NC/.test(photo.license) ? ' Not for sale.' : ''}`,
      `${photo.from}${photo.link ? '. ' + photo.link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : ''}`,
    ]) {
      words(
        g,
        l,
        x,
        y,
        { font: 'sans', size: Math.min(7.2, (7.2 * pw) / measure(l, { font: 'sans', size: 7.2 })), color: P.soft, align: 'l' },
        k,
      );
      y += 11;
    }
  x = 472;
  words(g, stats.title, x, y0 + 7, { font: 'title', size: 19, color: P.ink, align: 'l' }, k);
  y = y0 + 44;
  for (const l of wrap(stats.text, 420, { font: 'serif', size: 11.5 })) {
    words(g, l, x, y, { font: 'serif', size: 11.5, color: P.ink, align: 'l' }, k);
    y += 18.5;
  }
  if (stats.bins) chart(g, k, x, y0 + 92, 424, 176, stats, P);
  else if (stats.months) monthsChart(g, k, x, y0 + 96, 424, 172, stats.months, P);
  if (stats.note) words(g, stats.note, x, y0 + 300, { font: 'sans', size: 8.4, color: P.soft, align: 'l' }, k);
  x = 942;
  y = y0;
  for (const f of facts) {
    const s = Math.min(25, (25 * 206) / measure(f.big, { font: 'title', size: 25 }));
    words(g, f.big, x, y + 14, { font: 'title', size: s, color: P.text, align: 'l' }, k);
    y += 48;
    for (const l of wrap(f.small, 206, { font: 'sans', size: 10.2 }).slice(0, 4)) {
      words(g, l, x, y, { font: 'sans', size: 10.2, color: P.ink, align: 'l' }, k);
      y += 16.3;
    }
    y += 11;
  }
  g.strokeStyle = '#D8D2C5';
  g.lineWidth = 1.2 * k;
  for (const X of [445, 916]) {
    g.beginPath();
    g.moveTo(X * k, y0 * k);
    g.lineTo(X * k, (y0 + 305) * k);
    g.stroke();
  }
  y = H - 56;
  for (const l of credits.flatMap(s => wrap(s, 1090, { font: 'sans', size: 7.2 })).slice(0, 4)) {
    words(g, l, 55, y, { font: 'sans', size: 7.2, color: P.soft, align: 'l' }, k);
    y += 12.5;
  }
  return c;
}
