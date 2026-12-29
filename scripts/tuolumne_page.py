"""
The Tuolumne County page: /tuolumne/.

    python3 scripts/tuolumne_page.py        (hub_pages.py runs it too)

Everything on the site about Brooks's home county, in one place. Same look and
header as the topic and hub pages. Four parts:

  1. A map of the county with a pin for each project that has a place. The base
     (images/features/tuolumne-map.jpg) is his own "Three roads, twelve stops"
     map with the stop numbers taken out. PINS holds each pin's spot as a
     percent of that picture, worked out from real coordinates (the base is
     California Albers, fitted to the twelve stops; the fit is within a pixel).
  2. Right now: a strip of weather alerts and six live readings, drawn in the
     browser by LIVE_JS. Alerts come from the National Weather Service at four
     points (Groveland, Sonora, Pinecrest, Tuolumne Meadows: the foothills and
     the high country often have different ones), fires from the national WFIGS
     feed, quakes from the USGS, Groveland's weather from /weather.json, the
     two rivers from the Sierra Streamflow dashboard's data, and the Wildcats
     from data/sonora-football.json. Highway conditions, road cameras and local
     headlines come from scripts/fetch_tuolumne.py, which runs every half hour
     and keeps its result on the side branch tuolumne-live (DESK below).
     Tapping a camera opens it big: Caltrans's live video when the robot found
     it up, otherwise the newest still. Safari plays the video by itself; other
     browsers load js/vendor/hls.light.min.js, only at that moment.
     Anything whose feed fails says so.
  3. Did you know: Brooks's Tuolumne charts (CHARTS), made in December 2026 as
     sketches for the 2027 #30DayChartChallenge. Source, data and notes on what
     was checked: bdgroves/30DayChartChallenge, 2027/sketches/. Pictures are
     1600 px copies in images/tuolumne/.
  4. The projects, by hand, in SECTIONS. To add one, add a line.

Memoir stories are left off on purpose: that site is private.
"""
from __future__ import annotations

from home_topics import ROOT, esc
from topic_pages import write

PATH = "/tuolumne/"
MAP = "/images/features/tuolumne-map.jpg"
BIG_MAP = "/blog/four-maps/tuolumne.html"

PINS = [  # (left %, top %, which side the label sits, label, url)
    (21.21, 51.98, "l", "⛏️ Mother Lode", "https://brooksgroves.com/mother-lode/"),
    (22.38, 58.34, "l", "🧭 Comes and goes", "/blog/tuolumne-migration-post.html"),
    (29.03, 77.91, "l", "🔥 Fifty years of fire", "/blog/tuolumne-watershed-post.html"),
    (34.67, 75.86, "t", "🏞️ Big Creek", "/blog/the-creek-that-isnt-there.html"),
    (45.46, 78.33, "b", "🏨 Cliff House", "/blog/cliff-house-post.html"),
    (59.55, 63.07, "t", "⚡ Hetch Hetchy power", "https://brooksgroves.com/30DayMapChallenge/2026/share/day-12.html"),
    (92.65, 67.02, "b", "🏔️ Over the pass", "/blog/mono-flyover-post.html"),
]

SECTIONS = [  # (id, heading, note, [(url, image, name, blurb)])
    ("water", "💧 Water and fire", "", [
        ("/blog/the-creek-that-isnt-there.html", "/blog/img/the-creek-that-isnt-there/og-1.jpg", "🏞️ The Creek That Isn’t There",
         "Big Creek, behind my hometown, is dry more than a third of the time. Then it floods."),
        ("https://brooksgroves.com/sierra-streamflow", "/images/features/streamflow.jpg", "🌊 Sierra Streamflow",
         "Eight live river gages, Big Creek and the Tuolumne included, each against its own history."),
        ("/blog/tuolumne-watershed-post.html", "/blog/img/tuolumne-watershed-post/og.jpg", "🔥 Thirty Minutes, Fifty Years of Fire",
         "1,151 streams, 30 major fires since 1950, and one that broke out on the ground I was mapping while I mapped it."),
        ("/blog/sierra-flow-revisited-post.html", "/images/features/sierra-flow-hero.jpg", "📟 SIERRA-FLOW",
         "The same rivers read by a COBOL program and printed on green-bar paper."),
    ]),
    ("places", "⛏️ Gold, roads and a lost hotel", "", [
        ("https://brooksgroves.com/mother-lode/", "/images/features/mother-lode-hero.jpg", "⛏️ Mother Lode",
         "The county’s gold country in bare-earth lidar, with 1,040 shafts, adits and prospect pits from the old topo maps."),
        ("/blog/mother-lode-post.html", "/images/features/mother-lode.jpg", "🎬 The Holes in the Hills Where I Grew Up",
         "The story behind the mine map, with a low flight over Columbia and the old diggings."),
        ("/blog/cliff-house/visit.html", "/blog/img/cliff-house/cover.jpg", "🏨 Room 7 at the Cliff House",
         "Look around the hotel that stood above Rainbow Pool, rebuilt from postcards, a family map and lidar."),
        (BIG_MAP, "/blog/img/four-maps/tuolumne-social.jpg", "🗺️ Three Roads, Twelve Stops",
         "Highways 49, 108 and 120, and the climb from the Iron Door Saloon to Tioga Pass."),
    ]),
    ("people", "🏡 The people", "", [
        ("/blog/tuolumne-migration-post.html", "/blog/img/tuolumne-migration/og-2.jpg", "🧭 Where Tuolumne County Comes and Goes",
         "Where people go when they leave, and where newcomers come from, as arcs rising out of Sonora."),
        ("/blog/biggest-generation-post.html", "/blog/img/biggest-generation/og.jpg", "👥 Who’s the Biggest Generation?",
         "Boomers lead 15 of the county’s 18 census tracts."),
    ]),
    ("road", "🏔️ Up Highway 120", "Yosemite Valley is next door in Mariposa County, and Mono Lake is over the top. Same road.", [
        ("/blog/yosemite-flyover-post.html", "/blog/img/yosemite-flyover/og-2.jpg", "🧗 Down Yosemite Valley and Back",
         "A 73-second flight from Half Dome to Tunnel View and back."),
        ("/blog/yosemite-diorama-post.html", "/blog/img/yosemite-diorama/og.jpg", "🏕️ Yosemite in Miniature",
         "The valley as a tabletop diorama, with seven waterfalls and Camp 4."),
        ("/blog/mono-flyover-post.html", "/blog/img/mono-flyover/og-3.jpg", "🏔️ Over the Pass",
         "A flight from Tioga Pass down to Mono Lake."),
    ]),
]

