"""
The Work and Live data pages: /work/ and /live/.

    python3 scripts/hub_pages.py

Same look and header as the topic pages (it reuses topic_pages.HEAD/TAIL).

/work/  the featured projects (the homepage carousel's FEATURED list, read
        from index.html, with their images), then the eight fields, then a
        line to the code on GitHub.
/maps.html  (only the block between its maps-cards markers) the GIS projects,
        the map dashboards and the flyover films, as picture cards.
index.html  (only between its RIDES markers) the "Fly It Live" tiles, from RIDES.
/live/  three live readings (Kīlauea, the day's biggest quake, Rainier's
        snowpack; the same data and code as the homepage panel), then every
        dashboard listed in data/topics.json, grouped by topic.

The Home topics workflow runs it, so a project added to FEATURED or a
dashboard added to data/topics.json shows up here on its own.
"""
from __future__ import annotations

import json
import re

from home_topics import ROOT, esc
from topic_pages import HEAD, TAIL, nav_html, write, ext
from keep_reading import TOPIC_COLORS

FIELDS = [
    ("🌩", "Meteorology", "/meteorology.html", "Weather pipelines, atmospheric analysis, and forecast automation."),
    ("💧", "Hydrology", "/hydrology.html", "Streamflow, snowpack, and water-resource tracking across the Sierra and Cascades."),
    ("🗺", "Geospatial", "/geospatial.html", "GIS and remote sensing in Python, R and QGIS, led by a study of how far West Coast wildfires burn from fire stations."),
    ("🌋", "Volcanology", "/volcanology.html", "Live eruption monitoring and lahar hazard tracking."),
    ("🦕", "Paleontology", "/paleontology.html", "Machine-learning fossil-locality prediction: finding where to dig next."),
    ("🌿", "Ecology", "/ecology.html", "Projects mapped from GBIF and iNaturalist: cui-ui, golden trout, pikas, island lizards and kangaroo rats."),
    ("🪨", "Geology", "/geology.html", "Gold country in bare-earth lidar, and the ground that shakes."),
    ("🏺", "Archaeology", "/archaeology.html", "Ancient places in lidar, and the sky the builders watched."),
]

EXTRA_CSS = """
<style>
  .hb-fields { display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:14px; }
  .hb-field { display:flex; flex-direction:column; gap:4px; padding:16px 18px; border:1px solid var(--mist); border-top:3px solid var(--gold);
              background:var(--white); color:var(--ink); text-decoration:none; }
  .hb-field:hover { border-color:var(--stone); }
  .hb-field b { font-family:'Playfair Display',serif; font-size:19px; }
  .hb-field span { font-size:14px; color:var(--stone); line-height:1.55; }
  .hb-stack { display:flex; flex-wrap:wrap; gap:6px; padding:2px 16px 0; }
  .hb-stack i { font-style:normal; font-family:'DM Mono',monospace; font-size:10px; letter-spacing:.08em; text-transform:uppercase;
                color:var(--stone); border:1px solid var(--mist); padding:2px 7px; }
  .hb-live { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:16px; }
  .hb-tile { display:flex; flex-direction:column; gap:5px; padding:18px 20px; border:1px solid var(--mist); background:var(--white);
             color:var(--ink); text-decoration:none; border-top:3px solid var(--rust); }
  .hb-tile:nth-child(2) { border-top-color:var(--gold); } .hb-tile:nth-child(3) { border-top-color:#5a7a8a; }
  .hb-tile:hover { border-color:var(--ink); }
  .hb-k { font-family:'DM Mono',monospace; font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--stone); }
  .hb-v { font-family:'Playfair Display',serif; font-weight:900; font-size:28px; line-height:1.15; }
  .hb-s { font-size:14px; color:var(--stone); line-height:1.5; }
  .hb-group { margin:28px 0 12px; font-family:'Playfair Display',serif; font-size:22px; font-weight:700; }
  .hb-group:first-of-type { margin-top:0; }
  .hb-group a { color:var(--ink); text-decoration:none; } .hb-group a:hover { color:var(--rust); }
</style>
"""

LIVE_JS = r"""
<script>
(function(){
  function set(id, v, sub){ var el = document.getElementById(id); if (!el) return;
    el.querySelector('[data-live="v"]').textContent = v; el.querySelector('[data-live="s"]').textContent = sub; }
  function ago(ms){ var h = ms/3600000; if (h < 1) return Math.max(1, Math.round(ms/60000)) + ' min ago';
    if (h < 48) return Math.round(h) + ' h ago'; return Math.round(h/24) + ' days ago'; }
  function getJSON(u){ return fetch(u, {cache:'no-cache'}).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); }); }
  var nf = new Intl.NumberFormat('en-US');
  Promise.all([getJSON('/PELE/data/volcanoes.json'), getJSON('/PELE/data/episodes.json')]).then(function(r){
    var v = r[0], e = r[1], k = (v.volcanoes || []).find(function(x){ return /kilauea|kīlauea/i.test(x.name); });
    var lvl = k ? k.alert_level.charAt(0) + k.alert_level.slice(1).toLowerCase() : 'Status unknown';
    var sm = e.summary || {}, sub = '';
    if (sm.last_episode && sm.last_end_iso) sub = 'Fountain episode ' + sm.last_episode + ' ended ' + ago(Date.now() - Date.parse(sm.last_end_iso)) + (sm.last_height_m ? ', ' + nf.format(sm.last_height_m) + ' m high.' : '.');
    set('live-kilauea', lvl + (k && k.color_code ? ' · ' + k.color_code.charAt(0) + k.color_code.slice(1).toLowerCase() : ''), sub || 'Open PELE for the latest.');
  }).catch(function(){ set('live-kilauea', 'See PELE', 'The live feed didn’t load just now.'); });
  getJSON('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson').then(function(g){
    var f = (g.features || []).sort(function(a, b){ return b.properties.mag - a.properties.mag; })[0];
    if (!f) { set('live-quake', 'Quiet', 'Nothing M2.5+ in the last day.'); return; }
    var p = f.properties;
    set('live-quake', 'M' + p.mag.toFixed(1), p.place + ', ' + ago(Date.now() - p.time) + '. ' + nf.format(g.features.length) + ' quakes M2.5+ worldwide today.');
  }).catch(function(){ set('live-quake', 'See AFTERSHOCK', 'The live feed didn’t load just now.'); });
  getJSON('/rainier-snowpack/data/processed/snotel_latest.json').then(function(d){
    var i = d.index || {}, b = d.basin || {}, swe = typeof i.swe_in === 'number' ? i.swe_in : null;
    var v = swe === null ? 'No reading' : (swe === 0 ? 'No snow yet' : swe.toFixed(1) + ' in of water');
    var bits = [];
    if (typeof i.pct_median === 'number') bits.push(i.pct_median + '% of median');
    if (typeof b.days_since_snow === 'number') bits.push(b.days_since_snow + ' days since new snow');
    if (typeof i.precip_pct_median === 'number') bits.push('water-year precipitation ' + i.precip_pct_median + '% of median');
    set('live-rainier', v, (bits.length ? bits.join(' · ') : 'Seven SNOTEL stations around the mountain') + '.');
  }).catch(function(){ set('live-rainier', 'See STORM CHASER', 'The live feed didn’t load just now.'); });
})();
</script>
"""


