import { suggest, species, photos, sightings, points, sift } from './sources.js';
import { world, detail, names } from './world.js';
import { makeView, polygonsOf, fillPolygon, cellLonLat, cellOf, RAD, GW } from './geo.js';
import { fit, placeLabels, ballAt, middle, PAGE, GRID } from './layout.js';
import { page, projection, maskOf, rangeShape, leashShape, vectors, canvas, measure, titleBlock, COLORS, FONTS, PHOTO } from './draw.js';
import { makeBall, canSpin, REACH } from './spin.js';
import { openRange } from './shp.js';
import { geoPath } from '../vendor/geo.js';
const $ = s => document.querySelector(s),
  { W, MH, H } = PAGE,
  coarse = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 700,
  SCREEN = 1.5,
  PRINT = coarse ? 2.5 : 3;
let worker,
  wid = 0;
const calls = {};
let onTiles = () => {};
const engine = () => {
  if (!worker) {
    worker = new Worker(new URL('./terrain.js' + new URL(import.meta.url).search, import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: m }) => {
      if (m.type === 'progress') return m.slot === 'page' && onTiles(m);
      const c = calls[m.id];
      delete calls[m.id];
      m.type === 'error' ? c[1](new Error(m.message)) : c[0](m);
    };
    worker.onerror = e => {
      for (const k in calls) calls[k][1](new Error(e.message || 'worker'));
    };
  }
  return worker;
};
const ask = (m, tr = []) =>
  new Promise((a, b) => {
    const id = ++wid;
    calls[id] = [a, b];
    engine().postMessage({ ...m, id }, tr);
  });
