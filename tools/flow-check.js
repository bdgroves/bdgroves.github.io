#!/usr/bin/env node
/* ============================================================
   flow-check.js -- holds the flow charts to the real games.

     node tools/flow-check.js            check only
     node tools/flow-check.js --write    and re-record games/flow/runs.json

   Plays thousands of games headlessly, picking at random, and fails if
     - a game goes from one scene to another the chart does not show
     - a roll uses a die, a number or a modifier the chart gets wrong
     - an ending exists that the chart leaves out
     - a roll turns up that cannot be made, or cannot fail
   It also lists anything on a chart that no game ever did, which is how
   you find a scene nobody can reach.

   Needs jsdom:  npm install --no-save jsdom
   ============================================================ */
const fs = require('fs'), path = require('path');
const { boot, play, seeded } = require('./flow-play.js');
const { FLOW, FLOW_ORDER } = require('../games/flow/charts.js');
const WRITE = process.argv.includes('--write'), N = +(process.argv.find(a => /^--n=/.test(a)) || '--n=0').slice(4);
const only = process.argv.find(a => /^--only=/.test(a)); const LIST = only ? only.slice(7).split(',') : FLOW_ORDER;

/* What each game looks like from outside, at one moment: enough to work
   out every roll (S), where you are, and one line for the replay. */
const LOOK = {
  'kellaths-drift': { n: 3000, snap: P => ({ at: P.at, S: Object.assign({}, P.stats, { train: P.skill, gear: P.hasGear ? 1 : 0, saj: P.saj === 'carrying' ? 1 : 0, talk: P.saj === 'carrying' && P.sajSTA > 4 ? 1 : 0, slate: P.priorLog ? 1 : 0 }), who: [P.race, P.skill], line: 'Stamina ' + Math.max(0, P.curSTA) + ' of ' + P.maxSTA + (P.saj === 'carrying' ? ' · carrying Saj' : '') + (P.hasGear ? ' · gear' : '') }) },
  'offline-protocol': { n: 3000, keen: 400, player: 'kind', snap: (P, R) => ({ S: Object.assign({}, P.stats, { core: P.priorLog ? 1 : 0, medic: P.crew.oyelaran !== 'lost' && R.hurt !== 'oyelaran' ? 1 : 0 }), who: [P.loadout], line: 'Integrity ' + Math.max(0, P.curInt) + ' of 44 · ' + Object.values(P.crew).filter(c => c !== 'lost').length + ' of 5 alive · Latitude ' + P.bond }) },
  'adjusters-report': { n: 3000, keen: 400, player: 'sharp', snap: P => ({ S: Object.assign({}, P.stats, { facts: Math.max(2, Math.min(5, P.evidence.length)), thin: P.thinAccess ? 1 : 0 }), named: P.accused, who: [P.method], line: P.evidence.length + (P.evidence.length === 1 ? ' fact · ' : ' facts · ') + P.hours + ' h left' }) },
  'jawbone-ridge': { n: 500, snap: (P, R, w) => ({ told: Math.abs(P.bias || 0) > .001 && (P.fixes || []).length >= 2 && !P.biasWarned, sized: !(P.pending && P.pending.size === undefined), S: P.bg ? w.eval('BACKGROUNDS')[P.bg].mods : {}, who: [P.bg], line: 'Credibility ' + P.credibility + ' · ' + (P.fixes || []).length + ' called in' + (P.now ? ' · ' + P.now.day.charAt(0) + P.now.day.slice(1).toLowerCase() : '') }) },
  'railroad-valley': { n: 2500, wander: 60, keen: 1500, snap: (P, R, w) => ({ at: P.at, S: Object.assign({}, P.stats, { ray: P.threads.indexOf('log') >= 0 || P.threads.indexOf('coords') >= 0 ? 1 : 0, open: ['ruin', 'mine', 'ridge'].indexOf(w.eval('N')[P.at].t) < 0 ? 1 : 0, fault: { belt: 8, hose: 9, tyre: 9 }[R.fault] }), who: [P.kit], line: 'Day ' + P.day + ', ' + String(Math.floor(P.clock)).padStart(2, '0') + ':00 · ' + P.water.toFixed(1) + ' L · ' + w.eval('N')[P.at].name }) }
};

