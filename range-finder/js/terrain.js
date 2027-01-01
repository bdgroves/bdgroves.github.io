// Runs in a worker. Gets open elevation tiles, bends them into the page's projection,
// and paints soft shaded relief with the range laid over the ground.
import { makeView, lerpStops, RAD } from './geo.js';
const TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
let dem = null,
  W = 0,
  H = 0,
  view = null,
  K = 1,
  shade = null,
  small = false,
  weight = null,
  north = null,
  inside = null;
const kept = {}; // the page, and the two halves of the globe

const mercY = lat => {
  const s = Math.sin(Math.max(-85.05, Math.min(85.05, lat)) * RAD);
  return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
};

const wide = new Map(); // the world at low zoom, unpacked once for the page and both halves of the globe
async function tile(z, x, y, out, ow, ox, oy) {
  const n = 2 ** z,
    name = `${z}/${((x % n) + n) % n}/${y}`,
    set = t => {
      for (let j = 0; j < 256; j++) out.set(t.subarray(j * 256, j * 256 + 256), (oy + j) * ow + ox);
      return true;
    };
  if (wide.has(name)) return set(wide.get(name));
  const u = `${TILES}${name}.png`;
  for (let t = 0; t < 3; t++)
    try {
      const r = await fetch(u);
      if (!r.ok) throw 0;
      const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const c = new OffscreenCanvas(256, 256),
        g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(b, 0, 0);
      const d = g.getImageData(0, 0, 256, 256).data,
        t = new Float32Array(65536);
      for (let i = 0, q = 0; i < 65536; i++, q += 4) t[i] = d[q] * 256 + d[q + 1] + d[q + 2] / 256 - 32768;
      if (z <= 3) wide.set(name, t);
      return set(t);
    } catch (e) {
      await new Promise(s => setTimeout(s, 400 * (t + 1)));
    }
  return false;
}