NOVEMBER = [  # #30DayMapChallenge 2026 maps about home: (day, name, which part of the picture to show)
    ("03", "Every fire around Groveland", "50%"), ("10", "Big Creek on a 1960s line printer", "50%"),
    ("12", "The Tuolumne powers San Francisco", "100%"), ("14", "Big Creek at full scale", "0%"), ("21", "Groveland, by volunteers", "40%"),
    ("22", "The world from Groveland", "50%"), ("24", "Every stream that reaches Modesto", "30%"),
]

CHARTS = [  # (file in images/tuolumne/, title, the surprise, alt text)
    ("population", "The county that emptied out", "The Gold Rush filled it, and then people left. In 1960 the county still had fewer residents than in 1860.",
     "Line chart of Tuolumne County's population: 16,229 in 1860, down to 6,082 in 1890, and still 14,404 in 1960. It then climbs to 55,620 in 2020."),
    ("table-mountain", "The river that turned to stone", "Lava poured down a river channel about 10 million years ago and hardened. The softer land wore away, and the river’s path is now a ridge: Table Mountain.",
     "Shaded relief map of the hills west of Sonora with Table Mountain in gold, a narrow ridge that winds across the land like a river, and a cross-section showing it standing above the ground on both sides."),
    ("tioga-road", "The road that waits for the snow", "Tioga Road is open about 174 days in a typical year. After the big winter of 2023 it didn’t open until July 22.",
     "Circular chart with a ring for each year from 1980 to 2025, showing when Tioga Road was open. Years with deep snow open latest."),
    ("fires-by-decade", "One decade outburned eight", "More of the county burned in the 2010s than in the 1900s through the 1970s put together. Most of it was one fire, the Rim Fire.",
     "Small maps of Tuolumne County, one per decade from the 1900s to 2025, with burned areas in red. The 2010s map is dominated by the 2013 Rim Fire: about 288,000 acres burned that decade, against 242,000 in the 1900s through 1970s."),
    ("bonanza-gold", "One very good week in Sonora", "In 1879 one mine gave up 990 pounds of gold in a single week, the marker in town says.",
     "A pyramid of 36 gold bars standing for the 990 pounds of gold taken from Sonora's Bonanza Mine in one week in 1879."),
]
LINES_ALT = ("Tuolumne County drawn as 64 east-west elevation profiles, one line at a time: nearly flat foothills in the west, rising past Pinecrest, "
             "Hetch Hetchy and Tuolumne Meadows to tall spikes on the Sierra crest.")

TILES = [  # (id, label, link, first line while it loads)
    ("tu-wx", "⛅ Groveland weather", "https://brooksgroves.com/weather-station", "Checking the forecast"),
    ("tu-creek", "🏞️ Big Creek, Groveland", "https://brooksgroves.com/sierra-streamflow", "Checking the gage"),
    ("tu-river", "🌊 Tuolumne above Hetch Hetchy", "https://brooksgroves.com/sierra-streamflow", "Checking the gage"),
    ("tu-fire", "🔥 Wildfires", "https://www.fire.ca.gov/incidents", "Checking the national fire feed"),
    ("tu-quake", "🌍 Quakes nearby", "https://brooksgroves.com/aftershock", "Checking the USGS"),
    ("tu-cats", "🏈 Sonora Wildcats", "/outside.html#teams", "Checking the score"),
]

