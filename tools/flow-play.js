/* ============================================================
   flow-play.js -- plays the real games headlessly and writes down
   everything that happens: which scene ran, which button was
   pressed, what was rolled, what it needed, how it ended.

   Used by flow-check.js, which holds the flow charts to it.
   Needs jsdom:  npm install --no-save jsdom
   ============================================================ */
const fs = require('fs'), path = require('path');
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
catch (e) { console.error('This tool needs jsdom:  npm install --no-save jsdom'); process.exit(2); }

const DIR = path.join(__dirname, '..', 'games');

/* Every named function that draws a scene gets one line at its top. */
const SCENES = {
  'kellaths-drift': 'startChargen showStats chooseSkill dicePrimer scene1 sajChoice arrive traverse theOtherSkiff scene2 scene3 startCombat scene4 endGame'.split(' '),
  'offline-protocol': 'startBoot chooseMedia diePrimer transit scene1 scene2 scene3 scene4 startCombat priorUnit collapse scene5 ninetyMinutes theQuestion scene6 crossing scene7 endGame'.split(' '),
  'adjusters-report': 'startCase casePrimer theAnnex policyScene theRecords terminalScene partitionRoom interviewHub interview obstruction shuttleHere theCall theFiling theReview endGame'.split(' '),
  'jawbone-ridge': 'start primer2 pickBackground morningRitual sighting theDisagreement theStorm strike stormOver holdover readBearing tapeDistance callDuckwall linesLyingDown sizeUp callIt theSiege theEnd'.split(' '),
  'railroad-valley': 'startTrip whoKnows tripPrimer arrive jeepScene radioScene drinkScene cacheScene stashScene truckScene mineScene sensorScene lidScene enterRoom onwardScene calibScene homesteadScene boundaryScene glassScene nightScene strayed maybeSnake maybeTruck rescued ending'.split(' ')
};
const RAIL_EVENTS = ['horses','raven','devil','boom','aircraft','bees','storm','lights','bones'];

function boot(id, rand) {
  let html = fs.readFileSync(path.join(DIR, id + '.html'), 'utf8');
  const engine = fs.readFileSync(path.join(DIR, 'engine.js'), 'utf8');
  html = html.replace(/<script src="[^"]*engine\.js"><\/script>/, () => '<script>' + engine + '</script>')
    .replace(/<script src="https?:[^"]*"><\/script>/g, '')
    .replace(/<link rel="stylesheet"[^>]*>/g, '')
    .replace(/<script src="\/games\/([\w.-]+\.js)"><\/script>/g, (w, n) => '<script>' + fs.readFileSync(path.join(DIR, n), 'utf8') + '</script>');
  for (const fn of SCENES[id]) {
    const re = new RegExp('(\\nfunction ' + fn + '\\(([^)]*)\\)\\s*\\{)');
    if (!re.test(html)) throw new Error(id + ': no function ' + fn);
    html = html.replace(re, (m, a, args) => a + ' window.__t && window.__t(' + JSON.stringify(fn) + ',[' + args + ']);');
  }
  if (id === 'railroad-valley') for (const e of RAIL_EVENTS) {
    const re = new RegExp('(\\n\\s+' + e + ': function\\(next\\)\\{)');
    if (!re.test(html)) throw new Error('no encounter ' + e);
    html = html.replace(re, (m, a) => a + ' window.__t && window.__t("ev:' + e + '",[]);');
  }
  const errs = [], q = []; let now = 0, tid = 0;
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/Could not parse CSS|Not implemented/.test(String(e))) errs.push(String(e.detail || e).slice(0, 300)); });
  const dom = new JSDOM(html, { runScripts: 'dangerously', virtualConsole: vc, url: 'https://brooksgroves.com/games/' + id + '.html',
    beforeParse(w) {
      w.AudioContext = w.webkitAudioContext = undefined; w.confirm = () => true; w.scrollTo = () => {};
      w.setTimeout = (f, d) => { q.push({ f, t: now + (d || 0), id: ++tid }); return tid; };
      w.clearTimeout = i => { const k = q.findIndex(x => x.id === i); if (k >= 0) q.splice(k, 1); };
      w.setInterval = () => ++tid; w.clearInterval = () => {};
      if (rand) w.Math.random = rand;
      const chain = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : chain(), apply: () => chain() });
      w.L = { map: chain, tileLayer: chain, polyline: chain, polygon: chain, circle: chain, circleMarker: chain, latLngBounds: chain, marker: chain, divIcon: chain };
    } });
  const w = dom.window;
  const pump = () => { let n = 0; while (q.length && n++ < 500) { q.sort((a, b) => a.t - b.t || a.id - b.id); const x = q.shift(); now = Math.max(now, x.t); x.f(); } };
  return { w, errs, pump, close: () => w.close() };
}