async function load(m) {
  view = makeView(m.view);
  K = m.k;
  W = m.w;
  H = m.h;
  small = m.small;
  const cell = view.kmu / K,
    n = W * H,
    px = new Float64Array(n),
    py = new Float64Array(n);
  weight = north = inside = null;
  if (view.mode === 'globe') weight = new Float32Array(n);
  if (m.half) turnNorth();
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  const cx = (view.lon0 + 180) / 360;
  for (let j = 0, i = 0; j < H; j++)
    for (let c = 0; c < W; c++, i++) {
      const q = view.inverse((c + 0.5) / K, (j + 0.5) / K);
      if (!q) {
        px[i] = NaN;
        continue;
      }
      let x = (q[0] + 180) / 360;
      if (x - cx > 0.5) x -= 1;
      else if (x - cx < -0.5) x += 1;
      const y = mercY(q[1]);
      px[i] = x;
      py[i] = y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (weight) {
        const r2 = (((c + 0.5) / K - view.tx) ** 2 + ((j + 0.5) / K - view.ty) ** 2) / view.S ** 2;
        weight[i] = 1 / Math.max(0.2, Math.sqrt(Math.max(0, 1 - r2)));
      }
    }
  // finest tiles worth having, without asking for more than a phone should load
  let z = Math.round(Math.log2((40075 * Math.cos(Math.min(70, Math.abs(view.lat0)) * RAD)) / (256 * cell)) - 0.15);
  z = Math.max(0, Math.min(12, z));
  let need;
  for (; ; z--) {
    const N = 2 ** z;
    need = new Map();
    for (let j = 0; j < H; j += 6)
      for (let i = j * W, e = i + W; i < e; i += 6)
        if (px[i] === px[i]) {
          const a = px[i] * N - 0.5 / 256,
            b = py[i] * N - 0.5 / 256;
          for (const u of [Math.floor(a), Math.floor(a + 1 / 256)])
            for (const v of [Math.floor(b), Math.floor(b + 1 / 256)]) if (v >= 0 && v < N) need.set(u + ',' + v, [u, v]);
        }
    if (need.size <= m.maxTiles || z <= 0) break;
  }
  const N = 2 ** z,
    u0 = Math.floor(x0 * N - 1 / 256),
    u1 = Math.floor(x1 * N + 1 / 256),
    v0 = Math.max(0, Math.floor(y0 * N - 1 / 256)),
    v1 = Math.min(N - 1, Math.floor(y1 * N + 1 / 256));
  const mw = (u1 - u0 + 1) * 256,
    mh = (v1 - v0 + 1) * 256,
    mos = new Float32Array(mw * mh),
    jobs = [...need.values()];
  let done = 0,
    bad = 0;
  const total = jobs.length;
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      while (jobs.length) {
        const [u, v] = jobs.pop();
        if (!(await tile(z, u, v, mos, mw, (u - u0) * 256, (v - v0) * 256))) bad++;
        postMessage({ type: 'progress', slot: m.slot || 'page', done: ++done, total });
      }
    }),
  );
  if (bad > total * 0.2) throw new Error('terrain');
  dem = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (px[i] !== px[i]) {
      dem[i] = -99999;
      continue;
    }
    const a = Math.min(mw - 1.001, Math.max(0, (px[i] * N - u0) * 256 - 0.5)),
      b = Math.min(mh - 1.001, Math.max(0, (py[i] * N - v0) * 256 - 0.5)),
      i0 = a | 0,
      j0 = b | 0,
      fa = a - i0,
      fb = b - j0,
      o = j0 * mw + i0;
    dem[i] = (mos[o] * (1 - fa) + mos[o + 1] * fa) * (1 - fb) + (mos[o + mw] * (1 - fa) + mos[o + mw + 1] * fa) * fb;
  }
  // The tiles stop at 85 degrees, so ease the last stretch to a flat average instead of a pinched star.
  let sum = [0, 0],
    cnt = [0, 0];
  const la = i => 90 - (360 / Math.PI) * Math.atan(Math.exp((py[i] - 0.5) * 2 * Math.PI));
  if (y0 < 0.13 || y1 > 0.87) {
    for (let i = 0; i < n; i += 7)
      if (px[i] === px[i]) {
        const l = la(i),
          q = Math.abs(l);
        if (q > 79 && q < 82) {
          const s = l > 0 ? 0 : 1;
          sum[s] += dem[i];
          cnt[s]++;
        }
      }
    for (let i = 0; i < n; i++)
      if (px[i] === px[i]) {
        const l = la(i),
          q = Math.abs(l),
          s = l > 0 ? 0 : 1;
        if (q > 81.5 && cnt[s]) {
          let t = Math.min(1, (q - 81.5) / 2.6);
          t = t * t * (3 - 2 * t);
          dem[i] = dem[i] * (1 - t) + (sum[s] / cnt[s]) * t;
        }
      }
  }
  const res = (40075 * Math.cos(view.lat0 * RAD)) / (256 * N) / cell; // tile pixels per page pixel
  shade = hills(res > 1.2 ? blur(dem, W, H, Math.min(4, res * 0.55)) : dem);
  return { z, tiles: total };
}

// On half a world, north swings around toward the rim. Light the hills from the true northwest everywhere,
// so the two halves meet without a seam. Also marks what lies past the rim, so nothing is counted twice.
function turnNorth() {
  const s = 4,
    w = Math.ceil(W / s),
    h = Math.ceil(H / s);
  north = { s, w, e: new Float32Array(w * h), n: new Float32Array(w * h).fill(1) };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const q = view.inverse(((x + 0.5) * s) / K, ((y + 0.5) * s) / K);
      if (!q) continue;
      const a = view.forward(q[0], Math.min(89.99, q[1] + 0.05)),
        b = view.forward(q[0], Math.max(-89.99, q[1] - 0.05));
      if (!a || !b) continue;
      const dx = a[0] - b[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy) || 1;
      north.e[y * w + x] = dx / l;
      north.n[y * w + x] = dy / l;
    }
  inside = i => ((((i % W) + 0.5) / K - view.tx) ** 2 + ((((i / W) | 0) + 0.5) / K - view.ty) ** 2) / view.S ** 2 <= 2;
}

