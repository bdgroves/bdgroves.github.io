// The long way to Key West: this year's miles on foot and by bike, laid along one real
// road route from Seattle, with a stop about every 65 miles. Data: /data/key-west.json,
// built by scripts/key-west/. Called from renderYTD in outside.html.
// Try any distance with /outside.html?miles=1300
(function () {
  let data;
  const load = () => data || (data = fetch('/data/key-west.json?v=1').then(r => { if (!r.ok) throw 0; return r.json(); }));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n = v => Math.round(v).toLocaleString('en-US');
  const call = s => esc(s.a || s.n);       // the stop's name inside a sentence
  const miles = v => `${n(v)} ${Math.round(v) === 1 ? 'mile' : 'miles'}`;

  function spot(d, mi) {              // where a mile falls on the drawn road
    const r = d.route;
    for (let i = 1; i < r.length; i++) if (mi <= r[i][2]) {
      const a = r[i - 1], b = r[i], t = (mi - a[2]) / ((b[2] - a[2]) || 1);
      return { x: a[0] + t * (b[0] - a[0]), y: a[1] + t * (b[1] - a[1]), i };
    }
    const z = r[r.length - 1]; return { x: z[0], y: z[1], i: r.length };
  }
  const line = pts => 'M' + pts.map(p => p[0] + ' ' + p[1]).join('L');

  // el: where to draw. o: { miles, emoji, updated, last: {year, miles} }
  async function draw(el, o) {
    const d = await load(), S = d.stops, end = d.miles;
    const mi = Math.max(0, o.miles), on = Math.min(mi, end), here = spot(d, on);
    let at = 0; S.forEach((s, i) => { if (s.m <= mi + .5) at = i; });
    const next = S[at + 1], left = end - mi;
    const done = d.route.slice(0, here.i).concat([[+here.x.toFixed(1), +here.y.toFixed(1)]]);

    // The words under the map
    const day = new Date(o.updated || Date.now()), jan1 = new Date(day.getFullYear(), 0, 1), days = (day - jan1) / 864e5;
    let say;
    if (left <= 0) say = left > -1 ? '<b>Made it to Key West!</b>' : `<b>Made it to Key West</b>, and ${miles(-left)} back.`;
    else if (mi < .5) say = `A new year, so I’m back in Seattle. <b>${n(end)} miles to go</b>, and ten a day would do it.`;
    else {
      const past = mi - S[at].m;
      say = `${past < 1 ? `Right at <b>${call(S[at])}</b>.` : `${miles(past)} past <b>${call(S[at])}</b>.`} Next up: <b>${call(next)}</b>, in ${miles(next.m - mi)}. ${n(left)} to go.`;
      if (days >= 14) {
        const eta = new Date(jan1.getTime() + end / (mi / days) * 864e5);
        say += ` At this pace I’d roll in around ${eta.toLocaleDateString('en-US', eta - day < 3e10 ? { month: 'long', day: 'numeric', year: 'numeric' } : { month: 'long', year: 'numeric' })}.`;
      }
    }
    const L = o.last && o.last.miles > 0 && o.last.year === day.getFullYear() - 1 ? o.last : null;
    let was = '', flag = '';
    if (L) {
      const lm = Math.min(L.miles, end), p = spot(d, lm); let j = 0; S.forEach((s, i) => { if (s.m <= lm) j = i; });
      was = `<div class="ms-small">🏁 My ${n(L.miles)} miles in ${L.year} would have got me ${L.miles >= end ? 'all the way there' : `to just past ${call(S[j])} in ${esc(S[j].p)}, ${miles(end - lm)} short`}.</div>`;
      flag = `<span class="kw-flag" style="left:${p.x / d.w * 100}%;top:${p.y / d.h * 100}%" title="Where ${L.year} got me">🏁</span>`;
    }

    // Distance marks every 500 miles, set beside the road
    const side = { 1500: 'up', 2500: 'left', 3000: 'left', 3500: 'right' }; let marks = '';
    for (let m = 500; m < end; m += 500) { const p = spot(d, m); marks += `<span class="kw-mark${m % 1000 ? ' kw-half' : ''}${side[m] ? ' kw-' + side[m] : ''}" style="left:${p.x / d.w * 100}%;top:${p.y / d.h * 100}%">${n(m)}</span>`; }

    el.innerHTML = `<div class="kw-grid"><div class="kw-road">
      <div class="kw-map" title="Tap anywhere along the road">
        <svg viewBox="0 0 ${d.w} ${d.h}" role="img" aria-label="Map of the road from Seattle to Key West, ${Math.round(on / end * 100)} percent done">
          <path class="kw-land" d="${d.land}"/><path class="kw-inner" d="${d.inner}"/>
          <path class="kw-ahead" d="${line(d.route)}"/>${mi >= .5 ? `<path class="kw-done" d="${line(done)}"/>` : ''}
          ${S.map((s, i) => `<circle class="kw-dot${i <= at ? ' kw-past' : ''}" cx="${s.x}" cy="${s.y}"/>`).join('')}
          <circle class="kw-ring" r="9"/>
        </svg>${marks}${flag}<span class="kw-me" style="left:${here.x / d.w * 100}%;top:${here.y / d.h * 100}%">${o.emoji || '🏃'}</span>
      </div>
      <div class="ms-line">${say}</div>${was}</div>
      <div class="kw-here"><div class="kw-stop" aria-live="polite"></div>
      <div class="kw-nav"><button type="button" class="kw-prev" aria-label="Stop before">‹</button><button type="button" class="kw-back"></button><button type="button" class="kw-next" aria-label="Stop after">›</button></div></div>
      <div class="kw-more">
      <details class="ms-how kw-all"><summary>All ${S.length} stops</summary><ol>${S.map((s, i) => `<li><button type="button" data-i="${i}"><i>${n(s.m)}</i><span>${esc(s.n)}<small>${esc(s.p)}</small></span>${i <= at ? '<em>✓</em>' : ''}</button></li>`).join('')}</ol></details>
      <details class="ms-how"><summary>How it’s measured</summary>
        <p>Every mile I run or ride this year, laid along one real road route from Seattle to Key West. It’s the scenic way, ${n(end)} miles by the interstates with a few detours. The quickest way is ${n(d.quickest)}. The count starts over every January.</p>
        <p>The facts come from <a href="https://en.wikipedia.org/" target="_blank" rel="noopener">Wikipedia</a>, and each stop links to its article. The pictures are from Wikimedia Commons, cropped to fit. The route is from OpenStreetMap, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>.</p></details></div></div>`;

    const $ = q => el.querySelector(q), box = $('.kw-stop'), ring = $('.kw-ring'), back = $('.kw-back');
    let cur = -1;
    function show(i, moved) {
      i = Math.max(0, Math.min(S.length - 1, i)); if (i === cur) return; cur = i;
      const s = S[i], gap = s.m - mi;
      const tag = i === at ? (i === 0 && mi < .5 ? 'The starting line' : left <= 0 ? 'The finish line' : -gap < 10 ? 'Where I am now' : 'Last stop I passed') : i < at ? 'Passed it' : `Still ${miles(gap)} away`;
      box.innerHTML = `
        <div class="kw-pic"><img src="/images/key-west/${s.i}.webp" width="960" height="600" alt="${esc(s.n)}, ${esc(s.p)}"${moved ? '' : ' loading="lazy"'}><span>Mile ${n(s.m)}</span></div>
        <div class="kw-tag${i === at ? ' kw-now' : ''}">${tag}${s.s ? ' · a side trip' : ''}</div>
        <div class="kw-name">${esc(s.n)} <small>${esc(s.p)}</small></div>
        <p>${esc(s.t)}</p>
        <div class="kw-src"><a href="${esc(s.w)}" target="_blank" rel="noopener">More on Wikipedia ↗</a><span>Photo: <a href="${esc(s.g)}" target="_blank" rel="noopener">${esc(s.c)}</a>, ${s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.l)}</a>` : esc(s.l.toLowerCase())}</span></div>`;
      ring.setAttribute('cx', s.x); ring.setAttribute('cy', s.y);
      $('.kw-prev').disabled = i === 0; $('.kw-next').disabled = i === S.length - 1;
      back.textContent = i === at ? `Stop ${i + 1} of ${S.length}` : 'Back to where I am'; back.disabled = i === at;
      if (moved && S[i + 1]) new Image().src = `/images/key-west/${S[i + 1].i}.webp`;
    }
    $('.kw-prev').onclick = () => show(cur - 1, 1); $('.kw-next').onclick = () => show(cur + 1, 1); back.onclick = () => show(at, 1);
    $('.kw-map').onclick = e => {
      const r = $('svg').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * d.w, y = (e.clientY - r.top) / r.height * d.h;
      let b = 0, bd = 1e9; S.forEach((s, i) => { const q = (s.x - x) ** 2 + (s.y - y) ** 2; if (q < bd) { bd = q; b = i; } }); show(b, 1);
    };
    $('.kw-all ol').onclick = e => { const b = e.target.closest('button'); if (!b) return; show(+b.dataset.i, 1); $('.kw-map').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    show(at);
  }
  window.KeyWest = { draw, load };
})();
