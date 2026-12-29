// Runs the Cloudflare helper against the real sites and compares it with scripts/fetch_tuolumne.py's answer.
//   node scripts/test_tuolumne_helper.mjs PYTHON_OUTPUT.json
import fs from 'node:fs';
import worker from '../workers/tuolumne-now/src/index.js';
const py = JSON.parse(fs.readFileSync(process.argv[2])), t0 = process.cpuUsage();
const res = await worker.fetch(new Request('https://x.workers.dev/')), js = await res.json(), cpu = process.cpuUsage(t0);
console.log(res.status, [...res.headers].join(' | '), `| about ${Math.round((cpu.user + cpu.system) / 1000)} ms of work, first run`);
console.log(JSON.stringify(js, null, 1));
let bad = 0;
for (const k of ['roads', 'headlines']) { const a = JSON.stringify(js[k]?.list), b = JSON.stringify(py[k]?.list), same = a === b; bad += !same;
  console.log(same ? `SAME ${k}` : `DIFFERENT ${k}\n helper: ${a}\n python: ${b}`); }
for (const u of ['https://roads.dot.ca.gov/roadscell.php?roadnumber=120', 'https://www.mymotherlode.com/category/news/local/feed', 'https://cwwp2.dot.ca.gov/data/d10/cctv/cctvStatusD10.json',
  'https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-11284400&parameter_code=00060&time=PT2H', 'https://api.weather.gov/points/37.8385,-120.2327']) {
  try { const r = await fetch(u, {headers: {Origin: 'https://brooksgroves.com', 'User-Agent': 'brooksgroves.com test; contact@brooksgroves.com'}}); console.log('web pages may ask', new URL(u).host + ':', r.status, r.headers.get('access-control-allow-origin') || 'no', '| limit', r.headers.get('x-ratelimit-limit') || '-'); }
  catch (e) { console.log(u, e.message); } }
process.exit(bad ? 1 : 0);
