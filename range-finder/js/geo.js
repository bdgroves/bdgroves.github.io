// Small map-math helpers shared by the page and the terrain worker.
// Page units: 1 unit = 1/100 inch. A page is 1200 wide; k is pixels per unit.
export const R = 6371.0088,
  RAD = Math.PI / 180;

// mode 'laea': equal-area view centred on the range. mode 'globe': the Earth as a ball, for ranges that wrap it.
export function makeView({ mode, lon0, lat0, kmu, tx, ty }) {
  const p0 = lat0 * RAD,
    s0 = Math.sin(p0),
    c0 = Math.cos(p0),
    S = R / kmu,
    laea = mode !== 'globe';
  return {
    mode,
    lon0,
    lat0,
    kmu,
    tx,
    ty,
    S,
    forward(lon, lat) {
      const l = (lon - lon0) * RAD,
        p = lat * RAD,
        sp = Math.sin(p),
        cp = Math.cos(p),
        cl = Math.cos(l),
        cc = s0 * sp + c0 * cp * cl;
      if (laea ? cc < -0.6 : cc < 0) return null;
      const q = laea ? Math.sqrt(2 / (1 + cc)) : 1;
      return [tx + S * q * cp * Math.sin(l), ty - S * q * (c0 * sp - s0 * cp * cl), cc];
    },
    inverse(x, y) {
      const X = (x - tx) / S,
        Y = (ty - y) / S,
        r = Math.hypot(X, Y);
      if (r > (laea ? 1.9 : 1)) return null;
      if (r < 1e-9) return [lon0, lat0];
      const c = laea ? 2 * Math.asin(r / 2) : Math.asin(r),
        sc = Math.sin(c),
        cc = Math.cos(c);
      const lat = Math.asin(cc * s0 + (Y * sc * c0) / r) / RAD;
      let lon = lon0 + Math.atan2(X * sc, r * c0 * cc - Y * s0 * sc) / RAD;
      if (lon > 180) lon -= 360;
      else if (lon < -180) lon += 360;
      return [lon, lat];
    },
  };
}

// Fill a lon/lat polygon onto a regular grid (0.25 degree cells by default). Calls hit(cell).
export const GW = 1440,
  GH = 720;
export const cellOf = (lon, lat) =>
  Math.min(GH - 1, Math.max(0, Math.floor(((90 - lat) * GH) / 180))) * GW + (((Math.floor(((lon + 180) * GW) / 360) % GW) + GW) % GW);
export const cellLonLat = c => [(((c % GW) + 0.5) * 360) / GW - 180, 90 - ((Math.floor(c / GW) + 0.5) * 180) / GH];
export function fillPolygon(rings, hit) {
  let lo = 90,
    hi = -90,
    n = 0;
  for (const [, y] of rings[0]) {
    if (y < lo) lo = y;
    if (y > hi) hi = y;
  }
  const r0 = Math.max(0, Math.floor(((90 - hi) * GH) / 180)),
    r1 = Math.min(GH - 1, Math.floor(((90 - lo) * GH) / 180));
  for (let r = r0; r <= r1; r++) {
    const y = 90 - ((r + 0.5) * 180) / GH,
      xs = [];
    for (const g of rings)
      for (let i = 1; i < g.length; i++) {
        const [x1, y1] = g[i - 1],
          [x2, y2] = g[i];
        if (y1 > y !== y2 > y) xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = Math.ceil(((xs[i] + 180) * GW) / 360 - 0.5),
        b = Math.floor(((xs[i + 1] + 180) * GW) / 360 - 0.5);
      for (let c = Math.max(0, a); c <= Math.min(GW - 1, b); c++) {
        hit(r * GW + c);
        n++;
      }
    }
  }
  return n;
}

// d3 reads a ring's direction to know its inside; make every outer ring clockwise and every hole the other way.
const area2 = g => {
  let s = 0;
  for (let i = 1; i < g.length; i++) s += (g[i][0] - g[i - 1][0]) * (g[i][1] + g[i - 1][1]);
  return s;
};
export const rewind = rings => rings.map((g, i) => (area2(g) > 0 === (i === 0) ? g : g.slice().reverse()));
export const polygonsOf = g =>
  !g
    ? []
    : g.type === 'Polygon'
      ? [rewind(g.coordinates)]
      : g.type === 'MultiPolygon'
        ? g.coordinates.map(rewind)
        : g.type === 'GeometryCollection'
          ? g.geometries.flatMap(polygonsOf)
          : [];

export const lerpStops = (stops, cols) => {
  const c = cols.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  return (z, i) => {
    if (z <= stops[0]) return c[0][i];
    for (let k = 1; k < stops.length; k++)
      if (z <= stops[k]) {
        const t = (z - stops[k - 1]) / (stops[k] - stops[k - 1]);
        return c[k - 1][i] + (c[k][i] - c[k - 1][i]) * t;
      }
    return c[c.length - 1][i];
  };
};