def featured():
    s = (ROOT / "index.html").read_text(encoding="utf-8")
    a = s.index("const FEATURED = [")
    b = s.index("];", a)
    out = []
    for m in re.finditer(r"\{ url:\"([^\"]*)\", img:\"([^\"]*)\", alt:\"[^\"]*\", kicker:\"([^\"]*)\", hed:\"(.*?)\", dek:\"(.*?)\", stack:\[(.*?)\] \}", s[a:b]):
        url, img, kicker, hed, dek, stack = m.groups()
        name = re.sub(r"<br>\s*<em>(.*?)</em>", r" \1", hed)
        name = re.sub(r"<[^>]+>", "", name).replace(": ", ": ", 1)
        out.append(dict(url=url, img=img, kicker=kicker, name=name, dek=dek.replace('\\"', '"'),
                        stack=re.findall(r'"([^"]+)"', stack)))
    return out


def card(url, img, name, blurb, stack=None, col="var(--gold)"):
    media = (f'<img src="{esc(img)}" alt="" loading="lazy" decoding="async">' if img
             else f'<span class="tp-noimg" aria-hidden="true" style="--tc:{col}">{esc(name.split()[0])}</span>')
    pills = ("<span class=\"hb-stack\">" + "".join(f"<i>{esc(x)}</i>" for x in stack[:5]) + "</span>") if stack else ""
    return (f'      <a class="tp-card" href="{esc(url)}"{ext(url)}>{media}<b>{esc(name)}</b>'
            f'<span class="d">{esc(blurb)}</span>{pills}</a>')


def page(path, title, desc, img, h1, blurb, sections, js="", alt=""):
    """alt: describe img to show it beside the heading (above it on phones); without it, img is only the link preview."""
    out = [HEAD.format(title=esc(title), desc=esc(desc), path=path, img=img, nav=nav_html(h1)).replace("</head>", EXTRA_CSS + "</head>")]
    out.append('<main class="tp-main">')
    out.append('  <section class="tp-hero">\n    <div>' if alt else '  <section class="tp-sec" style="border-bottom:4px solid var(--gold)">')
    out.append('    <a class="tp-back" href="/">&larr; Home</a>')
    out.append(f'    <h1 class="tp-h1">{h1}</h1>')
    out.append(f'    <p class="tp-blurb">{blurb}</p>')
    if alt:
        out.append(f'    </div>\n    <img src="{esc(img)}" width="1672" height="941" fetchpriority="high" decoding="async" alt="{esc(alt)}">')
    out.append('  </section>')
    out += sections
    out.append('</main>')
    out.append(TAIL.replace("</body>", js + "</body>"))
    return "\n".join(out)


# /maps.html: picture cards under the map. Dashboards come from data/topics.json
# (so a new one shows up on its own); these lists only say which go where.
MAP_PROJECTS = ["https://brooksgroves.com/tuolumne/", "https://brooksgroves.com/range-finder/", "https://brooksgroves.com/whitby/", "https://brooksgroves.com/big-creek/", "https://brooksgroves.com/salmon-river/", "https://brooksgroves.com/northern-lights/", "https://brooksgroves.com/ruby-flyover/", "https://brooksgroves.com/Anole-watch/", "https://brooksgroves.com/rapa-nui/", "https://brooksgroves.com/three-sisters/", "https://brooksgroves.com/grenadines/",
                "https://brooksgroves.com/mono-lake/", "https://brooksgroves.com/crater-lake/",
                "https://brooksgroves.com/mother-lode/", "https://brooksgroves.com/project-kiva",
                "https://brooksgroves.com/lidar-explore/", "https://brooksgroves.com/solstice",
                "https://brooksgroves.com/cypress-dome-watch/", "https://brooksgroves.com/sentinel-stockpile/",
                "https://brooksgroves.com/dipodomys", "https://brooksgroves.com/little-free-pantry",
                "https://brooksgroves.com/30DayMapChallenge/2026/"]
