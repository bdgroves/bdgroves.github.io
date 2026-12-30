/**
 * tuolumne-now: what's going on in Tuolumne County, for brooksgroves.com/tuolumne/.
 *
 * A web page can't ask Caltrans or myMotherLode.com directly, so this small
 * Cloudflare Worker does it when someone opens the page, and answers with
 *
 *   { roads: {at, list: [{road, asof, items: [{kind, text}]}]},
 *     headlines: {at, list: [{title, link, iso}]} }
 *
 * Each source is kept for 10 minutes, so Caltrans sees at most a few requests
 * an hour however busy the page is. If one source fails, that part is left out
 * and the page uses the copy GitHub saves.
 *
 * The rules (which paragraphs, which headlines) are the same as in
 * scripts/fetch_tuolumne.py in bdgroves/bdgroves.github.io. Change both, then
 * run the "Test the Tuolumne helper" workflow there, which compares them.
 * No keys, no storage, no visitor data.
 */
const UA = 'Mozilla/5.0 (compatible; brooksgroves.com Tuolumne page; contact@brooksgroves.com)';
const KEEP = 600;      // seconds
const ROADS = ['108', '120', '49'];
const FEED = 'https://www.mymotherlode.com/category/news/local/feed';

const PLACES = new RegExp("tuolumne|sonora|groveland|big oak flat|jamestown|columbia|twain harte|pinecrest|strawberry|mi-?wuk|soulsbyville|chinese camp|" +
  "moccasin|don pedro|new melones|hetch hetchy|yosemite|tioga|dodge ridge|stanislaus national forest|mother lode|ml fair|" +
  "(?:highway|hwy|sr)\\s?-?\\s?(?:49|108|120)", 'i');
const SKIP = new RegExp("\\b(arrest\\w*|suspects?|murder\\w*|homicide|stab\\w*|shoot\\w*|shot|gun\\w*|sex\\w*|abus\\w*|assault\\w*|molest\\w*|rape\\w*|victims?|" +
  "dies|died|dead|deaths?|deadly|kill\\w*|fatal\\w*|drown\\w*|overdos\\w*|suicid\\w*|jail\\w*|prison\\w*|sentenc\\w*|burglar\\w*|thefts?|thie\\w+|" +
  "stolen|steal\\w*|robb\\w*|dui|drugs?|meth|fentanyl|crash\\w*|injur\\w*|missing|bod(?:y|ies)|remains|coroner|embezzl\\w*|charged|charges|" +
  "pursuit|chase|custody|wanted|weapons?|threat\\w*|trafficking|court|lawsuit|trial|k-?9|sheriff|police|identified|struck|collisions?|hit[ -]and[ -]run)\\b", 'i');
const OPINION = /^[A-Z][\w.’'-]+(?: [A-Z][\w.’'-]+)?: /;      // "Schumer: ...", "Trump: ..."

const NAMED = {amp:'&', lt:'<', gt:'>', quot:'"', apos:"'", nbsp:' ', rsquo:'’', lsquo:'‘', rdquo:'”', ldquo:'“', ndash:'–', mdash:'—', hellip:'…'};
const unescape = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : NAMED[e.toLowerCase()] ?? m);

async function get(url) {
  const r = await fetch(url, {headers: {'User-Agent': UA}, signal: AbortSignal.timeout(9000),
    cf: {cacheEverything: true, cacheTtlByStatus: {'200-299': KEEP, '300-599': 0}}});
  if (!r.ok) throw new Error(`${url} said ${r.status}`);
  return {body: await r.text(), at: Date.now() - 1000 * (Number(r.headers.get('age')) || 0)};
}

const iso = t => new Date(t).toISOString().replace(/\.\d+Z$/, 'Z');

export function text(s) {
  s = s.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/?(p|br|div|h\d|li|tr|td)\b[^>]*>/gi, '\n');
  s = unescape(s.replace(/<[^>]+>/g, ' ')).replace(/\u00a0/g, ' ');
  return s.replace(/[ \t\r]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim();
}

