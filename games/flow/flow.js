/* Draws the charts in charts.js: boxes first, then lines routed through
   the gaps between them so no line ever crosses a box. */
(function(){
'use strict';
const F = window.FLOW, ORDER = window.FLOW_ORDER, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const SAVE = {'jawbone-ridge':'holdover','railroad-valley':'stay-with-the-vehicle'};
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const STAT = {COMBAT:'Combat',SENSORS:'Sensors',ANALYSIS:'Analysis',SOCIAL:'Social',FORENSICS:'Forensics',OBSERVATION:'Observation',INTERVIEW:'Interview',PROCEDURE:'Procedure',EYES:'Eyes',INSTRUMENT:'Instrument',RADIO:'Radio',MECHANICAL:'Mechanical',FIELDCRAFT:'Fieldcraft',ENDURANCE:'Endurance',IMPROVISE:'Improvise'};
const SHAPE = {4:'M50 8 94 88H6Z',6:'M12 12H88V88H12Z',8:'M50 4 94 50 50 96 6 50Z',10:'M50 4 95 58 50 96 5 58Z',12:'M50 4 95 38 78 92H22L5 38Z',20:'M50 3 92 26V74L50 97 8 74V26Z',100:'M50 4 95 58 50 96 5 58Z'};
const LOW = {4:80,6:63,8:62,10:69,12:67,20:62,100:66};
const dieSVG = (d, txt) => '<svg class="die" viewBox="0 0 100 100" aria-hidden="true"><path d="' + SHAPE[d] + '"/><text x="50" y="' + LOW[d] + '"' + (String(txt).length > 2 ? ' style="font-size:27px"' : '') + '>' + txt + '</text></svg>';

let id, C, at, S, runs = null, world, svg, tok, laid = null, mode = '', play = null;
const pickOf = {}, flagOf = {};

/* ---------- who is asking ---------- */
function stats(){
  const s = Object.assign({}, C.base), p = pickOf[id] || (pickOf[id] = C.pick.map(() => 0)), f = flagOf[id] || (flagOf[id] = {});
  C.pick.forEach((g, i) => { const o = g.opts[p[i]]; s[g.id] = o[0]; Object.keys(o[2]).forEach(k => s[k] = (s[k] || 0) + o[2][k]); });
  (C.flags || []).forEach(([k]) => s[k] = f[k] ? 1 : 0);
  (C.counts || []).forEach(([k, , v]) => s[k] = f[k] === undefined ? v[v.length-2] : f[k]);
  return s;
}
function chance(r){
  if(r.p){ const t = Math.min(100, r.p(S)); return {p:Math.max(0, t)/100, die:100, need:t > 0 ? t + ' or under' : 'cannot be done', s:r.s}; }
  const dc = typeof r.dc === 'function' ? r.dc(S) : r.dc, m = S[r.s] || 0, p = Math.max(0, Math.min(1, (r.d - (dc - m) + 1)/r.d));
  return {p, die:r.d, need:dc + (r.j ? ' or more, \u00b11' : ' or more'), s:STAT[r.s] + ' ' + (m < 0 ? '\u2212' + -m : '+' + m)};
}

/* ---------- boxes ---------- */
const bare = d => d.replace(/^[<?]/, ''), list = x => [].concat(x || []);
function chips(dests, self){
  return list(dests).map(d => {
    if(d[0] === '?') return '<span class="to x">' + esc(at[bare(d)].name) + '</span>';
    if(d === '<*') return '<span class="to b" style="cursor:default">back to where you were</span>';
    const n = at[bare(d)]; if(n.id === self) return '';
    return '<button class="to' + (d[0] === '<' ? ' b' : '') + '" data-to="' + n.id + '">' + (d[0] === '<' ? '\u21a9 ' : '\u2192 ') + esc(n.name) + '</button>';
  }).join('');
}
function rowHTML(n, r, i){
  let h = '<div class="rw" data-r="' + i + '"><div class="t"><span>' + esc(r.t) + '</span>' + (r.n ? '<i' + (r.n.length > 14 ? ' class="w"' : '') + '>' + esc(r.n) + '</i>' : '') + '</div>';
  if(r.if) h += '<div class="if">' + esc(r.if) + '</div>';
  if(r.r){
    const c = chance(r.r);
    h += '<div class="roll">' + dieSVG(c.die, c.die === 100 ? '%' : c.die) + '<span>' + esc(c.s) + '<br>needs ' + c.need + (r.r.byhand ? '<br>or do it by hand' : '') + '</span><b>' + Math.round(c.p*100) + '%</b><span class="bar"><i style="width:' + (c.p*100) + '%"></i></span></div>';
    const same = String(r.ok[0]) === String(r.no[0]), one = same ? chips(r.ok[0], n.id) : '';
    h += '<div class="o ok"><s>\u2713</s><span>' + esc(r.ok[1] || (same ? 'Yes.' : '')) + ' ' + (same ? '' : chips(r.ok[0], n.id)) + '</span></div>';
    h += '<div class="o no"><s>\u2717</s><span>' + esc(r.no[1] || (same ? 'Nothing.' : '')) + ' ' + (same ? '' : chips(r.no[0], n.id)) + '</span></div>';
    if(one) h += '<div class="o go"><s></s><span>' + one + '</span></div>';
  } else h += '<div class="o go"><s></s><span>' + (r.to[1] ? esc(r.to[1]) + ' ' : '') + chips(r.to[0], n.id) + '</span></div>';
  return h + '</div>';
}
function hasLine(r){ return [r.to, r.ok, r.no].filter(Boolean).some(x => list(x[0]).some(d => !/^[<?]/.test(d))); }
function boxHTML(n, k){
  const pc = runs && runs.reach[n.id] !== undefined ? pct(runs.reach[n.id]/runs.games) + ' of games' : runs ? 'never' : '';
  let h = '<div class="tag"><span>' + esc(n.kind === 'end' ? 'Ending' : n.tag) + '</span><span class="pc">' + pc + '</span></div><h3>' + esc(n.name) + '</h3><p>' + esc(n.text) + '</p>';
  if(n.odds){ const o = n.odds(S); h += '<div class="odds">' + esc(o[0]) + ': ' + (o.length > 2 ? '<b>' + pct(o[1]) + '</b> ' + o[2] + ', <b>' + pct(o[3]) + '</b> ' + o[4] : '<b>' + pct(o[1]) + '</b>') + '</div>'; }
  if(n.table) h += '<table>' + n.table.map((r, i) => '<tr>' + r.map(c => i ? '<td>' + esc(c) + '</td>' : '<th>' + esc(c) + '</th>').join('') + '</tr>').join('') + '</table>';
  if((n.rows || []).length){
    const cols = Array.from({length:k}, () => []), put = [];
    // rows that lead somewhere sit at the foot of their column, so their lines drop straight out
    n.rows.forEach((r, i) => put.push({i, r, out:hasLine(r)}));
    if(k === 1) cols[0] = put; else {
      const quiet = put.filter(x => !x.out), loud = put.filter(x => x.out), per = Math.ceil(put.length/k);
      const want = Array.from({length:k}, (_, c) => loud.filter((x, j) => j % k === c));
      quiet.forEach(x => { let c = 0; for(let j=1;j<k;j++) if(cols[j].length + want[j].length < cols[c].length + want[c].length) c = j; cols[c].push(x); });
      want.forEach((w, c) => cols[c].push(...w));
      cols.forEach(c => c.length > per + 1 && c);
    }
    h += '<div class="rows" style="grid-template-columns:repeat(' + k + ',minmax(0,1fr))">' + cols.filter(c => c.length).map(c => '<div class="col">' + c.map(x => rowHTML(n, x.r, x.i)).join('') + '</div>').join('') + '</div>';
  }
  const auto = (n.auto || []).map(a => Array.isArray(a) ? a : [a, '']).filter(a => a[0] !== '<*' && bare(a[0]) !== n.id).filter(a => a[1] || a[0][0] !== '<' || !(n.rows || []).length).map(a => [a[0], a[1] || 'Then']);
  if(auto.length) h += '<div class="rw" data-r="-1" style="margin-top:.6rem">' + auto.map(a => '<div class="o go"><s></s><span>' + (a[1] ? esc(a[1]) + ' ' : '') + chips(a[0], n.id) + '</span></div>').join('') + '</div>';
  if(n.unlocks) h += '<div class="un-l">' + n.unlocks.map((u, i) => '<div data-u="' + i + '">' + esc(u[1]) + ' <button class="to" data-to="' + u[0] + '">' + esc(at[u[0]].name) + '</button></div>').join('') + '</div>';
  if(n.kind === 'end' && got().includes(n.id.slice(4))) h += '<span class="got">\u2605 You have found this one</span>';
  return h;
}
const pct = p => { const v = p*100; return (v > 0 && v < 1 ? '<1' : v > 99 && v < 100 ? '>99' : Math.round(v)) + '%'; };
function got(){ try{ const s = JSON.parse(localStorage.getItem('bg_save_' + (SAVE[id] || id)) || 'null'); return s && s.endings ? Object.keys(s.endings) : []; }catch(e){ return []; } }

/* ---------- layout ---------- */
function layout(){
  const W = Math.min(1240, world.parentElement.clientWidth), wide = W >= 700, cols = wide ? 3 : 1;
  const side = wide ? (W > 1000 ? 54 : 42) : 25, gut = wide ? (W > 1000 ? 50 : 38) : 0, cw = (W - side*2 - gut*(cols-1))/cols;
  const boxes = C.nodes.map((n, i) => { const [r, c, sp] = n.at; return wide ? {n, r, c, sp:sp || 1} : {n, r:r*10 + c, c:0, sp:1}; });
  if(!wide) boxes.sort((a, b) => a.r - b.r);
  const ranks = [...new Set(boxes.map(b => b.r))].sort((a, b) => a - b); boxes.forEach(b => { b.k = ranks.indexOf(b.r); });
  world.style.width = W + 'px'; world.innerHTML = '';
  svg = document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('class','lines'); world.append(svg);
  const B = {};
  boxes.forEach(b => {
    b.x = side + b.c*(cw + gut); b.w = b.sp*cw + (b.sp-1)*gut;
    const e = document.createElement(b.n.kind === 'end' ? 'button' : 'article'); e.className = 'fc k-' + b.n.kind + (b.n.mood ? ' ' + b.n.mood : ''); e.dataset.id = b.n.id; e.id = 'n-' + b.n.id.replace(':','-');
    const most = Math.max(1, Math.floor((b.w - 20)/225)), k = Math.min(most, 3, (b.n.rows || []).length || 1);
    e.style.cssText = 'left:' + b.x + 'px;width:' + b.w + 'px;top:0'; e.innerHTML = boxHTML(b.n, k); world.append(e); b.e = e; b.k2 = k; B[b.n.id] = b;
  });
  boxes.forEach(b => { b.h = b.e.offsetHeight; });
  // every line there is to draw
  const L = [];
  const add = (b, el, col, dest, o) => { if(/^[<?]/.test(dest) || !B[dest] || dest === b.n.id) return; L.push(Object.assign({from:b, to:B[dest], el, col}, o)); };
  boxes.forEach(b => {
    (b.n.rows || []).forEach((r, i) => { const el = $('.rw[data-r="' + i + '"]', b.e);
      if(r.r && String(r.ok[0]) !== String(r.no[0])){ list(r.ok[0]).forEach(d => add(b, el, 'ok', d, {key:b.n.id + '|' + i + '|ok|' + d})); list(r.no[0]).forEach(d => add(b, el, 'no', d, {key:b.n.id + '|' + i + '|no|' + d})); }
      else list((r.to || r.ok)[0]).forEach(d => add(b, el, '', d, {key:b.n.id + '|' + i + '|' + (r.r ? 'any' : 'to') + '|' + d})); });
    (b.n.auto || []).forEach(a => { const d = list(Array.isArray(a) ? a[0] : a)[0]; add(b, $('.rw[data-r="-1"]', b.e), '', d, {key:b.n.id + '|-1|to|' + d}); });
    (b.n.unlocks || []).forEach((u, i) => add(b, $('[data-u="' + i + '"]', b.e), 'un', u[0], {key:'un|' + b.n.id + '|' + u[0]}));
  });
  // gutters: 0 is the left margin, `cols` the right one. A wide box blocks the ones it covers.
  const gx = i => i === 0 ? side/2 : i === cols ? W - side/2 : side + i*cw + (i-.5)*gut, gw = i => (i === 0 || i === cols ? side : gut) - 8;
  const open = (g, k0, k1) => g === 0 || g === cols || !boxes.some(b => b.k > k0 && b.k < k1 && b.c < g && b.c + b.sp > g);
  const off = {ok:-11, no:11, '':0, un:24};
  L.forEach(l => {
    const a = l.from, t = l.to, er = l.el.getBoundingClientRect(), br = a.e.getBoundingClientRect();
    l.ex0 = a.x + er.left - br.left; l.ex1 = l.ex0 + er.width; l.ey = er.top - br.top + Math.min(er.height - 12, er.height*.62) + (l.col === 'no' ? 9 : l.col === 'ok' ? -5 : 0);
    const colm = l.el.parentElement, last = colm.classList.contains('col') ? l.el === colm.lastElementChild : true, many = a.k2 > 1;
    // side exit from a one-column box; otherwise drop out of the bottom
    l.mode = l.col === 'un' || l.el.dataset.r === '-1' ? 'drop' : many ? (last ? 'drop' : 'slip') : a.sp > 1 ? 'drop' : 'side';
    if(cols === 1) l.mode = 'side';
    l.px = l.mode === 'slip' ? (l.ex1 + 20 < a.x + a.w - 6 ? l.ex1 + 8 : l.ex0 - 8) : l.col === 'un' ? Math.min(l.ex0 + 60 + 26*[...l.el.parentElement.children].indexOf(l.el), a.x + a.w - 30) : (l.ex0 + l.ex1)/2 + off[l.col];
    const mid = t.x + t.w/2, next = t.k === a.k + 1 && l.mode !== 'side';
    l.tx = next && l.px > t.x + 14 && l.px < t.x + t.w - 14 ? l.px : Math.max(t.x + 12, Math.min(t.x + t.w - 12, mid + off[l.col]));
    l.direct = next;
    if(!next){
      const down = t.k > a.k, k0 = down ? a.k - (l.mode === 'side' ? 1 : 0) : t.k - 1, k1 = down ? t.k : a.k + 1, want = l.mode === 'side' ? (mid > (a.x + a.w/2) + 5 ? a.x + a.w : mid < (a.x + a.w/2) - 5 ? a.x : null) : (l.px + mid)/2;
      let best = null; for(let g=0; g<=cols; g++){ if(!open(g, k0, k1)) continue; if(l.mode === 'side' && cols > 1 && g !== a.c && g !== a.c + 1) continue; const x = gx(g), c = want === null ? Math.abs(x - (a.x + a.w)) : Math.abs(x - want) + Math.abs(x - mid)*.3; if(best === null || c < best[0]) best = [c, g]; }
      if(cols === 1) best = [0, l.col === 'un' || t.k < a.k ? 0 : 1];
      l.g = best ? best[1] : cols; l.v0 = a.k + (l.mode === 'side' ? .5 : .95); l.v1 = t.k - .05;
    }
  });
  // lanes: lines going to the same box in the same colour share one
  const lanes = (items, a, b) => { const out = []; const G = {}; items.forEach(l => (G[l.lk] = G[l.lk] || []).push(l)); Object.values(G).map(g => ({g, a:Math.min(...g.map(a)), b:Math.max(...g.map(b))})).sort((p, q) => p.a - q.a || q.b - p.b).forEach(x => { let i = 0; while(out[i] !== undefined && out[i] > x.a - .001) i++; out[i] = x.b; x.g.forEach(l => l.lane = i); }); return out.length; };
  const gutLane = {}; for(let g=0; g<=cols; g++){ const it = L.filter(l => !l.direct && l.g === g); it.forEach(l => l.lk = l.to.n.id + l.col); const n = lanes(it, l => Math.min(l.v0, l.v1), l => Math.max(l.v0, l.v1)); const step = Math.min(7, gw(g)/Math.max(1, n)); it.forEach(l => { l.gxx = gx(g) + (l.lane - (n-1)/2)*step*(g === 0 ? -1 : 1); }); gutLane[g] = n; }
  // rows of space above each rank
  const need = ranks.map(() => 0); const H = ranks.map(() => []); H.push([]);
  L.forEach(l => {
    if(l.direct){ if(Math.abs(l.px - l.tx) > 1) H[l.to.k].push({l, k:'end', lk:'t' + l.to.n.id + l.col, a:Math.min(l.px, l.tx), b:Math.max(l.px, l.tx)}); }
    else { H[l.to.k].push({l, k:'end', lk:'t' + l.to.n.id + l.col, a:Math.min(l.gxx, l.tx), b:Math.max(l.gxx, l.tx)}); if(l.mode !== 'side') H[l.from.k + 1].push({l, k:'out', lk:'o' + l.from.n.id + l.g + l.col + l.to.n.id, a:Math.min(l.px, l.gxx), b:Math.max(l.px, l.gxx)}); }
  });
  H.forEach((h, k) => { h.sort((a, b) => (a.k === 'out' ? 0 : 1) - (b.k === 'out' ? 0 : 1)); const o = h.filter(x => x.k === 'out'), e = h.filter(x => x.k === 'end'); const n1 = lanes(o, x => x.a - 4, x => x.b + 4), n2 = lanes(e, x => x.a - 4, x => x.b + 4); o.forEach(x => x.l.ho = x.lane); e.forEach(x => x.l.he = x.lane + n1); need[k] = n1 + n2; });
  const tops = [], base = wide ? 46 : 38; let y = 6; ranks.forEach((_, k) => { y += k ? base + Math.max(0, need[k]-1)*7 : 0; tops[k] = y; y += Math.max(...boxes.filter(b => b.k === k).map(b => b.h)); });
  const bots = tops.map((t, k) => t + Math.max(...boxes.filter(b => b.k === k).map(b => b.h)));
  boxes.forEach(b => { b.y = tops[b.k]; b.e.style.top = b.y + 'px'; });
  const tail = 12 + (H[ranks.length].length ? 30 : 0); world.style.height = y + tail + 'px'; svg.setAttribute('width', W); svg.setAttribute('height', y + tail);
  const laneY = (k, i) => (k ? bots[k-1] : 0) + 15 + i*7;
  let d = '';
  const paths = {};
  L.forEach(l => {
    const P = [], a = l.from, t = l.to, ty = t.y - 7;
    if(l.mode === 'side'){ const right = l.gxx > a.x + a.w/2; P.push([right ? a.x + a.w : a.x, a.y + l.ey]); P.push([l.gxx, a.y + l.ey]); }
    else if(l.mode === 'slip'){ P.push([l.px > l.ex1 ? l.ex1 : l.ex0, a.y + l.ey]); P.push([l.px, a.y + l.ey]); }
    else { const fy = a.y + a.h; P.push([l.px, fy]); }
    if(l.direct){ if(Math.abs(l.px - l.tx) > 1){ const h = laneY(t.k, l.he); P.push([l.px, h],[l.tx, h]); } }
    else { if(l.mode !== 'side'){ const h = laneY(a.k + 1, l.ho); P.push([l.px, h],[l.gxx, h]); } const h = laneY(t.k, l.he); P.push([l.gxx, h],[l.tx, h]); }
    P.push([l.tx, ty]);
    const q = P.filter((p, i) => !i || Math.abs(p[0]-P[i-1][0]) + Math.abs(p[1]-P[i-1][1]) > .5);
    let s = 'M' + q[0].map(f1).join(' ');
    for(let i=1; i<q.length; i++){ const p = q[i], n = q[i+1]; if(!n){ s += 'L' + p.map(f1).join(' '); break; }
      const o = q[i-1], r = Math.min(8, dist(o, p)/2, dist(p, n)/2), u = toward(p, o, r), v = toward(p, n, r); s += 'L' + u.map(f1).join(' ') + 'Q' + p.map(f1).join(' ') + ' ' + v.map(f1).join(' '); }
    paths[l.key] = l;
    d += '<path class="ln ' + l.col + '" data-k="' + l.key + '" d="' + s + '"/><path class="ah ' + l.col + '" data-k="' + l.key + '" d="M' + f1(l.tx) + ' ' + f1(t.y - 1) + 'l-5 -9h10z"/>';
  });
  svg.innerHTML = d; laid = {B, L:paths, W};
  tok = document.createElement('div'); tok.id = 'fcTok'; tok.innerHTML = '<svg viewBox="0 0 100 100"><path d="' + SHAPE[20] + '"/></svg>'; world.append(tok);
  world.classList.toggle('traffic', mode === 'traffic'); if(mode === 'traffic') weigh();
}
const f1 = v => Math.round(v*10)/10, dist = (a, b) => Math.abs(a[0]-b[0]) + Math.abs(a[1]-b[1]), toward = (p, o, r) => { const L = dist(p, o) || 1; return [p[0] + (o[0]-p[0])/L*r, p[1] + (o[1]-p[1])/L*r]; };
const pathsFor = (n, r, col, to) => $$('.ln,.ah', svg).filter(p => { const k = p.dataset.k.split('|'); return k[0] === n && +k[1] === r && (k[2] === 'any' || col === null || k[2] === col) && (!to || k.slice(3).join('|') === to); });

/* ---------- where games go ---------- */
async function data(){ if(runs && runs.id === id) return runs; const r = await (window.FLOW_RUNS = window.FLOW_RUNS || fetch('/games/flow/runs.json?v=2').then(r => r.json())); runs = Object.assign({id}, r[id]); return runs; }
function weigh(){
  $$('.ln', svg).forEach(p => { const k = p.dataset.k.split('|'); if(k[0] === 'un') return; const to = k.slice(3).join('|'); let v = 0; (k[2] === 'any' ? ['ok','no'] : [k[2]]).forEach(c => v += runs.flow[k[0] + '|' + k[1] + '|' + c + '|' + to] || 0); const q = v/runs.games; p.style.strokeWidth = (.8 + 9*Math.sqrt(q)).toFixed(1); p.style.opacity = q ? .75 : .18; });
}

/* ---------- top of the page ---------- */
const gameURL = () => C.play;
function head(){
  const ends = C.nodes.filter(n => n.kind === 'end'), have = got();
  $('#fcTop').innerHTML = '<div><h2>' + C.icon + ' ' + esc(C.name) + '</h2><p>' + esc(C.gist) + '</p><p class="rule">' + esc(C.rule) + (C.baseNote ? ' ' + esc(C.baseNote) : '') + '</p><a class="go" href="' + gameURL() + '">Play the game \u2192</a></div>' +
    '<div class="fcEnds"><h3>' + ends.length + ' endings. Tap one to see what it takes.</h3><ul>' + ends.map(n => '<li><button data-end="' + n.id + '" aria-pressed="false" class="' + n.mood + '"><span class="dot"></span><span>' + esc(n.name) + '</span><span class="p">' + (have.includes(n.id.slice(4)) ? '\u2605 found' : n.never ? 'no way there' : '') + '</span></button></li>').join('') + '</ul></div>';
  $('#fcAlways').innerHTML = C.always.length ? '<div><b>At any moment</b>' + C.always.map(a => '<span>' + esc(a[0]) + ' <button class="to" data-to="' + bare(a[1]) + '">\u2192 ' + esc(at[bare(a[1])].name) + '</button></span>').join('') + '</div>' : '';
}
function dock(){
  const p = pickOf[id], f = flagOf[id];
  $('#fcDock .in').innerHTML = '<button class="open" aria-expanded="' + $('#fcDock').classList.contains('show') + '">Odds for: ' + esc(C.pick.map((g, i) => g.opts[p[i]][1]).join(', ')) + '</button><div class="set">' +
    C.pick.map((g, i) => '<label>' + esc(g.name) + ' <select data-pick="' + i + '">' + g.opts.map((o, j) => '<option value="' + j + '"' + (j === p[i] ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>').join('') +
    (C.counts || []).map(([k, name, v, w]) => '<label>' + esc(name) + ' <select data-count="' + k + '">' + v.map((x, j) => '<option value="' + x + '"' + (x === S[k] ? ' selected' : '') + '>' + esc(w[j]) + '</option>').join('') + '</select></label>').join('') +
    (C.flags || []).map(([k, name]) => '<label class="sw"><input type="checkbox" data-flag="' + k + '"' + (f[k] ? ' checked' : '') + '>' + esc(name) + '</label>').join('') +
    '</div><button class="traffic sp" aria-pressed="' + (mode === 'traffic') + '">Where games go</button><button class="main watch">\u25b6 Watch a game</button>';
}
function draw(){ S = stats(); layout(); clearRoute(); dock(); }
async function show(which, quiet){
  stop(); id = F[which] ? which : ORDER[0]; C = F[id]; at = {}; C.nodes.forEach(n => at[n.id] = n); if(runs && runs.id !== id) runs = null;
  $('#fc').style.setProperty('--ac', getComputedStyle(document.documentElement).getPropertyValue(id === 'offline-protocol' ? '--sky' : id === 'railroad-valley' ? '--ochre' : '--rust') || C.accent);
  $$('.fcTabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.g === id)); if(mode === 'traffic') await data().catch(() => mode = '');
  head(); draw(); clearRoute(); if(!quiet) history.replaceState(null, '', '#' + id);
}

/* ---------- getting about ---------- */
function flyTo(nid, hold){ const b = laid.B[nid]; if(!b) return; const r = b.e.getBoundingClientRect(), top = r.top + scrollY, vh = innerHeight - ($('#fcDock').offsetHeight || 0), hd = headH(); scrollTo({top:Math.max(0, r.height > vh - hd - 30 ? top - hd - 14 : top - hd - (vh - hd - r.height)/2), behavior:still ? 'auto' : 'smooth'}); if(!hold){ b.e.classList.add('now'); setTimeout(() => b.e.classList.remove('now'), 1500); } }
const headH = () => { const h = $('header'); return h && getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0; };
function route(eid){
  stop(); const n = at[eid]; clearRoute(); world.classList.add('route'); laid.B[eid].e.classList.add('on'); const by = [];
  (n.needs || []).forEach(([nid, k, res]) => { const ri = at[nid].rows.findIndex(r => list(r.k).includes(k)), r = at[nid].rows[ri]; laid.B[nid].e.classList.add('on'); $('.rw[data-r="' + ri + '"]', laid.B[nid].e).classList.add('key'); pathsFor(nid, ri, res || null).forEach(p => { const to = p.dataset.k.split('|').slice(3).join('|'); if(!/^end:/.test(to) || to === eid) p.classList.add('on'); });
    let g = by.find(x => x.nid === nid); if(!g) by.push(g = {nid, t:[]}); g.t.push(r.t + (res === 'ok' ? ' \u2713' : res === 'no' ? ' \u2717' : '')); });
  $$('.fcEnds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.end === eid));
  $('#fcDock .in').innerHTML = '<div class="fcRoute"><p><b>' + esc(n.name) + '.</b> ' + esc(n.text) + '</p>' + (by.length ? '<ol>' + by.map(g => '<li><button class="to" data-to="' + g.nid + '">' + esc(at[g.nid].name) + '</button>' + esc(g.t.join(', or ')) + '</li>').join('') + '</ol>' : '') + '<button class="clear">Show the whole chart</button></div>';
  if(by.length) flyTo(by[0].nid);
}
function clearRoute(){ world.classList.remove('route'); $$('.on,.key', world).forEach(e => e.classList.remove('on','key')); $$('.fcEnds button').forEach(b => b.setAttribute('aria-pressed','false')); }

/* ---------- watching a real game ---------- */
async function watch(){
  const d = await data().catch(() => null); if(!d) return; clearRoute();
  const bag = d.runs, last = play && play.run; let run; do run = bag[Math.floor(Math.random()*bag.length)]; while(bag.length > 1 && run === last);
  stop(); pickOf[id] = C.pick.map((g, i) => Math.max(0, g.opts.findIndex(o => o[0] === run.who[i]))); S = stats(); layout();
  play = {run, i:0, on:true, fast:1, t:0}; world.classList.add('live');
  $('#fcDock').classList.remove('show'); $('#fcDock .in').innerHTML = '<div class="fcPlay"><div class="face">' + dieSVG(20, '') + '</div><div class="say" aria-live="polite"></div><div class="st"></div><div class="bt"><button class="pause">Pause</button><button class="next">Next step</button><button class="fast" aria-pressed="false">Faster</button><button class="watch">Another game</button><button class="quit">Done</button></div></div>';
  const first = run.s[0][0], b = laid.B[first]; place(b.x + b.w/2, b.y + 20); say('A real game, played by the test robot. ' + C.pick.map((g, i) => g.name + ': ' + g.opts[pickOf[id][i]][1]).join('. ') + '.', ''); b.e.classList.add('now'); flyTo(first, true); wait(1900, step);
}
const place = (x, y) => { tok.style.transform = 'translate(' + x + 'px,' + y + 'px)'; tok.at = [x, y]; };
const say = (h, st) => { $('.fcPlay .say').innerHTML = h; $('.fcPlay .st').textContent = st; };
function wait(ms, fn){ if(!play) return; clearTimeout(play.t); play.then = fn; if(play.on) play.t = setTimeout(() => { if(play) fn(); }, ms/play.fast); }
function stop(){ if(!play) return; clearTimeout(play.t); cancelAnimationFrame(play.raf); play = null; world.classList.remove('live'); $$('.now,.on', world).forEach(e => e.classList.remove('now','on')); dock(); }
function step(){
  const p = play, st = p.run.s[p.i]; if(!st) return finish(); const [nid, ri, res, to, line, roll] = st, n = at[nid], r = ri >= 0 ? n.rows[ri] : null, b = laid.B[nid];
  $$('.now,.on', world).forEach(e => e.classList.remove('now','on')); b.e.classList.add('now'); const el = ri >= 0 ? $('.rw[data-r="' + ri + '"]', b.e) : null; if(el) el.classList.add('now');
  const again = p.i && p.run.s[p.i-1][0] === nid; if(!again) flyTo(nid, true); else if(el) keep(el);
  const face = $('.fcPlay .face'); face.className = 'face';
  if(!r){ face.innerHTML = ''; say(esc(n.name) + '.', line); return wait(500, () => move(st)); }
  if(!roll){ face.innerHTML = ''; say(esc(n.name) + ': <b>' + esc(r.t) + '</b>', line); return wait(again ? 900 : 1500, () => move(st)); }
  const pc = roll[0] === 100, die = roll[0], shown = roll[1], need = pc ? roll[2] : roll[3], total = pc ? shown : roll[1] + roll[2];
  say(esc(n.name) + ': <b>' + esc(r.t) + '</b>. Needs ' + need + (pc ? ' or under.' : ' or more.'), line);
  let k = 0; const spin = () => { if(play !== p) return; if(k++ < (still ? 0 : again ? 4 : 9)){ face.innerHTML = dieSVG(die, 1 + Math.floor(Math.random()*die)); p.t = setTimeout(spin, 70/p.fast); return; }
    face.innerHTML = dieSVG(die, shown); face.classList.add(res ? 'hit' : 'miss'); const o = res ? r.ok : r.no;
    say(esc(n.name) + ': <b>' + esc(r.t) + '</b>. ' + (pc ? 'Rolled ' + shown + ', needed ' + need + ' or under' : 'Rolled ' + shown + (roll[2] ? (roll[2] > 0 ? ' + ' + roll[2] : ' \u2212 ' + -roll[2]) + ' = ' + total : '') + ', needed ' + need) + '. ' + (res ? 'Made it.' : 'Missed.') + (o[1] ? ' ' + esc(o[1]) : ''), line); wait(again ? 900 : 1900, () => move(st)); };
  p.t = setTimeout(spin, 250/p.fast);
}
const keep = el => { const r = el.getBoundingClientRect(), lo = headH() + 10, hi = innerHeight - $('#fcDock').offsetHeight - 10; if(r.top < lo || r.bottom > hi) scrollBy({top:r.top < lo ? r.top - lo : r.bottom - hi, behavior:still ? 'auto' : 'smooth'}); };
function move(st){
  const p = play, [nid, ri, res, to] = st; p.i++; if(to === nid) return step();
  const col = ri < 0 ? 'to' : res === null ? 'to' : res ? 'ok' : 'no', ps = pathsFor(nid, ri, col, to), ln = ps.find(e => e.classList.contains('ln')), t = laid.B[to]; if(!t) return step();
  ps.forEach(e => e.classList.add('on')); const end = [t.x + t.w/2, t.y + 22], from = tok.at || end;
  if(still){ place(...end); return wait(400, step); }
  const len = ln ? ln.getTotalLength() : 0, T = Math.min(1500, 450 + (len || dist(from, end))*.75)/p.fast, t0 = performance.now(), a = ln ? ln.getPointAtLength(0) : null; let seen = false;
  const f = now => { if(play !== p) return; const u = Math.min(1, (now - t0)/T), e = u < .5 ? 2*u*u : 1 - Math.pow(-2*u + 2, 2)/2; if(ln){ const q = ln.getPointAtLength(len*e); place(q.x, q.y); } else place(from[0] + (end[0]-from[0])*e, from[1] + (end[1]-from[1])*e - Math.sin(e*Math.PI)*40); if(!seen && u > .25){ seen = true; flyTo(to, true); } if(u < 1) p.raf = requestAnimationFrame(f); else { place(ln ? tok.at[0] : end[0], end[1]); wait(120, step); } };
  p.raf = requestAnimationFrame(f);
}
function finish(){ const e = at['end:' + play.run.end], b = laid.B[e.id]; $$('.now', world).forEach(x => x.classList.remove('now')); b.e.classList.add('now'); flyTo(e.id, true); $('.fcPlay .face').innerHTML = ''; say('The end: <b>' + esc(e.name) + '</b>. ' + esc(e.text), play.run.s.length + ' steps' + (runs.ends[play.run.end] ? '. Picking at random, ' + pct(runs.ends[play.run.end]/runs.games) + ' of games end here.' : '')); $('.fcPlay .pause').disabled = $('.fcPlay .next').disabled = true; }

/* ---------- wiring ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-to]'); if(!b || !$('#fc').contains(b)) return;
  if(b.dataset.g) return show(b.dataset.g);
  if(b.dataset.to){ if(play) stop(); return flyTo(b.dataset.to); }
  if(b.dataset.end) return b.getAttribute('aria-pressed') === 'true' ? (clearRoute(), dock()) : route(b.dataset.end);
  if(b.classList.contains('k-end')) return route(b.dataset.id);
  if(b.classList.contains('clear')){ clearRoute(); return dock(); }
  if(b.classList.contains('open')){ $('#fcDock').classList.toggle('show'); return b.setAttribute('aria-expanded', $('#fcDock').classList.contains('show')); }
  if(b.classList.contains('traffic')){ if(mode === 'traffic'){ mode = ''; return draw(); } return data().then(() => { mode = 'traffic'; clearRoute(); draw(); }).catch(() => {}); }
  if(b.classList.contains('watch')) return watch();
  if(b.classList.contains('quit')) return stop();
  if(b.classList.contains('pause')){ play.on = !play.on; b.textContent = play.on ? 'Pause' : 'Go on'; if(play.on && play.then) wait(200, play.then); else clearTimeout(play.t); return; }
  if(b.classList.contains('next')){ play.on = false; $('.fcPlay .pause').textContent = 'Go on'; clearTimeout(play.t); cancelAnimationFrame(play.raf); const st = play.run.s[play.i]; if(play.then === step || !st) step(); else { const t = laid.B[st[3]]; play.i++; if(t){ place(t.x + t.w/2, t.y + 22); } step(); } return; }
  if(b.classList.contains('fast')){ play.fast = play.fast === 1 ? 2.6 : 1; return b.setAttribute('aria-pressed', play.fast > 1); }
});
document.addEventListener('change', e => { const t = e.target; if(!t.closest || !t.closest('#fcDock')) return; const y = scrollY;
  if(t.dataset.pick !== undefined) pickOf[id][+t.dataset.pick] = +t.value; else if(t.dataset.flag) flagOf[id][t.dataset.flag] = t.checked; else if(t.dataset.count) flagOf[id][t.dataset.count] = +t.value; else return;
  const key = t.dataset.pick !== undefined ? '[data-pick="' + t.dataset.pick + '"]' : t.dataset.flag ? '[data-flag="' + t.dataset.flag + '"]' : '[data-count="' + t.dataset.count + '"]'; draw(); scrollTo(0, y); const f = $('#fcDock ' + key); if(f) f.focus({preventScroll:true}); });
let rt, lw = innerWidth; addEventListener('resize', () => { if(innerWidth === lw) return; lw = innerWidth; clearTimeout(rt); rt = setTimeout(() => { stop(); draw(); }, 160); });
addEventListener('beforeprint', () => { stop(); world.parentElement.style.width = '1040px'; draw(); }); addEventListener('afterprint', () => { world.parentElement.style.width = ''; draw(); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if(F[h] && h !== id) show(h, true); });
new MutationObserver(() => { if(C) show(id, true); }).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
world = $('#fcWorld'); $('.fcTabs').innerHTML = ORDER.map(k => '<button role="tab" data-g="' + k + '">' + F[k].icon + ' ' + esc(F[k].name) + '</button>').join('');
const start = () => show(location.hash.slice(1), true); start(); if(document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if(!play) draw(); });
window.fcDebug = {get laid(){ return laid; }, get play(){ return play; }, watch, step, route, show, stop};
})();