/* Which chart node a scene function belongs to. null: it only passes you on. */
function mapper(id, C) {
  const by = {}; C.nodes.forEach(n => [].concat(n.fn || []).forEach(f => by[f] = n.id));
  return e => {
    const s = e.s || {};
    if (id === 'kellaths-drift') { if (e.n === 'arrive' || e.n === 'endGame') return null; if (e.n === 'traverse') return by['traverse@' + s.at]; }
    if (id === 'offline-protocol' && (e.n === 'scene7' || e.n === 'endGame')) return null;
    if (id === 'adjusters-report' && (e.n === 'endGame' || (e.n === 'theReview' && !s.named))) return null;
    if (id === 'jawbone-ridge') {
      if (e.n === 'theEnd') return null;
      if (e.n === 'callIt') return e.a[2] === true ? 'false' : s.sized ? 'call' : null;
      if (e.n === 'sighting') return e.a[0] >= 7 || [2, 3, 5].includes(e.a[0]) || s.told ? null : 'smoke';
    }
    if (id === 'railroad-valley') { if (/^ev:/.test(e.n)) return 'luck'; if (e.n === 'ending' || e.n === 'glassScene' || (e.n === 'rescued' && e.a[0] === 'drove')) return null; }
    if (!by[e.n]) throw new Error(id + ': scene ' + e.n + ' is on no chart node');
    return by[e.n];
  };
}

const bare = d => d.replace(/^[<?]/, '');
const hit = (pat, k) => [].concat(pat).some(p => p.endsWith('*') ? k.startsWith(p.slice(0, -1)) : p === k);