MAP_DASH_TOPICS = ["earth", "weather", "nature"]       # everything else in these topics counts as a dashboard
FILMS = [  # flyovers, newest first
    ("/tuolumne/hetch-hetchy/#film", "/tuolumne/hetch-hetchy/film-poster.jpg", "🏞️ Hetch Hetchy, Without the Water",
     "Yosemite’s other valley. The reservoir drains, and you fly past two waterfalls and back down the river."),
    ("https://brooksgroves.com/salmon-river/", "/salmon-river/og-2.jpg", "🛶 Down the Lower Salmon",
     "Ride it live in your browser: five days and 62 miles on a raft through Idaho’s Lower Salmon canyons to the Snake, with a button for June high water."),
    ("https://brooksgroves.com/northern-lights/", "/blog/img/northern-lights/og-2.jpg", "🌌 The Night the Sky Moved",
     "Stand in the snow outside Reykjavík on March 1, 2017, live in your browser: the northern lights the way the instruments saw them, with the radio song NASA recorded that night."),
    ("https://brooksgroves.com/ruby-flyover/", "/blog/img/ruby-crest/og-2.jpg", "💎 The Ruby Crest",
     "Fly it live in your browser: 36.7 miles along the top of Nevada’s Ruby Mountains with the record holder, on lidar sharp enough to show the boulders."),
    ("https://brooksgroves.com/Anole-watch/", "/blog/img/six-islands-six-lizards/og-2.jpg", "🦎 Six Islands, Six Lizards",
     "Fly it live in your browser: Guadeloupe from the Death in Paradise harbor to a lizard on every island, then drain the sea."),
    ("/blog/la-soufriere-before-and-after-post.html", "/blog/img/la-soufriere/og-2.jpg", "🌋 La Soufrière, Before and After",
     "The old lava dome, the crater that replaced it in 2021, and the green climbing back."),
    ("/blog/grenadines-flight-post.html#mustique-film", "/blog/img/grenadines/mustique-dusk.jpg", "🌅 Mustique at Dusk",
     "Low along the beaches until the lights come on."),
    ("/rapa-nui/", "/rapa-nui/og-2.jpg", "🗿 Flight over Rapa Nui",
     "Fly it live in your browser: Easter Island, with a real 3D scan of the quarry where the statues were carved."),
    ("/three-sisters/", "/three-sisters/og-2.jpg", "🌋 Flight over the Three Sisters",
     "Fly it live in your browser: Oregon’s big three on laser-measured ground, with a button that takes the trees off."),
    ("/grenadines/", "/grenadines/og.jpg", "✈️ Flight over the Grenadines",
     "Fly it live in your browser: La Soufrière to Mustique at golden hour, on real satellite pictures."),
    ("/blog/to-have-and-have-not-post.html", "/blog/img/to-have-and-have-not/og-2.jpg", "🌊 Harry Morgan’s Sea",
     "Havana to Key West across a drained Florida Straits, the Gulf Stream lit from space."),
    ("/blog/pitons-flyover-post.html", "/blog/img/pitons-flyover/og-2.jpg", "🏝️ Between the Pitons",
     "A golden-hour flight over Saint Lucia, built from a cruise ship cabin."),
    ("/blog/torres-del-paine-post.html", "/blog/img/torres-del-paine/og-3.jpg", "🏔️ Torres del Paine, Twice",
     "A sunrise flight from Lago Grey to the Torres, and Patagonia in miniature."),
    ("/blog/athabasca-melt-post.html", "/blog/img/athabasca-melt/og-2.jpg", "🧊 The Athabasca Glacier, 1844 to 2100",
     "One view from the Icefield Centre lookout, 256 years of ice."),
    ("/blog/icefields-flyover-post.html", "/blog/img/icefields-flyover/og-2.jpg", "🏔️ The Icefields Parkway",
     "Lake Louise to the Columbia Icefield in 95 seconds."),
    ("/blog/mother-lode-post.html", "/images/features/mother-lode-hero.jpg", "⛏️ Columbia and the Mother Lode",
     "Low over the old diggings and the limestone they left standing."),
    ("/blog/solstice-revisited-post.html", "/images/features/solstice-hero.jpg", "☀️ Chaco Canyon at Dawn",
     "Down the canyon at sunrise on the summer solstice."),
    ("/blog/ruby-flyover-post.html", "/images/features/ruby-flyover.jpg", "💎 The Ruby Mountains",
     "Up Lamoille Canyon to Liberty Lake on 1 m lidar."),
    ("/blog/mono-flyover-post.html", "/blog/img/mono-flyover/og-3.jpg", "🌋 Mono Basin",
     "Tioga Pass, Mono Lake and the Mono Craters on 1 m lidar."),
    ("/blog/yosemite-flyover-post.html", "/blog/img/yosemite-flyover/og-2.jpg", "🧗 Yosemite",
     "Half Dome to Tunnel View and back on a June evening."),
    ("/blog/humphreys-orbit-post.html", "/blog/img/humphreys-orbit/og-2.jpg", "⛰️ Once Around Humphreys Peak",
     "A camera orbit around Arizona’s highest summit."),
    ("/blog/tuolumne-migration-post.html", "/blog/img/tuolumne-migration/og-2.jpg", "🧭 Where Tuolumne County Comes and Goes",
     "Migration arcs rising out of Sonora over a 3D California."),
]
RIDES = [  # "Fly It Live", the first row of The Work on the homepage: 3D places people steer themselves
    ("/whitby/", "/blog/img/whitby/og-1.jpg", "🌊 Whitby", "England, with the tide out"),
    ("/salmon-river/", "/salmon-river/og-2.jpg", "🛶 The Lower Salmon", "Idaho, by raft"),
    ("/northern-lights/", "/blog/img/northern-lights/og-2.jpg", "🌌 Northern Lights", "Iceland, March 1, 2017"),
    ("/ruby-flyover/", "/blog/img/ruby-crest/og-2.jpg", "💎 The Ruby Crest", "Nevada, 36.7 miles"),
    ("/big-creek/", "/big-creek/og-2.jpg", "🏞️ Big Creek", "Groveland, dry rock to flood"),
    ("/Anole-watch/", "/blog/img/six-islands-six-lizards/og-2.jpg", "🦎 Six Islands", "Guadeloupe and its lizards"),
    ("/three-sisters/", "/three-sisters/og-2.jpg", "🌋 The Three Sisters", "Oregon, trees on or off"),
    ("/rapa-nui/", "/rapa-nui/og-2.jpg", "🗿 Rapa Nui", "Easter Island and its statues"),
    ("/tuolumne/table-mountain/", "/tuolumne/table-mountain/og-1.jpg", "⛰️ Table Mountain", "Tuolumne County, by slider"),
    ("/grenadines/", "/grenadines/og.jpg", "✈️ The Grenadines", "La Soufrière to Mustique"),
    ("/crater-lake/", "/crater-lake/og.jpg", "🌋 Crater Lake", "Oregon, before and after"),
    ("/mono-lake/", "/mono-lake/og.jpg", "🪶 Mono Lake", "California, 177 years of water"),
    ("/little-reno/", "/blog/img/little-reno/og-hero.jpg", "🐺 Little Reno", "The UNR campus in miniature"),
]
MINIATURES = [  # tabletop dioramas
    ("/blog/lough-currane-castle-post.html", "/blog/img/lough-currane/og-2.jpg", "🏰 The Castle in the Lake",
     "A drowned castle in County Kerry, Ireland. Let the water out, then put the castle back."),
    ("/blog/little-reno-post.html", "/blog/img/little-reno/og-hero.jpg", "🐺 Little Reno",
     "The University of Nevada, Reno as a living miniature you can fly."),
    ("/blog/seattle-diorama-post.html", "/blog/img/seattle-diorama/og-2.jpg", "🏙️ Seattle in Miniature",
     "The Needle, the Monorail and the Westin, from OpenStreetMap."),
    ("/blog/zermatt-diorama-post.html", "/blog/img/zermatt-diorama/og-3.jpg", "🐄 Zermatt in Miniature",
     "The Matterhorn, gondolas, the Gornergrat train, chalets and cows."),
    ("/blog/dakar-diorama-post.html", "/blog/img/dakar-diorama/og-3.jpg", "🏁 The Dakar in Miniature",
     "The 2027 rally from the Algarve to Marrakech, with a convoy in the dust."),
    ("/blog/amalfi-diorama-post.html", "/blog/img/amalfi-diorama/og-3.jpg", "🍋 The Amalfi Coast in Miniature",
     "Capri, Positano, Ravello and the coast road, with boats on the sea."),
    ("/blog/yosemite-diorama-post.html", "/blog/img/yosemite-diorama/og-2.jpg", "🧗 Yosemite in Miniature",
     "The valley, its waterfalls and Camp 4, as a tabletop diorama."),
]
WEATHER = [  # Washington weather films
    ("/blog/wa-water-year-post.html", "/blog/img/wa-water-year/og-2.jpg", "💧 Washington’s Water Year",
     "Rain instead of snow, day by day, over 276 river gauges."),
    ("/blog/wa-floods-post.html", "/blog/img/wa-floods/og-2.jpg", "🌊 The December Floods",
     "December 2025, hour by hour, as the rivers broke their records."),
    ("/blog/wa-smoke-post.html", "/blog/img/wa-smoke/og-2.jpg", "🌫️ Washington’s Summer of Smoke",
     "Seven weeks of 2026 wildfire smoke, hour by hour."),
    ("/blog/wa-heat-dome-post.html", "/blog/img/wa-heat-dome/og-2.jpg", "🔥 The Week Seattle Hit 108",
     "The June 2021 heat dome, hour by hour."),
]
# /films/: a short silent preview (films/previews/<slug>.mp4, about 6 s at 480 px,
# cut from the post's film with ffmpeg) and the running time, by post url.
PREVIEWS = {
    "/tuolumne/hetch-hetchy/#film": ("hetch-hetchy", "1:12"),
    "/blog/lough-currane-castle-post.html": ("lough-currane", "0:31"),
    "https://brooksgroves.com/salmon-river/": ("lower-salmon", "live"),
    "https://brooksgroves.com/northern-lights/": ("northern-lights", "live"),
    "https://brooksgroves.com/ruby-flyover/": ("ruby-crest", "live"),
    "https://brooksgroves.com/Anole-watch/": ("anoles", "live"),
    "/blog/la-soufriere-before-and-after-post.html": ("la-soufriere", "0:57"),
    "/blog/grenadines-flight-post.html#mustique-film": ("mustique", "0:45"),
    "/blog/mother-lode-post.html": ("columbia", "1:48"),
    "/blog/solstice-revisited-post.html": ("chaco", "0:55"),
    "/blog/wa-heat-dome-post.html": ("heat-dome", "0:31"),
    "/blog/wa-smoke-post.html": ("wa-smoke", "0:52"),
    "/blog/wa-floods-post.html": ("wa-floods", "0:43"),
    "/blog/wa-water-year-post.html": ("water-year", "1:04"),
    "/blog/little-reno-post.html": ("little-reno", "0:32 + 0:52"),
    "/blog/to-have-and-have-not-post.html": ("harry", "2:28"),
    "/blog/pitons-flyover-post.html": ("pitons", "1:51"),
    "/blog/torres-del-paine-post.html": ("torres", "1:51 + 1:07"),
    "/blog/athabasca-melt-post.html": ("athabasca", "1:15"),
    "/blog/icefields-flyover-post.html": ("icefields", "1:35"),
    "/blog/ruby-flyover-post.html": ("ruby", "2:29"),
    "/blog/mono-flyover-post.html": ("mono", "2:14"),
    "/blog/yosemite-flyover-post.html": ("yosemite", "1:12"),
    "/blog/humphreys-orbit-post.html": ("humphreys", "0:20"),
    "/blog/tuolumne-migration-post.html": ("tuolumne", "0:14"),
    "/blog/seattle-diorama-post.html": ("seattle", "0:53"),
    "/blog/zermatt-diorama-post.html": ("zermatt", "1:00"),
    "/blog/dakar-diorama-post.html": ("dakar", "1:01"),
    "/blog/amalfi-diorama-post.html": ("amalfi", "1:00"),
    "/blog/yosemite-diorama-post.html": ("yosemite-mini", "0:50"),
}
FILMS_CSS = """
<style>
  .fm-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:18px; }
  .fm-card { display:flex; flex-direction:column; gap:6px; padding:0 0 16px; border:1px solid var(--mist); background:var(--white);
             color:var(--ink); text-decoration:none; overflow:hidden; transition:border-color .18s, box-shadow .18s, transform .18s; }
  .fm-card:hover { border-color:var(--stone); transform:translateY(-2px); box-shadow:0 10px 24px -16px rgba(28,26,22,.45); }
  .fm-card:focus-visible { outline:2px solid var(--rust); outline-offset:2px; }
  .fm-media { position:relative; display:block; aspect-ratio:16/9; background:var(--cream); border-bottom:1px solid var(--mist); margin-bottom:6px; overflow:hidden; }
  .fm-media img, .fm-media video { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; display:block; }
  .fm-media video { opacity:0; transition:opacity .3s; }
  .fm-card.playing .fm-media video { opacity:1; }
  .fm-len { position:absolute; right:8px; bottom:8px; z-index:2; font-family:'DM Mono',monospace; font-size:11px; letter-spacing:.06em;
            background:rgba(20,18,15,.78); color:#fff; padding:2px 7px; border-radius:2px; }
  .fm-play { position:absolute; left:8px; bottom:8px; z-index:2; width:28px; height:28px; border-radius:50%; background:rgba(20,18,15,.78);
             color:#fff; display:flex; align-items:center; justify-content:center; font-size:12px; padding-left:2px; }
  .fm-card.playing .fm-play { opacity:0; }
  .fm-card b { padding:0 16px; font-family:'Playfair Display',serif; font-size:19px; line-height:1.3; }
  .fm-card span.d { padding:0 16px; font-size:14px; color:var(--stone); line-height:1.55; }
  .fm-note { font-size:14px; color:var(--stone); margin:-4px 0 18px; }
  .tp-label.tr-h { font-family:'Playfair Display',serif; font-size:clamp(24px,3.4vw,32px); font-weight:900; letter-spacing:0; text-transform:none; color:var(--ink); margin-bottom:10px; }
  .tr-meta { font-family:'DM Mono',monospace; font-size:12px; letter-spacing:.1em; text-transform:uppercase; color:var(--stone); margin:-6px 0 10px; }
  .tr-intro { font-size:16px; line-height:1.7; max-width:64ch; margin:0 0 18px; }
  @media (prefers-reduced-motion: reduce) { .fm-card { transition:none; } .fm-card:hover { transform:none; } }
</style>
"""
FILMS_JS = """
<script>
/* Film previews: play on hover with a mouse; on phones, play the card that is
   most in view. Nothing loads until then (preload="none"). No autoplay when
   reduced motion or Save-Data is on. */
(function(){
  var cards=[].slice.call(document.querySelectorAll('.fm-card[data-preview]'));
  if(!cards.length) return;
  var calm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var save=navigator.connection&&navigator.connection.saveData;
  function vid(c){var v=c.querySelector('video');if(!v){v=document.createElement('video');v.muted=true;v.loop=true;
    v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.preload='none';
    v.src=c.getAttribute('data-preview');c.querySelector('.fm-media').appendChild(v);}return v;}
  function play(c){var v=vid(c);var p=v.play();c.classList.add('playing');if(p&&p.catch)p.catch(function(){c.classList.remove('playing');});}
  function stop(c){var v=c.querySelector('video');if(v){v.pause();}c.classList.remove('playing');}
  var hover=window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if(hover){cards.forEach(function(c){c.addEventListener('mouseenter',function(){play(c);});
    c.addEventListener('mouseleave',function(){stop(c);});
    c.addEventListener('focus',function(){if(!calm)play(c);});c.addEventListener('blur',function(){stop(c);});});return;}
  if(calm||save||!('IntersectionObserver' in window)) return;
  var cur=null,ratios=new Map();
  var io=new IntersectionObserver(function(es){es.forEach(function(e){ratios.set(e.target,e.intersectionRatio);});
    var best=null,br=0.6;ratios.forEach(function(r,c){if(r>br){br=r;best=c;}});
    if(best!==cur){if(cur)stop(cur);cur=best;if(cur)play(cur);}},{threshold:[0,.25,.5,.6,.75,.9,1]});
  cards.forEach(function(c){io.observe(c);});
})();
</script>
"""
TRIPS = [
    dict(id="caribbean-2026", icon="🚢", name="The Caribbean by sea",
         meta="Nov–Dec 2026 · Holland America’s Nieuw Amsterdam from Fort Lauderdale",
         intro="Aimee and I sailed out of Fort Lauderdale on November 29 on the Nieuw Amsterdam. I wrote and built these at sea and in port: "
               "a flight between Saint Lucia’s Pitons the day we docked in Castries, the cruise business by the numbers, the flying fish off the bow, "
               "and Hemingway on the way to Key West, our last port of call.",
         posts=["/blog/pitons-flyover-post.html", "/blog/cruise-economics-post.html", "/blog/flying-fish-post.html",
                "/blog/to-have-and-have-not-post.html", "/blog/have-and-have-not-companion-post.html"]),
    dict(id="canadian-rockies-2026", icon="🏔️", name="The Canadian Rockies",
         meta="October 2026 · Banff, the Icefields Parkway and Jasper",
         intro="On October 13 we drove the Icefields Parkway from Banff to Jasper, a road we’ve driven several times over the years. "
               "Out of it came a film of the Athabasca Glacier from 1844 to 2100, alongside the flight up the parkway I built "
               "from an evening on the same road the September before.",
         posts=["/blog/athabasca-melt-post.html", "/blog/icefields-flyover-post.html"]),
]