/** Caltrans's wording, a little easier to read. Places and distances are never touched. */
function plain(p) {
  p = p.replace(/\s*\([^()]*\bCo\b\.?\)/g, '').replace(/\s*\/([^/]{3,40})\//g, ' ($1)')
    .replace(/\s*-\s*Motorists are advised to use an alternate route\.?/gi, '').replace(/\s*-\s*For the winter/gi, ', for the winter')
    .replace(/\bthe Jct of (?=US|SR|I-)/g, '').trim().replace(/^Is closed/, 'Closed');
  return p.replace(/[ .]+$/, '') + '.';
}

export function road(n, page) {
  const t = text(page), asof = t.match(/reported as of (.+?)\.?\n/), body = t.match(new RegExp(`\\n\\s*SR ${n}\\s*\\n([\\s\\S]*)`));
  if (!asof || !body || !body[1].includes('[IN THE')) throw new Error(`SR ${n}: the Caltrans page looks different`);
  const items = [];
  for (let p of body[1].split(/\n\s*\n|\n(?=\s*\[)/)) {
    p = p.replace(/^\s*\[[^\]]*\]\s*/, '').replace(/\s+/g, ' ').trim();
    if (!/tuolumne|tioga|crane flat/i.test(p) || /^(For Yose|Please research)/i.test(p)) continue;
    items.push({kind: /^is closed/i.test(p) ? 'closed' : /\bchains?\b|snow tires/i.test(p) ? 'chains' : 'note', text: plain(p)});
  }
  return {road: n, asof: asof[1].trim().replace(/^[ .]+|[ .]+$/g, ''), items};
}

export function news(xml, now) {
  const out = [];
  for (const [, item] of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)) {
    const all = k => [...item.matchAll(new RegExp(`<${k}\\b[^>]*>([\\s\\S]*?)</${k}>`, 'g'))].map(m => {
      const c = m[1].trim().match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/); return c ? c[1].trim() : unescape(m[1]).trim(); });
    const g = k => all(k)[0] || '';
    const title = unescape(g('title').replace(/\s+/g, ' ')), cats = all('category').join(' '), when = Date.parse(g('pubDate')), link = g('link'), age = now - when;
    if (!(age <= 8 * 864e5) || (cats.includes('eather') && age > 36 * 36e5) || SKIP.test(title) || (OPINION.test(title) && cats.includes('olitics'))) continue;
    if (!PLACES.test(title + ' ' + unescape(g('description')).replace(/<[^>]+>/g, ' ')) || !link.startsWith('https://')) continue;
    out.push({title, link, iso: iso(when)});
  }
  if (!out.length) throw new Error('no headlines');
  return out.slice(0, 6);
}

async function roads() {
  const pages = await Promise.all(ROADS.map(n => get(`https://roads.dot.ca.gov/roadscell.php?roadnumber=${n}`)));
  return {at: iso(Math.min(...pages.map(p => p.at))), list: pages.map((p, i) => road(ROADS[i], p.body))};
}

async function headlines() {
  const p = await get(FEED);
  return {at: iso(p.at), list: news(p.body, Date.now())};
}

export default {
  async fetch(request) {
    const head = {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8'};
    if (request.method !== 'GET' || new URL(request.url).pathname !== '/') return new Response('{}', {status: 404, headers: head});
    const [r, h] = await Promise.allSettled([roads(), headlines()]), out = {};
    if (r.status === 'fulfilled') out.roads = r.value; else console.error('roads:', r.reason?.message);
    if (h.status === 'fulfilled') out.headlines = h.value; else console.error('headlines:', h.reason?.message);
    const ok = out.roads || out.headlines;
    return new Response(JSON.stringify(out), {status: ok ? 200 : 502, headers: {...head, 'Cache-Control': ok ? 'public, max-age=120' : 'no-store'}});
  },
};