CSS = """
<style>
  .tu-map { margin:0; }
  .tu-scroll { overflow-x:auto; -webkit-overflow-scrolling:touch; border:1px solid var(--mist); background:#f7f0da; }
  .tu-in { position:relative; min-width:760px; }
  .tu-in > img { display:block; width:100%; height:auto; aspect-ratio:2200/1418; }
  .tu-pin { position:absolute; width:0; height:0; color:#1c1a16; text-decoration:none; }
  .tu-pin::before { content:""; position:absolute; left:-7px; top:-7px; width:14px; height:14px; border-radius:50%; background:#fff; border:4px solid #8b3a2a; box-sizing:border-box; box-shadow:0 1px 4px rgba(0,0,0,.45); }
  .tu-pin span { position:absolute; white-space:nowrap; font-family:'DM Mono',monospace; font-size:12px; line-height:1; padding:7px 9px; background:#fffdf6; border:1px solid #8b3a2a; border-radius:3px; box-shadow:0 2px 6px rgba(28,26,22,.28); }
  .tu-pin.l span { right:13px; top:-14px; } .tu-pin.t span { left:0; bottom:13px; transform:translateX(-50%); }
  .tu-pin.b span { left:0; top:13px; transform:translateX(-50%); } .tu-pin.r span { left:13px; top:-14px; }
  .tu-pin.end span { top:22px; transform:translateX(-56%); }
  .tu-pin:hover span, .tu-pin:focus-visible span { background:#8b3a2a; color:#fff; } .tu-pin:hover, .tu-pin:focus-visible { z-index:3; outline:none; }
  .tu-cap { margin:10px 0 0; font-size:14px; color:var(--stone); }
  .tu-swipe { display:none; }
  .tu-live { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }
  .tu-live .hb-tile { border-top-color:var(--sage); min-width:0; } .tu-live .hb-tile.on { border-top-color:var(--rust); background:var(--cream); }
  .tu-alert { margin:0 0 14px; padding:14px 18px; border:1px solid var(--mist); border-left:5px solid var(--sage); background:var(--white); }
  .tu-alert.on { border-left-color:var(--rust); background:var(--cream); }
  .tu-alert ul { list-style:none; margin:6px 0 0; padding:0; } .tu-alert li { padding:7px 0; border-top:1px solid var(--mist); font-size:15px; line-height:1.5; color:var(--stone); } .tu-alert li:first-child { border-top:0; }
  .tu-alert li b { display:inline-block; margin-right:8px; font-family:'Playfair Display',serif; font-size:18px; color:var(--ink); } .tu-alert.on li b { color:var(--rust); }
  .tu-alert .more { font-size:14px; }
  .tu-desk { display:grid; grid-template-columns:minmax(0,1.15fr) minmax(0,1fr); gap:14px; margin:0 0 14px; }
  .tu-box { padding:14px 18px 16px; border:1px solid var(--mist); background:var(--white); min-width:0; }
  .tu-road { display:grid; grid-template-columns:46px minmax(0,1fr); gap:4px 12px; padding:11px 0; border-top:1px solid var(--mist); font-size:14.5px; line-height:1.5; color:var(--stone); }
  .tu-road:first-of-type { border-top:0; } .tu-road p { margin:0 0 5px; } .tu-road p:last-child { margin:0; }
  .tu-sh { width:42px; height:36px; display:flex; align-items:center; justify-content:center; background:#1f6b45; color:#fff; font:700 15px/1 'DM Mono',monospace; border-radius:7px 7px 18px 18px; }
  .tu-road b { font-family:'DM Mono',monospace; font-weight:400; font-size:11px; letter-spacing:.06em; text-transform:uppercase; padding:2px 7px; margin-right:7px; border:1px solid currentColor; border-radius:3px; color:var(--sage); }
  .tu-road b.closed { color:var(--rust); } .tu-road b.chains { color:#8a5a00; } html[data-theme="dark"] .tu-road b.chains { color:#e2b45a; }
  .tu-by { margin:10px 0 0; font-size:13px; color:var(--stone); }
  .tu-cams { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:10px; } .tu-cams figure { margin:0; } .tu-cams button { position:relative; display:block; width:100%; padding:0; border:0; background:none; cursor:pointer; } .tu-cams button:focus-visible { outline:2px solid var(--rust); outline-offset:2px; }
  .tu-cams button::after { content:"⤢"; position:absolute; right:7px; top:7px; width:28px; height:28px; border-radius:50%; background:rgba(20,18,15,.72); color:#fff; font-size:15px; line-height:28px; text-align:center; } .tu-cams button.live::after { content:"▶"; font-size:11px; }
  .tu-cam { width:min(96vw,980px); max-width:none; max-height:96vh; padding:0; border:0; background:#13171c; color:#f3efe6; overflow:auto; } .tu-cam::backdrop { background:rgba(12,12,10,.88); }
  .tu-cam .view { position:relative; background:#000; } .tu-cam img, .tu-cam video { display:block; width:100%; height:auto; max-height:80vh; object-fit:contain; background:#000; } .tu-cam [hidden] { display:none; } .tu-cam video.wait { position:absolute; inset:0; height:100%; opacity:0; }
  .tu-cam .bar { display:flex; align-items:center; gap:14px; padding:10px 14px 12px; font-size:14px; line-height:1.45; } .tu-cam .bar b { display:block; font-family:'Playfair Display',serif; font-size:19px; } .tu-cam .bar span { flex:1; }
  .tu-cam .bar button { flex:none; width:44px; height:44px; border:1px solid #57534a; border-radius:50%; background:none; color:#fff; font-size:18px; cursor:pointer; }
  .tu-cams img { display:block; width:100%; height:auto; aspect-ratio:320/260; object-fit:cover; background:var(--cream); border:1px solid var(--mist); } .tu-cams figcaption { margin-top:6px; font-size:13.5px; line-height:1.4; color:var(--stone); }
  .tu-news { list-style:none; margin:4px 0 0; padding:0; columns:2; column-gap:32px; } .tu-news li { break-inside:avoid; padding:8px 0; font-size:15.5px; line-height:1.45; }
  .tu-news a { color:var(--ink); text-decoration:none; } .tu-news a:hover { color:var(--rust); text-decoration:underline; } .tu-news small { display:block; font-family:'DM Mono',monospace; font-size:11px; color:var(--stone); }
  .tu-charts { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); gap:18px; margin-top:16px; }
  .tu-chart { grid-column:span 3; display:flex; flex-direction:column; color:var(--ink); text-decoration:none; } .tu-chart.half { grid-column:span 6; } @media (max-width:1020px) { .tu-chart { grid-column:span 6; } }
  .tu-chart .pic { display:block; background:#13171c; border:1px solid var(--mist); overflow:hidden; } .tu-chart img, .tu-chart video { display:block; width:100%; height:auto; aspect-ratio:1; object-fit:cover; object-position:50% 0; }
  .tu-chart b { margin:11px 0 3px; font-family:'Playfair Display',serif; font-size:20px; line-height:1.25; } .tu-chart span.d { font-size:14.5px; line-height:1.55; color:var(--stone); } a.tu-chart:hover b { color:var(--rust); }
  .tu-big { width:min(96vw,1100px); max-width:none; max-height:96vh; padding:0; border:0; background:#13171c; overflow:auto; } .tu-big::backdrop { background:rgba(12,12,10,.86); }
  .tu-big img { display:block; width:100%; height:auto; } .tu-big button { position:sticky; top:8px; float:right; margin:8px 8px -48px 0; z-index:2; width:40px; height:40px; border:0; border-radius:50%; background:rgba(0,0,0,.72); color:#fff; font-size:18px; cursor:pointer; }
  .tu-live .hb-v { font-size:24px; overflow-wrap:break-word; }
  .tu-note { font-size:14px; color:var(--stone); margin:14px 0 0; }
  .tu-h { margin:0 0 6px; font-family:'Playfair Display',serif; font-weight:900; font-size:clamp(23px,3.2vw,30px); line-height:1.2; }
  .tu-sub { margin:0 0 16px; font-size:15px; color:var(--stone); } .tu-h + .tp-dash, .tu-h + .tu-days { margin-top:14px; }
  .tu-days { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:14px; }
  @media (max-width:1020px) { .tu-days { grid-template-columns:repeat(4,minmax(0,1fr)); } .tu-day:first-child { grid-column:span 2; } .tu-day:first-child img { aspect-ratio:auto; flex:1; min-height:0; height:0; } }
  .tu-day { display:flex; flex-direction:column; color:var(--ink); text-decoration:none; font-size:14px; line-height:1.4; }
  .tu-day img { width:100%; aspect-ratio:1; object-fit:cover; border:1px solid var(--mist); margin-bottom:8px; display:block; }
  .tu-day small { font-family:'DM Mono',monospace; font-size:11px; letter-spacing:.08em; text-transform:uppercase; color:var(--stone); }
  .tu-day:hover { color:var(--rust); }
  @media (max-width:760px) {
    .tu-scroll { margin:0 calc(-1*clamp(16px,4vw,32px)); border-left:0; border-right:0; }
    .tu-swipe { display:inline; } .tu-desk { grid-template-columns:minmax(0,1fr); } .tu-news { columns:1; } .tu-box { padding:13px 14px 14px; }
    .tu-chart, .tu-chart.half { grid-column:1/-1; } .tu-cams { gap:10px; }
    .tu-live { grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; } .tu-live .hb-tile { padding:13px 13px 14px; }
    .tu-live .hb-v { font-size:20px; } .tu-live .hb-k { font-size:10.5px; letter-spacing:.05em; } .tu-live .hb-s { font-size:13px; }
    .tu-days { grid-template-columns:repeat(2,minmax(0,1fr)); } .tu-day:first-child img { aspect-ratio:16/11; height:auto; flex:none; }
  }
</style>
"""