function check(id) {
  const C = FLOW[id], look = LOOK[id], where = mapper(id, C), at = {}; C.nodes.forEach(n => at[n.id] = n);
  const bad = new Map(), seen = new Map(), used = new Map(), ends = {}, rolls = { n: 0 }, reach = {}, flow = {};
  const flag = (m) => bad.set(m, (bad.get(m) || 0) + 1);
  const allowed = (from, dests, to) => dests.some(d => { d = bare(d);
    if (d === to) return true; if (d === '*') return !!(at[to].into || []).length;
    return at[d] && ((at[d].into || []).includes(to)); });
  const anytime = C.always.map(a => bare(a[1]));
  let R = seeded(1); const g = boot(id, () => R());
  const total = N || look.n, wander = look.wander || 0, keen = look.keen || 0, kept = [];
  for (let i = 0; i < total + wander + keen; i++) {
    R = seeded(i * 7919 + 13);
    const free = i >= total && i < total + wander;   // these ones cannot die, so they see the far corners
    const nosy = i >= total + wander;                // and these can, but take whatever story is on offer: better to watch
    const o = play(g, { snap: look.snap, max: free ? 700 : 2500, each: free ? P => roam(P, g.w, R) : null, choose: free ? curious : nosy ? PLAYERS[look.player || 'curious'] : null });
    if (free) g.errs = g.errs.filter(e => !/no ending/.test(e));
    if (!free && !nosy) ends[o.end] = (ends[o.end] || 0) + 1;
    const run = { who: null, s: [] }, met = new Set(), took = new Set(); let cur = null, p = null;
    const go = (to, st, snapLine) => {
      if (cur === null) { cur = to; met.add(to); return; }
      const n = at[cur];
      if (p) {
        let ri = (n.rows || []).findIndex(r => [].concat(r.k).includes(p.k)); if (ri < 0) ri = (n.rows || []).findIndex(r => hit(r.k, p.k)); const r = n.rows && n.rows[ri];
        if (!r) flag(`${cur}: button "${p.k}" is not on the chart`);
        else {
          let col = 'to';
          if (p.roll) {
            const e = p.roll, best = e.roll === 100 ? 1 : e.roll + e.mod >= e.need, worst = e.roll === 100 ? e.need >= 100 : 1 + e.mod >= e.need;
            if (e.roll === 100 ? e.need < 1 : !best) flag(`${cur} > ${r.t}: cannot be made (d${e.roll}, needs ${e.need}${e.roll === 100 ? '' : ', best is ' + (e.roll + e.mod)})`);
            if (worst) flag(`${cur} > ${r.t}: cannot fail`);
            if (!r.r) flag(`${cur} > ${r.t}: the game rolls here, the chart does not`);
            else { col = p.roll.ok ? 'ok' : 'no'; rolls.n++; const S = p.S, q = r.r;
              if (q.p) { if (q.p(S) !== p.roll.need) flag(`${cur} > ${r.t}: chart target ${q.p(S)}, game ${p.roll.need}`); }
              else { const dc = typeof q.dc === 'function' ? q.dc(S) : q.dc;
                if (q.d !== p.roll.roll) flag(`${cur} > ${r.t}: chart d${q.d}, game d${p.roll.roll}`);
                if (S[q.s] !== p.roll.mod) flag(`${cur} > ${r.t}: chart ${q.s} ${S[q.s]}, game ${p.roll.mod}`);
                if (Math.abs(dc - p.roll.need) > (q.j || 0)) flag(`${cur} > ${r.t}: chart needs ${dc}${q.j ? '±' + q.j : ''}, game ${p.roll.need}`); } }
          } else if (r.r && !r.r.byhand && !anytime.includes(to)) flag(`${cur} > ${r.t}: the chart rolls here, the game went straight to ${to}`);
          const d = r[col] || r.to || r.ok, dests = [].concat(d ? d[0] : []);
          const auto = (n.auto || []).flatMap(a => [].concat(Array.isArray(a) ? a[0] : a));
          if (to === cur && Array.isArray(n.fn) && !allowed(cur, dests, cur)) return;   // a second page of the same scene: the choice has not landed yet
          if (!allowed(cur, dests, to) && !allowed(cur, auto, to) && !anytime.includes(to)) flag(`${cur} > ${r.t} [${col}] goes to ${to}`);
          const key = cur + '|' + ri + '|' + col; used.set(key, (used.get(key) || 0) + 1); took.add(key + '|' + to);
          run.s.push([cur, ri, p.roll ? (p.roll.ok ? 1 : 0) : null, to, snapLine || '', p.roll ? (p.roll.roll === 100 ? [100, p.roll.got, p.roll.need] : [p.roll.roll, p.roll.raw, p.roll.mod, p.roll.need]) : 0]);
        }
      } else if (cur !== to) {
        const auto = (n.auto || []).flatMap(a => [].concat(Array.isArray(a) ? a[0] : a));
        const single = (n.rows || []).length === 1 ? [].concat(n.rows[0].to ? n.rows[0].to[0] : []) : [];
        if (!allowed(cur, auto, to) && !allowed(cur, single, to) && !anytime.includes(to)) flag(`${cur} moves on by itself to ${to}`);
        run.s.push([cur, -1, null, to, snapLine || '', 0]); took.add(cur + '|-1|to|' + to);
      }
      if (cur !== to || p) { seen.set(cur + '>' + to, (seen.get(cur + '>' + to) || 0) + 1); }
      if (!free && !nosy) met.add(to);
      cur = to; p = null;
    };
    let S = {}, line = '';
    for (const e of o.ev) {
      if (e.n) { const to = where(e); if (e.s) { S = e.s.S; line = e.s.line; if (e.s.who.every(Boolean)) run.who = e.s.who; } if (to) go(to, S, line); else if (p) p.S = p.S; }
      else if (e.c) { if (p) go(cur, S, line); p = { k: e.c, S: o.live ? S : S }; }
      else if (e.roll) { if (!p) { flag(`${cur}: a roll with no button (${e.label})`); continue; } if (p.roll) { const k = p.k; go(cur, S, line); p = { k, S }; } p.roll = e; p.S = e.s ? e.s.S : S; if (e.s) line = e.s.line; }
      else if (e.end) { if (!at['end:' + e.end]) flag('ending "' + e.end + '" is not on the chart'); else go('end:' + e.end, S, line); }
    }
    if (!free) kept.push({ i, end: o.end, run });
    if (!free && !nosy) { met.forEach(m => reach[m] = (reach[m] || 0) + 1); took.forEach(m => flow[m] = (flow[m] || 0) + 1); }
  }
  const errs = [...new Set(g.errs)]; g.close();
  // what the chart says that never happened
  const never = [];
  for (const n of C.nodes) {
    if (n.kind === 'end' && !ends[n.id.slice(4)] && !n.never) never.push('ending ' + n.name);
    if (n.kind === 'end' && n.never && ends[n.id.slice(4)]) flag(n.name + ' is marked unreachable and was reached');
    (n.rows || []).forEach((r, i) => { if (r.k === '-') return; for (const c of r.r ? ['ok', 'no'] : ['to']) if (!used.get(n.id + '|' + i + '|' + c)) never.push(`${n.id} > ${r.t}${r.r ? ' [' + c + ']' : ''}`); });
    for (const d of new Set([].concat(...(n.rows || []).flatMap(r => [r.to, r.ok, r.no]).filter(Boolean).map(x => x[0]), ...(n.auto || []).map(a => Array.isArray(a) ? a[0] : a)))) if (!/^\?/.test(d) && d !== '<*' && !at[bare(d)]) flag(n.id + ' points at "' + d + '", which does not exist');
  }
  console.log(`\n${C.name}: ${total} games${wander ? ' and ' + wander + ' long wanders' : ''}, ${rolls.n} rolls`);
  if (errs.length) console.log('  game errors:', errs.slice(0, 3));
  if (bad.size) [...bad].sort((a, b) => b[1] - a[1]).slice(0, 40).forEach(([m, k]) => console.log(`  ✗ ${m}  (${k})`)); else console.log('  ✓ every move and every roll matches the chart');
  if (never.length) console.log('  never happened in this sample:\n    ' + never.join('\n    '));
  return { bad: bad.size + errs.length, ends, total, kept, reach, flow };
}