// three quick box blurs make a good bell curve
function blur(src, w, h, sigma) {
  let a = Float32Array.from(src);
  const r = Math.max(1, Math.round(Math.sqrt(sigma * sigma * 4 + 1) / 2 - 0.5));
  let b = new Float32Array(a.length);
  const d = 1 / (2 * r + 1);
  for (let p = 0; p < 3; p++) {
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let s = a[o] * r;
      for (let x = 0; x < r; x++) s += a[o + Math.min(w - 1, x)];
      for (let x = 0; x < w; x++) {
        s += a[o + Math.min(w - 1, x + r)];
        b[o + x] = s * d;
        s -= a[o + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let s = b[x] * r;
      for (let y = 0; y < r; y++) s += b[Math.min(h - 1, y) * w + x];
      for (let y = 0; y < h; y++) {
        s += b[Math.min(h - 1, y + r) * w + x];
        a[y * w + x] = s * d;
        s -= b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

// One light is harsh. Blend four directions and three levels of detail.
function hills(d) {
  const L = [
    [315, 42, 0.55],
    [270, 40, 0.2],
    [0, 40, 0.15],
    [225, 60, 0.1],
  ].map(([a, e, w]) => [Math.sin(a * RAD) * Math.cos(e * RAD) * w, Math.cos(a * RAD) * Math.cos(e * RAD) * w, Math.sin(e * RAD) * w]);
  const lx = L.reduce((s, v) => s + v[0], 0),
    ly = L.reduce((s, v) => s + v[1], 0),
    lz = L.reduce((s, v) => s + v[2], 0);
  const m = (view.kmu * 1000) / K,
    ex = 6 * Math.sqrt((view.kmu * 1000) / 3 / 1250),
    out = new Float32Array(d.length);
  const add = (s, z, wt) => {
    const q = z / (2 * m);
    for (let y = 0; y < H; y++)
      for (let x = 0, i = y * W; x < W; x++, i++) {
        const l = s[x ? i - 1 : i],
          r = s[x < W - 1 ? i + 1 : i],
          u = s[y ? i - W : i],
          b = s[y < H - 1 ? i + W : i];
        if (l < -9e4 || r < -9e4 || u < -9e4 || b < -9e4) continue;
        let gx = (r - l) * q,
          gy = (u - b) * q;
        if (north) {
          const t = ((y / north.s) | 0) * north.w + ((x / north.s) | 0),
            e = north.e[t],
            c = north.n[t],
            k = gx * c - gy * e;
          gy = gx * e + gy * c;
          gx = k;
        }
        const n = 1 / Math.sqrt(1 + gx * gx + gy * gy);
        out[i] += wt * (Math.max(-0.2, (-gx * lx - gy * ly + lz) * n) - lz);
      }
  };
  const clean = d.some(v => v < -9e4) ? d.map(v => (v < -9e4 ? 0 : v)) : d,
    pu = K; // blur sizes in page units
  add(clean, ex, 0.45);
  add(blur(clean, W, H, 0.7 * pu), ex * 1.3, 0.35);
  add(blur(clean, W, H, 1.6 * pu), ex * 1.8, 0.2);
  return out;
}

function paint(m) {
  const n = W * H,
    P = m.pal,
    land = m.land,
    img = new Uint8ClampedArray(n * 4);
  if (small)
    for (let i = 0; i < n; i++) {
      const d = dem[i];
      land[i] = d < -0.6 ? land[i] : Math.max(0, Math.min(255, (d - 0.4) * 200));
    }
  let a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = m.range[i] / 255;
  if (m.soften > 0.6) {
    a = blur(a, W, H, m.soften);
    for (let i = 0; i < n; i++) {
      const t = Math.max(0, Math.min(1, (a[i] - 0.36) / 0.28));
      a[i] = t * t * (3 - 2 * t);
    }
  }
  if (m.zone) {
    const z = blur(Float32Array.from(m.zone), W, H, m.fade);
    for (let i = 0; i < n; i++) {
      const t = Math.max(0, Math.min(1, (z[i] / 255 - 0.25) / 0.6));
      a[i] *= t * t * (3 - 2 * t);
    }
  } // the colour fades out where sightings run out
  const shore =
    m.where === 'coast'
      ? blur(
          Float32Array.from(land, v => 1 - v / 255),
          W,
          H,
          Math.max(1, (45 / view.kmu) * K),
        )
      : null; // coast animals: the sea, plus a strip of land beside it
  for (let i = 0; i < n; i++) {
    const l = land[i] / 255;
    a[i] *= shore
      ? Math.max(1 - l, Math.min(1, Math.max(0, (shore[i] - 0.05) / 0.12)))
      : m.where === 'land'
        ? l
        : m.where === 'sea'
          ? 1 - l
          : 1;
  }
  const soft = blur(a, W, H, 1.6 * K),
    calm = blur(shade, W, H, 2 * K);
  // how strong the hills read: lift flat country a little, hold back the Himalaya
  const s = [];
  for (let i = 0; i < n; i += 97) if (land[i] > 200) s.push(Math.abs(shade[i]));
  s.sort((x, y) => x - y);
  const gain = m.gain || Math.max(0.85, Math.min(2.3, Math.pow(0.17 / Math.max(0.01, s[Math.floor(s.length * 0.9)] || 0.17), 0.55)));
  const ramp = (st, co) => {
    const f = lerpStops(st, co),
      t = new Float32Array(1801 * 3);
    for (let i = 0; i <= 1800; i++) for (let c = 0; c < 3; c++) t[i * 3 + c] = f(i * 10 - 9000, c);
    return t;
  };
  const RL = ramp(P.landStops, P.land),
    RS = ramp(P.seaStops, P.sea),
    RR = ramp(P.rangeStops, P.range),
    hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
    E = hx(P.edge),
    SH = hx(P.shadow);
  const hist = new Float64Array(950);
  let area = 0,
    landArea = 0;
  for (let i = 0, o = 0; i < n; i++, o += 4) {
    const z = dem[i];
    if (z < -9e4) {
      img[o + 3] = 0;
      continue;
    }
    const l = land[i] / 255,
      q = Math.max(0, Math.min(1800, Math.round((z + 9000) / 10))) * 3,
      qs = Math.max(0, Math.min(900, Math.round((Math.min(z, -1) + 9000) / 10))) * 3;
    const on = a[i],
      cover = on * P.strength,
      halo = Math.max(0, soft[i] - on) * 0.4 * (m.where === 'land' ? l : 1),
      h = (shade[i] * l + calm[i] * (1 - l)) * gain,
      kk = l + (1 - l) * 0.28;
    const dk = Math.min(0.78, Math.max(0, -h) * 1.5 * kk),
      lt = Math.min(0.5, Math.max(0, h) * kk);
    for (let c = 0; c < 3; c++) {
      let x = RL[q + c] * l + RS[qs + c] * (1 - l);
      x = x * (1 - cover) + (l > 0.5 ? RR[q + c] : P.wet ? RR[(900 + 60) * 3 + c] : RR[q + c]) * cover;
      x = x * (1 - halo) + E[c] * halo;
      x = x * (1 - dk) + ((x * SH[c]) / 255) * dk;
      img[o + c] = x + (255 - x) * lt;
    }
    img[o + 3] = 255;
    if (on > 0.5 && (!inside || inside(i))) {
      const w = weight ? weight[i] : 1;
      area += w;
      if (l > 0.5) {
        landArea += w;
        hist[Math.max(0, Math.min(949, Math.floor((z + 500) / 10)))] += w;
      }
    }
  }
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = a[i] * 255;
  const cell = (view.kmu / K) ** 2;
  return { img, mask, land, hist, gain, area: area * cell, landArea: landArea * cell };
}

let chain = Promise.resolve();
onmessage = e => {
  chain = chain.then(async () => {
    const m = e.data,
      slot = m.slot || 'page';
    try {
      if (m.type === 'drop') {
        delete kept.front;
        delete kept.back;
      } else if (m.type === 'load') {
        const r = await load(m);
        kept[slot] = { dem, W, H, view, K, shade, small, weight, north, inside };
        postMessage({ type: 'done', id: m.id, ...r });
      } else {
        ({ dem, W, H, view, K, shade, small, weight, north, inside } = kept[slot]);
        const r = paint(m);
        postMessage({ type: 'done', id: m.id, ...r }, [r.img.buffer, r.mask.buffer, r.land.buffer]);
      }
    } catch (err) {
      postMessage({ type: 'error', id: m.id, message: String((err && err.message) || err) });
    }
  });
};
