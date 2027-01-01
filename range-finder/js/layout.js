// Decides what the map shows and where every name goes, so each page follows the same rules.
import { makeView, R, RAD } from './geo.js';
export const PAGE = { W: 1200, MH: 1090, H: 1535 };
const { W, MH } = PAGE;

// The Earth as a ball, turned so the range faces you.
export const ballAt = (lon0, lat0) => ({ mode: 'globe', lon0, lat0: Math.max(-52, Math.min(52, lat0)), kmu: R / 430, tx: 668, ty: 638 });
export function middle(pts) {
  let x = 0,
    y = 0,
    z = 0,
    t = 0;
  for (const [l, p, w] of pts) {
    const c = Math.cos(p * RAD);
    x += w * c * Math.cos(l * RAD);
    y += w * c * Math.sin(l * RAD);
    z += w * Math.sin(p * RAD);
    t += w;
  }
  return [Math.atan2(y, x) / RAD, Math.asin(z / t) / RAD];
}

// pts: [lon, lat, weight]. avoid: boxes the range should stay out of (title, globe).
export function fit(pts, avoid, minKm = 320) {
  let x = 0,
    y = 0,
    z = 0,
    tw = 0;
  for (const [l, p, w] of pts) {
    const c = Math.cos(p * RAD);
    x += w * c * Math.cos(l * RAD);
    y += w * c * Math.sin(l * RAD);
    z += w * Math.sin(p * RAD);
    tw += w;
  }
  let lon0 = Math.atan2(y, x) / RAD,
    lat0 = Math.atan2(z, Math.hypot(x, y)) / RAD,
    box,
    P;
  const spread = Math.hypot(x, y, z) / tw;
  if (spread > 0.45)
    for (let i = 0; i < 4; i++) {
      const v = makeView({ mode: 'laea', lon0, lat0, kmu: 1, tx: 0, ty: 0 });
      P = [];
      for (const [l, p, w] of pts) {
        const q = v.forward(l, p);
        if (q) P.push([q[0], q[1], w]);
      }
      const q = a => {
        const s = P.map(p => [p[a], p[2]]).sort((m, n) => m[0] - n[0]),
          cut = P.length > 300 ? tw * 0.002 : 0;
        let c = 0,
          lo = s[0][0],
          hi = s[s.length - 1][0];
        for (const [v, w] of s) {
          c += w;
          if (c > cut) {
            lo = v;
            break;
          }
        }
        c = 0;
        for (let i = s.length - 1; i >= 0; i--) {
          c += s[i][1];
          if (c > cut) {
            hi = s[i][0];
            break;
          }
        }
        return [lo, hi];
      };
      const [x0, x1] = q(0),
        [y0, y1] = q(1);
      box = [x0, y0, x1, y1];
      if (i < 3) {
        const c = v.inverse((x0 + x1) / 2, (y0 + y1) / 2);
        if (!c) break;
        [lon0, lat0] = c;
      }
    }
  if (!box || Math.max(box[2] - box[0], (box[3] - box[1]) * 1.05) > 10500) {
    return ballAt(...middle(pts));
  }
  const bw = Math.max(box[2] - box[0], 1),
    bh = Math.max(box[3] - box[1], 1),
    base = Math.max(bw / (W * 0.8), bh / (MH * 0.84), minKm / W);
  let best = null,
    any = null;
  for (let s = 1; s < 2.3 && !best; s *= 1.045) {
    const kmu = base * s,
      w = bw / kmu,
      h = bh / kmu,
      fx = W - w - 90,
      fy = MH - h - 80;
    for (const oy of [0.5, 0.6, 0.7, 0.8, 0.9, 1, 0.4])
      for (const ox of [0.5, 0.42, 0.58, 0.34, 0.66, 0.25, 0.75, 0.12, 0.88]) {
        const X = 45 + ox * fx,
          Y = 35 + oy * fy;
        let hit = 0;
        for (const [a, b, wt] of P) {
          const u = X + (a - box[0]) / kmu,
            v = Y + (b - box[1]) / kmu;
          for (const r of avoid)
            if (u > r[0] && u < r[2] && v > r[1] && v < r[3]) {
              hit += wt;
              break;
            }
        }
        const cost = Math.abs(ox - 0.5) + Math.abs(oy - 0.55) * 0.8;
        if (hit < tw * 0.002 && (!best || cost < best.cost)) best = { cost, kmu, X, Y };
        const c2 = (hit / tw) * 30 + s + cost * 0.3;
        if (!any || c2 < any.c2) any = { c2, kmu, X, Y };
      }
  }
  best ||= any;
  const v = makeView({ mode: 'laea', lon0, lat0, kmu: 1, tx: 0, ty: 0 }),
    c = v.inverse(box[0] + (W / 2 - best.X) * best.kmu, box[1] + (MH / 2 - best.Y) * best.kmu);
  return { mode: 'laea', lon0: c[0], lat0: c[1], kmu: best.kmu, tx: W / 2, ty: MH / 2 };
}

