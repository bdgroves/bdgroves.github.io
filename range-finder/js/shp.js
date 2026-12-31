// Opens an IUCN Red List range download (a .zip with .shp and .dbf inside) right in the browser. Nothing is uploaded.
const u16 = (d, o) => d.getUint16(o, true),
  u32 = (d, o) => d.getUint32(o, true);
async function unzip(buf) {
  const d = new DataView(buf);
  let e = buf.byteLength - 22;
  while (e >= 0 && u32(d, e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('That does not look like a zip file.');
  const out = {};
  let o = u32(d, e + 16);
  for (let n = u16(d, e + 10); n--;) {
    const m = u16(d, o + 10),
      cs = u32(d, o + 20),
      nl = u16(d, o + 28),
      name = new TextDecoder().decode(new Uint8Array(buf, o + 46, nl)),
      h = u32(d, o + 42),
      s = h + 30 + u16(d, h + 26) + u16(d, h + 28);
    if (/\.(shp|dbf|geojson|json)$/i.test(name) && !/__MACOSX/.test(name)) {
      const raw = new Uint8Array(buf, s, cs);
      out[name.toLowerCase()] =
        m === 0
          ? raw.slice().buffer
          : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    }
    o += 46 + nl + u16(d, o + 30) + u16(d, o + 32);
  }
  return out;
}
function dbf(buf) {
  const d = new DataView(buf),
    n = u32(d, 4),
    hl = u16(d, 8),
    rl = u16(d, 10),
    T = new TextDecoder(),
    F = [];
  for (let o = 32, p = 1; d.getUint8(o) !== 13; o += 32) {
    const l = d.getUint8(o + 16);
    F.push([
      T.decode(new Uint8Array(buf, o, 11))
        .replace(/\0.*$/, '')
        .toLowerCase(),
      p,
      l,
    ]);
    p += l;
  }
  return Array.from({ length: n }, (_, i) =>
    Object.fromEntries(F.map(([k, p, l]) => [k, T.decode(new Uint8Array(buf, hl + i * rl + p, l)).trim()])),
  );
}
function shp(buf) {
  const d = new DataView(buf),
    out = [];
  for (let o = 100; o < buf.byteLength;) {
    const len = d.getUint32(o + 4) * 2;
    o += 8;
    const t = u32(d, o);
    if (t % 10 !== 5) {
      out.push(null);
      o += len;
      continue;
    }
    const np = u32(d, o + 36),
      nv = u32(d, o + 40),
      P = Array.from({ length: np }, (_, i) => u32(d, o + 44 + i * 4)),
      q = o + 44 + np * 4,
      rings = P.map((a, i) => {
        const b = P[i + 1] ?? nv,
          r = [];
        for (let j = a; j < b; j++) r.push([d.getFloat64(q + j * 16, true), d.getFloat64(q + j * 16 + 8, true)]);
        return r;
      });
    const polys = [];
    for (const r of rings) {
      let s = 0;
      for (let i = 1; i < r.length; i++) s += (r[i][0] - r[i - 1][0]) * (r[i][1] + r[i - 1][1]);
      if (s >= 0 || !polys.length) polys.push([r]);
      else {
        const [x, y] = r[0];
        let home = polys[polys.length - 1];
        for (const p of polys) {
          let c = false;
          const g = p[0];
          for (let i = 0, j = g.length - 1; i < g.length; j = i++)
            if (g[i][1] > y !== g[j][1] > y && x < ((g[j][0] - g[i][0]) * (y - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) c = !c;
          if (c) {
            home = p;
            break;
          }
        }
        home.push(r);
      }
    }
    out.push(polys);
    o += len;
  }
  return out;
}
export async function openRange(file) {
  const buf = await file.arrayBuffer();
  let G = [],
    A = [];
  const geo = t => {
    const j = JSON.parse(new TextDecoder().decode(t));
    for (const f of j.features || [j]) {
      const g = f.geometry || f;
      G.push(g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
      A.push(Object.fromEntries(Object.entries(f.properties || {}).map(([k, v]) => [k.toLowerCase(), String(v ?? '')])));
    }
  };
  if (/json$/i.test(file.name)) geo(buf);
  else {
    const z = await unzip(buf),
      s = Object.keys(z).filter(k => k.endsWith('.shp'));
    if (!s.length) {
      const j = Object.keys(z).find(k => /json$/.test(k));
      if (!j) throw new Error('No range shapes found in that file.');
      geo(z[j]);
    }
    for (const f of s) {
      G.push(...shp(z[f]));
      const t = z[f.replace(/shp$/, 'dbf')];
      if (t) A.push(...dbf(t));
    }
  }
  const names = [...new Set(A.map(a => a.sci_name || a.binomial).filter(Boolean))];
  // Presence 1 and 2 are extant and probably extant; origin 1 and 2 are native and brought back. Everything else is left off the map.
  const use = i => {
    const a = A[i] || {},
      p = +(a.presence || 1),
      o = +(a.origin || 1);
    return G[i] && p <= 2 && o <= 2;
  };
  return {
    names,
    citation: A.map(a => a.citation).find(Boolean),
    year: A.map(a => a.yrcompiled || a.year_).find(Boolean),
    polygons: i => G.flatMap((g, k) => (use(k) && (!i || (A[k]?.sci_name || A[k]?.binomial || i) === i) ? g : [])),
  };
}