/* The long wanders cannot die, and now and then they are picked up and put
   down somewhere else, mostly on Ray's trail, so the far corners get seen. */
function roam(P, w, R) {
  P.water = 9; P.core = P.dry = P.feet = 0; P.battery = 100; P.searchHeat = 0; P.bitten = false;
  if (R() > .08 || !w.document.querySelector('#main [data-go]')) return;
  if (R() < .3) P.batteries = !P.batteries;
  const far = ['truck', 'sensor', 'sensor', 'cache', 'mine', 'jeep', 'us6', 'knob_s'], all = w.eval('NODES').map(n => n.id);
  P.spotted.truck = true; const was = P.at; P.at = R() < .7 ? far[Math.floor(R() * far.length)] : all[Math.floor(R() * all.length)];
  if (P.at === 'sensor' && was !== 'sensor' && R() < .6 && P.threads.indexOf('camera') < 0) P.threads.push('camera');
  w.Engine.go(w.eval('arrive'));
}

/* For the long wanders: take whatever story is on offer before walking on. */
function curious(bs, { w, keyOf }) {
  const story = bs.filter(b => /^(act:(cache|sensor|mine|truck|lid|calib|home|bound|water|stash|read|flash|jeep)|page:|k[256]|v[124]|l1|l1b|l4|m2|m2b|m4|p1|look:|j[1-5]|t2|e1|s1|s2|b1|n1)/.test(keyOf(b)));
  if (story.length && w.Math.random() < .75) return story[Math.floor(w.Math.random() * story.length)];
  return null;
}

/* Two players who are actually trying, so that Watch a game can show the good
   endings too. `kind` is decent to everybody in Offline Protocol. `sharp` works
   out who is lying in Adjuster's Report and goes for the document that breaks them. */