const C = 4,
  GX = W / C,
  GY = Math.ceil(MH / C); // the label grid: one cell is 4 page units
export const GRID = { C, GX, GY };
const integral = m => {
  const s = new Float64Array((GX + 1) * (GY + 1));
  for (let y = 0; y < GY; y++) {
    let r = 0;
    for (let x = 0; x < GX; x++) {
      r += m[y * GX + x] ? 1 : 0;
      s[(y + 1) * (GX + 1) + x + 1] = s[y * (GX + 1) + x + 1] + r;
    }
  }
  return (x0, y0, x1, y1) => {
    x0 = Math.max(0, Math.min(GX, x0));
    x1 = Math.max(0, Math.min(GX, x1));
    y0 = Math.max(0, Math.min(GY, y0));
    y1 = Math.max(0, Math.min(GY, y1));
    const a = (x1 - x0) * (y1 - y0);
    return a > 0 ? (s[y1 * (GX + 1) + x1] - s[y0 * (GX + 1) + x1] - s[y1 * (GX + 1) + x0] + s[y0 * (GX + 1) + x0]) / a : 0;
  };
};

// tools: { mask(geometry) -> Uint8Array on the grid, measure(text, style) -> width in units, bounds(geometry) }
export function placeLabels({ view, sp, countries, names, tools, rangeMask, seaMask, avoid, seenOnly, pal }) {
  const occ = new Uint8Array(GX * GY),
    out = [],
    globe = view.mode === 'globe',
    inR = integral(rangeMask),
    inS = integral(seaMask);
  const block = (x0, y0, x1, y1) => {
    for (let y = Math.max(0, Math.floor(y0 / C)); y < Math.min(GY, Math.ceil(y1 / C)); y++)
      for (let x = Math.max(0, Math.floor(x0 / C)); x < Math.min(GX, Math.ceil(x1 / C)); x++) occ[y * GX + x] = 1;
  };
  const clash = (x0, y0, x1, y1) => {
    if (x0 < 12 || y0 < 10 || x1 > W - 12 || y1 > MH - 10) return true;
    for (let y = Math.floor(y0 / C); y < Math.ceil(y1 / C); y++)
      for (let x = Math.floor(x0 / C); x < Math.ceil(x1 / C); x++) if (occ[y * GX + x]) return true;
    return false;
  };
  for (const a of avoid) block(...a);
  const pt = s => (s * 100) / 72,
    km = view.kmu * W,
    inDisc = (x, y, pad = 0) => !globe || Math.hypot(x - view.tx, y - view.ty) < view.S - pad;

  // scale bar
  if (!globe) {
    const L = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 300, 400, 500, 750, 1000, 1500],
      n = L.reduce((b, v) => ((v * 1.609344) / view.kmu <= 270 ? v : b), 1),
      len = (n * 1.609344) / view.kmu;
    let best = null;
    for (let x = 50; x < W - len - 60; x += 16)
      for (const y of [MH - 48, MH - 70]) {
        const a = Math.floor((x - 10) / C),
          b = Math.floor((y - 28) / C),
          c = Math.ceil((x + len + 10) / C),
          d = Math.ceil((y + 30) / C),
          cost = inR(a, b, c, d) * 6 + (seaMask ? Math.min(inS(a, b, c, d), 1 - inS(a, b, c, d)) * 1.5 : 0) + (x / W) * 0.5;
        if (!best || cost < best.cost) best = { cost, x, y };
      }
    out.push({ kind: 'scale', x: best.x, y: best.y, mi: n, len, kmLen: n / view.kmu });
    block(best.x - 8, best.y - 28, best.x + len + 8, best.y + 30);
  }

  const cells = [];
  let rx = 0,
    ry = 0;
  for (let i = 0; i < rangeMask.length; i++)
    if (rangeMask[i]) {
      const x = i % GX,
        y = (i / GX) | 0;
      cells.push([x, y]);
      rx += x;
      ry += y;
    }
  rx /= cells.length || 1;
  ry /= cells.length || 1;
  // the range's own label, beside it with a short line
  if (cells.length) {
    const words = sp.common.split(' '),
      first =
        tools.measure(sp.common, { size: 15, font: 'range' }) > 210 && words.length > 1
          ? (() => {
              let k = 1,
                b = 1e9;
              for (let i = 1; i < words.length; i++) {
                const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
                if (d < b) {
                  b = d;
                  k = i;
                }
              }
              return [words.slice(0, k).join(' '), words.slice(k).join(' ')];
            })()
          : [sp.common];
    const low = first,
      lines = [...low];
    if (seenOnly) lines.push('sightings');
    else if (low.length > 1) lines[low.length - 1] += ' range';
    else lines.push('range');
    const w = Math.max(...lines.map(s => tools.measure(s, { size: 15, font: 'range' }))) + 8,
      h = lines.length * pt(15) * 0.95 + 4;
    let best = null;
    const edge = cells.filter(([x, y]) => x > 2 && y > 2 && x < GX - 3 && y < GY - 3);
    const some = edge.filter((_, i) => i % Math.ceil(edge.length / 700) === 0);
    for (let y = 24; y < MH - h - 24; y += 12)
      for (let x = 24; x < W - w - 24; x += 12) {
        if (clash(x - 6, y - 6, x + w + 6, y + h + 6)) continue;
        const r = inR(Math.floor(x / C) - 1, Math.floor(y / C) - 1, Math.ceil((x + w) / C) + 1, Math.ceil((y + h) / C) + 1);
        if (r > 0.004) continue;
        if (!inDisc(x + w / 2, y + h / 2, 0) && globe) {
          /* fine: off the ball */
        }
        const cy = y + h / 2;
        for (const side of [0, 1]) {
          const ax = side ? x + w + 5 : x - 5;
          let d = 1e9,
            t = null;
          for (const [a, b] of some) {
            const X = a * C + 2,
              Y = b * C + 2,
              q = Math.hypot(X - ax, Y - cy);
            if ((side ? X > ax : X < ax) && q < d) {
              d = q;
              t = [X, Y];
            }
          }
          if (!t) continue;
          const cost =
            Math.abs(d - 46) / 60 +
            (side ? 0.25 : 0) +
            Math.hypot(x + w / 2 - rx * C, y - ry * C) / 2600 +
            (inS(Math.floor(x / C), Math.floor(y / C), Math.ceil((x + w) / C), Math.ceil((y + h) / C)) % 1 ? 0.12 : 0);
          if (!best || cost < best.cost) best = { cost, x, y, side, t, ax, cy };
        }
      }
    if (best) {
      const dx = best.t[0] - best.ax,
        dy = best.t[1] - best.cy,
        d = Math.hypot(dx, dy) || 1;
      out.push({
        kind: 'range',
        lines,
        x: best.x,
        y: best.y,
        w,
        side: best.side,
        line: [best.ax, best.cy, best.t[0] + (dx / d) * 9, best.t[1] + (dy / d) * 9],
      });
      block(best.x - 8, best.y - 6, best.x + w + 8, best.y + h + 6);
      for (let i = 0; i <= 10; i++)
        block(best.ax + (dx * i) / 10 - 4, best.cy + (dy * i) / 10 - 4, best.ax + (dx * i) / 10 + 4, best.cy + (dy * i) / 10 + 4);
    }
  }

  // put a word (or two lines) inside a masked area, as far from trouble as it will go
  const seat = (lines, mask, st, { need = 0.9, offRange = 0.9, sizes = [1, 0.86, 0.74], center = true } = {}) => {
    const inM = integral(mask);
    let n = 0,
      mx = 0,
      my = 0;
    for (let i = 0; i < mask.length; i++)
      if (mask[i]) {
        n++;
        mx += i % GX;
        my += (i / GX) | 0;
      }
    if (!n) return null;
    mx /= n;
    my /= n;
    for (const f of sizes) {
      const size = st.size * f;
      if (size < 6.8) break;
      const s = { ...st, size },
        w = Math.max(...lines.map(l => tools.measure(l, s))),
        h = pt(size) * (lines.length * 1.08 - 0.3);
      let best = null;
      const cw = Math.ceil(w / C / 2),
        ch = Math.max(1, Math.ceil(h / C / 2));
      for (let y = ch + 3; y < GY - ch - 3; y += 2)
        for (let x = cw + 3; x < GX - cw - 3; x += 2) {
          const q = inM(x - cw, y - ch, x + cw, y + ch);
          if (q < need) continue;
          if (
            globe &&
            ![
              [-1, 0],
              [1, 0],
            ].every(([a]) => inDisc((x + a * cw) * C, y * C, 14))
          )
            continue;
          if (clash((x - cw) * C, (y - ch) * C, (x + cw) * C, (y + ch) * C)) continue;
          const roomy = inM(x - cw - 6, y - ch - 6, x + cw + 6, y + ch + 6),
            r = inR(x - cw - 1, y - ch - 1, x + cw + 1, y + ch + 1),
            cost = -q - roomy * 0.8 + r * offRange + (center ? Math.hypot(x - mx, y - my) / 130 : 0);
          if (!best || cost < best.cost) best = { cost, x: x * C, y: y * C, r };
        }
      if (best) return { ...best, size, w, h };
    }
    return null;
  };
  const put = (kind, lines, st, p, extra) => {
    out.push({ kind, lines, ...st, size: p.size, x: p.x, y: p.y, onRange: p.r > 0.35, ...extra });
    const e = kind === 'country' ? 16 : 11;
    block(p.x - p.w / 2 - e, p.y - p.h / 2 - 9, p.x + p.w / 2 + e, p.y + p.h / 2 + 9);
  };
  const split = s => {
    const w = s.split(' ');
    if (w.length < 2) return [s];
    let k = 1,
      b = 1e9;
    for (let i = 1; i < w.length; i++) {
      const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
      if (d < b) {
        b = d;
        k = i;
      }
    }
    return [w.slice(0, k).join(' '), w.slice(k).join(' ')];
  };

  // countries
  const C2 = countries
      .map(c => {
        const mask = tools.mask(c.geometry);
        let n = 0;
        for (const v of mask) n += v;
        return { c, mask, n };
      })
      .filter(c => c.n > 14)
      .sort((a, b) => b.n - a.n),
    land = C2.reduce((s, c) => s + c.n, 0) || 1,
    big = C2[0];
  const lead = km < 3600 ? new Set(C2.filter(c => c.n / land > 0.2 && /^(US|CA|MX|AU|BR)$/.test(c.c.iso)).map(c => c.c.iso)) : new Set();
  const clean = c =>
    c.iso === 'US'
      ? 'United States'
      : c.iso === 'CN'
        ? 'China'
        : c.iso === 'CD'
          ? 'D.R. Congo'
          : c.iso === 'CG'
            ? 'Congo'
            : c.iso === 'CZ'
              ? 'Czechia'
              : (c.name || c.short).replace(/^(People's Republic of|The) /, '');
  for (const { c, mask, n } of C2.slice(0, globe ? 16 : 34)) {
    const name = clean(c).toUpperCase(),
      size = Math.min(globe ? 12 : 17, 3.5 + 0.51 * Math.pow(n * C * C, 0.25)),
      st = { font: 'country', size, track: 0.24 };
    const p =
      seat([name], mask, st, { need: 0.93 }) ||
      (/ /.test(name) && seat(split(name), mask, st, { need: 0.93 })) ||
      seat([name], mask, { ...st, track: 0.1, size: size * 0.9 }, { need: 0.86, sizes: [1, 0.85] });
    if (p) put('country', p.h > pt(p.size) ? split(name) : [name], { ...st, track: p.w && st.track }, p);
  }
  // oceans and seas
  const M = names.marine
    .map(m => ({ m, b: tools.bounds(m.geometry) }))
    .filter(({ b }) => b && b[1][0] > 0 && b[0][0] < W && b[1][1] > 0 && b[0][1] < MH)
    .sort((a, b) => a.m.r - b.m.r);
  let k = 0;
  let north = -90,
    south = 90;
  for (let y = 0; y <= MH; y += MH / 6)
    for (let x = 0; x <= W; x += W / 6) {
      const q = view.inverse(x, y);
      if (q) {
        north = Math.max(north, q[1]);
        south = Math.min(south, q[1]);
      }
    }
  for (const { m } of M) {
    if (k >= 8) break;
    if ((m.n === 'Southern Ocean' && south > -52) || (m.n === 'Arctic Ocean' && north < 64)) continue;
    const mask = tools.mask(m.geometry);
    let n = 0;
    for (let i = 0; i < mask.length; i++) {
      mask[i] = mask[i] && seaMask[i] ? 1 : 0;
      n += mask[i];
    }
    if (n < 60) continue;
    const st = { font: 'water', size: Math.min(m.r === 0 ? 17 : 12.5, 4 + 0.42 * Math.pow(n * C * C, 0.25)) },
      t = m.n.replace(/ \(.*\)/, ''),
      p =
        seat(split(t), mask, st, { need: 0.96, offRange: 1.6, sizes: [1, 0.85, 0.72] }) ||
        seat([t], mask, st, { need: 0.96, offRange: 1.6, sizes: [0.9, 0.75] });
    if (p) {
      put('water', p.h > pt(p.size) ? split(t) : [t], st, p);
      k++;
    }
  }
  // states, when one big country fills the page
  if (lead.size && !globe)
    for (const [n, lo, la, a] of names.states)
      if (lead.has(a)) {
        const q = view.forward(lo, la);
        if (!q || q[0] < 40 || q[0] > W - 40 || q[1] < 30 || q[1] > MH - 30) continue;
        const T = n.toUpperCase(),
          size = 7.8,
          w = tools.measure(T, { font: 'state', size, track: 0.16 }),
          h = pt(size);
        for (const [dx, dy] of [
          [0, 0],
          [0, 22],
          [0, -22],
          [24, 0],
          [-24, 0],
          [0, 40],
          [0, -40],
        ]) {
          const X = q[0] + dx,
            Y = q[1] + dy;
          if (!clash(X - w / 2, Y - h / 2, X + w / 2, Y + h / 2)) {
            out.push({ kind: 'state', lines: [T], font: 'state', track: 0.16, size, x: X, y: Y });
            block(X - w / 2 - 5, Y - h / 2 - 4, X + w / 2 + 5, Y + h / 2 + 4);
            break;
          }
        }
      }
  // land features, curved along the mountains
  if (!globe) {
    const skip = new Set(countries.flatMap(c => [c.name, c.short])),
      first = n => n.split(/\s*\/\s*/)[0];
    const F = names.regions
      .filter(f => !skip.has(f.n) && !/nesia$|^Kiribati$/.test(f.n))
      .map(f => ({ ...f, n: first(f.n) }))
      .map(f => ({ f, b: tools.bounds(f.geometry) }))
      .filter(
        ({ f, b }) =>
          b &&
          b[1][0] > 20 &&
          b[0][0] < W - 20 &&
          b[1][1] > 20 &&
          b[0][1] < MH - 20 &&
          (b[1][0] - b[0][0]) * (b[1][1] - b[0][1]) > 1500 &&
          ((b[1][0] - b[0][0]) * (b[1][1] - b[0][1]) < W * MH * 6 || /Range|Foothill/.test(f.c)),
      )
      .sort((a, b) => a.f.r - b.f.r || b.b[1][0] - b.b[0][0] - (a.b[1][0] - a.b[0][0]));
    let mt = 0,
      fl = 0;
    for (const { f } of F) {
      const ridge = /Range|Foothill/.test(f.c);
      if (ridge ? mt >= 9 : fl >= 5) continue;
      const mask = tools.mask(f.geometry);
      let n = 0;
      for (const v of mask) n += v;
      if (n < (ridge ? 26 : 90)) continue;
      if (ridge) {
        const p = along(f.n.toUpperCase(), mask, n);
        if (p) {
          out.push({ kind: 'mountain', text: f.n.toUpperCase(), ...p });
          mt++;
        }
      } else {
        const st = { font: 'land', size: Math.min(15, 4.2 + 0.4 * Math.pow(n * C * C, 0.25)) },
          p =
            seat([f.n], mask, st, { need: 0.85, offRange: 0.1, sizes: [1, 0.85] }) ||
            seat(split(f.n), mask, st, { need: 0.8, offRange: 0.1 });
        if (p && p.size >= 7.6) {
          put('land', p.h > pt(p.size) ? split(f.n) : [f.n], st, p);
          fl++;
        }
      }
    }
  }
  function along(text, mask, n) {
    let mx = 0,
      my = 0;
    const P = [];
    for (let i = 0; i < mask.length; i++)
      if (mask[i]) {
        const x = (i % GX) * C + 2,
          y = ((i / GX) | 0) * C + 2;
        P.push([x, y]);
        mx += x;
        my += y;
      }
    mx /= n;
    my /= n;
    let a = 0,
      b = 0,
      d = 0;
    for (const [x, y] of P) {
      a += (x - mx) ** 2;
      b += (x - mx) * (y - my);
      d += (y - my) ** 2;
    }
    const th = 0.5 * Math.atan2(2 * b, a - d),
      c = Math.cos(th),
      s = Math.sin(th);
    if (Math.abs(th) > 1.36) return null;
    const Q = P.map(([x, y]) => [(x - mx) * c + (y - my) * s, -(x - mx) * s + (y - my) * c]);
    Q.sort((u, v) => u[0] - v[0]);
    const lo = Q[Math.floor(n * 0.03)][0],
      hi = Q[Math.min(n - 1, Math.floor(n * 0.97))][0],
      L = hi - lo;
    let S0 = 0,
      S1 = 0,
      S2 = 0,
      S3 = 0,
      S4 = 0,
      T0 = 0,
      T1 = 0,
      T2 = 0;
    for (const [u, v] of Q) {
      const w = u / L;
      S0++;
      S1 += w;
      S2 += w * w;
      S3 += w ** 3;
      S4 += w ** 4;
      T0 += v;
      T1 += v * w;
      T2 += v * w * w;
    }
    const det = m => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]),
      D = det([S0, S1, S2, S1, S2, S3, S2, S3, S4]) || 1,
      A = det([T0, S1, S2, T1, S2, S3, T2, S3, S4]) / D,
      B = det([S0, T0, S2, S1, T1, S3, S2, T2, S4]) / D;
    let G = det([S0, S1, T0, S1, S2, T1, S2, S3, T2]) / D;
    G = Math.max(-L * 0.55, Math.min(L * 0.55, G));
    const at = u => {
      const w = u / L,
        v = A + B * w + G * w * w,
        sl = (B + 2 * G * w) / L;
      return [mx + u * c - v * s, my + u * s + v * c, th + Math.atan(sl)];
    };
    for (const f of [1, 0.85, 0.72]) {
      const size = Math.min(17, Math.max(7.6, 3.6 + L * 0.03)) * f;
      if (size < 7.2) break;
      const w0 = tools.measure(text, { font: 'mountain', size, track: 0.05 });
      if (w0 > L * 1.15) continue;
      const track = Math.min(0.75, 0.05 + Math.max(0, L * 0.72 - w0) / (text.length - 1) / pt(size)),
        w = tools.measure(text, { font: 'mountain', size, track });
      for (const sh of [0, -0.12, 0.12, -0.22, 0.22])
        for (const lift of [0, -14, 14, -26, 26]) {
          const mid = (lo + hi) / 2 + sh * L,
            gl = [];
          let ok = true,
            u = mid - w / 2;
          for (const ch of text) {
            const cw = tools.measure(ch, { font: 'mountain', size }) + track * pt(size),
              [x, y, r] = at(u + cw / 2 - (track * pt(size)) / 2),
              X = x - Math.sin(r) * lift,
              Y = y + Math.cos(r) * lift,
              q = pt(size) * 0.42;
            if (ch !== ' ' && clash(X - q, Y - q, X + q, Y + q)) {
              ok = false;
              break;
            }
            gl.push([ch, X, Y, r]);
            u += cw;
          }
          if (ok) {
            for (const [ch, X, Y] of gl) {
              const q = pt(size) * 0.5;
              block(X - q, Y - q, X + q, Y + q);
            }
            return { glyphs: gl, size };
          }
        }
    }
    return null;
  }
  // big lakes
  if (!globe) {
    let q = 0;
    for (const l of tools.lakes) {
      if (q >= 4 || !l.n) continue;
      const b = tools.bounds(l.geometry);
      if (!b) continue;
      const w = b[1][0] - b[0][0],
        h = b[1][1] - b[0][1],
        x = (b[0][0] + b[1][0]) / 2,
        y = (b[0][1] + b[1][1]) / 2;
      if (w * h < 900 || x < 40 || x > W - 40 || y < 40 || y > MH - 40) continue;
      const name =
          /lake|lago|reservoir|sea\b|bay\b/i.test(l.n) || (/ /.test(l.n) && !/^Great /.test(l.n))
            ? l.n
            : /^Great /.test(l.n)
              ? l.n + ' Lake'
              : 'Lake ' + l.n,
        L = split(name),
        size = 8.6,
        tw = Math.max(...L.map(s => tools.measure(s, { font: 'water', size }))),
        th = L.length * pt(size) * 0.98;
      for (const [X, Y] of [
        [x, b[0][1] - th / 2 - 4],
        [b[1][0] + tw / 2 + 6, y],
        [b[0][0] - tw / 2 - 6, y],
        [x, b[1][1] + th / 2 + 4],
      ])
        if (!clash(X - tw / 2, Y - th / 2, X + tw / 2, Y + th / 2)) {
          out.push({ kind: 'water', lines: L, font: 'water', size, x: X, y: Y });
          block(X - tw / 2 - 4, Y - th / 2 - 3, X + tw / 2 + 4, Y + th / 2 + 3);
          q++;
          break;
        }
    }
  }
  // peaks and cities
  const dot = (kind, name, x, y, size) => {
    const w = tools.measure(name, { font: kind, size }),
      h = pt(size) * 0.8;
    if (clash(x - 4, y - 4, x + 4, y + 4)) return false;
    for (const [X, Y, al] of [
      [x + 9, y, 'l'],
      [x - 9 - w, y, 'r'],
      [x - w / 2, y - 13, 'c'],
      [x - w / 2, y + 14, 'c'],
    ])
      if (!clash(X - 2, Y - h / 2 - 1, X + w + 2, Y + h / 2 + 1)) {
        out.push({ kind, text: name, x: X, y: Y, px: x, py: y, size, font: kind });
        block(X - 5, Y - h / 2 - 3, X + w + 5, Y + h / 2 + 3);
        block(x - 6, y - 6, x + 6, y + 6);
        return true;
      }
    return false;
  };
  if (!globe) {
    let q = 0;
    const far = [];
    const spaced = (x, y, d) => far.every(([a, b]) => Math.hypot(a - x, b - y) > d);
    for (const [n, lo, la] of names.peaks) {
      if (q >= (sp.marine ? 0 : 3)) break;
      const p = view.forward(lo, la);
      if (
        !p ||
        p[0] < 30 ||
        p[0] > W - 30 ||
        p[1] < 30 ||
        p[1] > MH - 30 ||
        !rangeMask[((p[1] / C) | 0) * GX + ((p[0] / C) | 0)] ||
        !spaced(p[0], p[1], 170)
      )
        continue;
      if (dot('peak', n, p[0], p[1], 8.2)) {
        q++;
        far.push(p);
      }
    }
    q = 0;
    const F2 = [];
    for (const [n, lo, la, rk, cap] of names.places) {
      if (q >= 11) break;
      const p = view.forward(lo, la);
      if (
        !p ||
        p[0] < 26 ||
        p[0] > W - 26 ||
        p[1] < 26 ||
        p[1] > MH - 26 ||
        !F2.every(([a, b]) => Math.hypot(a - p[0], b - p[1]) > (cap ? 95 : 130))
      )
        continue;
      if (dot('city', n, p[0], p[1], 8.2)) {
        q++;
        F2.push(p);
      }
    }
  }
  return out;
}