LIVE_JS = r"""
<script>
(function(){
  var sc = document.querySelector('.tu-scroll');                      // phones: start on the foothills
  if (sc && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = 9;
  function set(id, v, s, on){ var el = document.getElementById(id); if (!el) return;
    el.querySelector('[data-live="v"]').textContent = v; el.querySelector('[data-live="s"]').textContent = s; el.classList.toggle('on', !!on); }
  function get(u){ return fetch(u, {cache:'no-cache'}).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
  var TZ = 'America/Los_Angeles', nf = new Intl.NumberFormat('en-US');
  function when(t, o){ return new Date(t).toLocaleString('en-US', Object.assign({timeZone:TZ}, o)); }
  function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); }

  // Weather alerts, at four points so the foothills and the high country both count
  var PTS = [['Groveland','37.839,-120.2299'], ['Sonora','37.9841,-120.3821'], ['Pinecrest','38.191,-119.988'], ['Tuolumne Meadows','37.873,-119.365']];
  function alerts(rows, on){ var box = document.getElementById('tu-alert'), ul = box.querySelector('ul'); ul.textContent = '';
    rows.forEach(function(x){ var li = document.createElement('li'), b = document.createElement('b'); b.textContent = x[0]; li.appendChild(b); li.appendChild(document.createTextNode(x[1])); ul.appendChild(li); });
    box.classList.toggle('on', !!on); }
  Promise.all(PTS.map(function(p){ return get('https://api.weather.gov/alerts/active?point=' + p[1]); })).then(function(rs){
    var by = {}, now = Date.now(), rank = {Extreme:0, Severe:1, Moderate:2, Minor:3};
    rs.forEach(function(r, i){ (r.features || []).forEach(function(f){ var a = f.properties, end = Date.parse(a.ends || a.expires);
      if (a.status !== 'Actual' || end < now) return;
      var e = by[a.event] || (by[a.event] = {name:a.event, end:0, sev:9, at:[]});
      e.end = Math.max(e.end, end); e.sev = Math.min(e.sev, a.severity in rank ? rank[a.severity] : 4);
      if (e.at.indexOf(PTS[i][0]) < 0) e.at.push(PTS[i][0]); }); });
    var L = Object.keys(by).map(function(k){ return by[k]; }).sort(function(a, b){ return a.sev - b.sev || a.end - b.end; });
    if (!L.length) { alerts([['None right now', 'for Groveland, Sonora, Pinecrest or Tuolumne Meadows.']]); return; }
    alerts(L.map(function(e){ return [e.name, 'until ' + when(e.end, {weekday:'short', hour:'numeric'}) + ' · ' + e.at.join(', ')]; }), true);
  }).catch(function(){ alerts([['Not loading', 'The Weather Service feed didn’t answer just now. Try their site below.']]); });

  get('/weather.json').then(function(d){
    var g = d.groveland, today = when(Date.now(), {year:'numeric', month:'2-digit', day:'2-digit'}).replace(/(\d+)\/(\d+)\/(\d+)/, '$3-$1-$2');
    var f = (g.forecast || []).filter(function(x){ return x.date >= today; }).slice(0, 2);
    set('tu-wx', g.temp + '°F', cap(g.condition) + '. ' + f.map(function(x, i){ return (x.date === today ? 'Today' : cap(x.name)) + ' ' + x.high + '°, ' + x.precip + '% chance of rain or snow'; }).join('. ') + '.');
  }).catch(function(){ set('tu-wx', 'See the forecast', 'The weather file didn’t load just now.'); });

  get('/sierra-streamflow/data/processed/streamflow.json').then(function(d){
    var HOW = {MUCH_ABOVE:'Well above normal', ABOVE:'Above normal', NORMAL:'About normal', BELOW:'Below normal', MUCH_BELOW:'Well below normal', RECORD_HIGH:'A record high', RECORD_LOW:'A record low'};
    function tile(id, site){ var s = (d.stations || []).find(function(x){ return x.id === site; });
      if (!s || typeof s.current_flow !== 'number') { set(id, 'No reading', 'The gage isn’t reporting just now.'); return; }
      var q = s.current_flow, old = Date.now() - s.last_t > 12 * 3600000;
      set(id, q === 0 ? 'Dry' : nf.format(q < 10 ? +q.toFixed(1) : Math.round(q)) + ' cu ft/s',
        (HOW[s.status] ? HOW[s.status] + ' for the date' : 'Flowing') + (q && s.trend ? ', ' + s.trend : '') + '. ' + when(s.last_t, old ? {month:'short', day:'numeric'} : {weekday:'short', hour:'numeric', minute:'2-digit'}) + '.'); }
    tile('tu-creek', '11284400'); tile('tu-river', '11274790');
  }).catch(function(){ ['tu-creek','tu-river'].forEach(function(i){ set(i, 'See the gages', 'The river data didn’t load just now.'); }); });

  get("https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/WFIGS_Incident_Locations_Current/FeatureServer/0/query?where=" +
      encodeURIComponent("POOState='US-CA' AND POOCounty='Tuolumne' AND IncidentTypeCategory='WF'") +
      "&outFields=IncidentName,IncidentSize,PercentContained,FireOutDateTime&returnGeometry=false&f=json").then(function(r){
    if (!r.features) throw new Error('no list');
    var L = r.features.map(function(x){ return x.attributes; }).filter(function(a){ return !a.FireOutDateTime && a.IncidentSize >= 10; })
      .sort(function(a, b){ return b.IncidentSize - a.IncidentSize; });
    if (!L.length) { set('tu-fire', 'None listed', 'No active fire of 10 acres or more in the national feed.'); return; }
    var a = L[0]; set('tu-fire', cap(a.IncidentName) + ' Fire', nf.format(Math.round(a.IncidentSize)) + ' acres' +
      (a.PercentContained != null ? ', ' + Math.round(a.PercentContained) + '% contained' : '') + '.' + (L.length > 1 ? ' ' + (L.length - 1) + ' more listed.' : ''), true);
  }).catch(function(){ set('tu-fire', 'See CAL FIRE', 'The fire feed didn’t load just now. Tap for their list.'); });

  get('https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&latitude=37.95&longitude=-119.95&maxradiuskm=60&minmagnitude=1&orderby=magnitude&limit=200&starttime=' +
      new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)).then(function(g){
    var L = g.features || []; if (!L.length) { set('tu-quake', 'Quiet', 'Nothing M1 or bigger within about 40 miles in 30 days.'); return; }
    var p = L[0].properties;
    set('tu-quake', 'M' + (Math.round(p.mag * 10) / 10).toFixed(1), 'Biggest of ' + L.length + ' in 30 days within about 40 miles: ' + p.place.replace(/, CA$|, California$/, '') + ', ' + when(p.time, {month:'short', day:'numeric'}) + '.');
  }).catch(function(){ set('tu-quake', 'See AFTERSHOCK', 'The quake feed didn’t load just now.'); });

  // Highways, road cameras and headlines, gathered every half hour by scripts/fetch_tuolumne.py
  function el(t, c, x){ var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function stamp(iso){ return when(iso, {weekday:'short', hour:'numeric', minute:'2-digit'}); }
  var DESK = 'https://raw.githubusercontent.com/bdgroves/bdgroves.github.io/tuolumne-live/tuolumne.json';
  get(DESK + '?t=' + Math.floor(Date.now() / 6e5)).then(function(d){
    var now = Date.now(), R = d.roads, C = d.cameras, H = d.headlines, box = document.getElementById('tu-roads');
    if (R && now - Date.parse(R.at) < 6 * 36e5) {
      box.textContent = '';
      R.list.forEach(function(r){ var row = el('div', 'tu-road'), sh = el('span', 'tu-sh', r.road), w = el('div'); sh.setAttribute('aria-label', 'Highway ' + r.road); row.appendChild(sh);
        if (!r.items.length) { var p = el('p'); p.appendChild(el('b', '', 'Nothing listed')); p.appendChild(document.createTextNode('No closures or chain controls listed in the county.')); w.appendChild(p); }
        r.items.forEach(function(x){ var p = el('p'); p.appendChild(el('b', x.kind, {closed:'Closed', chains:'Chains', note:'Heads up'}[x.kind] || 'Note'));
          p.appendChild(document.createTextNode(x.text.replace(/^Closed from/, 'From'))); w.appendChild(p); });
        row.appendChild(w); box.appendChild(row); });
      document.getElementById('tu-roads-at').textContent = 'Caltrans, checked ' + stamp(R.at) + '. ';
    } else box.textContent = 'The Caltrans report isn’t loading just now. Use the links below.';
    var cams = document.getElementById('tu-cams');
    if (C) C.list.filter(function(c){ return /^https:\/\/cwwp2\.dot\.ca\.gov\//.test(c.img); }).slice(0, 4).forEach(function(c){
      var f = el('figure'), i = el('img'); i.alt = 'Live road camera on Highway ' + c.road + ' near ' + c.near; i.width = 320; i.height = 260;
      i.onerror = function(){ f.remove(); if (!cams.children.length) document.getElementById('tu-cambox').hidden = true; };
      function load(){ i.src = c.img + '?t=' + Math.floor(Date.now() / 6e4); } load(); setInterval(function(){ if (!document.hidden) load(); }, 12e4);
      var go = el('button'); go.type = 'button'; go.setAttribute('aria-label', 'Open the Highway ' + c.road + ' camera near ' + c.near + ', big'); if (c.video) go.className = 'live';
      go.appendChild(i); go.addEventListener('click', function(){ openCam(c); }); f.appendChild(go); f.appendChild(el('figcaption', '', 'Highway ' + c.road + ', ' + c.near)); cams.appendChild(f); });
    if (cams.children.length) document.getElementById('tu-cambox').hidden = false;
    var ul = document.getElementById('tu-news');
    if (H) H.list.slice(0, 6).forEach(function(h){ if (!/^https:\/\//.test(h.link)) return; var li = el('li'), a = el('a', '', h.title); a.href = h.link; a.target = '_blank'; a.rel = 'noopener';
      li.appendChild(a); li.appendChild(el('small', '', when(h.iso, {month:'short', day:'numeric'}))); ul.appendChild(li); });
    if (ul.children.length) document.getElementById('tu-newsbox').hidden = false;
  }).catch(function(){ document.getElementById('tu-roads').textContent = 'The Caltrans report isn’t loading just now. Use the links below.'; });

  // A road camera, big: live video if it's up, the newest still if not
  var cam = document.getElementById('tu-cam'), hls = null, turn = 0;
  function camStop(){ turn++; if (hls) { hls.destroy(); hls = null; } var v = cam.querySelector('video'); v.onplaying = v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); }
  function openCam(c){
    if (!cam.showModal) { window.open(c.img, '_blank', 'noopener'); return; }
    var v = cam.querySelector('video'), i = cam.querySelector('img'), say = cam.querySelector('.say'), still = c.img + '?t=' + Math.floor(Date.now() / 6e4);
    camStop(); var me = turn, done = false;
    cam.querySelector('b').textContent = 'Highway ' + c.road + ', ' + c.near; i.src = still; i.alt = 'Road camera on Highway ' + c.road + ' near ' + c.near; i.hidden = false; v.className = 'wait'; v.hidden = !c.video;
    function toStill(){ if (me !== turn || done) return; done = true; camStop(); i.hidden = false; v.hidden = true; say.textContent = 'The newest still from Caltrans. The live video isn’t answering just now.'; }
    if (!cam.open) cam.showModal();
    if (!/^https:\/\/wzmedia\.dot\.ca\.gov\//.test(c.video || '')) { say.textContent = 'The newest still from Caltrans. This camera’s live video is down just now.'; return; }
    say.textContent = 'Connecting to the live video…';
    v.onplaying = function(){ if (me !== turn) return; done = true; i.hidden = true; v.className = ''; say.textContent = 'Live video from Caltrans.'; };
    setTimeout(toStill, 15000);
    function play(){ var p = v.play(); if (p && p.catch) p.catch(function(){}); }
    function withLib(){ if (me !== turn) return; if (!window.Hls || !Hls.isSupported()) { toStill(); return; }
      hls = new Hls({liveSyncDurationCount:2}); hls.on(Hls.Events.ERROR, function(e, d){ if (d.fatal) toStill(); }); hls.on(Hls.Events.MANIFEST_PARSED, play); hls.loadSource(c.video); hls.attachMedia(v); }
    if (/^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent) || (!window.MediaSource && v.canPlayType('application/vnd.apple.mpegurl'))) { v.onerror = toStill; v.src = c.video; play(); }
    else if (window.Hls) withLib();
    else { var js = el('script'); js.src = '/js/vendor/hls.light.min.js'; js.onload = withLib; js.onerror = toStill; document.head.appendChild(js); }
  }
  cam.addEventListener('close', camStop);
  cam.addEventListener('click', function(e){ if (e.target === cam || e.target.closest('button')) cam.close(); });

  // Charts open large; the drawing plays only while it is on screen
  var big = document.getElementById('tu-big');
  if (big && big.showModal) { document.querySelectorAll('a.tu-chart').forEach(function(a){ a.addEventListener('click', function(e){ if (e.metaKey || e.ctrlKey) return; e.preventDefault();
      var i = big.querySelector('img'); i.src = a.href; i.alt = a.querySelector('img,video').getAttribute('alt') || a.querySelector('video').getAttribute('aria-label'); big.showModal(); big.scrollTop = 0; }); });
    big.addEventListener('click', function(e){ if (e.target === big || e.target.tagName === 'BUTTON') big.close(); }); }
  var v = document.querySelector('.tu-chart video');
  if (v && !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window)
    new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function(){}); } else v.pause(); }); }, {threshold:.35}).observe(v);

  get('/data/sonora-football.json').then(function(d){
    var g = d.games || [], done = g.filter(function(x){ return x.result; }), next = g.filter(function(x){ return !x.result; })[0];
    var w = 0, l = 0, t = 0; done.forEach(function(x){ var r = x.result; if (r.us > r.them) w++; else if (r.us < r.them) l++; else t++; });
    var last = done[done.length - 1], rec = w + '–' + l + (t ? '–' + t : '');
    function day(x){ return new Date(x.date + 'T12:00:00').toLocaleDateString('en-US', {month:'short', day:'numeric'}); }
    if (!done.length && next) { set('tu-cats', 'Kickoff ' + day(next), (next.loc === 'home' ? 'vs ' : 'at ') + next.opp + '.'); return; }
    set('tu-cats', rec, next ? 'Next: ' + (next.loc === 'home' ? 'vs ' : 'at ') + next.opp + ', ' + day(next) + '.' :
      'The ' + d.season + ' season, all done. Back in August.');
  }).catch(function(){ set('tu-cats', 'See the team', 'The scores didn’t load just now.'); });
})();
</script>
"""