def films_page():
    def fcard(u, img, n, d):
        slug, length = PREVIEWS.get(u, ("", ""))
        prev = f' data-preview="/films/previews/{slug}.mp4"' if slug else ""
        badge = (f'<span class="fm-play" aria-hidden="true">▶</span><span class="fm-len">{esc(length)}</span>' if slug else "")
        return (f'      <a class="fm-card" href="{esc(u)}"{prev}><span class="fm-media">'
                f'<img src="{esc(img)}" alt="" loading="lazy" decoding="async">{badge}</span>'
                f'<b>{esc(n)}</b><span class="d">{esc(d)}</span></a>')
    sec = ['  <section class="tp-sec" aria-labelledby="fl-h">', '    <h2 class="tp-label" id="fl-h">Flyover films</h2>',
           '    <p class="fm-note">Camera flights over real terrain, on open elevation and satellite data. Most are built in forge3d; the newest are drawn live in the browser.</p>',
           '    <div class="fm-grid">']
    sec += [fcard(*f) for f in FILMS]
    sec += ['    </div>', '  </section>',
            '  <section class="tp-sec" aria-labelledby="mi-h">', '    <h2 class="tp-label" id="mi-h">In miniature</h2>',
            '    <p class="fm-note">Real places as tabletop dioramas, most of them from OpenStreetMap and elevation data.</p>',
            '    <div class="fm-grid">']
    sec += [fcard(*f) for f in MINIATURES]
    sec += ['    </div>', '  </section>',
            '  <section class="tp-sec" aria-labelledby="wx-h">', '    <h2 class="tp-label" id="wx-h">Washington weather</h2>',
            '    <p class="fm-note">Heat, smoke, floods and snow over 3D terrain, hour by hour or day by day.</p>',
            '    <div class="fm-grid">']
    sec += [fcard(*f) for f in WEATHER]
    sec += ['    </div>', '  </section>',
            '  <section class="tp-sec">',
            '    <p class="tp-blurb">The maps behind them, and the dashboards, are on <a href="/maps.html">the Maps page</a>, and <a href="/blog/every-flight-so-far-post.html">the story of the whole set</a> is on the blog. '
            'Nearly every film is open source: <a href="https://github.com/bdgroves" target="_blank" rel="noopener">the code is on GitHub</a>.</p>',
            '  </section>']
    n = len(FILMS) + len(MINIATURES) + len(WEATHER)
    html = page("/films/", "Films · Brooks Groves",
                f"{n} short films by Brooks Groves: flyovers of the Rockies, the Sierra, Patagonia and the Caribbean, and real places as tabletop dioramas.",
                "/images/features/films.jpg", "🎬 Films",
                f"{len(FILMS)} flyovers, {len(MINIATURES)} miniatures and {len(WEATHER)} weather films. Hover over one (or scroll, on a phone) for a few seconds of it; click through for the film and the story behind it.",
                sec, FILMS_JS, alt="An old film projector on a rock ledge at night, its beam lighting up a mountain valley in full daylight").replace("</head>", FILMS_CSS + "</head>", 1)
    return write(ROOT / "films" / "index.html", html), n