let hush = false; // true while the globe settles, so the page doesn't jump
const say = (t, p) => {
  if (hush) return;
  const s = $('#status');
  s.hidden = !t;
  if (t) {
    $('#status b').textContent = t;
    $('#bar').style.width = (p ?? 0) + '%';
  }
};
const num = n => (n >= 1e6 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace(/\.0$/, '') + ' million' : Math.round(n).toLocaleString('en-US'));
const list = a => (a.length < 3 ? a.join(' and ') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
const theC = n =>
  /^(United |Philippines|Netherlands|Bahamas|Maldives|Solomon|Marshall|Democratic|Central African|Dominican|Falkland|Comoros|Seychelles|D\.R\.)/.test(
    n,
  )
    ? 'the ' + n
    : n;
const cname = c =>
  c.iso === 'US' ? 'United States' : c.iso === 'CN' ? 'China' : (c.name || c.short).replace(/^(People's Republic of|The) /, '');

export const S = { color: 'amber', dots: false, trim: false }; // what is on the page right now
let turn = 0;

async function load(id) {
  const me = ++turn;
  hush = false;
  Object.assign(S, { sp: null, official: null, text: {}, photo: null, photoList: [], fixed: null, halves: null, asGlobe: false });
  ball?.hide();
  say('Looking it up', 6);
  const [sp, wd, nm] = await Promise.all([species(id), world(), names()]);
  if (me !== turn) return;
  say(`Finding where the ${sp.common} lives`, 16);
  const seen = await sightings(sp.key);
  if (me !== turn) return;
  Object.assign(S, { sp, wd, nm, seen, sift: sift(sp, seen, wd) });
  const pics = photos(sp).catch(() => []);
  await choose();
  if (me !== turn) return;
  S.photoList = await pics;
  await pick(0, false);
  if (me !== turn) return;
  await render();
  history.replaceState(null, '', `#${sp.id}-${sp.common.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`);
  document.title = `${sp.common} range map | Range Finder`;
  controls();
}

// Pick the best shape we can honestly draw: an official file, the open model, or plain sightings.
async function choose() {
  const { sp, sift: q, wd } = S;
  let mode = 'seen';
  if (S.official) {
    mode = 'official';
    S.patches = S.official.map(rings => {
      const cells = [];
      fillPolygon(rings, c => cells.push(c));
      return { rings, cells, keep: true };
    });
  } else if (q.patches.some(p => p.keep) && q.hit >= 0.5 && (q.reach >= 0.45 || (sp.marine && q.reach >= 0.2))) {
    mode = 'model';
    S.patches = q.patches;
  }
  let where = 'land',
    pts = [];
  if (mode !== 'seen') {
    const kept = S.patches.filter(p => p.keep);
    let sea = 0,
      all = 0;
    for (const p of kept)
      for (const c of p.cells) {
        all++;
        if (!wd.grid[c]) sea++;
      }
    if (sp.marine && sea > all * 0.35) where = sp.wet ? 'both' : sp.dry || !/Mammalia/.test(sp.group) ? 'coast' : 'sea';
    for (const p of kept)
      for (const c of p.cells) {
        const l = wd.grid[c];
        if (mode === 'model' && !(q.native(c) && q.close[c])) continue;
        if ((where === 'land' && !l) || (where === 'sea' && l)) continue;
        const [x, y] = cellLonLat(c);
        pts.push([x, y, Math.cos(y * RAD)]);
      }
    if (pts.length < 500)
      for (const p of kept)
        for (const [x, y] of p.rings[0])
          if (mode === 'official' || (q.native(cellOf(x, y)) && q.close[cellOf(x, y)])) pts.push([x, y, 0.05]);
    S.range = { patches: S.patches, only: mode === 'model' ? q.onlyIso : null, clip: mode === 'model' ? q.clip : null, where };
    if (mode === 'model') {
      Object.assign(S.range, { core: q.core, leash: q.leash, dots: q.extra, radius: 26 });
      for (const [x, y] of q.extra) pts.push([x, y, 0.5]);
    }
  }
  if (mode === 'seen' || !pts.length) {
    mode = 'seen';
    const P = q.total < 6000 ? await points(sp.key) : { dots: S.seen, blurred: false, since: 1980 };
    S.blurred = P.blurred;
    S.since = P.since;
    let d = P.dots;
    const ok = d.filter(([x, y]) => q.native(cellOf(x, y)) || (!wd.grid[cellOf(x, y)] && near(q, x, y)));
    if (ok.length) d = ok;
    const seen = new Map();
    for (const [x, y, n, u, cc] of d) {
      const k = Math.round(x * 20) + ',' + Math.round(y * 20),
        o = seen.get(k);
      o ? (o[2] += n) : seen.set(k, [x, y, n, u, cc]);
    }
    d = [...seen.values()];
    // Small far-off clusters are mostly zoos and old museum drawers. Drop them once there is plenty to go on.
    const sum = d.reduce((a, p) => a + p[2], 0);
    if (sum >= 60 && d.length > 6) {
      const id = Array(d.length).fill(-1),
        tot = [];
      for (let i = 0; i < d.length; i++)
        if (id[i] < 0) {
          const st = [i],
            k = tot.length;
          id[i] = k;
          tot[k] = 0;
          while (st.length) {
            const j = st.pop(),
              [x, y, n] = d[j],
              cs = Math.cos(y * RAD);
            tot[k] += n;
            for (let m = 0; m < d.length; m++)
              if (id[m] < 0 && Math.abs(d[m][1] - y) < 4) {
                let dx = Math.abs(d[m][0] - x);
                if (dx > 180) dx = 360 - dx;
                if (Math.hypot(dx * cs, d[m][1] - y) < 4) {
                  id[m] = k;
                  st.push(m);
                }
              }
          }
        }
      const min = sum * (sp.endemic.length === 1 ? 0.03 : 0.002),
        big = Math.max(...tot);
      d = d.filter((_, i) => tot[id[i]] >= min || tot[id[i]] === big);
    }
    if (!d.length) throw new Error('nothing');
    const sea = d.filter(([x, y]) => !wd.grid[cellOf(x, y)]).length;
    if (sp.marine && sea > d.length * 0.35) where = sp.wet ? 'both' : 'coast';
    else where = 'land';
    pts = d.map(([x, y]) => [x, y, 1]);
    S.range = { dots: d, where };
  }
  S.mode = mode;
  S.pts = pts;
  S.block = null;
}
const near = (q, x, y) => {
  for (let a = -2; a <= 2; a++)
    for (let b = -2; b <= 2; b++) {
      const c = cellOf(x + a / 4, Math.max(-89, Math.min(89, y + b / 4)));
      if (S.wd.grid[c] && q.native(c)) return true;
    }
  return false;
};

async function pick(i, draw = true) {
  const p = S.photoList[i];
  S.photo = p || null;
  S.photoImg = null;
  S.slide = null;
  if (p)
    S.photoImg = await new Promise(r => {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => r(im);
      im.onerror = () => r(null);
      im.src = p.url;
      setTimeout(() => r(null), 20000);
    });
  if (p && !S.photoImg) {
    S.photoList.splice(i, 1);
    if (S.photoList.length) return pick(Math.min(i, S.photoList.length - 1), draw);
    S.photo = null;
  }
  if (draw) {
    compose();
    controls();
  }
}

// Everything that depends on where the page is looking.
async function render(k = SCREEN) {
  const me = turn,
    { sp, wd, nm } = S,
    name = S.text.title || sp.common,
    block = titleBlock(name, S.sp.name);
  say('Setting up the page', 30);
  const v0 =
      S.fixed ||
      (S.asGlobe && ballAt(...middle(S.pts))) ||
      fit(
        S.pts,
        [
          [0, 0, block.w + 125, block.h + 20],
          [W - 240, 0, W, 246],
        ],
        S.mode !== 'seen' ? 240 : S.blurred ? 260 : 90,
      ),
    view = (S.view = makeView(v0)),
    km = view.kmu * W;
  S.fixedView = v0;
  if (S.mode === 'model') S.range.radius = Math.max(9, Math.min(28, km * 0.0085));
  if (S.mode === 'seen') S.range.radius = Math.max(S.sift.total >= 6000 ? 30 : 1.5, Math.min(85, km * 0.0125));
  const w10 = (S.w10 = km < 5200 ? await detail() : wd);
  onTiles = m => say('Raising the mountains', 34 + (46 * m.done) / m.total);
  const base = await paintAt(k, true);
  if (me !== turn) return;
  S.base = base;
  say('Placing the names', 84);
  await new Promise(r => setTimeout(r, 20));
  if (me !== turn) return;
  const { GX, GY } = GRID,
    kk = GX / W,
    small = (m, w, t = 110) => {
      const o = new Uint8Array(GX * GY),
        h = m.length / w;
      for (let y = 0; y < GY; y++)
        for (let x = 0; x < GX; x++)
          o[y * GX + x] = m[Math.min(h - 1, Math.floor(((y + 0.5) * w) / GX)) * w + Math.floor(((x + 0.5) * w) / GX)] > t ? 1 : 0;
      return o;
    };
  const RM = small(S.base.mask, W * k),
    LM = small(S.base.land, W * k),
    sea = LM.map((v, i) => (v ? 0 : 1));
  if (view.mode === 'globe')
    for (let i = 0; i < sea.length; i++)
      if (Math.hypot((i % GX) * 4 + 2 - view.tx, ((i / GX) | 0) * 4 + 2 - view.ty) > view.S - 6) sea[i] = 0;
  const pr = projection(view, 1),
    path = geoPath(pr),
    prS = projection(view, kk),
    mask = g => {
      const m = maskOf(GX, GY, c => {
        c.beginPath();
        geoPath(prS, c)(g);
        c.fill();
      });
      for (let i = 0; i < m.length; i++) m[i] = m[i] > 128 ? 1 : 0;
      return m;
    };
  const box =
    view.mode === 'globe'
      ? null
      : [
          [
            [0, 0],
            [W, 0],
          ],
          [
            [W, 0],
            [W, MH],
          ],
          [
            [W, MH],
            [0, MH],
          ],
          [
            [0, MH],
            [0, 0],
          ],
        ]
          .flatMap(([a, b]) =>
            Array.from({ length: 24 }, (_, i) => view.inverse(a[0] + ((b[0] - a[0]) * i) / 24, a[1] + ((b[1] - a[1]) * i) / 24)),
          )
          .filter(Boolean);
  if (box) box.push(box[0]);
  S.inset =
    view.mode === 'globe'
      ? { at: [W - 122, 126, 88], lon: view.lon0 + 180, lat: -view.lat0, note: 'The other side' }
      : { at: [W - 124, 128, 95], lon: view.lon0 - 6, lat: view.lat0 * 0.72, box };
  const inView = new Set();
  for (let i = 0; i < RM.length; i += 3) {
    const q = view.inverse((i % GX) * 4 + 2, ((i / GX) | 0) * 4 + 2);
    if (q) {
      const c = wd.grid[cellOf(q[0], q[1])];
      if (c) inView.add(wd.countries[c - 1].iso);
    }
  }
  const cs = w10.countries.filter(c => inView.has(c.iso));
  S.shares = [];
  let tot = 0;
  for (const c of cs) {
    const m = mask(c.geometry);
    let n = 0;
    for (let i = 0; i < m.length; i++) if (m[i] && RM[i]) n++;
    if (n) {
      S.shares.push([c, n]);
      tot += n;
    }
  }
  S.shares.sort((a, b) => b[1] - a[1]);
  S.shares = S.shares.filter(([, n]) => n >= Math.max(2, tot * 0.0035)).map(([c, n]) => [c, n / tot]);
  S.shares = withSightings(S.shares);
  S.labels = placeLabels({
    view,
    sp: { ...sp, common: name },
    countries: cs,
    names: nm,
    rangeMask: RM,
    seaMask: sea,
    seenOnly: S.mode === 'seen',
    avoid: [[0, 0, block.w + 78, block.h + 24], ...(view.mode === 'globe' ? [[W - 240, 0, W, 250]] : [[W - 232, 0, W, 236]])],
    tools: {
      mask,
      measure,
      bounds: g => {
        const b = path.bounds(g);
        return isFinite(b[0][0]) ? b : null;
      },
      lakes: w10.lakes.filter(l => l.r <= (km > 5000 ? 1 : km > 2500 ? 3 : 6)).sort((a, b) => a.r - b.r),
    },
  });
  S.stats = statsOf(S.base);
  if (view.mode === 'globe' && S.halves?.range === S.range) worldFacts();
  say('Finishing up', 95);
  compose();
  say('');
  if (view.mode === 'globe') farSide();
  else S.halves = null;
}

// Countries with real sightings count too, even where the color is too small to see.
function withSightings(shares, whole) {
  const { wd, mode } = S;
  const by = {};
  let sum = 0;
  for (const [x, y, n, , cc] of mode === 'seen' ? S.range.dots : S.sift.native_seen) {
    const k = wd.grid[cellOf(x, y)],
      c = cc ? wd.countries.find(c => c.iso === cc) : k && wd.countries[k - 1];
    if (c) {
      by[c.iso] = (by[c.iso] || 0) + n;
      sum += n;
    }
  }
  for (const [a, b] of [
    ['HK', 'CN'],
    ['MO', 'CN'],
    ['PR', 'US'],
  ]) {
    if (by[a]) {
      by[b] = (by[b] || 0) + by[a];
      delete by[a];
    }
    shares = shares.filter(([c]) => c.iso !== a);
  }
  if (mode !== 'official')
    for (const iso in by)
      if (by[iso] > sum * 0.001 && (by[iso] > 3 || mode === 'seen') && !shares.some(([c]) => c.iso === iso))
        shares.push([wd.countries.find(c => c.iso === iso), 0.0001]);
  // Seen all over the world: count every country with at least three reports, most reports first.
  if (whole && mode === 'seen')
    return Object.entries(by)
      .filter(([, v]) => v >= 3)
      .sort((a, b) => b[1] - a[1])
      .map(([iso, v]) => [wd.countries.find(c => c.iso === iso), v / sum]);
  return shares;
}

// ---- the globe that turns ----
let ball = null,
  busy = Promise.resolve();
const HALF = coarse ? 1280 : 1600,
  REACHED = 2 * Math.sin((REACH / 2) * RAD);

// Paint the whole world as two round halves, count what is on them, and hand them to the globe.
function farSide() {
  const { range, color } = S,
    fresh = S.halves?.range !== range;
  if (!fresh && S.halves.color === color && S.halves.dots === S.dots) return;
  const me = turn;
  S.far = busy = busy
    .then(async () => {
      if (me !== turn || S.range !== range) return;
      const lon = fresh ? S.view.lon0 : S.halves.lon,
        side = 430 * REACHED * 2,
        k = HALF / side,
        out = [];
      for (const [i, slot] of ['front', 'back'].entries()) {
        const v = {
            mode: 'laea',
            lon0: lon + 180 * i > 180 ? lon - 180 : lon + 180 * i,
            lat0: 0,
            kmu: S.view.kmu,
            tx: side / 2,
            ty: side / 2,
          },
          b = await paintOn(makeView(v), v, side, side, k, { slot, load: fresh, half: true, gain: S.base.gain });
        if (me !== turn || S.range !== range) return;
        const c = canvas(b.img.width, b.img.height),
          g = c.getContext('2d'),
          view = makeView(v);
        g.putImageData(b.img, 0, 0);
        vectors(g, view, k, S.wd, COLORS[color], S.view.kmu * W);
        if (S.dots) spots(g, view, k, S.seen, COLORS[color].ink);
        out.push({ c, view, k, mask: b.mask, land: b.land, w: b.img.width, hist: b.hist, area: b.area, landArea: b.landArea });
      }
      S.halves = { range, color, dots: S.dots, lon, sides: out, facts: fresh ? tally(out) : S.halves.facts };
      if (fresh) {
        worldFacts();
        compose();
        controls();
      }
      ball ||= canSpin() ? makeBall($('#ball'), { ready: () => !!S.halves, change: spinButton, rest: settle }) : null;
      S.ball = ball;
      if (!ball) return;
      ball.grip($('#grip'));
      ball.dress(
        out.map(h => h.c),
        lon,
        S.view,
        COLORS[color],
      );
      for (const h of out) h.mask = h.land = null;
      if (!ball.shown) ball.set(S.view.lon0, S.view.lat0);
      spinButton();
      if (fresh && !S.fixed && !matchMedia('(prefers-reduced-motion: reduce)').matches) ball.once();
    })
    .catch(e => console.error(e));
}
const spots = (g, view, k, L, ink) => {
  g.fillStyle = ink;
  g.globalAlpha = 0.5;
  for (const [lo, la] of L) {
    const q = view.forward(lo, la);
    if (!q) continue;
    g.beginPath();
    g.arc(q[0] * k, q[1] * k, 1.5 * k, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
};
// Which countries hold the color, all the way around. The halves are equal-area, so counting dots is fair.
function tally(sides) {
  const n = {},
    lands = {};
  let all = 0;
  for (const h of sides)
    for (let y = 1; y < h.w; y += 3)
      for (let x = 1; x < h.w; x += 3) {
        const i = y * h.w + x;
        if (h.mask[i] < 110 || h.land[i] < 110) continue;
        const X = (x + 0.5) / h.k,
          Y = (y + 0.5) / h.k;
        if (((X - h.view.tx) ** 2 + (Y - h.view.ty) ** 2) / h.view.S ** 2 > 2) continue;
        const q = h.view.inverse(X, Y),
          c = q && S.wd.grid[cellOf(...q)];
        if (c) {
          const { iso, cont } = S.wd.countries[c - 1],
            land = iso !== 'RU' ? cont : q[0] > 0 && q[0] < 60 ? 'Europe' : 'Asia';
          n[c - 1] = (n[c - 1] || 0) + 1;
          lands[land] = (lands[land] || 0) + 1;
          all++;
        }
      }
  const hist = sides[0].hist.map((v, i) => v + sides[1].hist[i]);
  return {
    lands: Object.entries(lands)
      .filter(([k, v]) => v > all * 0.015 && !/seas/.test(k))
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k),
    shares: Object.entries(n)
      .map(([i, v]) => [S.wd.countries[i], v / all])
      .sort((a, b) => b[1] - a[1])
      .filter(([, v]) => v >= 0.0035),
    whole: { hist, area: sides[0].area + sides[1].area, landArea: sides[0].landArea + sides[1].landArea },
  };
}
function worldFacts() {
  S.shares = withSightings(S.halves.facts.shares.slice(), true);
  S.stats = statsOf(S.halves.facts.whole, true);
}
// Stopped on a new side: draw the page again, sharp and with all its names, then lift the turning globe away.
function settle(lon, lat) {
  const me = turn,
    range = S.range,
    still = () => me === turn && S.range === range && ball.shown && !ball.going && ball.lon === lon && ball.lat === lat && !$('#grip.held');
  S.settled = busy = busy
    .then(() => new Promise(r => setTimeout(r, 250)))
    .then(async () => {
      if (!still()) return;
      if (Math.abs(lon - S.view.lon0) > 0.05 || Math.abs(lat - S.view.lat0) > 0.05) {
        S.fixed = { ...S.fixedView, lon0: lon, lat0: lat };
        hush = true;
        try {
          await render();
        } finally {
          hush = false;
        }
      }
      if (still()) ball.hide();
    })
    .catch(e => console.error(e));
  return S.settled;
}
function spinButton() {
  const b = $('#spin'),
    on = !!ball && S.view?.mode === 'globe' && !!S.halves;
  b.hidden = $('#grip').hidden = !on;
  if (!on) return;
  const going = ball.going && ball.going.kind !== 'coast';
  b.textContent = going ? 'Stop' : 'Spin';
  b.setAttribute('aria-label', going ? 'Stop the globe' : 'Spin the globe');
}
// Anything that saves the page waits for the globe to come to rest, so you save the side you see.
async function atRest() {
  await busy;
  if (!ball?.shown) return;
  const g = ball.going;
  if (g?.kind === 'once' && g.t < 1) return ball.hide(); // it had only just set off
  ball.going = null;
  await settle(ball.lon, ball.lat);
}

const paintAt = (k, terrain) => paintOn(S.view, S.fixedView, W, MH, k, { slot: 'page', load: terrain });
async function paintOn(view, v0, pw, ph, k, { slot, load, half, gain }) {
  const { w10, wd, range } = S,
    w = Math.round(pw * k),
    h = Math.round(ph * k),
    P = COLORS[S.color],
    km = view.kmu * W,
    small = km < 420;
  if (load) await ask({ type: 'load', slot, half, view: v0, w, h, k, small, maxTiles: k > 2 ? 150 : coarse ? 48 : 72 });
  const land = maskOf(w, h, g => {
      g.beginPath();
      const p = geoPath(projection(view, k), g);
      for (const c of w10.countries) p(c.geometry);
      g.fill();
    }),
    rm = maskOf(w, h, g => rangeShape(g, view, k, { ...range, fade: true }, wd === w10 ? wd : w10)),
    zone = range.leash ? maskOf(w, h, g => leashShape(g, view, k, range)) : null;
  const soften = ((S.mode === 'model' ? 15 : S.mode === 'seen' ? range.radius * 0.55 : 0) / view.kmu) * k;
  const r = await ask(
    {
      type: 'paint',
      slot,
      gain,
      pal: { ...P, wet: range.where !== 'land' },
      land,
      range: rm,
      soften,
      zone,
      fade: range.leash ? Math.max(1, ((range.leash * 0.3) / view.kmu) * k) : 0,
      where: range.where,
    },
    [land.buffer, rm.buffer],
  );
  return { ...r, img: new ImageData(r.img, w, h) };
}

function statsOf(b, whole) {
  const T = b.hist.reduce((a, v) => a + v, 0);
  if ((S.blurred && S.mode === 'seen') || S.range.where === 'sea' || b.landArea < b.area * 0.45 || !T) {
    const M = S.sp.months || Array(12).fill(1),
      i = M.indexOf(Math.max(...M)),
      N = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return {
      title: 'When people see it',
      months: M,
      text: `Reports peak in ${N[i]}. That is partly about the animal and partly about when people are out looking.`.replace(
        'the animal',
        S.sp.group === 'Plantae' ? 'the plant' : 'the animal',
      ),
      note: 'Sightings reported each month, worldwide',
    };
  }
  const q = f => {
      let c = 0;
      for (let i = 0; i < 950; i++) {
        c += b.hist[i];
        if (c >= f * T) return i * 10 - 500 + 10 * (1 - (c - f * T) / b.hist[i]);
      }
      return 8500;
    },
    q1 = Math.max(0, q(0.25)),
    q3 = Math.max(0, q(0.75)),
    hi = q(0.997) * 3.28084;
  const st = [100, 250, 500, 1000, 2000, 2500, 5000].find(s => hi / s <= 5.4) || 5000,
    topFt = Math.max(st * 3, (Math.ceil(((hi * 1.06) / st) * 2) / 2) * st),
    top = topFt / 3.28084,
    ticks = [];
  for (let f = 0; f <= topFt - st * 0.2; f += st) ticks.push(f);
  const step = Math.max(10, Math.round(top / 700) * 10),
    bins = Array(Math.ceil(9000 / step) + 1).fill(0);
  b.hist.forEach((v, i) => {
    bins[Math.max(0, Math.floor((i * 10 - 500) / step))] += v;
  });
  let s = bins;
  for (let t = 0; t < 2; t++) s = s.map((v, i) => ((s[i - 1] ?? v) + v + (s[i + 1] || 0)) / 3);
  const r = m => {
    const f = m * 3.28084,
      u = f > 1500 ? 100 : 10;
    return (Math.round(f / u) * u).toLocaleString('en-US');
  };
  return {
    title: 'Lay of the land',
    bins: s,
    step,
    top,
    ticks,
    q1,
    q3,
    text: `Half of the colored area${whole ? ', all the way around the globe,' : ' on the map'} lies between ${r(q1)} and ${r(q3)} feet. That is the darker part here.`,
    mark: top > 1900 ? [1609, 'Denver, the Mile High City'] : null,
    note: 'Share of the colored area at each height',
  };
}

function wording() {
  const { sp, shares, mode, range } = S,
    first = shares[0],
    own = sp.countries.length,
    n =
      first?.[0].iso === 'AQ' && first[1] > 0.9
        ? 1
        : mode !== 'seen' && own >= shares.length && own <= shares.length + 3
          ? own
          : shares.length;
  let line;
  let C = [
    ...new Set(
      shares
        .filter(([, s], i) => s > 0.03 || !i)
        .flatMap(([c]) => (c.iso === 'RU' ? ['Asia', 'Europe'] : [c.cont]))
        .filter(c => c !== 'Seven seas (open ocean)'),
    ),
  ];
  const both = C.filter(c => sp.continents.includes(c));
  if (both.length) C = both;
  const lands = S.view.mode === 'globe' && S.halves?.range === range ? S.halves.facts.lands : null,
    most = lands?.length > 3 && ['four', 'five', 'six', 'seven'][lands.length - 4];
  if (lands?.length) C = lands;
  if (range.where === 'sea') line = 'At home in the world’s oceans.';
  else if (S.sift.home && S.sift.home.length < 4 && mode === 'model') line = `Native to ${list(S.sift.home)}.`;
  else if (n === 1) line = sp.endemic.length === 1 ? `Wild only in ${theC(cname(first[0]))}.` : `At home in ${theC(cname(first[0]))}.`;
  else if (n === 2) line = `At home in ${list(shares.map(([c]) => theC(cname(c))))}.`;
  else if (S.view.mode === 'globe' && range.where === 'coast') line = 'At home in seas around the world.';
  else if (most) line = `At home on ${most} continents.`;
  else line = `At home in ${n} countries across ${list(C.slice(0, 3))}.`;
  if (mode === 'seen' && n)
    line =
      n === 1 && sp.endemic.length === 1 && sp.sightings >= 100
        ? `Wild only in ${theC(cname(first[0]))}.`
        : n === 1
          ? `Seen in ${theC(cname(first[0]))}.`
          : n === 2
            ? `Seen in ${list(shares.map(([c]) => theC(cname(c))))}.`
            : S.view.mode === 'globe' && range.where === 'coast'
              ? 'Seen in seas around the world.'
              : most
                ? `Seen on ${most} continents.`
                : `Seen in ${n} countries across ${list(C.slice(0, 3))}.`;
  const facts = [
    sp.status
      ? {
          big: sp.status,
          small: sp.statusYear
            ? `on the IUCN Red List, in its ${sp.statusYear} assessment.`
            : sp.statusFrom === 'Wikipedia'
              ? 'on the IUCN Red List of Threatened Species.'
              : 'on the IUCN Red List. This copy can run a few years behind.',
        }
      : { big: 'Not yet rated', small: 'by the IUCN Red List of Threatened Species.' },
  ];
  if (S.view.mode === 'globe' && range.where === 'coast')
    facts.push({ big: 'Ocean life', small: 'It travels seas around the world, so countries are left out here.' });
  else if (range.where !== 'sea' && n) {
    facts.push(
      n === 1 && first[0].iso === 'AQ'
        ? { big: 'Antarctica', small: 'is the only place it lives.' }
        : n === 1
          ? {
              big: 'One country',
              small: `${mode === 'seen' ? 'Every sighting here is' : 'All of the colored area is'} in ${theC(cname(first[0]))}.`,
            }
          : {
              big: String(n),
              small: `countries${mode === 'model' ? ', going by this map and native lists. The most color is' : mode === 'seen' ? ' with sightings on this map. The most are' : ' on this map. The most color is'} in ${theC(cname(first[0]))}.`,
            },
    );
  } else facts.push({ big: 'Ocean life', small: 'It spends its life at sea, so countries are left out here.' });
  facts.push({ big: num(sp.sightings), small: 'records shared by people and museums through GBIF, the open nature database.' });
  const cap =
    sp.blurb &&
    sp.blurb.length < 70 &&
    !(/^species of/i.test(sp.blurb) && !/native|endemic|found/i.test(sp.blurb)) &&
    !/largest|smallest|longest|tallest|heaviest|fastest|rarest|only|extinct/i.test(sp.blurb)
      ? sp.blurb[0].toUpperCase() + sp.blurb.slice(1) + (/[.!?]$/.test(sp.blurb) ? '' : '.')
      : sp.common + '.';
  const src =
    mode === 'official'
      ? `Range: ${S.citation || 'IUCN Red List of Threatened Species'}.`
      : mode === 'model'
        ? `Range: iNaturalist Open Range Map ${sp.version || ''} (CC BY 4.0), a computer model of likely habitat, fading out about ${miles()} miles from real sightings (GBIF.org). Some color may fall outside the true range.${planted()}`
        : `Colored area: sightings${S.since ? ' since ' + S.since : ''} shared through GBIF.org. This is where people have reported it, which can be more or less than its true range.${S.blurred ? ' Exact spots are blurred on purpose to protect it.' : ''}`;
  const dash = S.labels && S.w10.borders.some(b => b.d && visible(b.geometry)) && S.view.mode !== 'globe';
  return {
    line: S.text.line ?? line,
    caption: S.text.caption ?? cap,
    facts,
    credits: [
      `${src} Relief: Terrain Tiles on AWS, from USGS, NOAA and national surveys. Borders, water and places: Natural Earth.${dash ? ' Dashed borders are disputed.' : ''} Status: IUCN Red List, by way of ${S.sp.statusFrom}.${S.view.mode === 'globe' ? '' : ' Lambert azimuthal equal-area projection.'}`,
      `Made with Range Finder  ·  brooksgroves.com  ·  ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`,
    ],
  };
}
const miles = () => Math.round((S.sift.leash * 0.621371) / 5) * 5,
  planted = () =>
    S.sp.group === 'Plantae' && S.sift.away > 0.3 ? ' This one is widely planted, so parks and gardens are in here too.' : '';
const visible = g =>
  (g.type === 'LineString' ? [g.coordinates] : g.coordinates).some(l =>
    l.some(([x, y], i) => i % 4 === 0 && (p => p && p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < MH)(S.view.forward(x, y))),
  );

function sheet(base, k) {
  const t = wording(),
    name = S.text.title || S.sp.common;
  return page(
    {
      sp: S.sp,
      mask: base.mask,
      view: S.view,
      P: COLORS[S.color],
      img: base.img,
      wd: S.wd,
      w10: S.w10,
      range: S.range,
      labels: S.labels,
      text: { block: titleBlock(name, S.sp.name), line: t.line, caption: t.caption },
      photo: S.photo,
      photoImg: S.photoImg,
      slide: S.slide,
      facts: t.facts,
      stats: S.stats,
      inset: S.inset,
      credits: t.credits,
      dots: S.dots ? S.seen : null,
    },
    k,
  );
}
function compose() {
  if (!S.base) return;
  const c = sheet(S.base, SCREEN);
  c.id = 'map';
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', `Range map of the ${S.sp.common}. ${wording().line}`);
  $('#map').replaceWith(c);
  c.onclick = tap;
  $('#result').hidden = false;
  spinButton();
  document.body.dataset.ready = S.sp.id;
}

async function recolor() {
  S.base = await paintAt(SCREEN, false);
  compose();
  if (S.view.mode === 'globe') farSide();
}
async function tap(e) {
  if (!S.trim || !S.patches || S.mode === 'seen') return;
  const r = e.target.getBoundingClientRect(),
    q = S.view.inverse(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.width) * W);
  if (!q) return;
  const inside = p => {
      let c = false;
      for (const g of p.rings)
        for (let i = 0, j = g.length - 1; i < g.length; j = i++)
          if (g[i][1] > q[1] !== g[j][1] > q[1] && q[0] < ((g[j][0] - g[i][0]) * (q[1] - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) c = !c;
      return c;
    },
    p = S.patches.find(p => inside(p));
  if (!p) return;
  const left = S.patches.filter(x => x.keep && x !== p).length;
  if (p.keep && !left) return;
  p.keep = !p.keep;
  await choose2();
}
async function choose2() {
  const keep = S.patches.map(p => p.keep);
  await choose();
  S.patches.forEach((p, i) => {
    p.keep = keep[i];
  });
  await render();
  controls();
}

async function save(big) {
  const b = big ? '#print' : '#save',
    t = $(b).textContent;
  $(b).disabled = true;
  $(b).textContent = 'Drawing it...';
  try {
    if (S.view.mode === 'globe') await atRest();
    let c;
    if (big) {
      onTiles = m => say('Getting finer terrain', (80 * m.done) / m.total);
      const base = await paintAt(PRINT, true);
      say('Drawing the print', 90);
      await new Promise(r => setTimeout(r, 30));
      c = sheet(base, PRINT);
      await ask({ type: 'load', view: S.fixedView, w: W * SCREEN, h: MH * SCREEN, k: SCREEN, small: S.view.kmu * W < 420, maxTiles: 72 });
    } else c = $('#map');
    const blob = await new Promise(r => c.toBlob(r, big ? 'image/png' : 'image/jpeg', 0.92)),
      a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${S.sp.common.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-range-map${big ? '-print.png' : '.jpg'}`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  } catch (e) {
    oops('That picture was too big for this device. Try the smaller one.');
    console.error(e);
  }
  say('');
  $(b).disabled = false;
  $(b).textContent = t;
}

function controls() {
  const { sp } = S;
  $('#how').textContent =
    S.mode === 'official'
      ? 'This map uses the range file you opened.'
      : S.mode === 'model'
        ? `The colored area is a computer model of where it is likely to live, fading out about ${miles()} miles from real sightings. Some of it may fall outside the true range.${planted()}`
        : `The open range model did not pass the check for this one, so the map shows where people have reported it${S.since ? ' since ' + S.since : ''}.${S.blurred ? ' Exact spots are blurred on purpose to protect it.' : ''}`;
  if (S.view.mode === 'globe' && canSpin()) $('#how').prepend('Drag the globe to turn it. ');
  $('#photos').replaceChildren(
    ...S.photoList.map((p, i) => {
      const b = document.createElement('button'),
        im = new Image();
      im.src = p.thumb || p.url.replace(/\/1920px-|\/1600px-/, '/330px-');
      im.alt = `Photo by ${p.by}`;
      im.loading = 'lazy';
      b.append(im);
      b.setAttribute('aria-pressed', p === S.photo);
      b.onclick = () => pick(i);
      return b;
    }),
  );
  $('#photobox').hidden = S.photoList.length < 2;
  $('#colors').replaceChildren(
    ...Object.entries(COLORS).map(([k, c]) => {
      const b = document.createElement('button');
      b.style.background = c.bar;
      b.title = c.name;
      b.setAttribute('aria-label', c.name);
      b.setAttribute('aria-pressed', S.color === k);
      b.onclick = () => {
        S.color = k;
        recolor();
        controls();
      };
      return b;
    }),
  );
  const im = S.photoImg,
    r = im && im.width / im.height / (PHOTO[0] / PHOTO[1]);
  $('#slidebox').hidden = !im || (r > 0.96 && r < 1.04);
  $('#slide').value = 100 * (S.slide ?? (r > 1 ? 0.5 : 0.32));
  const t = wording();
  $('#t1').value = S.text.title ?? sp.common;
  $('#t2').value = t.line;
  $('#t3').value = t.caption;
  $('#dots').checked = S.dots;
  $('#globebox').hidden = S.view.mode === 'globe' ? !S.asGlobe : S.view.kmu * W < 1800;
  $('#asglobe').checked = S.asGlobe;
  $('#trimbox').hidden = S.mode === 'seen' || (S.patches.filter(p => p.keep).length < 2 && !S.trim);
  const link = (t, u) => {
    const a = document.createElement('a');
    a.href = u;
    a.textContent = t;
    return a;
  };
  $('#credit').replaceChildren(
    ...[
      S.photo && link(`Photo by ${S.photo.by}`, S.photo.page),
      link(`${sp.common} on iNaturalist`, `https://www.inaturalist.org/taxa/${sp.id}`),
      sp.key && link('Every sighting on GBIF', `https://www.gbif.org/occurrence/search?taxon_key=${sp.key}`),
      link('How the open ranges are made', 'https://www.inaturalist.org/pages/geomodel'),
      link('Terrain sources', 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md'),
    ].filter(Boolean),
  );
}
const oops = t => {
  const e = $('#oops');
  e.textContent = t;
  e.hidden = !t;
};
export async function show(id) {
  oops('');
  delete document.body.dataset.ready;
  $('#q').blur();
  try {
    await load(id);
  } catch (e) {
    console.error(e);
    say('');
    oops(
      e.message === 'unknown'
        ? 'That link does not match a species. Type a name instead.'
        : e.message === 'nothing'
          ? 'No open records with a location for that one yet. Try another?'
          : 'One of the open data sources did not answer. Give it a minute and try again.',
    );
    document.body.dataset.ready = 'error';
  }
}

export function start() {
  let t,
    hits = [],
    at = -1;
  const q = $('#q'),
    box = $('#hits');
  const close = () => {
    box.hidden = true;
    q.setAttribute('aria-expanded', 'false');
    at = -1;
  };
  const go = h => {
    q.value = h.common;
    close();
    show(h.id);
  };
  const paint = () => {
    box.replaceChildren(
      ...hits.map((h, i) => {
        const li = document.createElement('li'),
          im = new Image(44, 44);
        li.role = 'option';
        li.id = 'hit' + i;
        li.setAttribute('aria-selected', i === at);
        if (h.thumb) im.src = h.thumb;
        im.alt = '';
        const s = document.createElement('span'),
          n = document.createElement('i');
        s.textContent = h.common;
        n.textContent = h.name;
        li.append(im, s, n);
        li.onmousedown = e => {
          e.preventDefault();
          go(h);
        };
        return li;
      }),
    );
    box.hidden = !hits.length;
    q.setAttribute('aria-expanded', String(!!hits.length));
  };
  q.oninput = () => {
    clearTimeout(t);
    const v = q.value.trim();
    if (v.length < 2) return close();
    t = setTimeout(async () => {
      try {
        const r = await suggest(v);
        if (q.value.trim() !== v) return;
        hits = r;
        at = -1;
        paint();
      } catch {
        oops('The species list did not answer. Try again in a moment.');
      }
    }, 260);
  };
  q.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1);
      paint();
    } else if (e.key === 'Escape') close();
  };
  q.onblur = () => setTimeout(close, 150);
  $('#find').onsubmit = async e => {
    e.preventDefault();
    clearTimeout(t);
    if (at < 0) {
      const r = await suggest(q.value.trim()).catch(() => []);
      if (!r.length) return oops('No match for that name. Try the common name or the scientific one.');
      hits = r;
      at = 0;
    }
    go(hits[at]);
  };
  document.querySelectorAll('[data-id]').forEach(b => {
    b.onclick = () => {
      q.value = b.textContent;
      show(b.dataset.id);
    };
  });
  $('#save').onclick = () => save(false);
  $('#print').onclick = () => save(true);
  $('#dots').onchange = e => {
    S.dots = e.target.checked;
    compose();
    if (S.view.mode === 'globe') farSide();
  };
  $('#spin').onclick = () => (ball.going ? ball.stop() : ball.spin());
  $('#asglobe').onchange = async e => {
    S.asGlobe = e.target.checked;
    S.fixed = null;
    ball?.hide();
    await render();
    controls();
  };
  $('#trim').onchange = e => {
    S.trim = e.target.checked;
    document.body.classList.toggle('trim', S.trim);
  };
  $('#slide').oninput = e => {
    S.slide = e.target.value / 100;
    compose();
  };
  for (const [i, k] of [
    ['#t2', 'line'],
    ['#t3', 'caption'],
  ])
    $(i).oninput = e => {
      S.text[k] = e.target.value;
      compose();
    };
  $('#t1').onchange = e => {
    S.text.title = e.target.value.trim() || undefined;
    render();
  };
  $('#file').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    oops('');
    try {
      const o = await openRange(f),
        n = o.names.includes(S.sp.name) ? S.sp.name : o.names.length === 1 ? null : undefined;
      if (n === undefined && o.names.length) throw new Error(`That file has ${o.names.length} species in it, but not ${S.sp.name}.`);
      const P = o.polygons(n || '');
      if (!P.length) throw new Error('No current native range in that file.');
      S.official = polygonsOf({ type: 'MultiPolygon', coordinates: P });
      S.citation = [o.citation, o.year].filter(Boolean).join(' ');
      if (S.citation && !/IUCN Red List/i.test(S.citation)) S.citation += '. The IUCN Red List of Threatened Species';
      await choose();
      await render();
      controls();
    } catch (x) {
      console.error(x);
      oops(x.message);
      say('');
    }
  };
  const id = location.hash.match(/^#(\d+)/)?.[1];
  return Promise.all(Object.values(FONTS).map(([w, i, n]) => document.fonts.load(`${i} ${w} 20px "${n}"`))).then(() => show(id || 74831));
}