def build():
    from hub_pages import card, page
    out = ['  <section class="tp-sec" aria-label="Map of the county">', '    <figure class="tu-map"><div class="tu-scroll" tabindex="0" role="group" aria-label="Map of Tuolumne County with a pin for each project"><div class="tu-in">',
           f'      <img src="{MAP}" alt="Shaded relief map of Tuolumne County, California, from the gold country foothills on the west to Tioga Pass and the Sierra crest on the east, with highways 49, 108 and 120." decoding="async">']
    for x, y, side, label, url in PINS:
        end = " end" if x > 88 else ""
        out.append(f'      <a class="tu-pin {side}{end}" style="left:{x}%;top:{y}%" href="{esc(url)}"><span>{esc(label)}</span></a>')
    out += ['    </div></div>',
            f'    <figcaption class="tu-cap"><span class="tu-swipe">Swipe to see the whole county. </span>Tap a pin to open that project. The map is mine too: <a href="{BIG_MAP}">see it full size</a>.</figcaption></figure>',
            '  </section>',
            '  <section class="tp-sec" aria-labelledby="now-h">', '    <h2 class="tp-label" id="now-h">Right now</h2>',
            '    <div class="tu-alert" id="tu-alert" aria-live="polite"><span class="hb-k">⚠️ Weather alerts</span><ul><li>Checking the National Weather Service…</li></ul>'
            '<span class="more">Details: <a href="https://forecast.weather.gov/MapClick.php?lat=37.839&amp;lon=-120.2299" target="_blank" rel="noopener">Groveland</a> · '
            '<a href="https://forecast.weather.gov/MapClick.php?lat=37.873&amp;lon=-119.365" target="_blank" rel="noopener">Tuolumne Meadows</a></span></div>',
            '    <div class="tu-desk">',
            '      <div class="tu-box"><span class="hb-k">🛣️ Highways</span><div id="tu-roads" aria-live="polite"><p class="tu-by">Checking Caltrans…</p></div>'
            '<p class="tu-by"><span id="tu-roads-at"></span>Before you drive: <a href="https://quickmap.dot.ca.gov/" target="_blank" rel="noopener">QuickMap</a> · '
            '<a href="https://www.nps.gov/yose/planyourvisit/conditions.htm" target="_blank" rel="noopener">Yosemite roads</a></p></div>',
            '      <div class="tu-box" id="tu-cambox" hidden><span class="hb-k">📷 Out the window</span><div class="tu-cams" id="tu-cams"></div><p class="tu-by">Caltrans road cameras. Tap one to see it big, with live video when it’s up.</p></div>',
            '    </div>',
            '    <dialog class="tu-cam" id="tu-cam" aria-label="Road camera"><div class="view"><img alt=""><video muted playsinline hidden aria-label="Live road camera video"></video></div>'
            '<div class="bar"><span><b></b><span class="say" aria-live="polite"></span></span><button type="button" aria-label="Close">✕</button></div></dialog>',
            '    <div class="tu-live">']
    for i, k, url, wait in TILES:
        tgt = ' target="_blank" rel="noopener"' if url.startswith("http") and "brooksgroves.com" not in url else ""
        out.append(f'      <a class="hb-tile" id="{i}" href="{esc(url)}"{tgt}><span class="hb-k">{esc(k)}</span><span class="hb-v" data-live="v">…</span><span class="hb-s" data-live="s">{esc(wait)}</span></a>')
    out += ['    </div>',
            '    <div class="tu-box" id="tu-newsbox" style="margin-top:14px" hidden><span class="hb-k">📰 Local headlines</span><ul class="tu-news" id="tu-news"></ul>'
            '<p class="tu-by">From <a href="https://www.mymotherlode.com/" target="_blank" rel="noopener">myMotherLode.com</a>, the local news site.</p></div>',
            '    <p class="tu-note">These are for the curious, not for safety decisions. In an emergency, go by the '
            '<a href="https://tuolumnecounty.ca.gov/1380/Incidents" target="_blank" rel="noopener">Tuolumne County Office of Emergency Services</a>.</p>', '  </section>']
    out += ['  <section class="tp-sec" id="charts" aria-labelledby="charts-h">', '    <h2 class="tu-h" id="charts-h">📊 Did you know?</h2>',
            '    <p class="tu-sub">Six charts I made about the county. Tap one to see it big.</p>', '    <div class="tu-charts">',
            f'      <a class="tu-chart half" href="/images/tuolumne/line-by-line.jpg"><span class="pic"><video src="/images/tuolumne/line-by-line.mp4" poster="/images/tuolumne/line-by-line.jpg" muted loop playsinline preload="metadata" aria-label="{esc(LINES_ALT)}"></video></span>'
            '<b>Tuolumne, line by line</b><span class="d">From about 200 feet in the foothills to more than 13,000 on the Sierra crest, all in one county.</span></a>']
    for i, (f, t, d, alt) in enumerate(CHARTS):
        out.append(f'      <a class="tu-chart{" half" if i in (0, ) else ""}" href="/images/tuolumne/{f}.jpg"><span class="pic"><img src="/images/tuolumne/{f}.jpg" alt="{esc(alt)}" loading="lazy" decoding="async"></span>'
                   f'<b>{esc(t)}</b><span class="d">{esc(d)}</span></a>')
    out += ['    </div>', '    <dialog class="tu-big" id="tu-big" aria-label="Chart, full size"><button type="button" aria-label="Close">✕</button><img alt=""></dialog>', '  </section>']
    n = 0
    for sid, h, note, items in SECTIONS:
        out += [f'  <section class="tp-sec" id="{sid}" aria-labelledby="{sid}-h">', f'    <h2 class="tu-h" id="{sid}-h">{esc(h)}</h2>']
        if note:
            out.append(f'    <p class="tu-sub">{esc(note)}</p>')
        out += ['    <div class="tp-dash">'] + [card(*it) for it in items] + ['    </div>', '  </section>']
        n += len(items)
        if sid == "people":
            out += ['  <section class="tp-sec" id="november" aria-labelledby="november-h">', '    <h2 class="tu-h" id="november-h">🗓️ Seven maps from November</h2>',
                    '    <p class="tu-sub">I made thirty maps in thirty days for the <a href="/blog/30daymapchallenge-2026.html">#30DayMapChallenge</a>. Seven of them came home.</p>', '    <div class="tu-days">']
            out += [f'      <a class="tu-day" href="https://brooksgroves.com/30DayMapChallenge/2026/share/day-{d}.html"><img src="/blog/img/30daymapchallenge-2026/day-{d}.jpg" alt="" loading="lazy" decoding="async" style="object-position:{at} 50%"><small>Day {int(d)}</small>{esc(name)}</a>'
                    for d, name, at in NOVEMBER]
            out += ['    </div>', '  </section>']
    html = page(PATH, "Tuolumne County · Brooks Groves",
                "Maps, live readings and stories from Tuolumne County, California, by Brooks Groves, who grew up in Groveland: Big Creek, the Mother Lode, the Cliff House, fires, roads and people.",
                "/blog/img/four-maps/tuolumne-social.jpg", "🌲 Tuolumne County",
                "I grew up in Groveland, on the road to Yosemite. I live in Washington now, but my maps keep finding their way home. Here’s what’s going on in the county right now, and what I’ve made about it.",
                out, LIVE_JS).replace("</head>", CSS + "</head>", 1)
    return write(ROOT / "tuolumne" / "index.html", html), n


if __name__ == "__main__":
    c, n = build()
    print(f"tuolumne page: {n} projects; {c} changed")