def trips_page():
    from keep_reading import IMAGE_OVERRIDES, card_image, page_file
    posts = {}
    s = (ROOT / "tags.html").read_text(encoding="utf-8")
    for m in re.finditer(r'\{[^{}]*"url"[^{}]*\}', s):
        try:
            d = json.loads(m.group(0))
        except ValueError:
            continue
        posts[d["url"].replace("https://brooksgroves.com", "")] = d
    sec = []
    for t in TRIPS:
        sec += [f'  <section class="tp-sec" id="{t["id"]}" aria-labelledby="{t["id"]}-h">',
                f'    <h2 class="tp-label tr-h" id="{t["id"]}-h">{t["icon"]} {esc(t["name"])}</h2>',
                f'    <p class="tr-meta">{esc(t["meta"])}</p>', f'    <p class="tr-intro">{esc(t["intro"])}</p>',
                '    <div class="tp-dash">']
        for u in t["posts"]:
            d = posts.get(u)
            if not d:
                print(f"trips: {u} is not in tags.html, skipped")
                continue
            img = IMAGE_OVERRIDES.get(u) or card_image(page_file("https://brooksgroves.com" + u), u)
            sec.append(card(u, img, d["title"], d["dek"]))
        sec += ['    </div>', '  </section>']
    html = page("/trips/", "Trips · Brooks Groves",
                "Posts, films and notes from Brooks Groves’s trips, gathered by trip: the Caribbean by cruise ship and the Canadian Rockies.",
                "/images/features/trips.jpg", "🧳 Trips",
                "Some of the posts here start on the road. These are gathered by trip, newest trip first.",
                sec, alt="A folded paper map on a rock, with a tropical bay rising from one half and snowy mountains from the other").replace("</head>", FILMS_CSS + "</head>", 1)
    return write(ROOT / "trips" / "index.html", html), len(TRIPS)