const one = (bs, ...ids) => { for (const i of ids) { const b = bs.find(b => b.id === i); if (b) return b; } return null; };
const chance = (die, mod, dc) => Math.max(0, Math.min(1, (die - (dc - mod) + 1) / die));
const PLAYERS = {
  curious,
  kind(bs, { P, w }) {
    const s = P.stats, r = w.Math.random();
    if (one(bs, 'atk')) return one(bs, s.ANALYSIS >= 4 ? 'disable' : 'atk');
    if (one(bs, 'c2a')) return one(bs, s.ANALYSIS >= 4 ? 'c2a' : 'c2b');
    if (one(bs, 'pboth')) return one(bs, P.curInt > 14 && (s.COMBAT >= 3 || P.priorLog) ? 'pboth' : r < .5 ? 'pa' : 'pb');
    if (one(bs, 'c5a')) return one(bs, P.curInt > 11 - (P.bond >= 4 ? 5 : 0) ? 'c5a' : 'c5b');
    if (one(bs, 'c6a')) return one(bs, r < .6 ? 'c6a' : 'c6b');
    return one(bs, 'a1a', 'c1b', 'c3c', 'parley', 'pu1', 'q1') || (one(bs, 'm1') ? one(bs, r < .6 ? 'm1' : 'm2') : null);
  },
  sharp(bs, { P, R, w }) {
    const by = i => bs.find(b => b.id === i), has = i => P.evidence.includes(i), s = P.stats, DC = w.eval('DC'), g = R.guilty, h = P.hours;
    const doc = { holt: ['badge', 'r1'], marek: ['suit', 's2'], vann: ['timeline', 'r2'] }[g];
    const p = { s1: chance(12, s.OBSERVATION, DC.scene), s2: chance(10, s.FORENSICS, DC.body), r1: chance(10, s.FORENSICS, DC.logs), r2: chance(12, s.OBSERVATION, DC.scene), r3: chance(12, s.OBSERVATION, DC.queue), r5: chance(10, s.PROCEDURE, DC.sched), r7: chance(10, s.PROCEDURE, DC.sched) };
    if (by('s3')) return h > 6 && by('s2') || h > 6 && p.s1 > .5 && by('s1') || by('s3');
    if (by('r4')) {
      if (h <= 1 || P.evidence.length >= 5 && (has(doc[0]) || has('endorse'))) return by('r4');
      if (has('endorse') && !has(doc[0]) && by(doc[1])) return by(doc[1]);
      return ['r5', 'r1', 'r2', 'r3', 'r7'].map(by).filter(Boolean).sort((a, b) => p[b.id] - p[a.id])[0] || by('r4');
    }
    if (by('p4')) return by('p2') || bs.find(b => b.dataset.cite === '15.2') || by('p4');
    if (by('i_' + g)) return P.confronted[g] === 3 || P.confronted[g] !== undefined && !has(doc[0]) ? by('i_done') || by('i_' + g) : by('i_' + g);
    if (by('d2')) { const f = P.evidence.length, o = { d1: -3, d3: -2, d5: -1, d2: f >= 5 ? -3 : f >= 4 ? -1 : f >= 3 ? 0 : 2 }; return ['d1', 'd2', 'd3', 'd5'].map(by).filter(Boolean).sort((a, b) => o[a.id] - o[b.id])[0]; }
    return by('o3') || by('t3') || by('acc_' + g) || null;
  }
};

/* A dozen or two real games worth watching: some of every ending, the
   ones that saw the most, and nothing too long to sit through. */
function pickRuns(res, id) {
  const cap = id === 'railroad-valley' ? 90 : id === 'jawbone-ridge' ? 70 : 60, out = [];
  for (const end of Object.keys(res.ends)) {
    const pool = res.kept.filter(k => k.end === end && k.run.s.length <= cap).map(k => ({ k, v: new Set(k.run.s.map(s => s[0] + s[1])).size })).sort((a, b) => b.v - a.v || a.k.i - b.k.i);
    const whos = new Set(); for (const { k } of pool) { const w = k.run.who.join(); if (whos.has(w)) continue; whos.add(w); out.push({ end, who: k.run.who, s: k.run.s }); if (whos.size >= 3) break; }
  }
  return out;
}

if (require.main === module) {
  let fail = 0; const file = path.join(__dirname, '..', 'games', 'flow', 'runs.json'), all = WRITE && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const id of LIST) {
    const r = check(id); fail += r.bad; console.log('  endings:', Object.entries(r.ends).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / r.total * 100).toFixed(1) + '%').join(', '));
    if (WRITE && !r.bad) all[id] = { games: r.total, ends: r.ends, reach: r.reach, flow: r.flow, runs: pickRuns(r, id) };
  }
  if (WRITE) { fs.writeFileSync(file, JSON.stringify(all)); console.log('\nwrote', path.relative(process.cwd(), file), Math.round(fs.statSync(file).size / 1024) + ' KB'); }
  console.log(fail ? '\nThe charts and the games disagree.' : '\nThe charts match the games.'); process.exit(fail ? 1 : 0);
}
module.exports = { check };
