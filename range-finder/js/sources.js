// Where everything comes from. All of it is open, needs no key, and is read straight from the browser.
import { fillPolygon, polygonsOf, cellOf, cellLonLat, GW, GH, RAD } from './geo.js';
const INAT = 'https://api.inaturalist.org/v1/',
  GBIF = 'https://api.gbif.org/v1/',
  OPEN = 'https://inaturalist-open-data.s3.us-east-1.amazonaws.com/';
const J = async (u, tries = 3) => {
  for (let t = 0; ; t++)
    try {
      const r = await fetch(u);
      if (r.status === 404 || r.status === 204) return null;
      if (r.status === 429) {
        tries = Math.max(tries, 7);
        throw new Error('busy');
      }
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) {
      if (t >= tries - 1) throw e;
      await new Promise(s => setTimeout(s, (e.message === 'busy' ? 1800 : 700) * (t + 1)));
    }
};
const quiet = p => p.catch(() => null);
const title = s =>
  s
    .replace(/(^|[\s(])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase())
    .replace(/ (Of|And|The|De) /g, m => m.toLowerCase())
    .replace(/'/g, '’');
const strip = h => {
  const d = new DOMParser().parseFromString(h || '', 'text/html');
  return d.body.textContent.replace(/\s+/g, ' ').trim();
};

export async function suggest(q) {
  const r = await J(`${INAT}taxa/autocomplete?q=${encodeURIComponent(q)}&rank=species&is_active=true&per_page=8`, 1);
  return (r?.results || []).map(t => ({
    id: t.id,
    name: t.name,
    common: t.preferred_common_name ? title(t.preferred_common_name) : t.name,
    thumb: t.default_photo?.square_url,
  }));
}

const STATUS = {
  EX: 'Extinct',
  EW: 'Extinct in the wild',
  CR: 'Critically endangered',
  EN: 'Endangered',
  VU: 'Vulnerable',
  NT: 'Near threatened',
  LC: 'Least concern',
  DD: 'Data deficient',
};

export async function species(id) {
  const [tx, geo] = await Promise.all([J(`${INAT}taxa/${id}`), quiet(J(`${OPEN}geomodel/geojsons/latest/${id}.geojson`))]);
  const t = tx?.results?.[0];
  if (!t) throw new Error('unknown');
  const common = t.preferred_common_name ? title(t.preferred_common_name) : t.name;
  const m = await quiet(
      J(`${GBIF}species/match?name=${encodeURIComponent(t.name)}${t.iconic_taxon_name === 'Plantae' ? '&kingdom=Plantae' : ''}`),
    ),
    key = m?.usageKey;
  const [cat, prof, wiki, count, months] = await Promise.all([
    key ? quiet(J(`${GBIF}species/${key}/iucnRedListCategory`)) : null,
    key ? quiet(J(`${GBIF}species/${key}/speciesProfiles`)) : null,
    quiet(wikipedia(t)),
    key ? quiet(J(`${GBIF}occurrence/search?taxonKey=${key}&limit=0`)) : null,
    key ? quiet(J(`${GBIF}occurrence/search?taxonKey=${key}&limit=0&facet=month&facetLimit=12`)) : null,
  ]);
  // Plants get moved around a lot. Kew's checklist (by way of GBIF) says which states and countries they are really from.
  const kew =
    t.iconic_taxon_name === 'Plantae' && key
      ? (await quiet(J(`${GBIF}species/${key}/distributions?limit=600`)))?.results
          ?.filter(
            x =>
              /World Checklist of Vascular/i.test(x.source || '') &&
              x.locality &&
              !/INTRODUCED|NATURALI|INVASIVE/i.test(x.establishmentMeans || '') &&
              !/ABSENT|EXTINCT|DOUBT/i.test(x.status || ''),
          )
          .map(x => x.locality)
      : [];
  const L = t.listed_taxa || [],
    at = (lv, re) => L.filter(x => x.place?.admin_level === lv && re.test(x.establishment_means)).map(x => x.place.name);
  const inat = (t.conservation_statuses || []).find(s => !s.place && /IUCN/.test(s.authority || ''))?.status?.toUpperCase();
  const p = (prof?.results || []).filter(x => x.marine !== undefined || x.terrestrial !== undefined);
  return {
    id: t.id,
    name: t.name,
    common,
    key,
    group: t.iconic_taxon_name,
    geo,
    version: geo?.properties?.geomodel_version,
    status: STATUS[wiki?.red?.code] || STATUS[cat?.code] || STATUS[inat] || null,
    statusYear: wiki?.red?.year,
    statusFrom: wiki?.red ? 'Wikipedia' : 'GBIF',
    sightings: count?.count || t.observations_count || 0,
    months: months?.facets?.[0]?.counts?.reduce((a, c) => ((a[c.name - 1] = c.count), a), Array(12).fill(0)),
    blurb: wiki?.description,
    wikiPhoto: wiki?.photo,
    continents: at(-10, /native|endemic/),
    countries: at(0, /native|endemic/),
    endemic: at(0, /endemic/),
    introduced: at(0, /introduced/),
    kew: kew || [],
    open: (t.taxon_photos || []).map(x => x.photo).filter(x => LIC[x.license_code]),
    nc: (t.taxon_photos || []).map(x => x.photo).filter(x => NC[x.license_code]),
    marine: p.some(x => x.marine === true),
    dry: p.some(x => x.terrestrial === true),
    wet: p.some(x => x.freshwater === true),
  };
}

// GBIF's copy of the Red List runs years behind. Wikipedia's fact box is kept current and cites the assessment, so read that first.
const redlist = w => {
  const s = (w || '').match(/\|\s*status\s*=\s*([A-Za-z]{2})\b/)?.[1]?.toUpperCase(),
    sys = /status_system\s*=\s*IUCN\s*3\.1/i.test(w || ''),
    c = (w || '').match(/\{\{\s*cite iucn[\s\S]*?\}\}/i)?.[0] || (w || '').split(/\|\s*status_ref\s*=/)[1]?.slice(0, 700) || '',
    y = c.match(/\|\s*(?:year|date)\s*=\s*[^|}]*?((?:19|20)\d\d)/)?.[1];
  return s && sys && STATUS[s] ? { code: s, year: y } : null;
};
async function wikipedia(t) {
  const u = q =>
    J(
      `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages%7Cdescription%7Crevisions&piprop=name&rvprop=content&rvslots=main&rvsection=0&titles=${encodeURIComponent(q)}`,
    );
  const pg = Object.values((await u(t.name)).query.pages)[0];
  if (!pg || pg.missing !== undefined) return null;
  const f = pg.pageimage;
  let photo = null;
  if (f && /\.jpe?g$|\.png$/i.test(f) && !/map|range|distribution|locat/i.test(f)) {
    const i = Object.values(
      (
        await J(
          `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=1600&titles=File:${encodeURIComponent(f)}`,
        )
      ).query.pages,
    )[0]?.imageinfo?.[0];
    if (i) {
      const e = i.extmetadata,
        lic = e.LicenseShortName?.value || '';
      photo = {
        url: i.thumburl || i.url,
        w: i.width,
        h: i.height,
        by: strip(e.Artist?.value).slice(0, 60) || 'unknown',
        license: lic,
        link: e.LicenseUrl?.value || '',
        page: i.descriptionurl,
        from: 'Wikimedia Commons',
      };
    }
  }
  return {
    description: pg.description,
    photo,
    red: redlist(pg.revisions?.[0]?.slots?.main?.['*']),
    page: `https://en.wikipedia.org/wiki/${encodeURIComponent(pg.title.replace(/ /g, '_'))}`,
  };
}

const LIC = {
  cc0: ['CC0', 'creativecommons.org/publicdomain/zero/1.0'],
  'cc-by': ['CC BY 4.0', 'creativecommons.org/licenses/by/4.0'],
  'cc-by-sa': ['CC BY-SA 4.0', 'creativecommons.org/licenses/by-sa/4.0'],
};
const NC = {
  'cc-by-nc': ['CC BY-NC 4.0', 'creativecommons.org/licenses/by-nc/4.0'],
  'cc-by-nc-sa': ['CC BY-NC-SA 4.0', 'creativecommons.org/licenses/by-nc-sa/4.0'],
};
const shot = (p, by, page, pick) => {
  const d = p.original_dimensions || {};
  return {
    url: p.url.replace('square', 'large'),
    thumb: p.url,
    w: d.width || 1000,
    h: d.height || 750,
    by: (by || 'unknown').trim(),
    license: (LIC[p.license_code] || NC[p.license_code])[0],
    link: 'https://' + (LIC[p.license_code] || NC[p.license_code])[1],
    page,
    from: 'iNaturalist',
    pick,
  };
};
export async function photos(sp) {
  const o = await quiet(
    J(
      `${INAT}observations?taxon_id=${sp.id}&photo_license=cc0,cc-by,cc-by-sa&quality_grade=research&captive=false&order_by=votes&per_page=16`,
    ),
  );
  const L = [];
  for (const p of sp.open.slice(0, 4))
    L.push(
      shot(
        p,
        p.attribution_name || (p.attribution || '').replace(/^\(c\) /, '').split(',')[0],
        `https://www.inaturalist.org/photos/${p.id}`,
        1,
      ),
    );
  if (sp.wikiPhoto && !/unknown|fair/i.test(sp.wikiPhoto.license)) L.push(sp.wikiPhoto);
  for (const r of o?.results || []) {
    const p = r.photos[0];
    if (!p || !LIC[p.license_code]) continue;
    if (!L.some(q => q.thumb === p.url)) L.push(shot(p, r.user.name || r.user.login, r.uri));
  }
  const by = p => p.attribution_name || (p.attribution || '').replace(/^\(c\) /, '').split(',')[0],
    some = L.length;
  for (const p of sp.nc.slice(0, some ? 3 : 6)) L.push(shot(p, by(p), `https://www.inaturalist.org/photos/${p.id}`));
  if (!L.length) {
    const n = await quiet(
      J(`${INAT}observations?taxon_id=${sp.id}&photo_license=cc-by-nc,cc-by-nc-sa&captive=false&order_by=votes&per_page=8`),
    );
    for (const r of n?.results || []) {
      const p = r.photos[0];
      if (p && NC[p.license_code]) L.push(shot(p, r.user.name || r.user.login, r.uri));
    }
  }
  const fit = p => {
    const a = p.w / p.h;
    return (
      (Math.min(p.w, 1300) / 1300) * (a > 1.05 && a < 2 ? 1 : a >= 0.95 ? 0.8 : 0.45) +
      (p.from === 'Wikimedia Commons' && p.w >= 1000 ? 0.35 : p.pick ? 0.25 : 0)
    );
  };
  let b = 0;
  L.forEach((p, i) => {
    if ((!some || i < some) && fit(p) > fit(L[b] || p) + 1e-6) b = i;
  });
  if (b) L.unshift(L.splice(b, 1)[0]);
  return [...L.slice(0, Math.min(some || 9, 8)), ...(some ? L.slice(some) : [])].slice(0, 11);
}

// GBIF's worldwide sighting counts, in bins about a third of a degree wide.
function pbf(b) {
  let i = 0;
  const v = () => {
    let r = 0,
      s = 1,
      c;
    do {
      c = b[i++];
      r += (c & 127) * s;
      s *= 128;
    } while (c > 127);
    return r;
  };
  const out = [];
  while (i < b.length) {
    const t = v(),
      f = Math.floor(t / 8),
      w = t & 7;
    if (w === 0) out.push([f, v()]);
    else if (w === 2) {
      const n = v();
      out.push([f, b.subarray(i, i + n)]);
      i += n;
    } else i += w === 5 ? 4 : 8;
  }
  return out;
}
const nums = b => {
  const o = [];
  let i = 0;
  while (i < b.length) {
    let r = 0,
      s = 1,
      c;
    do {
      c = b[i++];
      r += (c & 127) * s;
      s *= 128;
    } while (c > 127);
    o.push(r);
  }
  return o;
};
export async function sightings(key) {
  if (!key) return [];
  const get = async x => {
    const r = await fetch(
      `https://api.gbif.org/v2/map/occurrence/density/0/${x}/0.mvt?taxonKey=${key}&srs=EPSG:4326&bin=square&squareSize=8&year=1980,2030&basisOfRecord=HUMAN_OBSERVATION&basisOfRecord=OBSERVATION&basisOfRecord=MACHINE_OBSERVATION&basisOfRecord=OCCURRENCE&basisOfRecord=PRESERVED_SPECIMEN`,
    );
    if (!r.ok || r.status === 204) return [];
    const out = [];
    for (const [f, l] of pbf(new Uint8Array(await r.arrayBuffer())))
      if (f === 3) {
        const L = pbf(l),
          vals = L.filter(a => a[0] === 4).map(a => pbf(a[1])[0]?.[1] || 0);
        for (const [g, F] of L)
          if (g === 2) {
            const q = Object.fromEntries(pbf(F)),
              geo = nums(q[4]),
              tag = nums(q[2]),
              z = n => (n >> 1) ^ -(n & 1);
            out.push([(x - 1) * 180 + ((z(geo[1]) + 4) * 180) / 4096, 90 - ((z(geo[2]) + 4) * 180) / 4096, vals[tag[1]]]);
          }
      }
    return out;
  };
  return (await Promise.all([quiet(get(0)), quiet(get(1))])).flatMap(x => x || []);
}
// Single records, for rare species and small places: living animals seen since 2000. Each: [lon, lat, 1, metres of blur, country].
export async function points(key) {
  const get = async q => {
    const out = [];
    for (let o = 0; o < 1500; o += 300) {
      const r = await quiet(
        J(
          `${GBIF}occurrence/search?taxonKey=${key}&hasCoordinate=true&hasGeospatialIssue=false&occurrenceStatus=PRESENT&limit=300&offset=${o}${q}`,
        ),
      );
      if (!r) break;
      for (const x of r.results)
        if (
          !/ZOO|CAPTIV|MANAGED|CULTIVATED|INTRODUCED/i.test((x.establishmentMeans || '') + (x.degreeOfEstablishment || '')) &&
          !/zoo\b|captive/i.test((x.locality || '') + (x.occurrenceRemarks || ''))
        )
          out.push([
            x.decimalLongitude,
            x.decimalLatitude,
            1,
            x.coordinateUncertaintyInMeters ||
              (/obscured|withheld|generali/i.test((x.informationWithheld || '') + (x.dataGeneralizations || '')) ? 28000 : 0),
            x.countryCode,
          ]);
      if (r.endOfRecords) break;
    }
    return out;
  };
  let d = await get('&year=2000,2030&basisOfRecord=HUMAN_OBSERVATION&basisOfRecord=MACHINE_OBSERVATION&basisOfRecord=OBSERVATION'),
    since = 2000;
  if (d.length < 4) {
    d = await get('');
    since = 0;
  }
  return { dots: d, blurred: d.filter(p => p[3] > 5000).length > d.length * 0.3, since };
}

// The open model guesses from climate, so it can put a Komodo dragon in the Caribbean.
// Keep only the patches on a native continent (or country) where someone has really seen one.
export function sift(sp, seen, world) {
  // Rings that circle a pole sometimes arrive inside out, as "the whole world except Antarctica". Leave those out.
  const insideOut = ([g]) => {
    let a = 180,
      b = -180,
      c = 90,
      d = -90;
    for (const [x, y] of g) {
      a = Math.min(a, x);
      b = Math.max(b, x);
      c = Math.min(c, y);
      d = Math.max(d, y);
    }
    return b - a > 359 && ((d > 89.9 && c > -89.9 && c < -60) || (c < -89.9 && d < 89.9 && d > 60));
  };
  const polys = polygonsOf(sp.geo?.geometry || sp.geo).filter(p => !insideOut(p)),
    grid = new Uint32Array(GW * GH);
  let total = 0;
  for (const [x, y, n] of seen) {
    grid[cellOf(x, y)] += n;
    total += n;
  }
  const kewStates = new Set(),
    kewLands = new Set();
  for (const n of sp.kew) {
    const s = world.states50.findIndex(a => norm(a.n) === norm(n));
    if (s >= 0) {
      kewStates.add(s + 1);
      continue;
    }
    const c =
      world.countries.find(c => same(c, n)) ||
      world.countries.find(c => c.short.length > 3 && norm(n).startsWith(norm(c.short))) ||
      (/Russia|Siberia|Yakutsk|Kamchatka|Sakhalin|Amur|Khabarovsk|Primorye/.test(n) && world.countries.find(c => c.iso === 'RU'));
    if (c) kewLands.add(c.iso);
  }
  const byKew = kewStates.size + kewLands.size > 0 && kewStates.size + kewLands.size >= sp.kew.length * 0.6;
  const only = byKew ? null : sp.endemic.length === 1 ? sp.endemic[0] : null,
    onlyIso = only && world.countries.find(c => same(c, only))?.iso;
  const conts = new Set(sp.continents.map(c => (c === 'Oceania' ? ['Oceania', 'Australia'] : [c])).flat());
  const listed = new Set(world.countries.filter(c => sp.countries.some(n => same(c, n))).map(c => c.iso));
  const intro = new Set(
    world.countries.filter(c => sp.introduced.some(n => same(c, n)) && !sp.countries.some(n => same(c, n))).map(c => c.iso),
  );
  const P = polys.map(rings => {
    const cells = [];
    fillPolygon(rings, c => cells.push(c));
    const ring = rings[0];
    if (!cells.length) cells.push(cellOf(ring[0][0], ring[0][1]));
    const near = new Set();
    for (const c of cells) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) near.add(c + dy * GW + dx);
    let n = 0;
    for (const c of near) n += grid[c] || 0;
    let area = 0,
      okA = 0,
      inA = 0,
      landA = 0,
      badA = 0;
    for (const c of cells) {
      const w = Math.cos(cellLonLat(c)[1] * RAD),
        k = world.grid[c] - 1;
      area += w;
      if (k >= 0) {
        const C = world.countries[k];
        landA += w;
        if (byKew) {
          if (kewLands.has(C.iso) || kewStates.has(world.sgrid[c])) {
            okA += w;
          }
          continue;
        }
        if (conts.has(C.cont) || listed.has(C.iso) || !conts.size) okA += w;
        if (C.iso === onlyIso) inA += w;
        if (intro.has(C.iso)) badA += w;
      }
    }
    return { rings, cells, n, area, landA, okA, inA, badA };
  });
  const A = P.reduce((s, p) => s + p.area, 0) || 1,
    sea = sp.marine;
  for (const p of P) {
    const placed = byKew
      ? p.okA > 0
      : p.landA < p.area * 0.02
        ? sea || !conts.size
        : onlyIso
          ? p.inA > 0
          : (sea ? true : p.okA > p.landA * 0.3) && p.badA < p.landA * 0.7;
    const enough = total < 8 ? true : p.n >= Math.max(1, ((total * 2e-4 * p.area) / A) * 5);
    p.keep = placed && enough;
  }
  if (P.length && !P.some(p => p.keep)) for (const p of P) p.keep = p.n > 0;
  const native = (c, deep) => {
    const k = world.grid[c] - 1;
    if (k < 0) {
      if (sea || deep) return sea;
      for (const o of [1, -1, GW, -GW, GW + 1, GW - 1, 1 - GW, -1 - GW]) if (world.grid[c + o] && native(c + o, true)) return true;
      return false;
    }
    const C = world.countries[k];
    if (byKew) return kewLands.has(C.iso) || kewStates.has(world.sgrid[c]);
    return onlyIso ? C.iso === onlyIso : (!conts.size || conts.has(C.cont) || listed.has(C.iso)) && !intro.has(C.iso);
  };
  // How far apart are real sightings? The map never strays much farther than that from one of them.
  const S = seen.filter(([x, y]) => native(cellOf(x, y))),
    gap = (a, b) => {
      let dx = Math.abs(a[0] - b[0]);
      if (dx > 180) dx = 360 - dx;
      return 111.2 * Math.hypot(dx * Math.cos(((a[1] + b[1]) / 2) * RAD), a[1] - b[1]);
    };
  const step = Math.max(1, Math.floor(S.length / 400)),
    third = [];
  for (let i = 0; i < S.length; i += step) {
    const d = [];
    for (const b of S) if (b !== S[i] && Math.abs(b[1] - S[i][1]) < 6) d.push(gap(S[i], b));
    d.sort((a, b) => a - b);
    if (d.length) third.push(d[Math.min(2, d.length - 1)]);
  }
  third.sort((a, b) => a - b);
  const leash = Math.round(Math.max(sea ? 320 : 60, Math.min(420, 1.5 * (third[Math.floor(third.length * 0.8)] || 280))));
  // Does the model agree with real life? hit: sightings it covers. reach: how much of it is within about 250 km of one.
  const zone = new Uint8Array(GW * GH),
    near = new Uint8Array(GW * GH),
    close = new Uint8Array(GW * GH);
  for (const p of P) if (p.keep) for (const c of p.cells) if (native(c)) zone[c] = 1;
  const ring = (c, km, out) => {
    const y = Math.floor(c / GW),
      x = c % GW,
      r = km / 27.8,
      k = Math.min(8, 1 / Math.max(0.12, Math.cos(cellLonLat(c)[1] * RAD))),
      R = Math.floor(r);
    for (let dy = -R; dy <= R; dy++)
      if (y + dy >= 0 && y + dy < GH) {
        const wd = Math.sqrt(r * r - dy * dy) * k;
        for (let dx = -Math.floor(wd); dx <= wd; dx++) out[(y + dy) * GW + ((((x + dx) % GW) + GW) % GW)] = 1;
      }
  };
  let bins = 0,
    hit = 0,
    cells = 0,
    reach = 0;
  const missed = [];
  // One lone record can be a mistake or a wanderer, so with plenty to go on it takes company to stretch the map.
  const core = S.length < 60 ? S : S.filter(a => a[2] >= 6 || S.filter(b => Math.abs(a[1] - b[1]) < 2 && gap(a, b) < 110).length > 2);
  for (const s of core) ring(cellOf(s[0], s[1]), leash, close);
  for (const s of S) {
    const c = cellOf(s[0], s[1]);
    ring(c, 250, near);
    bins++;
    let ok = false;
    out: for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (zone[c + dy * GW + dx]) {
          ok = true;
          break out;
        }
    if (ok) hit++;
    else missed.push(s);
  }
  for (let c = 0; c < zone.length; c++)
    if (zone[c]) {
      const w = Math.cos(cellLonLat(c)[1] * RAD);
      cells += w;
      if (near[c]) reach += w;
    }
  // Real sightings the model missed go on the map too, once a second one nearby backs them up.
  const extra = missed.filter(
    a => a[2] >= 6 || (missed.some(b => b !== a && gap(a, b) < 120) && S.filter(b => gap(a, b) < 160).length > 2),
  );
  const away = seen.length ? 1 - S.length / seen.length : 0;
  return {
    patches: P,
    onlyIso,
    total,
    sea,
    hit: bins ? hit / bins : 1,
    reach: cells ? reach / cells : 0,
    native,
    core,
    native_seen: S,
    close,
    leash,
    extra,
    away,
    clip: byKew
      ? [...world.countries.filter(c => kewLands.has(c.iso)), ...world.states50.filter((_, i) => kewStates.has(i + 1))].map(c => c.geometry)
      : null,
    home: byKew ? sp.kew : null,
  };
}
const norm = s =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^the /, '')
    .replace(/[^a-z]/g, '');
const same = (c, n) =>
  norm(c.name) === norm(n) ||
  norm(c.short) === norm(n) ||
  (norm(n) === 'unitedstates' && c.iso === 'US') ||
  (norm(n) === 'china' && c.iso === 'CN');
