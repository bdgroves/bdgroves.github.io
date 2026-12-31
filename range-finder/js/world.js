// Borders, lakes, rivers and names, packed from Natural Earth (public domain).
import { fillPolygon, polygonsOf, GW, GH } from './geo.js';
import { feature } from '../vendor/geo.js';
const base = new URL('../data/', import.meta.url),
  cache = {};
const get = f =>
  (cache[f] ||= fetch(new URL(f, base)).then(r => {
    if (!r.ok) throw new Error(f);
    return r.json();
  }));
const unpack = t => {
  const o = {};
  for (const k in t.objects) {
    const f = feature(t, t.objects[k]).features;
    o[k] = f.filter(x => x.geometry).map(x => ({ ...x.properties, geometry: fix(x.geometry) }));
  }
  return o;
};
const fix = g => (/Polygon/.test(g.type) ? { type: 'MultiPolygon', coordinates: polygonsOf(g) } : g);
let lo, hi, nm;
export async function world() {
  if (lo) return lo;
  const w = unpack(await get('world-50.json'));
  w.grid = new Uint8Array(GW * GH);
  w.countries.forEach((c, i) => {
    for (const p of c.geometry.coordinates)
      fillPolygon(p, k => {
        w.grid[k] = i + 1;
      });
  });
  const st = unpack(await get('states.json')).areas;
  w.states50 = st;
  w.sgrid = new Uint8Array(GW * GH);
  st.forEach((c, i) => {
    for (const p of c.geometry.coordinates)
      fillPolygon(p, k => {
        w.sgrid[k] = i + 1;
      });
  });
  return (lo = w);
}
export const detail = async () => (hi ||= unpack(await get('world-10.json')));
export const names = async () => (nm ||= { ...unpack(await get('names.json')), ...(await get('points.json')) });
