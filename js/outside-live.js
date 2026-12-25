/* Outside page: the live scoreboard.
   When one of my teams is playing, its score takes the top of "On now" in big
   numbers. If several play at once, all of them show: the first in ORDER is big,
   the others are smaller cards under it. When the game ends the final stays up for the rest of the night,
   then the page goes back to the "Next" lines on the cards below.

   The page's own loaders hand over what they already fetched:
     LIVE.espn(league, events)     from the ESPN scoreboard (NFL, college football)
     LIVE.mlb(cfg, schedule)       from the MLB schedule (Mariners, Rainiers)
   Between those, this file asks again only while a game is on (every 30 s) or
   about to start (every 60 s), only for that day, and only while the tab is visible.

   See it without a game: /outside.html?live=sample                            */
window.LIVE = (function () {
  const MINE = { nfl: ['26'], 'college-football': ['264', '2440'] };          // Seahawks; Huskies, Wolf Pack
  const KEEP_FINAL = 12 * 3600e3;                                             // from the start of the game
  const games = new Map();                                                    // id -> normalised game
  let timer = null;
  const box = () => document.getElementById('now-live');
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const num = v => { const n = Number(v && typeof v === 'object' ? (v.value ?? v.displayValue) : v); return v == null || !Number.isFinite(n) ? 0 : n; };
  const dark = u => String(u || '').replace(/\/500(\/scoreboard)?\//, '/500-dark/');

  function espn(league, events) {
    (events || []).forEach(e => {
      const c = e.competitions?.[0], both = c?.competitors || [], me = both.find(x => (MINE[league] || []).includes(String(x.team?.id)));
      if (!me || both.length < 2) return;
      const st = c.status || e.status || {}, sit = c.situation || {}, side = x => ({ name: x.team.shortDisplayName || x.team.displayName || x.team.abbreviation, logo: dark(x.team.logo || x.team.logos?.[0]?.href), score: num(x.score), rec: (x.records || []).find(r => r.type === 'total')?.summary || '', mine: x === me });
      const ball = both.find(x => String(x.team?.id) === String(sit.possession));
      put({ id: league + e.id, src: ['espn', league], start: +new Date(e.date), state: st.type?.state, done: !!st.type?.completed,
        clock: st.type?.shortDetail || '', away: side(both.find(x => x.homeAway === 'away') || both[0]), home: side(both.find(x => x.homeAway === 'home') || both[1]),
        note: [ball && (ball.team.shortDisplayName || ball.team.abbreviation) + ' ball', sit.downDistanceText].filter(Boolean).join(' · '),
        tv: c.broadcasts?.[0]?.names?.[0] || '', href: `https://www.espn.com/${league}/game/_/gameId/${encodeURIComponent(e.id)}` });
    });
    draw();
  }

  function mlb(cfg, sched) {
    (sched?.dates || []).forEach(d => (d.games || []).forEach(g => {
      const h = g.teams?.home, a = g.teams?.away, ls = g.linescore || {}; if (!h || !a) return;
      const abs = g.status?.abstractGameState, side = x => { const mine = String(x.team?.id) === String(cfg.teamId), r = x.leagueRecord;
        return { name: mine ? cfg.shortName : (x.team?.teamName || x.team?.name || ''), logo: `https://www.mlbstatic.com/team-logos/team-cap-on-dark/${encodeURIComponent(x.team?.id)}.svg`, score: num(x.score), rec: r ? r.wins + '-' + r.losses : '', mine }; };
      const half = { Top: 'Top', Bottom: 'Bottom', Middle: 'Middle', End: 'End' }[ls.inningState];
      put({ id: 'mlb' + g.gamePk, src: ['mlb', cfg], start: +new Date(g.gameDate), state: abs === 'Live' ? 'in' : abs === 'Final' ? 'post' : 'pre', done: abs === 'Final' && !/Postponed|Cancelled|Suspended/.test(g.status?.detailedState || ''),
        clock: abs === 'Live' ? (half && ls.currentInningOrdinal ? half + ' ' + ls.currentInningOrdinal : g.status?.detailedState || 'Live') : 'Final', away: side(a), home: side(h),
        note: abs === 'Live' && half !== 'Middle' && half !== 'End' && ls.outs != null ? ls.outs + (ls.outs === 1 ? ' out' : ' outs') : '', tv: '', href: `https://www.mlb.com/gameday/${encodeURIComponent(g.gamePk)}` });
    }));
    draw();
  }

  function put(g) { const old = games.get(g.id); g.at = Date.now(); if (old && old.state === 'in' && g.state === 'pre') return; if (old) g.was = [old.away.score, old.home.score]; games.set(g.id, g); }
  const live = g => g.state === 'in';
  const ORDER = ['Seahawks', 'Mariners', 'Huskies', 'Wolf Pack', 'Rainiers'];     // who gets the big card when several play
  const rank = g => { const i = ORDER.findIndex(n => [g.away, g.home].some(t => t.mine && t.name.includes(n))); return i < 0 ? 9 : i; };
  const soon = g => g.state === 'pre' && g.start - Date.now() < 15 * 60e3 && Date.now() - g.start < 45 * 60e3;

  function draw() {
    const el = box(); if (!el) return;
    const show = [...games.values()].filter(g => live(g) || (g.state === 'post' && g.done && Date.now() - g.start < KEEP_FINAL && Date.now() > g.start))
      .sort((a, b) => live(b) - live(a) || rank(a) - rank(b) || b.start - a.start);   // the first one is big, the rest are smaller
    el.hidden = !show.length;
    el.innerHTML = show.map((g, n) => {
      const on = live(g), top = Math.max(g.away.score, g.home.score), tie = g.away.score === g.home.score, me = g.away.mine ? g.away : g.home, them = me === g.away ? g.home : g.away;
      const col = (t, i) => `<span class="nl-team${!on && !tie && t.score < top ? ' nl-lost' : ''}"><span class="nl-name">${t.logo ? `<img src="${esc(t.logo)}" alt="" onerror="this.remove()">` : ''}<span>${esc(t.name)}</span></span><b class="${g.was && g.was[i] !== t.score ? 'nl-new' : ''}">${t.score}</b>${t.rec ? `<small>${esc(t.rec)}</small>` : ''}</span>`;
      const result = on ? '' : tie ? 'A tie.' : me.score > them.score ? me.name + ' win!' : them.name + ' win.';
      const stamp = new Date(g.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      return `<a class="nl${n ? ' nl-sm' : ''}" href="${esc(g.href)}" target="_blank" rel="noopener"><span class="nl-top"><span class="now-when${on ? ' live' : ''}">${on ? 'Live · ' + esc(g.clock) : 'Final'}</span><span class="nl-tv">${g.sample ? 'Sample, not a real game' : esc(on ? g.tv : '')}</span></span>
        <span class="nl-score">${col(g.away, 0)}<i aria-hidden="true">at</i>${col(g.home, 1)}</span>
        <span class="nl-foot"><span>${esc(on ? g.note : result)}</span><span>${on ? 'Updated ' + stamp : ''}</span></span></a>`;
    }).join('');
    games.forEach(g => { g.was = null; });
    plan();
  }

  function plan() {
    clearTimeout(timer);
    const all = [...games.values()].filter(g => !g.sample), wait = all.some(live) ? 30e3 : all.some(soon) ? 60e3 : 0;
    // wake up for a game later today, if the page stays open
    const next = Math.min(...all.filter(g => g.state === 'pre' && g.start > Date.now()).map(g => g.start - Date.now() - 14 * 60e3));
    if (wait) timer = setTimeout(ask, wait); else if (next > 0 && next < 12 * 3600e3) timer = setTimeout(ask, next);
  }

  async function ask() {
    if (document.hidden) { plan(); return; }
    const seen = new Set();
    await Promise.all([...games.values()].filter(g => !g.sample && (live(g) || soon(g))).map(async g => {
      const day = new Date(g.start).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), key = (g.src[1].teamId || g.src[1]) + day;
      if (seen.has(key)) return; seen.add(key);
      try {
        if (g.src[0] === 'espn') { const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/${g.src[1]}/scoreboard?dates=${day.replace(/-/g, '')}${g.src[1] === 'nfl' ? '' : '&groups=80&limit=400'}`); if (r.ok) espn(g.src[1], (await r.json()).events); }
        else { const c = g.src[1], r = await fetch(`https://statsapi.mlb.com/api/v1/schedule?teamId=${c.teamId}&sportId=${c.sportId}&date=${day}&hydrate=linescore`); if (r.ok) mlb(c, await r.json()); }
      } catch (e) { console.warn('live score', e); }
    }));
    plan();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && [...games.values()].some(g => !g.sample && (live(g) || soon(g)))) { clearTimeout(timer); ask(); } });

  if (/[?&]live=sample/.test(location.search)) addEventListener('DOMContentLoaded', () => {
    put({ id: 'sample', sample: true, src: ['sample'], start: Date.now() - 6e6, state: 'in', clock: '8:42 - 3rd', away: { name: 'Rams', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500-dark/lar.png', score: 17, rec: '' }, home: { name: 'Seahawks', logo: 'https://a.espncdn.com/i/teamlogos/nfl/500-dark/sea.png', score: 24, rec: '', mine: true }, note: 'Seahawks ball · 3rd & 4 at LAR 32', tv: '', href: 'https://www.espn.com/nfl/scoreboard' });
    draw();
  });
  return { espn, mlb };
})();