# /archive/ ("The Attic"): finished events, parked projects and the original
# write-ups that now have a newer "Revisited" version. Nothing is deleted: every
# page keeps its address, and the originals carry a banner pointing to the new one.
ARCHIVE_EVENTS = [  # (url, img, name, blurb)
    ("/giro-2026.html", "/images/features/giro-2026.jpg", "🇮🇹 Giro d’Italia 2026", "The stage tracker for the 109th Giro, Bulgaria to Rome, May 8–31."),
    ("/tdf-2026.html", "/images/features/tdf-2026.jpg", "🇫🇷 Tour de France 2026", "The stage tracker for the 113th Tour, Barcelona to Paris, July 4–26."),
    ("/vuelta-2026.html", "/images/features/vuelta-2026.jpg", "🇪🇸 Vuelta a España 2026", "The stage tracker for the 81st Vuelta, Monaco to Granada, August 22 to September 13."),
    ("/blog/30daymapchallenge-2026.html", "/blog/img/30daymapchallenge-2026/og.jpg", "🗺️ #30DayMapChallenge 2026", "All thirty November maps in one place."),
    ("https://brooksgroves.com/30DayChartChallenge/2026/", "/images/features/30daychartchallenge.jpg", "📊 #30DayChartChallenge 2026", "A full set of thirty charts for the 2026 prompts."),
    ("/blog/edgar-2026-season-post.html", "/images/features/edgar.jpg", "⚾ The 2026 Mariners season", "76–86, and what my dashboard missed."),
]
ARCHIVE_PARKED = [
    ("/blog/bdgrovesbot.html", "/blog/img/bdgrovesbot/og.jpg", "🔥 BdgrovesBot (parked)", "The wildfire bot that edited Wikipedia at 7am, resting for now."),
    ("/blog/alert-bots-revisited-post.html", "/blog/img/alert-bots-revisited-post/og.jpg", "🌙 The weather bots (on standby)", "The Sierra and Puget Sound alert bots, posting only what matters."),
]
ARCHIVE_EARLIER = {  # original write-up: its newer version
    "/blog/pele-blog-post.html": "/blog/pele-revisited-post.html",
    "/blog/aftershock-post.html": "/blog/aftershock-revisited-post.html",
    "/blog/solstice-post.html": "/blog/solstice-revisited-post.html",
    "/blog/sentinel-stockpile-post.html": "/blog/sentinel-stockpile-revisited-post.html",
    "/blog/cascadia-wx-post.html": "/blog/cascadia-wx-revisited-post.html",
    "/blog/weather-station-post.html": "/blog/weather-station-revisited-post.html",
    "/blog/sierra-flow-cobol-post.html": "/blog/sierra-flow-revisited-post.html",
    "/blog/sierra-alert-bot-post.html": "/blog/alert-bots-revisited-post.html",
}


def archive_page():
    from keep_reading import IMAGE_OVERRIDES, card_image, page_file
    from home_topics import posts
    by = {p["url"].replace("https://brooksgroves.com", ""): p for p in posts()}
    img = lambda u: IMAGE_OVERRIDES.get(u) or card_image(page_file("https://brooksgroves.com" + u), u)
    sec = ['  <section class="tp-sec" id="events" aria-labelledby="ev-h">', '    <h2 class="tp-label" id="ev-h">Finished events</h2>',
           '    <div class="tp-dash">']
    sec += [card(u, i, n, d) for u, i, n, d in ARCHIVE_EVENTS]
    sec += ['    </div>', '  </section>',
            '  <section class="tp-sec" id="parked" aria-labelledby="pk-h">', '    <h2 class="tp-label" id="pk-h">Parked projects</h2>',
            '    <div class="tp-dash">']
    sec += [card(u, i, n, d) for u, i, n, d in ARCHIVE_PARKED]
    sec += ['    </div>', '  </section>',
            '  <section class="tp-sec" id="earlier" aria-labelledby="er-h">', '    <h2 class="tp-label" id="er-h">Earlier versions</h2>',
            '    <p class="tp-blurb">The first write-ups of projects I later went back to. Each one has a newer version, linked at the top of the page.</p>',
            '    <div class="tp-dash">']
    for o, nw in ARCHIVE_EARLIER.items():
        d = by.get(o)
        if not d:
            print(f"archive: {o} is not in tags.html, skipped")
            continue
        newer = by.get(nw, {}).get("title", "the newer version")
        sec.append(card(o, img(o), d["title"], f"Newer version: {newer}"))
    sec += ['    </div>', '  </section>']
    n = len(ARCHIVE_EVENTS) + len(ARCHIVE_PARKED) + len(ARCHIVE_EARLIER)
    html = page("/archive/", "The Attic · Brooks Groves",
                "The Attic on brooksgroves.com: finished events like the 2026 Grand Tours, parked projects, and the first write-ups of projects that now have newer versions.",
                "/images/features/attic.jpg", "🗄️ The Attic",
                "Past events, parked projects and earlier versions of posts, kept so every old link still works. Nothing up here is broken, just finished.", sec)
    # the heading sits beside the picture (above it on phones)
    top = '  <section class="tp-sec" style="border-bottom:4px solid var(--gold)">\n'
    assert top in html, "page() changed its heading: fix archive_page()"
    a, b = html.split(top, 1)
    head, rest = b.split("  </section>", 1)
    html = (a + '  <section class="tp-hero">\n    <div>\n' + head + '    </div>\n'
            '    <img src="/images/features/attic.jpg" width="1672" height="941" decoding="async" alt="A sunlit attic: three old wool cycling jerseys on hangers, a baseball glove on a trunk, and a small robot asleep under a blanket.">\n'
            '  </section>' + rest)
    return write(ROOT / "archive" / "index.html", html), n