/* What to call a button. Ids where the game gives one, else its data. */
function keyOf(b) {
  if (b.id) return b.id;
  const d = b.dataset;
  for (const k of ['act', 'rest', 'go', 'look', 'exit', 'page', 'cite', 'open', 'b', 'm', 's']) if (d[k] !== undefined) return k + ':' + d[k];
  return 'txt:' + b.textContent.trim().slice(0, 30);
}

/* Play one game to an ending. `choose(buttons, api)` picks a button; the
   default picks at random. Returns the list of everything that happened. */
function play(game, opts) {
  opts = opts || {};
  const { w, pump, errs } = game, doc = w.document, E = w.Engine;
  const ev = []; let ended = null;
  const P = () => w.eval('player'), run = () => w.eval('typeof RUN!=="undefined"?RUN:null');
  w.__t = (n, a) => ev.push({ n, a: a.map(x => typeof x === 'function' ? 'fn' : typeof x === 'object' && x ? (x.day || 'obj') : x), s: opts.snap ? opts.snap(P(), run(), w) : undefined });
  const snap = () => opts.snap ? opts.snap(P(), run(), w) : undefined;
  const under = w.eval('Engine.odds({target:1,die:1,dc:1,mod:0})').indexOf('\u2264') > 0;
  E.check = (o, done) => {
    let raw, v, ok;
    if (under) { const r = E.percentile(); raw = v = r.value; ok = v <= o.target; ev.push({ roll: 100, need: o.target, got: v, ok, label: o.label, s: snap() }); }
    else { raw = E.die(o.die); v = raw + o.mod; ok = v >= o.dc; ev.push({ roll: o.die, mod: o.mod, need: o.dc, raw, got: v, ok, label: o.label, s: snap() }); }
    done(ok, v);
  };
  if (!game.rec) { game.rec = E.recordEnding; }
  const orig = game.rec;
  E.recordEnding = (k, s) => { ended = k; ev.push({ end: k, sum: s }); return orig(k, s); };
  E.restart(); pump();
  let steps = 0;
  while (!ended && steps++ < (opts.max || 2500)) {
    if (opts.each) opts.each(P(), run(), w);
    const main = doc.getElementById('main');
    if (doc.getElementById('ffSee') && main.contains(doc.getElementById('ffSee'))) aim(w);
    const cards = [...main.querySelectorAll('.loadoutCard,.raceCard')];
    if (cards.length && !main.querySelector('.selected')) { const c = opts.card ? opts.card(cards) : cards[Math.floor(w.Math.random() * cards.length)]; c.click(); ev.push({ card: cards.indexOf(c), txt: (c.querySelector('b,.rname,.lname,strong,div') || c).textContent.trim().slice(0, 40) }); }
    const bs = [...main.querySelectorAll('button')].filter(b => !b.disabled && !b.dataset.adj && !(b.id === 'reroll'));
    if (!bs.length) { pump(); if (ended) break; const again = [...main.querySelectorAll('button')].filter(b => !b.disabled); if (!again.length) { errs.push('stall ' + doc.getElementById('sceneBadge').textContent); break; } continue; }
    const b = (opts.choose && opts.choose(bs, { P: P(), R: run(), w, keyOf, ev })) || bs[Math.floor(w.Math.random() * bs.length)];
    const k = keyOf(b); if (k !== 'n' && k !== 'nGo') ev.push({ c: k, txt: b.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) });
    b.click(); pump();
  }
  if (!ended) errs.push('no ending after ' + steps);
  return { ev, end: ended, steps };
}

/* Swing the Jawbone sights onto the smoke, the way a careful person would. */
function aim(w) {
  const G = w.JawboneGeo, doc = w.document, brg = G.bearing(G.TOWERS.smith, w.eval('player').pending.fire);
  const adj = [...doc.querySelectorAll('.ffFine [data-adj]')];
  for (let k = 0; k < 90; k++) {
    const m = doc.getElementById('ffNum').textContent.match(/(\d+)\D+(\d+)/), cur = +m[1] + +m[2] / 60, d = ((brg - cur + 540) % 360) - 180;
    if (Math.abs(d) < .12) return; const st = Math.abs(d) >= .75 ? 1 : .1667;
    adj.find(b => Math.abs(parseFloat(b.dataset.adj) - Math.sign(d) * st) < .01).click();
  }
}

/* Small seeded generator so a recorded run can be played again. */
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

module.exports = { boot, play, seeded, SCENES, keyOf };
