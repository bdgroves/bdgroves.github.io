/* Outside page: what's on now.
   One list of seasons decides three things on /outside.html:
     1. the big "On now" card and the three "Coming up" cards at the top
     2. which team blocks are open and which rest in one line at the bottom
     3. nothing else. Scores and results still come from the page's own loaders,
        which hand a live line to the cards with OS.line(id, text).

   Dates are MM-DD (every year) or YYYY-MM-DD (one edition; change these when a
   new edition is announced). `lead` = days before the start it may take the big
   card. When several are on, the highest `rank` gets the big card.
   Pictures show whole, 16:9: images/features/<img>.jpg.
   Preview any day of the year: /outside.html?on=2027-07-10                    */
window.OS = (function () {
  const IMG = '/img-opt/images/features/';
  const SEASONS = [
    { id: 'dakar', rank: 90, lead: 21, tail: 2, start: '2027-01-09', end: '2027-01-23', kicker: 'Portugal → Morocco', name: 'Dakar Rally', img: 'dakar-2027', href: '/dakar-2027.html', cta: 'Stage tracker',
      text: 'Back in Africa for the first time since 2007. Twelve stages from the Algarve to Marrakech, trucks and all.', short: 'Twelve stages, Algarve to Marrakech' },
    { id: 'tdu', rank: 80, lead: 7, tail: 1, start: '2027-01-19', end: '2027-01-24', kicker: 'South Australia', name: 'Tour Down Under', img: 'tdu-2027', href: '/tdu-2027.html', cta: 'Stage guide',
      text: 'Bike racing in the summer sun while we sit in the rain. Six days around Adelaide, with Willunga Hill on the Saturday.', short: 'Six days of summer around Adelaide' },
    { id: 'strade', group: 'oneday', rank: 72, lead: 3, tail: 1, start: '2027-03-06', end: '2027-03-06', kicker: 'Tuscany', name: 'Strade Bianche', img: 'race-strade', href: '/classics-2027.html?stage=strade', cta: 'Race map',
      text: 'White gravel roads through the hills, and a finish in the square in Siena.', short: 'White gravel roads to Siena' },
    { id: 'sanremo', group: 'oneday', rank: 74, lead: 4, tail: 1, start: '2027-03-20', end: '2027-03-20', kicker: 'Pavia → Sanremo', name: 'Milan–San Remo', img: 'race-sanremo', href: '/classics-2027.html?stage=sanremo', cta: 'Race map',
      text: 'The longest one-day race of the year. Six hours along the way to one small hill.', short: 'Six hours, then the Poggio' },
    { id: 'flanders', group: 'oneday', rank: 78, lead: 4, tail: 1, start: '2027-04-04', end: '2027-04-04', kicker: 'Belgium', name: 'Tour of Flanders', img: 'race-flanders', href: '/classics-2027.html?stage=flanders', cta: 'Race map',
      text: 'Short, steep, cobbled hills, over and over, and all of Belgium on the roadside.', short: 'Short, steep and cobbled' },
    { id: 'roubaix', group: 'oneday', rank: 79, lead: 4, tail: 1, start: '2027-04-11', end: '2027-04-11', kicker: 'Northern France', name: 'Paris–Roubaix', img: 'race-roubaix', href: '/classics-2027.html?stage=roubaix', cta: 'Race map',
      text: 'The Hell of the North. Old cobbles, farm tracks and a finish in the velodrome.', short: 'The Hell of the North' },
    { id: 'liege', group: 'oneday', rank: 77, lead: 4, tail: 1, start: '2027-04-25', end: '2027-04-25', kicker: 'The Ardennes', name: 'Liège–Bastogne–Liège', img: 'race-liege', href: '/classics-2027.html?stage=liege', cta: 'Race map',
      text: 'The oldest of them all. South to Bastogne, then hill after hill all the way home.', short: 'The oldest one, all hills' },
    { id: 'spring', group: 'baseball', rank: 60, lead: 7, start: '02-15', end: '03-24', kicker: 'Baseball', name: 'Mariners spring training', img: 'edgar', href: '/EDGAR', cta: 'Open EDGAR',
      text: 'Pitchers and catchers report, and it feels like the sun might come back.', short: 'Pitchers and catchers report' },
    { id: 'mariners', group: 'baseball', rank: 45, lead: 3, start: '03-25', end: '09-28', kicker: 'Baseball', name: 'Mariners season', img: 'edgar', href: '/EDGAR', cta: 'Open EDGAR',
      text: 'The Mariners in one line, the AL West race and the Rainiers, rebuilt every night.', short: 'Every night, all summer' },
    { id: 'omloop', group: 'oneday', rank: 66, lead: 2, tail: 1, start: '2027-02-27', end: '2027-02-27', kicker: 'Belgium', name: 'Omloop Het Nieuwsblad', img: 'race-omloop', href: '/classics-2027.html?stage=omloop', cta: 'Race map',
      text: 'The cobbles are back. Opening weekend in Flanders, with the old Muur and Bosberg finish.', short: 'Opening weekend on the cobbles' },
    { id: 'parisnice', rank: 71, lead: 3, tail: 1, start: '2027-03-07', end: '2027-03-14', kicker: 'France', name: 'Paris–Nice', img: 'paris-nice-2027', href: '/paris-nice-2027.html', cta: 'Stage guide',
      text: 'The Race to the Sun. Eight days from Paris to the beach, with the old Col d’Èze time trial back.', short: 'The Race to the Sun' },
    { id: 'tirreno', rank: 70, lead: 3, tail: 1, start: '2027-03-08', end: '2027-03-14', kicker: 'Italy', name: 'Tirreno–Adriatico', img: 'tirreno-2027', href: '/tirreno-2027.html', cta: 'Stage guide',
      text: 'The race of the two seas: gravel at San Gimignano and a first finish in San Marino.', short: 'From one sea to the other' },
    { id: 'catalunya', rank: 68, lead: 3, tail: 1, start: '2027-03-22', end: '2027-03-28', kicker: 'Catalonia', name: 'Volta a Catalunya', img: 'catalunya-2027', href: '/catalunya-2027.html', cta: 'Stage guide',
      text: 'The Costa Brava, three finishes at the top of something, and laps of Montjuïc in Barcelona.', short: 'Costa Brava to Barcelona' },
    { id: 'e3', group: 'oneday', rank: 69, lead: 2, tail: 1, start: '2027-03-26', end: '2027-03-26', kicker: 'Belgium', name: 'E3 Saxo Classic', img: 'race-e3', href: '/classics-2027.html?stage=e3', cta: 'Race map',
      text: 'The little Tour of Flanders. Same hills, nine days early.', short: 'The little Tour of Flanders' },
    { id: 'fields', group: 'oneday', rank: 69, lead: 2, tail: 1, start: '2027-03-28', end: '2027-03-28', kicker: 'Belgium', name: 'In Flanders Fields', img: 'race-fields', href: '/classics-2027.html?stage=fields', cta: 'Race map',
      text: 'You may know it as Gent–Wevelgem. Coast wind, dirt roads and the Kemmelberg.', short: 'Wind, dirt roads and the Kemmelberg' },
    { id: 'dwars', group: 'oneday', rank: 69, lead: 2, tail: 1, start: '2027-03-31', end: '2027-03-31', kicker: 'Belgium', name: 'Dwars door Vlaanderen', img: 'race-dwars', href: '/classics-2027.html?stage=dwars', cta: 'Race map',
      text: 'The Wednesday race, four days before the Tour of Flanders. Sixteen hills this year.', short: 'The Wednesday before Flanders' },
    { id: 'itzulia', rank: 68, lead: 3, tail: 1, start: '2027-04-05', end: '2027-04-10', kicker: 'Basque Country', name: 'Itzulia Basque Country', img: 'itzulia-2027', href: '/itzulia-2027.html', cta: 'Stage guide',
      text: 'Six days of short, steep roads and the loudest fans in cycling.', short: 'Six steep days in the Basque hills' },
    { id: 'amstel', group: 'oneday', rank: 66, lead: 2, tail: 1, start: '2027-04-18', end: '2027-04-18', kicker: 'Netherlands', name: 'Amstel Gold Race', img: 'race-amstel', href: '/classics-2027.html?stage=amstel', cta: 'Race map',
      text: 'Thirty-three little hills in the one corner of the Netherlands that isn’t flat.', short: 'Thirty-three little hills' },
    { id: 'fleche', group: 'oneday', rank: 66, lead: 2, tail: 1, start: '2027-04-21', end: '2027-04-21', kicker: 'The Ardennes', name: 'La Flèche Wallonne', img: 'race-fleche', href: '/classics-2027.html?stage=fleche', cta: 'Race map',
      text: 'Three times up the Mur de Huy, and the third time is the finish.', short: 'Three times up the Wall' },
    { id: 'romandie', rank: 68, lead: 3, tail: 1, start: '2027-04-27', end: '2027-05-02', kicker: 'Switzerland', name: 'Tour de Romandie', img: 'romandie-2027', href: '/romandie-2027.html', cta: 'Stage guide',
      text: 'A last hard week in Switzerland before the Giro.', short: 'A last week before the Giro' },
    { id: 'eschborn', group: 'oneday', rank: 66, lead: 2, tail: 1, start: '2027-05-02', end: '2027-05-02', kicker: 'Germany', name: 'Eschborn–Frankfurt', img: 'race-eschborn', href: '/classics-2027.html?stage=eschborn', cta: 'Race map',
      text: 'Over the Feldberg two times, then back to the towers of Frankfurt.', short: 'Hills behind the banks' },
    { id: 'giro', rank: 75, lead: 5, tail: 1, start: '2027-05-08', end: '2027-05-30', kicker: 'Italy', name: 'Giro d’Italia', img: 'giro-2026', href: '/giro-2027.html', cta: 'Stage guide',
      text: 'Trieste to Rome, with the Mortirolo twice, the Gavia and the Zoncolan.', short: 'Trieste to Rome' },
    { id: 'victoria', rank: 95, lead: 6, tail: 3, start: '2027-05-30', end: '2027-05-30', kicker: 'My race · Victoria, BC', name: 'Ironman 70.3 Victoria', img: 'outside', href: '#season', cta: 'Road to Victoria',
      text: 'My turn. A 1.2-mile swim, 56 on the bike and a half marathon to finish.', short: 'My turn: 1.2 · 56 · 13.1' },
    { id: 'suisse', rank: 68, lead: 3, tail: 1, start: '2027-06-16', end: '2027-06-20', kicker: 'Switzerland', name: 'Tour de Suisse', img: 'suisse-2027', href: '/suisse-2027.html', cta: 'Stage guide',
      text: 'West to east across Switzerland, less than two weeks before the Tour de France.', short: 'West to east, before the Tour' },
    { id: 'tour', rank: 90, lead: 7, tail: 1, start: '2027-07-02', end: '2027-07-25', kicker: 'Edinburgh → Paris', name: 'Tour de France', img: 'tdf-2026', href: '/tdf-2027.html', cta: 'Stage guide',
      text: 'It starts in Edinburgh this time, and it has 71 km of time trials.', short: 'Edinburgh to Paris' },
    { id: 'lombardia', group: 'oneday', rank: 72, lead: 4, tail: 1, start: '2027-10-09', end: '2027-10-09', kicker: 'Lake Como', name: 'Il Lombardia', img: 'race-lombardia', href: '/classics-2027.html?stage=lombardia', cta: 'Race map',
      text: 'The race of the falling leaves, and the last big one of the year.', short: 'The race of the falling leaves' },
    { id: 'sonora', rank: 50, lead: 7, start: '08-27', end: '11-05', kicker: 'High school football', name: 'Sonora Wildcats', img: 'team-sonora', href: '#teams', cta: 'Schedule and scores',
      text: 'Friday nights back home in the foothills.', short: 'Friday nights back home' },
    { id: 'plu', rank: 48, lead: 7, start: '09-01', end: '11-14', from: 2027, kicker: 'College soccer · Parkland, WA', name: 'PLU Lutes soccer', img: 'team-plu', href: '#teams', cta: 'Schedule and scores',
      text: 'Our nibling in goal, just down the road.', short: 'Our nibling in goal, down the road' },
    { id: 'cyclassics', group: 'oneday', rank: 66, lead: 2, tail: 1, start: '2027-08-15', end: '2027-08-15', kicker: 'Germany', name: 'Cyclassics Hamburg', img: 'race-cyclassics', href: '/classics-2027.html?stage=cyclassics', cta: 'Race map',
      text: 'A sprinters’ race with one catch: the Waseberg, five times.', short: 'One hill, five times' },
    { id: 'quebec', group: 'oneday', rank: 72, lead: 2, tail: 1, start: '2027-09-10', end: '2027-09-10', kicker: 'Canada', name: 'GP de Québec', img: 'race-quebec', href: '/classics-2027.html?stage=quebec', cta: 'Race map',
      text: 'Laps of the old city, down to the river and back up again.', short: 'Laps of the old city' },
    { id: 'montreal', group: 'oneday', rank: 72, lead: 2, tail: 1, start: '2027-09-12', end: '2027-09-12', kicker: 'Canada', name: 'GP de Montréal', img: 'race-montreal', href: '/classics-2027.html?stage=montreal', cta: 'Race map',
      text: 'Sixteen laps over Mount Royal, on the 2026 world championship roads.', short: 'Mount Royal, 16 times' },
    { id: 'vuelta', rank: 70, lead: 5, tail: 1, start: '2027-09-04', end: '2027-09-26', kicker: 'Spain', name: 'Vuelta a España', img: 'vuelta-2026', href: '#cycling', cta: 'Race card',
      text: 'Three weeks from Santiago de Compostela to Madrid, and always the one with the surprises.', short: 'Santiago to Madrid' },
    { id: 'seahawks', rank: 52, lead: 5, start: '09-09', end: '01-10', kicker: 'NFL', name: 'Seahawks season', img: 'team-seahawks', href: '#teams', cta: 'Scores and standings',
      text: 'Sundays are spoken for.', short: 'Sundays are spoken for' }
  ];

  // Team blocks: open between these days, one quiet line the rest of the year.
  const TEAMS = [
    { block: 'baseball-block', start: '02-15', end: '09-28', rest: '⚾ Mariners & Rainiers', back: 'Back mid-February' },
    { block: 'football-block', start: '08-10', end: '02-15', rest: '🏈 Seahawks, Huskies & Wolf Pack', back: 'Back in August' },
    { block: 'sonora-block', start: '08-15', end: '11-20', rest: '🏈 Sonora Wildcats', back: 'Back in August' },
    { block: 'whitman-block', start: '08-20', end: '12-06', rest: '⚽ PLU & Whitman soccer', back: 'Back in September' }
  ];

  const q = (location.search.match(/[?&]on=(\d{4}-\d{2}-\d{2})/) || [])[1];
  const today = () => { const d = q ? new Date(q + 'T12:00:00') : new Date(); d.setHours(0, 0, 0, 0); return d; };
  const DAY = 86400000, T = today();
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const days = (a, b) => Math.round((b - a) / DAY);
  const at = (y, md) => new Date(y + '-' + md + 'T00:00:00');

  // The edition that is on, or the next one to come. null when a dated edition has passed.
  function window_(s) {
    if (s.start.length > 5) { const a = new Date(s.start + 'T00:00:00'), b = new Date(s.end + 'T00:00:00'); return T <= add(b, s.tail || 0) ? [a, b] : null; }
    for (let y = T.getFullYear() - 1; y < T.getFullYear() + 3; y++) {
      if (s.from && y < s.from) continue;
      const a = at(y, s.start), b = at(s.end < s.start ? y + 1 : y, s.end);
      if (T <= add(b, s.tail || 0)) return [a, b];
    }
    return null;
  }
  const inSeason = t => { const w = window_(t); return !!w && T >= w[0]; };

  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmt = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  function when(e) {
    if (T > e.b) return 'Just finished';
    if (T >= e.a) return +e.a === +e.b ? 'Today' : 'On now';
    const n = days(T, e.a);
    return n === 1 ? 'Tomorrow' : n < 60 ? 'In ' + n + ' days' : fmt(e.a);
  }

  const lines = {};
  let extended = {};                       // a season kept open past its end by a live schedule (the playoffs)
  function draw() {
    const box = document.getElementById('now-cards');
    if (!box) return;
    const all = SEASONS.map(s => { const w = window_(s); return w && { s, a: w[0], b: w[1] }; }).filter(Boolean);
    if (extended.seahawks) all.forEach(e => { if (e.s.id === 'seahawks') { e.a = add(T, -1); e.b = add(T, 1); } });
    const on = e => T >= e.a;
    const lead = all.filter(e => T >= add(e.a, -(e.s.lead || 0))).sort((x, y) => y.s.rank - x.s.rank);
    const byDate = all.slice().sort((x, y) => x.a - y.a);
    const big = lead[0] || byDate[0];
    const small = [...all.filter(e => e !== big && on(e)).sort((x, y) => y.s.rank - x.s.rank), ...byDate.filter(e => e !== big && !on(e))]
      .filter((e, i, l) => !e.s.group || (e.s.group !== big.s.group && l.findIndex(x => x.s.group === e.s.group) === i)).slice(0, 3);   // one card per sport
    const pic = (n, sizes) => `<img src="${IMG}${n}.jpg.w640.webp" srcset="${IMG}${n}.jpg.w640.webp 640w, ${IMG}${n}.jpg.w1600.webp 1600w" sizes="${sizes}" alt="" decoding="async">`;
    const range = e => +e.a === +e.b ? fmt(e.a) : fmt(e.a) + ' – ' + fmt(e.b);
    box.innerHTML =
      `<a class="now-big" href="${big.s.href}"><span class="now-pic">${pic(big.s.img, '(max-width:1000px) 92vw, 720px')}</span>
        <span class="now-body"><span class="now-top"><span class="now-k">${esc(big.s.kicker)}</span><span class="now-when${on(big) && T <= big.b ? ' live' : ''}">${when(big)}</span></span>
        <span class="now-name">${esc(big.s.name)}</span><span class="now-date">${range(big)}</span>
        <span class="now-text">${esc(big.s.text)}</span>
        ${lines[big.s.id] ? `<span class="now-line">${esc(lines[big.s.id])}</span>` : ''}
        <span class="now-cta">${esc(big.s.cta)} →</span></span></a>
      <div class="now-side"><div class="now-label">${small.some(on) ? 'Also on, and coming up' : 'Coming up'}</div><div class="now-row">${small.map(e =>
        `<a class="now-small" href="${e.s.href}"><span class="now-thumb">${pic(e.s.img, '(max-width:700px) 92vw, 360px')}</span><span class="now-sbody"><span class="now-when${on(e) ? ' live' : ''}">${when(e)}</span>
          <span class="now-sname">${esc(e.s.name)}</span><span class="now-stext">${esc(lines[e.s.id] || e.s.short)}</span></span></a>`).join('')}</div></div>`;
    OS.big = big.s.id;
    const j = document.getElementById('jump-now');           // the On now picture at the top of the page
    const swap = (el, n) => { if (el && !el.src.includes('/' + n + '.jpg')) { el.removeAttribute('srcset'); el.src = `${IMG}${n}.jpg.w640.webp`; } };
    swap(j, big.s.img);
    if (big.s.img === 'vuelta-2026') swap(document.getElementById('jump-races'), 'tdf-2026');   // never the same picture twice
  }

  // Resting teams fold into one line each; what's left shares the columns.
  function teams() {
    const cols = [document.getElementById('teams-left'), document.getElementById('teams-right')], rest = document.getElementById('teams-rest');
    if (!cols[0] || !cols[1] || !rest) return;
    const open = [];
    TEAMS.forEach(t => {
      const el = document.getElementById(t.block); if (!el) return;
      if (inSeason(t)) { open.push(el); return; }
      const d = document.createElement('details'); d.className = 'rest-row'; d.id = t.block + '-rest';
      d.innerHTML = `<summary><span>${t.rest}</span><span class="rest-back">${t.back}</span></summary>`;
      d.appendChild(el); rest.appendChild(d);
    });
    open.forEach((el, i) => cols[i % 2].appendChild(el));
    cols[1].parentNode.classList.toggle('solo', open.length < 2);
    rest.hidden = !rest.children.length;
    const none = document.getElementById('teams-none'); if (none) none.hidden = open.length > 0;
  }

  // One team that is done while the rest of its sport plays on: its own line at
  // the top of the resting list. html = null takes the line away again.
  function restTeam(id, name, back, html) {
    const rest = document.getElementById('teams-rest'); if (!rest) return;
    let d = document.getElementById('rest-' + id);
    if (html == null) { if (d) d.remove(); }
    else {
      if (!d) {
        d = document.createElement('details'); d.className = 'rest-row'; d.id = 'rest-' + id; d.dataset.team = id;
        d.innerHTML = '<summary><span></span><span class="rest-back"></span></summary><div></div>';
        rest.insertBefore(d, rest.querySelector('.rest-row:not([data-team])'));
      }
      d.querySelector('summary span').innerHTML = name; d.querySelector('.rest-back').textContent = back; d.lastElementChild.innerHTML = html;
    }
    rest.hidden = !rest.querySelector('.rest-row');
  }
  // A block with nobody left playing in it steps aside until its season ends on the calendar.
  function empty(block, yes) {
    const el = document.getElementById(block), none = document.getElementById('teams-none'); if (!el) return;
    el.hidden = yes; if (none) none.hidden = !!document.querySelector('.teams-col > div:not([hidden])');
  }

  return {
    restTeam, empty, today, inSeason: id => { const t = TEAMS.find(x => x.block === id); return !!t && inSeason(t); },
    line(id, text) { if (text && lines[id] !== text) { lines[id] = text; draw(); } },
    extend(id) { if (!extended[id]) { extended[id] = true; draw(); } },
    start() { teams(); draw(); }, big: null
  };
})();