def lost_page():
    """/404.html: what GitHub Pages shows for an address that isn't there."""
    old = ('<script>\n  // HopLove moved from /hoplore/ to /hoplove/ (Sept 2026): send old links to the same page at the new address.\n'
           "  (function () { var p = location.pathname;\n"
           "    if (/^\\/hoplore(\\/|$)/.test(p)) location.replace(p.replace(/^\\/hoplore/, '/hoplove') + location.search + location.hash); })();\n</script>\n")
    links = [("/", "🏠", "Home", "The front page"), ("/blog/", "📝", "Blog", "Every post, newest first"), ("/maps.html", "🗺️", "Maps & films", "Maps, 3D rides and flyovers"),
             ("/live/", "📡", "Live data", "Volcanoes, rivers, snow and tides"), ("/outside.html", "🚴", "Outside", "Racing, the teams and the taproom"), ("/hoplove/", "🍺", "HopLove", "If you were after beer")]
    sec = ['  <section class="tp-sec">', '    <form class="lp-find" action="/search/" method="get" role="search"><input type="search" name="q" placeholder="Search the site" aria-label="Search the site"><button type="submit">Search</button></form>',
           '    <div class="hb-fields">'] + [f'      <a class="hb-field" href="{u}"><b>{i} {esc(n)}</b><span>{esc(d)}</span></a>' for u, i, n, d in links] + ['    </div>', '  </section>']
    h = page("/404.html", "Page not found · Brooks Groves", "That page isn’t here.", "/images/features/tuolumne-county.jpg", "🧭 Off the map",
             "There’s no page at this address. It may have moved, or the link has a typo. Try a search, or start from one of these.", sec)
    h = re.sub(r'\s*<link rel="canonical"[^>]*>|\s*<meta property="og:url"[^>]*>', "", h)
    css = "<style>.lp-find{display:flex;gap:8px;margin:0 0 22px;max-width:520px}.lp-find input{flex:1;min-width:0;font:inherit;font-size:16px;padding:10px 12px;border:1px solid var(--stone);background:var(--white);color:var(--ink)}.lp-find button{font:inherit;padding:10px 18px;border:0;background:var(--ink);color:var(--parchment);cursor:pointer}</style>\n"
    h = h.replace("</head>", '<meta name="robots" content="noindex">\n' + css + old + "</head>", 1)
    return write(ROOT / "404.html", h)


MAPS_CSS = """  <style>
    .mp { margin-top:3rem; padding-top:2rem; border-top:2px solid var(--ink); }
    .mp-head { font-family:'Playfair Display',serif; font-size:clamp(1.4rem,3vw,1.9rem); font-weight:900; margin:0 0 .35rem; }
    .mp-desc { color:var(--stone); font-size:.95rem; line-height:1.6; margin:0 0 1.25rem; max-width:62ch; }
    .mp-group { font-family:'DM Mono',monospace; font-size:0.625rem; letter-spacing:.14em; text-transform:uppercase; color:var(--stone); margin:1.75rem 0 .75rem; }
    .mp .tp-dash { display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:16px; }
    .mp .tp-card { display:flex; flex-direction:column; gap:6px; padding:0 0 16px; border:1px solid var(--mist); background:var(--white); color:var(--ink); text-decoration:none; overflow:hidden; transition:border-color .18s, box-shadow .18s, transform .18s; }
    .mp .tp-card:hover { border-color:var(--stone); transform:translateY(-2px); box-shadow:0 10px 24px -16px rgba(28,26,22,.45); }
    .mp .tp-card:focus-visible { outline:2px solid var(--rust); outline-offset:2px; }
    .mp .tp-card img { width:100%; height:auto; aspect-ratio:16/9; object-fit:cover; display:block; margin-bottom:6px; border-bottom:1px solid var(--mist); background:var(--cream); }
    .mp .tp-card b { padding:0 16px; font-family:'Playfair Display',serif; font-size:18px; line-height:1.3; }
    .mp .tp-card span.d { padding:0 16px; font-size:13.5px; color:var(--stone); line-height:1.55; }
    @media (prefers-reduced-motion: reduce) { .mp .tp-card { transition:none; } .mp .tp-card:hover { transform:none; } }
  </style>"""


def maps_cards(cfg) -> bool:
    path = ROOT / "maps.html"
    s = path.read_text(encoding="utf-8")
    a, b = "<!-- maps-cards:start (scripts/hub_pages.py) -->", "<!-- maps-cards:end -->"
    if a not in s or b not in s:
        print("hub pages: maps.html has no maps-cards markers, skipped")
        return False
    dash = {x["url"]: x for t in cfg["topics"] for x in t.get("dashboards", [])}
    # A map that isn't a dashboard borrows its card from the homepage's Featured list.
    feat = {f["url"]: {"url": f["url"], "img": f["img"], "name": f["name"], "blurb": f["dek"]} for f in featured()}
    projects = [dash.get(u) or feat[u] for u in MAP_PROJECTS if u in dash or u in feat]
    live = [x for t in cfg["topics"] if t["id"] in MAP_DASH_TOPICS for x in t.get("dashboards", [])
            if x["url"] not in MAP_PROJECTS]
    out = [a, MAPS_CSS, '  <section class="mp" aria-labelledby="mp-h">',
           '    <h2 class="mp-head" id="mp-h">Projects, dashboards and films</h2>',
           '    <p class="mp-desc">The maps that grew into projects: lidar atlases and analyses, dashboards that update on their own, and flyover films and tabletop dioramas.</p>',
           '    <h3 class="mp-group">GIS projects</h3>', '    <div class="tp-dash">']
    out += [card(x["url"], x.get("img", ""), x["name"], x["blurb"]) for x in projects]
    out += ['    </div>', '    <h3 class="mp-group">Live dashboards</h3>', '    <div class="tp-dash">']
    out += [card(x["url"], x.get("img", ""), x["name"], x["blurb"]) for x in live]
    out += ['    </div>', '    <h3 class="mp-group">Flyover films · <a href="/films/">all of them, with previews &rarr;</a></h3>', '    <div class="tp-dash">']
    out += [card(u, img, n, d) for u, img, n, d in FILMS]
    out += ['    </div>', '    <h3 class="mp-group">In miniature</h3>', '    <div class="tp-dash">']
    out += [card(u, img, n, d) for u, img, n, d in MINIATURES]
    out += ['    </div>', '  </section>', '  ' + b]
    i, j = s.index(a), s.index(b) + len(b)
    new = s[:i] + "\n".join(out) + s[j:]
    if new == s:
        return False
    path.write_text(new, encoding="utf-8")
    return True


def ride_row() -> bool:
    """The "Fly It Live" tiles on the homepage, between the RIDES markers."""
    path = ROOT / "index.html"
    s = path.read_text(encoding="utf-8")
    a, b = "<!-- RIDES:START (scripts/hub_pages.py) -->", "<!-- RIDES:END -->"
    out = [a] + [f'        <a class="ride" href="{esc(u)}"><img src="{esc(img)}" alt="" loading="lazy" decoding="async">'
                 f'<b>{esc(n)}</b><span>{esc(d)}</span></a>' for u, img, n, d in RIDES]
    i, j = s.index(a), s.index(b)
    new = s[:i] + "\n".join(out) + "\n        " + s[j:]
    if new == s:
        return False
    path.write_text(new, encoding="utf-8")
    return True


def build():
    cfg = json.loads((ROOT / "data/topics.json").read_text(encoding="utf-8"))
    changed = 0

    # /work/
    feats = featured()
    sec = ['  <section class="tp-sec" aria-labelledby="f-h">', '    <h2 class="tp-label" id="f-h">Featured projects</h2>',
           '    <div class="tp-dash">']
    sec += [card(f["url"], f["img"], f["name"], f["dek"], f["stack"]) for f in feats]
    sec += ['    </div>', '  </section>',
            '  <section class="tp-sec" aria-labelledby="by-h">', '    <h2 class="tp-label" id="by-h">By field</h2>',
            '    <div class="hb-fields">']
    sec += [f'      <a class="hb-field" href="{u}"><b>{e} {n}</b><span>{esc(b)}</span></a>' for e, n, u, b in FIELDS]
    sec += ['    </div>', '  </section>',
            '  <section class="tp-sec">',
            '    <p class="tp-blurb">Every project is open source: <a href="https://github.com/bdgroves" target="_blank" rel="noopener">the code is on GitHub</a>, '
            'and <a href="/topics/">the posts behind them are here, by topic</a>.</p>',
            '  </section>']
    changed += write(ROOT / "work" / "index.html", page(
        "/work/", "Work · Brooks Groves",
        "Brooks Groves's GIS and data projects: live dashboards, lidar atlases and analyses, by field.",
        "/images/features/work.jpg", "Work",
        f"{len(feats)} featured projects and eight fields: live dashboards, lidar atlases and the analyses behind them.", sec,
        alt="An old wooden map cabinet with its drawers pulled open, each holding a small living landscape"))

    # /live/
    sec = ['  <section class="tp-sec" aria-labelledby="now-h">', '    <h2 class="tp-label" id="now-h">Right now</h2>',
           '    <div class="hb-live">',
           '      <a class="hb-tile" id="live-kilauea" href="https://brooksgroves.com/PELE" target="_blank" rel="noopener"><span class="hb-k">🌋 Kīlauea</span><span class="hb-v" data-live="v">…</span><span class="hb-s" data-live="s">Checking PELE</span></a>',
           '      <a class="hb-tile" id="live-quake" href="https://brooksgroves.com/aftershock" target="_blank" rel="noopener"><span class="hb-k">🌍 Biggest quake, last 24 hours</span><span class="hb-v" data-live="v">…</span><span class="hb-s" data-live="s">Checking USGS</span></a>',
           '      <a class="hb-tile" id="live-rainier" href="https://brooksgroves.com/rainier-snowpack" target="_blank" rel="noopener"><span class="hb-k">❄️ Rainier snowpack</span><span class="hb-v" data-live="v">…</span><span class="hb-s" data-live="s">Checking STORM CHASER</span></a>',
           '    </div>', '  </section>',
           '  <section class="tp-sec" aria-labelledby="all-h">', '    <h2 class="tp-label" id="all-h">These update on their own</h2>']
    n = 0
    first = ["weather", "earth", "maps", "nature", "sports", "builds"]     # the liveliest first
    rest, seen = [], set()
    for t in sorted(cfg["topics"], key=lambda t: first.index(t["id"]) if t["id"] in first else 99):
        col = TOPIC_COLORS.get(t["id"], "var(--gold)")
        for x in t.get("dashboards", []):                                  # a project can sit under two topics: show it once here
            if not x.get("live") and x["url"] not in seen:
                seen.add(x["url"])
                rest.append(card(x["url"], x.get("img", ""), x["name"], x["blurb"], col=col))
        d = [x for x in t.get("dashboards", []) if x.get("live")]          # "live": true in data/topics.json
        if not d:
            continue
        sec.append(f'    <h3 class="hb-group"><a href="/topics/{t["id"]}/">{t["icon"]} {esc(t["name"])}</a></h3>')
        sec.append('    <div class="tp-dash">')
        sec += [card(x["url"], x.get("img", ""), x["name"], x["blurb"], col=col) for x in d]
        sec.append('    </div>')
        n += len(d)
    sec += ['  </section>', '  <section class="tp-sec" aria-labelledby="also-h">',
            '    <h2 class="tp-label" id="also-h">Also here: 3D rides, atlases and tools</h2>', '    <div class="tp-dash">'] + rest + ['    </div>']
    sec.append('  </section>')
    changed += write(ROOT / "live" / "index.html", page(
        "/live/", "Live data · Brooks Groves",
        "Live dashboards by Brooks Groves: Kīlauea, earthquakes, Rainier snowpack, Lake Tahoe, Sierra rivers, tides, fog and more, updating on their own.",
        "/images/features/live-data.jpg", "Live data",
        f"{n} pages that keep themselves up to date, from Kīlauea to Lake Tahoe. First, three readings, as of each one’s last update:",
        sec, LIVE_JS, alt="A paper chart recorder on a mountain ledge, its ink line running off the paper to become the skyline"))
    changed += maps_cards(cfg)
    changed += ride_row()
    c, nf = films_page(); changed += c
    c, nt = trips_page(); changed += c
    c, na = archive_page(); changed += c
    changed += lost_page()
    import tuolumne_page
    c, nc = tuolumne_page.build(); changed += c
    print(f"hub pages: /tuolumne/ ({nc} projects)")
    import history_page
    changed += history_page.build()
    import hetch_page
    changed += hetch_page.build()
    print(f"hub pages: /archive/ ({na} items)")
    print(f"hub pages: /films/ ({nf} films), /trips/ ({nt} trips)")
    print(f"hub pages: /work/ ({len(feats)} projects), /live/ ({n} dashboards); {changed} changed")


if __name__ == "__main__":
    build()
