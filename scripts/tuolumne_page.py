"""
The Tuolumne County page: /tuolumne/.

    python3 scripts/tuolumne_page.py        (hub_pages.py runs it too)

Everything on the site about Brooks's home county, in one place. Same look and
header as the topic and hub pages. From the top:

  0. HERO: Brooks's ChatGPT picture (prompt 36 in the private notes). It is
     also the link preview and the picture on the homepage card.
  1. Right now: a strip of weather alerts and six live readings, drawn in the
     browser by LIVE_JS. Alerts come from the National Weather Service at four
     points (Groveland, Sonora, Pinecrest, Tuolumne Meadows: the foothills and
     the high country often have different ones), fires from the national WFIGS
     feed, quakes and the two river gages from the USGS, Groveland's weather
     from the Weather Service. All of those are asked live, on opening and every
     10 minutes after; /weather.json and the Sierra Streamflow dashboard's file
     are the fallbacks. The Wildcats come from data/sonora-football.json.
     Highways and headlines can't be asked from a web page, so they come from a
     small Cloudflare helper (workers/tuolumne-now/) or from the copy that
     scripts/fetch_tuolumne.py saves on the side branch tuolumne-live,
     whichever is newer. That copy also holds the road cameras. GitHub's timer
     runs late and skips, so the copy can be hours old; past 6 hours the road
     report is hidden.
     Tapping a camera opens it big: Caltrans's live video when the robot found
     it up, otherwise the newest still. Safari plays the video by itself; other
     browsers load js/vendor/hls.light.min.js, only at that moment.
     Anything whose feed fails says so. WX opens the weather station on
     Groveland itself (it takes any place as #@lat,lon,name,state).
  2. Did you know: Brooks's Tuolumne charts (CHARTS), made in December 2026 as
     sketches for the 2027 #30DayChartChallenge. Source, data and notes on what
     was checked: bdgroves/30DayChartChallenge, 2027/sketches/. Pictures are
     1600 px copies in images/tuolumne/. Two big ones, PLAY (the one you can
     move, on its own page: scripts/table_mountain_3d.py), then the square ones
     and the tall ones (list those in TALL). rows() splits each group so every
     row is full, so any number works. MAPS3 is a row of three maps from the
     watershed post, using the post's own pictures.
     Before it, a wide card (STORY) leads to the history page, /tuolumne/history/
     (scripts/history_page.py).
  3. A map of the county with a pin for each project that has a place. The base
     (images/features/tuolumne-map.jpg) is his own "Three roads, twelve stops"
     map with the stop numbers taken out. PINS holds each pin's spot as a
     percent of that picture, worked out from real coordinates (the base is
     California Albers, fitted to the twelve stops; the fit is within a pixel).
  4. The projects, by hand, in SECTIONS. To add one, add a line. Cards sit
     three to a row; when the count doesn't divide by three, the first card (or
     the first two) grows to fill the row, so put the best one first.
  5. VISIT: links for people who want to go, or want the history. Each was
     opened and checked on Dec 29, 2026.

Memoir stories are left off on purpose: that site is private.
"""
from __future__ import annotations

from home_topics import ROOT, esc
from topic_pages import write

PATH = "/tuolumne/"
MAP = "/images/features/tuolumne-map.jpg"
BIG_MAP = "/blog/four-maps/tuolumne.html"
HERO = "/images/features/tuolumne-county.jpg"
WX = "https://brooksgroves.com/weather-station/#@37.8385,-120.2327,Groveland,CA"

PINS = [  # (left %, top %, which side the label sits, label, url)
    (44.86, 47.56, "t", "🌲 The trees", "/blog/tuolumne-trees-post.html"),
    (21.21, 51.98, "l", "⛏️ Mother Lode", "https://brooksgroves.com/mother-lode/"),
    (16.35, 66.38, "l", "🌋 Table Mountain", "/blog/river-to-stone-post.html"),
    (22.38, 58.34, "l", "🧭 Comes and goes", "/blog/tuolumne-migration-post.html"),
    (29.03, 77.91, "l", "🔥 Fifty years of fire", "/blog/tuolumne-watershed-post.html"),
    (34.67, 75.86, "t", "🏞️ Big Creek", "https://brooksgroves.com/big-creek/"),
    (45.46, 78.33, "b", "🏨 Cliff House", "/blog/cliff-house-post.html"),
    (59.55, 63.07, "t", "💧 Hetch Hetchy", "/tuolumne/hetch-hetchy/"),
    (92.65, 67.02, "b", "🏔️ Over the pass", "/blog/mono-flyover-post.html"),
]

SECTIONS = [  # (id, heading, note, [(url, image, name, blurb)])
    ("water", "💧 Water, fire and trees", "", [
        ("https://brooksgroves.com/big-creek/", "/big-creek/og-2.jpg", "🏞️ Big Creek, in 3D",
         "Stand on the bank at my hometown gage: today’s water, the year 2026, or the 2023 flood. The trees and the big rocks are where a laser found them."),
        ("/tuolumne/hetch-hetchy/", "/tuolumne/hetch-hetchy/og-1.jpg", "💧 The Valley Under the Water",
         "Hetch Hetchy before the dam, during the fight and now. Drag the handle and the lake turns back into a meadow."),
        ("/blog/tuolumne-trees-post.html", "/blog/img/tuolumne-trees/og-1.jpg", "🌲 Counting the Giants",
         "318,791 big trees, 7,828 satellite flags, and a closer look at what happened to them."),
        ("/blog/big-creek-post.html", "/blog/img/big-creek/slice.jpg", "🔦 The Laser Came on a Lucky Day",
         "Why the creek had to be nearly dry to be drawn, the night it came up almost four feet, and waves that stand still."),
        ("/blog/the-creek-that-isnt-there.html", "/blog/img/the-creek-that-isnt-there/og-1.jpg", "🪨 The Creek That Isn’t There",
         "Big Creek, behind my hometown, is dry more than a third of the time. Then it floods."),
        ("https://brooksgroves.com/sierra-streamflow", "/images/features/streamflow.jpg", "🌊 Sierra Streamflow",
         "Eight live river gages, Big Creek and the Tuolumne included, each against its own history."),
        ("/blog/sierra-streamflow-2027-post.html", "/blog/img/sierra-streamflow-2027/og-2.jpg", "☔ A New Water Year, and a Big El Niño",
         "What 46 years of Merced River records say about El Niño winters like this one."),
        ("/blog/tuolumne-watershed-post.html", "/blog/img/tuolumne-watershed-post/og.jpg", "🔥 Thirty Minutes, Fifty Years of Fire",
         "1,189 streams, 90 major fires since 1950, and one that broke out on the ground I was mapping while I mapped it."),
        ("/blog/bdgrovesbot.html", "/blog/img/bdgrovesbot/og.jpg", "🤖 BdgrovesBot",
         "The bot I built to keep Wikipedia’s page on the county’s 2026 wildfires up to date. It’s resting for now."),
        ("/blog/sierra-flow-revisited-post.html", "/images/features/sierra-flow-hero.jpg", "📟 SIERRA-FLOW",
         "The same rivers read by a COBOL program and printed on green-bar paper."),
    ]),
    ("places", "⛏️ Gold country and a lost hotel", "", [
        ("/blog/river-to-stone-post.html", "/blog/img/river-to-stone/og-2.jpg", "🌋 The River That Turned to Stone",
         "Lava filled a river canyon near Jamestown, the canyon wore away, and the riverbed is a mountain now. Then a climb up to the snow."),
        ("https://brooksgroves.com/mother-lode/", "/images/features/mother-lode-hero.jpg", "⛏️ Mother Lode",
         "The county’s gold country in bare-earth lidar, with 1,040 shafts, adits and prospect pits from the old topo maps."),
        ("/blog/mother-lode-post.html", "/images/features/mother-lode.jpg", "🎬 The Holes in the Hills Where I Grew Up",
         "The story behind the mine map, with a low flight over Columbia and the old diggings."),
        ("/blog/cliff-house/visit.html", "/blog/img/cliff-house/cover.jpg", "🏨 Room 7 at the Cliff House",
         "Look around the hotel that stood above Rainbow Pool, rebuilt from postcards, a family map and lidar."),
    ]),
    ("people", "🏡 The people", "", [
        ("/blog/cattle-guard.html", "/blog/img/cattle-guard/og.jpg", "🐄 If You Hit the Third Cattle Guard",
         "A cocktail-napkin map from the Iron Door Saloon, and the hot springs over the mountains in the 1980s."),
        ("/blog/tuolumne-migration-post.html", "/blog/img/tuolumne-migration/og-2.jpg", "🧭 Where Tuolumne County Comes and Goes",
         "Where people go when they leave, and where newcomers come from, as arcs rising out of Sonora."),
        ("/blog/biggest-generation-post.html", "/blog/img/biggest-generation/og.jpg", "👥 Who’s the Biggest Generation?",
         "Boomers lead 15 of the county’s 18 census tracts."),
    ]),
    ("road", "🏔️ Up Highway 120", "Yosemite Valley is next door in Mariposa County, and Mono Lake is over the top. Same road.", [
        ("/blog/yosemite-flyover-post.html", "/blog/img/yosemite-flyover/og-2.jpg", "🧗 Down Yosemite Valley and Back",
         "A 73-second flight from Half Dome to Tunnel View and back."),
        ("/blog/yosemite-diorama-post.html", "/blog/img/yosemite-diorama/og-2.jpg", "🏕️ Yosemite in Miniature",
         "The valley as a tabletop diorama, with seven waterfalls and Camp 4."),
        ("/blog/mono-flyover-post.html", "/blog/img/mono-flyover/og-3.jpg", "🏔️ Over the Pass",
         "A flight from Tioga Pass down to Mono Lake."),
    ]),
]

VISIT = [  # (kind, name, link, what it is)
    ("🧳 Plan a trip", "Visit Tuolumne County", "https://www.visittuolumne.com/", "The visitors’ guide: places to stay and eat, and what’s on."),
    ("⛏️ Gold Rush town", "Columbia State Historic Park", "https://www.parks.ca.gov/?page_id=552", "A real Gold Rush town, kept as a state park. It’s free to walk in."),
    ("🚂 Steam trains", "Railtown 1897", "https://www.railtown1897.org/", "In Jamestown, and home to Sierra No. 3, the movie-star engine in my chart."),
    ("🏛️ County history", "Tuolumne County Museum", "https://tchistory.org/", "In the old county jail in Sonora, with the Historical Society’s photos and stories."),
    ("🌲 Groveland history", "Groveland Yosemite Gateway Museum", "https://grovelandmuseum.org/", "My hometown’s museum, right on Highway 120. Free, and run by volunteers."),
    ("🌳 The first people", "Tuolumne Band of Me-Wuk Indians", "https://mewuk.com/cultural/history/", "Their own history here, going back thousands of years."),
]

NOVEMBER = [  # #30DayMapChallenge 2026 maps about home: (day, name, which part of the picture to show)
    ("03", "Every fire around Groveland", "50%"), ("10", "Big Creek on a 1960s line printer", "50%"),
    ("12", "The Tuolumne powers San Francisco", "100%"), ("14", "Big Creek at full scale", "0%"), ("21", "Groveland, by volunteers", "40%"),
    ("22", "The world from Groveland", "50%"), ("24", "Every stream that reaches Modesto", "30%"),
]

CHARTS = [  # (file in images/tuolumne/, title, the surprise, alt text)
    ("population", "The county that emptied out", "The Gold Rush filled it, and then people left. In 1960 the county still had fewer residents than in 1860.",
     "Line chart of Tuolumne County's population: 16,229 in 1860, down to 6,082 in 1890, and still 14,404 in 1960. It then climbs to 55,620 in 2020."),
    ("river-heartbeat", "The river has a heartbeat", "Spring sun melts the snow all afternoon, and the water takes hours to come down the canyon. So the Tuolumne swells every night. In these two weeks of 2025 it peaked around 1 a.m.",
     "Line chart of the Tuolumne River above Hetch Hetchy from May 21 to June 3, 2025. The flow rises and falls once a day like a heartbeat, by about 718 cubic feet per second, with peaks around 1 a.m. A smaller chart shows all of 2025, dominated by the spring snowmelt."),
    ("place-names", "There really is a Toejam Lake", "The federal list has 1,075 place names in Tuolumne County. Squabbletown, Chewing Gum Lake and Butcher Knife Ridge are on it too.",
     "One-ink shaded relief map of Tuolumne County with 44 unusual official place names, including Bummers Flat, Butcher Knife Ridge, Chewing Gum Lake, Crazy Mule Gulch, Louse Canyon, Million Dollar Spring, Poopenaut Valley, Squabbletown, Styx Pass, Toejam Lake and Unicorn Peak."),
    ("tioga-road", "The road that waits for the snow", "Tioga Road is open about 174 days in a typical year. After the big winter of 2023 it didn’t open until July 22.",
     "Circular chart with a ring for each year from 1980 to 2025, showing when Tioga Road was open. Years with deep snow open latest."),
    ("tioga-snow", "Tell me the snow, I’ll guess the day", "Every extra 10 points of April snowpack keeps Tioga Road shut about 3 more days. The guess typically misses by 8 days.",
     "Scatter plot of 46 years of Tioga Road opening dates against April 1 snowpack, with a rising trend line. More snow means a later opening. 2023 had 244 percent of average snow and opened July 22, the latest. At average snow the line gives May 29."),
    ("public-land", "Three of every four acres are public", "Stanislaus National Forest and Yosemite make up most of it. Towns, ranches and homes share the rest.",
     "Map of Tuolumne County built from hexagons colored by land manager. National forest covers 42 percent in the middle, Yosemite National Park 29 percent in the east, other federal and tribal land 4 percent, and private, state and local land 25 percent, mostly in the western foothills."),
    ("bonanza-gold", "One very good week in Sonora", "In 1879 one mine gave up 990 pounds of gold in a single week, the marker in town says.",
     "A pyramid of 36 gold bars standing for the 990 pounds of gold taken from Sonora's Bonanza Mine in one week in 1879."),
    ("table-mountain", "The river that turned to stone", "Lava poured down a river channel about 10 million years ago and hardened. The softer land wore away, and the river’s path is now a ridge: Table Mountain.",
     "Shaded relief map of the hills west of Sonora with Table Mountain in gold, a narrow ridge that winds across the land like a river, and a cross-section showing it standing above the ground on both sides."),
    ("trees-by-elevation", "Drive uphill and the forest changes", "Thirteen trees at the elevations where people have found them, from blue oak in the foothills to whitebark pine up around Tioga Pass.",
     "Thirteen tree-shaped distributions climbing from low to high elevation in Tuolumne County: blue oak, gray pine, ponderosa pine, black oak, sugar pine, incense cedar, giant sequoia, white fir, red fir, Sierra juniper, lodgepole pine, mountain hemlock and whitebark pine."),
    ("movie-engine", "The hardest-working actor in Jamestown", "It’s a steam engine. Sierra No. 3 has at least 78 screen credits, High Noon and Back to the Future Part III among them.",
     "A wall of 78 film and television titles, grouped by decade, that featured the steam locomotive Sierra No. 3 from Jamestown, California: 39 movies and 39 television productions, from The Terror in 1920 to Ultimate Restorations in 2014. The 1960s have the most."),
    ("fires-by-decade", "One decade outburned eight", "More of the county burned in the 2010s than in the 1900s through the 1970s put together. Most of it was one fire, the Rim Fire.",
     "Small maps of Tuolumne County, one per decade from the 1900s to 2025, with burned areas in red. The 2010s map is dominated by the 2013 Rim Fire: about 288,000 acres burned that decade, against 242,000 in the 1900s through 1970s."),
]
NUM = dict(zip(range(8, 21), "Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty".split()))
TALL = {"table-mountain", "trees-by-elevation", "movie-engine", "fires-by-decade"}  # 4:5; the rest are square
MAPS3 = [  # the three maps from the watershed post, a row of their own: (picture, title, words, alt text)
    ("/blog/img/tuolumne-watershed-post/streams.jpg", "Where the water goes", "1,189 stretches of stream, darker as they join up. The navy ones are the Tuolumne, the Stanislaus and lower Cherry Creek.",
     "Shaded relief map of Tuolumne County with its streams in blue, from pale headwater creeks in the mountains to the wide navy rivers: the Tuolumne running into Don Pedro Reservoir, the Stanislaus and its Middle Fork in the northwest, and lower Cherry Creek."),
    ("/blog/img/tuolumne-watershed-post/fires.jpg", "Some of it has burned four times", "About 31% of the county has burned at least once since 1950, counting fires over 1,000 acres. One patch by Poopenaut Valley burned in 1953, 1968, 1996 and 2013.",
     "Map of Tuolumne County showing ground burned since 1950, darker where it has burned in more different years. The 2013 Rim Fire fills the middle of the county. A patch by Poopenaut Valley, below Hetch Hetchy, burned in 1953, 1968, 1996 and 2013."),
    ("/blog/img/tuolumne-watershed-post/burned-creeks.jpg", "The creeks that cross burned ground", "447 of the county’s 1,189 stretches of stream do. Red burned in the last two years, orange 3 to 15 years ago, yellow before that.",
     "Map of Tuolumne County streams colored by how recently a big fire crossed them. Red creeks near Chinese Camp burned in 2025, orange creeks fill the 2013 Rim Fire and the 2018 Donnell Fire, and yellow creeks burned more than 15 years ago."),
]
PLAY = ("/tuolumne/table-mountain/", "/tuolumne/table-mountain/card.jpg", "🎛️ One you can play with", "Table Mountain in 3D",
        "Spin it around, then drag the slider through 10 million years: a river valley, the lava that filled it, and the ridge that stands there today. You can fly down the old river, too.",
        "3D view of the hills west of Sonora with Table Mountain as a winding gold ridge beside New Melones Lake.")
LINES_ALT = ("Tuolumne County drawn as 64 east-west elevation profiles, one line at a time: nearly flat foothills in the west, rising past Pinecrest, "
             "Hetch Hetchy and Tuolumne Meadows to tall spikes on the Sierra crest.")

STORY = ("/tuolumne/history/", "/tuolumne/history/og-1.jpg", "📜 The county’s story", "From the Rock Up",
         "Slate and gold, a river of lava, the ice, the Me-Wuk, the Gold Rush and everything since, one step at a time.",
         "Stone steps climbing a golden hillside to an old oak at sunset, each one different: slate with a vein of gold, marble, granite, lava over river cobbles, ice-polished rock, a railroad timber and pavement.")
TILES = [  # (id, label, link, first line while it loads)
    ("tu-wx", "⛅ Groveland weather", WX, "Checking the forecast"),
    ("tu-creek", "🏞️ Big Creek, Groveland", "https://brooksgroves.com/sierra-streamflow", "Checking the gage"),
    ("tu-river", "🌊 Tuolumne above Hetch Hetchy", "https://brooksgroves.com/sierra-streamflow", "Checking the gage"),
    ("tu-fire", "🔥 Wildfires", "https://www.fire.ca.gov/incidents", "Checking the national fire feed"),
    ("tu-quake", "🌍 Quakes nearby", "https://brooksgroves.com/aftershock", "Checking the USGS"),
    ("tu-cats", "🏈 Sonora Wildcats", "/outside.html#teams", "Checking the score"),
]

CSS = """
<style>
  .tu-hero { margin:14px 0 0; } .tu-hero img { display:block; width:100%; height:auto; aspect-ratio:1672/941; background:#1b2036; }
  .tu-hero figcaption { margin:8px 0 0; font-size:13px; line-height:1.5; color:var(--stone); }
  .tu-intro { display:grid; grid-template-columns:auto minmax(0,1fr); gap:6px 48px; align-items:start; margin:26px 0 0; } .tu-intro .tp-h1 { margin:0; } .tu-intro .tp-blurb { margin:2px 0 0; max-width:none; }
  .tu-jump { display:flex; flex-wrap:wrap; gap:8px; margin:20px 0 4px; } .tu-jump a { padding:9px 13px; border:1px solid var(--mist); border-radius:999px; background:var(--white); color:var(--ink); font-size:14px; line-height:1.2; text-decoration:none; } .tu-jump a:hover { border-color:var(--rust); color:var(--rust); }
  .tp-sec { scroll-margin-top:12px; }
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
  .tu-box { padding:14px 18px 16px; border:1px solid var(--mist); background:var(--white); min-width:0; } #tu-cambox:not([hidden]) { display:flex; flex-direction:column; }
  .tu-road { display:grid; grid-template-columns:46px minmax(0,1fr); gap:4px 12px; padding:11px 0; border-top:1px solid var(--mist); font-size:14.5px; line-height:1.5; color:var(--stone); }
  .tu-road:first-of-type { border-top:0; } .tu-road p { margin:0 0 5px; } .tu-road p:last-child { margin:0; }
  .tu-sh { width:42px; height:36px; display:flex; align-items:center; justify-content:center; background:#1f6b45; color:#fff; font:700 15px/1 'DM Mono',monospace; border-radius:7px 7px 18px 18px; }
  .tu-road b { font-family:'DM Mono',monospace; font-weight:400; font-size:11px; letter-spacing:.06em; text-transform:uppercase; padding:2px 7px; margin-right:7px; border:1px solid currentColor; border-radius:3px; color:var(--sage); }
  .tu-road b.closed { color:var(--rust); } .tu-road b.chains { color:#8a5a00; } html[data-theme="dark"] .tu-road b.chains { color:#e2b45a; }
  .tu-by { margin:10px 0 0; font-size:13px; color:var(--stone); }
  .tu-cams { flex:1; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin-top:10px; } .tu-cams figure { display:flex; flex-direction:column; margin:0; } .tu-cams button { position:relative; flex:1; display:block; width:100%; max-height:300px; padding:0; border:0; background:none; cursor:pointer; } .tu-cams button:focus-visible { outline:2px solid var(--rust); outline-offset:2px; }
  .tu-cams button::after { content:"⤢"; position:absolute; right:7px; top:7px; width:28px; height:28px; border-radius:50%; background:rgba(20,18,15,.72); color:#fff; font-size:15px; line-height:28px; text-align:center; } .tu-cams button.live::after { content:"▶"; font-size:11px; }
  .tu-cam { width:min(96vw,980px); max-width:none; max-height:96vh; padding:0; border:0; background:#13171c; color:#f3efe6; overflow:auto; } .tu-cam::backdrop { background:rgba(12,12,10,.88); }
  .tu-cam .view { position:relative; background:#000; } .tu-cam img, .tu-cam video { display:block; width:100%; height:auto; max-height:80vh; object-fit:contain; background:#000; } .tu-cam [hidden] { display:none; } .tu-cam video.wait { position:absolute; inset:0; height:100%; opacity:0; }
  .tu-cam .bar { display:flex; align-items:center; gap:14px; padding:10px 14px 12px; font-size:14px; line-height:1.45; } .tu-cam .bar b { display:block; font-family:'Playfair Display',serif; font-size:19px; } .tu-cam .bar span { flex:1; }
  .tu-cam .bar button { flex:none; width:44px; height:44px; border:1px solid #57534a; border-radius:50%; background:none; color:#fff; font-size:18px; cursor:pointer; }
  .tu-cams img { display:block; width:100%; height:100%; min-height:100%; aspect-ratio:320/260; object-fit:cover; background:var(--cream); border:1px solid var(--mist); } .tu-cams figcaption { margin-top:6px; font-size:13.5px; line-height:1.4; color:var(--stone); }
  .tu-news { list-style:none; margin:4px 0 0; padding:0; columns:2; column-gap:32px; } .tu-news li { break-inside:avoid; padding:8px 0; font-size:15.5px; line-height:1.45; }
  .tu-news a { color:var(--ink); text-decoration:none; } .tu-news a:hover { color:var(--rust); text-decoration:underline; } .tu-news small { display:block; font-family:'DM Mono',monospace; font-size:11px; color:var(--stone); }
  .tu-charts { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); gap:26px 18px; margin-top:16px; }
  .tu-chart { display:flex; flex-direction:column; color:var(--ink); text-decoration:none; } .tu-chart.half, .tu-chart.r2 { grid-column:span 6; } .tu-chart.r1 { grid-column:1/-1; } .tu-chart.r3 { grid-column:span 4; } .tu-chart.r4 { grid-column:span 3; }
  .tu-chart .pic { display:block; background:#13171c; border:1px solid var(--mist); overflow:hidden; } .tu-chart img { display:block; width:100%; height:auto; aspect-ratio:1; object-fit:cover; } .tu-chart.tall img { aspect-ratio:4/5; } .tu-chart.map3 img { aspect-ratio:1600/1470; }
  .tu-chart b { margin:11px 0 3px; font-family:'Playfair Display',serif; font-size:18px; line-height:1.25; } .tu-chart.half b, .tu-chart.r2 b { font-size:21px; } .tu-chart span.d { font-size:14px; line-height:1.55; color:var(--stone); } a.tu-chart:hover b { color:var(--rust); }
  .tu-play { grid-column:1/-1; display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr); border:1px solid #2a2f37; background:#14171c; color:#fdfaf4; text-decoration:none; overflow:hidden; } .tu-play img { display:block; width:100%; height:100%; aspect-ratio:16/9; object-fit:cover; }
  .tu-play > span { display:flex; flex-direction:column; justify-content:center; gap:8px; padding:20px 26px; font-size:15px; line-height:1.6; color:#d6d0c4; } .tu-play small { font-family:'DM Mono',monospace; font-size:12px; letter-spacing:.08em; text-transform:uppercase; color:#e9b04c; }
  .tu-play b { font-family:'Playfair Display',serif; font-weight:900; font-size:28px; line-height:1.15; color:#fdfaf4; } .tu-play i { align-self:flex-start; margin-top:6px; padding:10px 18px; border-radius:999px; background:#e9b04c; color:#1c1a16; font-style:normal; font-size:15px; line-height:1.2; } .tu-play:hover i { background:#ffd277; }
  .tu-big { width:min(96vw,1000px); max-width:none; max-height:96vh; padding:0; border:0; background:#13171c; color:#f3efe6; overflow:hidden; } .tu-big::backdrop { background:rgba(12,12,10,.88); }
  .tu-big .view { max-height:calc(96vh - 132px); overflow:auto; -webkit-overflow-scrolling:touch; } .tu-big img { display:block; width:100%; height:auto; max-height:calc(96vh - 132px); object-fit:contain; cursor:zoom-in; } .tu-big.zoom img { width:max(100%,1250px); max-width:none; max-height:none; cursor:zoom-out; }
  .tu-big .bar { display:flex; align-items:center; gap:10px; padding:12px 14px 14px; } .tu-big .bar span { flex:1; font-size:14px; line-height:1.5; } .tu-big .bar b { display:block; margin-bottom:2px; font-family:'Playfair Display',serif; font-size:18px; line-height:1.25; }
  .tu-big button { flex:none; width:42px; height:42px; border:1px solid #57534a; border-radius:50%; background:none; color:#fff; font-size:18px; line-height:1; cursor:pointer; }
  .tu-cards, .tu-visit { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px; }
  @media (min-width:761px) {
    .tu-cards.one-over .tp-card:first-child { grid-column:1/-1; display:grid; grid-template-columns:minmax(0,1.35fr) minmax(0,1fr); grid-template-rows:1fr auto auto 1fr; padding:0; }
    .tu-cards.one-over .tp-card:first-child img { grid-row:1/5; height:100%; margin:0; border-bottom:0; border-right:1px solid var(--mist); aspect-ratio:2/1; object-position:50% 15%; }
    .tu-cards.one-over .tp-card:first-child b { grid-row:2; padding:0 24px; font-size:26px; } .tu-cards.one-over .tp-card:first-child .d { grid-row:3; padding:6px 24px 0; font-size:15px; }
    .tu-cards.two-over { grid-template-columns:repeat(6,minmax(0,1fr)); } .tu-cards.two-over .tp-card { grid-column:span 2; } .tu-cards.two-over .tp-card:nth-child(-n+2) { grid-column:span 3; }
  }
  .tu-visit .hb-tile { border-top-color:var(--gold); } .tu-visit .hb-v { font-size:20px; } .tu-visit .hb-tile:hover .hb-v { color:var(--rust); }
  .tu-live .hb-v { font-size:24px; overflow-wrap:break-word; }
  .tu-note { font-size:14px; color:var(--stone); margin:14px 0 0; }
  .tu-h { margin:0 0 6px; font-family:'Playfair Display',serif; font-weight:900; font-size:clamp(23px,3.2vw,30px); line-height:1.2; }
  .tu-sub { margin:0 0 16px; font-size:15px; color:var(--stone); } .tu-h + .tu-cards, .tu-h + .tu-days, .tu-h + .tu-alert { margin-top:14px; }
  .tu-days { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:14px; }
  @media (max-width:1020px) {
    .tu-desk { grid-template-columns:minmax(0,1fr); } .tu-chart:is(.r3,.r4) .d { display:none; } .tu-chart:is(.r3,.r4) b { font-size:16px; } .tu-charts { gap:20px 14px; } .tu-cards { gap:14px; }
    .tu-days { grid-template-columns:repeat(4,minmax(0,1fr)); } .tu-day:first-child { grid-column:span 2; } .tu-day:first-child img { aspect-ratio:auto; flex:1; min-height:0; height:0; }
  }
  @media (max-width:900px) { .tu-intro { grid-template-columns:minmax(0,1fr); margin-top:20px; } }
  .tu-day { display:flex; flex-direction:column; color:var(--ink); text-decoration:none; font-size:14px; line-height:1.4; }
  .tu-day img { width:100%; aspect-ratio:1; object-fit:cover; border:1px solid var(--mist); margin-bottom:8px; display:block; }
  .tu-day small { font-family:'DM Mono',monospace; font-size:11px; letter-spacing:.08em; text-transform:uppercase; color:var(--stone); }
  .tu-day:hover { color:var(--rust); }
  @media (max-width:760px) {
    .tu-scroll { margin:0 calc(-1*clamp(16px,4vw,32px)); border-left:0; border-right:0; }
    .tu-hero { margin:12px calc(-1*clamp(16px,4vw,32px)) 0; } .tu-hero figcaption { padding:0 clamp(16px,4vw,32px); }
    .tu-swipe { display:inline; } .tu-news { columns:1; } .tu-box { padding:13px 14px 14px; } .tu-cams { gap:10px; }
    .tu-charts { grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px 12px; } .tu-chart.half, .tu-chart.odd, .tu-play { grid-column:1/-1; } .tu-chart:is(.r2,.r3,.r4):not(.odd) { grid-column:span 1; }
    .tu-chart.r2 .d { display:none; } .tu-chart.r2 b { font-size:16px; } .tu-play { grid-template-columns:minmax(0,1fr); } .tu-play > span { padding:16px 18px 20px; } .tu-play b { font-size:24px; }
    .tu-big .bar { flex-wrap:wrap; } .tu-big .bar span { flex:1 0 100%; } .tu-big .bar button:last-child { margin-left:auto; }
    .tu-big .view, .tu-big img { max-height:calc(96vh - 200px); } .tu-big { max-height:96vh; }
    .tu-cards { grid-template-columns:minmax(0,1fr); gap:12px; } .tu-visit { grid-template-columns:minmax(0,1fr); gap:10px; } .tu-visit .hb-tile { padding:14px 16px 15px; }
    .tu-cards .tp-card:not(:first-child) { display:grid; grid-template-columns:128px minmax(0,1fr); grid-template-rows:auto 1fr; gap:3px 13px; padding:0; }
    .tu-cards .tp-card:not(:first-child) img { grid-row:1/3; width:100%; height:100%; min-height:104px; aspect-ratio:auto; object-position:100% 50%; margin:0; border-bottom:0; border-right:1px solid var(--mist); }
    .tu-cards .tp-card:not(:first-child) b { padding:11px 12px 0 0; font-size:16.5px; } .tu-cards .tp-card:not(:first-child) .d { padding:0 12px 12px 0; font-size:13px; line-height:1.5; }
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
  function warnings(){ return Promise.all(PTS.map(function(p){ return get('https://api.weather.gov/alerts/active?point=' + p[1]); })).then(function(rs){
    var by = {}, now = Date.now(), rank = {Extreme:0, Severe:1, Moderate:2, Minor:3};
    rs.forEach(function(r, i){ (r.features || []).forEach(function(f){ var a = f.properties, end = Date.parse(a.ends || a.expires);
      if (a.status !== 'Actual' || end < now) return;
      var e = by[a.event] || (by[a.event] = {name:a.event, end:0, sev:9, at:[]});
      e.end = Math.max(e.end, end); e.sev = Math.min(e.sev, a.severity in rank ? rank[a.severity] : 4);
      if (e.at.indexOf(PTS[i][0]) < 0) e.at.push(PTS[i][0]); }); });
    var L = Object.keys(by).map(function(k){ return by[k]; }).sort(function(a, b){ return a.sev - b.sev || a.end - b.end; });
    if (!L.length) { alerts([['None right now', 'for Groveland, Sonora, Pinecrest or Tuolumne Meadows.']]); return; }
    alerts(L.map(function(e){ return [e.name, 'until ' + when(e.end, {weekday:'short', hour:'numeric'}) + ' · ' + e.at.join(', ')]; }), true);
  }).catch(function(){ alerts([['Not loading', 'The Weather Service feed didn’t answer just now. Try their site below.']]); }); }

  // Groveland's weather, straight from the Weather Service. If it doesn't answer: the copy a robot saves in /weather.json
  function retry(u){ return get(u).catch(function(){ return new Promise(function(ok){ setTimeout(ok, 1500); }).then(function(){ return get(u); }); }); }
  function day(t){ return when(t, {year:'numeric', month:'2-digit', day:'2-digit'}).replace(/(\d+)\/(\d+)\/(\d+)/, '$3-$1-$2'); }
  function wxDays(L){ var today = day(Date.now()); return L.map(function(x){ return (x.date === today ? 'Today' : cap(x.name)) + ' ' + x.high + '°, ' + x.precip + '% chance of rain or snow. '; }).join(''); }
  function weather(){
    return retry('https://api.weather.gov/points/37.8385,-120.2327').then(function(p){ return Promise.all([retry(p.properties.forecastHourly), retry(p.properties.forecast)]); }).then(function(r){
      var now = Date.now(), up = function(x){ return Date.parse(x.endTime) > now; }, c = r[0].properties.periods.filter(up)[0];
      set('tu-wx', c.temperature + '°F', cap(c.shortForecast) + '. ' + wxDays(r[1].properties.periods.filter(function(x){ return x.isDaytime && up(x); }).slice(0, 2).map(function(x){
        return {date:day(x.startTime), name:when(x.startTime, {weekday:'short'}), high:x.temperature, precip:(x.probabilityOfPrecipitation || {}).value || 0}; })));
    }).catch(function(){ return get('/weather.json').then(function(d){
      var g = d.groveland, today = day(Date.now());
      set('tu-wx', g.temp + '°F', cap(g.condition) + '. ' + wxDays((g.forecast || []).filter(function(x){ return x.date >= today; }).slice(0, 2)) + 'Checked ' + when(d.updated, {hour:'numeric', minute:'2-digit'}) + '.');
    }); }).catch(function(){ set('tu-wx', 'See the forecast', 'The Weather Service didn’t answer just now.'); });
  }

  // The two gages, straight from the USGS, judged against the same history the Sierra Streamflow dashboard uses.
  // If the USGS doesn't answer: that dashboard's last saved reading.
  var GAGES = {'11284400':'tu-creek', '11274790':'tu-river'}, SF = '/sierra-streamflow/data/processed/', bands = null, seen = {};
  function word(q, band){ if (!band) return ''; var b = band; // [min, p10, p25, p50, p75, p90, max] for this date
    return q > b[6] ? 'Above the record for the date' : q < b[0] ? 'Below the record for the date' : (q >= b[5] ? 'Well above normal' : q > b[4] ? 'Above normal' : q >= b[2] ? 'About normal' : q >= b[1] ? 'Below normal' : 'Well below normal') + ' for the date'; }
  function band(site){ var p = day(Date.now()).split('-'), y = +p[0], m = +p[1], n = Math.round((Date.UTC(y, m - 1, +p[2]) - Date.UTC(m > 9 ? y : y - 1, 9, 1)) / 864e5);
    return bands && bands[site] && bands[site].bands[n]; }
  function gage(site, q, t, trend, how){ if (seen[site] > t) return; seen[site] = t; var old = Date.now() - t > 12 * 36e5, w = how || word(q, band(site)) || 'Flowing';
    set(GAGES[site], q === 0 ? 'Dry' : nf.format(q < 10 ? +q.toFixed(1) : Math.round(q)) + ' cu ft/s', w + (q && trend ? ', ' + trend : '') + '. ' + when(t, old ? {month:'short', day:'numeric'} : {weekday:'short', hour:'numeric', minute:'2-digit'}) + '.'); }
  function rivers(){
    var hist = bands ? Promise.resolve() : get(SF + 'history.json').then(function(h){ bands = h.stations; }).catch(function(){});
    var live = get('https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-' + Object.keys(GAGES).join(',USGS-') + '&parameter_code=00060&time=PT6H&skipGeometry=true&properties=monitoring_location_id,time,value&limit=500');
    return Promise.all([live, hist]).then(function(r){ var by = {};
      r[0].features.forEach(function(f){ var p = f.properties, v = parseFloat(p.value), k = p.monitoring_location_id.slice(5); if (v >= 0 && GAGES[k]) (by[k] = by[k] || []).push([Date.parse(p.time), v]); });
      Object.keys(by).forEach(function(k){ var L = by[k].sort(function(x, y){ return x[0] - y[0]; }), z = L[L.length - 1], was = L.filter(function(x){ return x[0] <= z[0] - 36e5; }).pop(), d = was ? z[1] - was[1] : 0;
        gage(k, z[1], z[0], !was ? '' : d >= .1 && d > .01 * z[1] ? 'rising' : d <= -.1 && -d > .01 * z[1] ? 'falling' : 'steady'); });
      if (Object.keys(by).length < 2) throw new Error('a gage is missing');
    }).catch(function(){ return get(SF + 'streamflow.json').then(function(d){
      Object.keys(GAGES).forEach(function(k){ var s = (d.stations || []).filter(function(x){ return x.id === k; })[0];
        if (s && typeof s.current_flow === 'number') gage(k, s.current_flow, s.last_t, s.trend); else if (!seen[k]) set(GAGES[k], 'No reading', 'The gage isn’t reporting just now.'); });
    }); }).catch(function(){ Object.keys(GAGES).forEach(function(k){ if (!seen[k]) set(GAGES[k], 'See the gages', 'The river data didn’t load just now.'); }); });
  }

  function fires(){ return get("https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/WFIGS_Incident_Locations_Current/FeatureServer/0/query?where=" +
      encodeURIComponent("POOState='US-CA' AND POOCounty='Tuolumne' AND IncidentTypeCategory='WF'") +
      "&outFields=IncidentName,IncidentSize,PercentContained,FireOutDateTime&returnGeometry=false&f=json").then(function(r){
    if (!r.features) throw new Error('no list');
    var L = r.features.map(function(x){ return x.attributes; }).filter(function(a){ return !a.FireOutDateTime && a.IncidentSize >= 10; })
      .sort(function(a, b){ return b.IncidentSize - a.IncidentSize; });
    if (!L.length) { set('tu-fire', 'None listed', 'No active fire of 10 acres or more in the national feed.'); return; }
    var a = L[0]; set('tu-fire', cap(a.IncidentName) + ' Fire', nf.format(Math.round(a.IncidentSize)) + ' acres' +
      (a.PercentContained != null ? ', ' + Math.round(a.PercentContained) + '% contained' : '') + '.' + (L.length > 1 ? ' ' + (L.length - 1) + ' more listed.' : ''), true);
  }).catch(function(){ set('tu-fire', 'See CAL FIRE', 'The fire feed didn’t load just now. Tap for their list.'); }); }

  function quakes(){ return get('https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&latitude=37.95&longitude=-119.95&maxradiuskm=60&minmagnitude=1&orderby=magnitude&limit=200&starttime=' +
      new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10)).then(function(g){
    var L = g.features || []; if (!L.length) { set('tu-quake', 'Quiet', 'Nothing M1 or bigger within about 40 miles in 30 days.'); return; }
    var p = L[0].properties;
    set('tu-quake', 'M' + (Math.round(p.mag * 10) / 10).toFixed(1), 'Biggest of ' + L.length + ' in 30 days within about 40 miles: ' + p.place.replace(/, CA$|, California$/, '') + ', ' + when(p.time, {month:'short', day:'numeric'}) + '.');
  }).catch(function(){ set('tu-quake', 'See AFTERSHOCK', 'The quake feed didn’t load just now.'); }); }

  // Highways and headlines come from two places: a small Cloudflare helper that asks Caltrans and the news site when
  // someone opens the page (workers/tuolumne-now/), and a copy a GitHub robot saves (scripts/fetch_tuolumne.py), which
  // also holds the road cameras. Whichever is newer shows, so the page works with either one.
  function el(t, c, x){ var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  function stamp(iso){ return when(iso, {weekday:'short', hour:'numeric', minute:'2-digit'}); }
  var HELPER = 'https://tuolumne-now.bdgroves1970.workers.dev/', DESK = 'https://raw.githubusercontent.com/bdgroves/bdgroves.github.io/tuolumne-live/tuolumne.json', have = {}, NOPE = 'The Caltrans report isn’t loading just now. Use the links below.';
  function newer(k, x){ if (!x || !x.list || !(Date.parse(x.at) > (have[k] || 0))) return false; have[k] = Date.parse(x.at); return true; }
  function showRoads(R){ var box = document.getElementById('tu-roads'); box.textContent = '';
    R.list.forEach(function(r){ var row = el('div', 'tu-road'), sh = el('span', 'tu-sh', r.road), w = el('div'); sh.setAttribute('aria-label', 'Highway ' + r.road); row.appendChild(sh);
      if (!r.items.length) { var p = el('p'); p.appendChild(el('b', '', 'Nothing listed')); p.appendChild(document.createTextNode('No closures or chain controls listed in the county.')); w.appendChild(p); }
      r.items.forEach(function(x){ var p = el('p'); p.appendChild(el('b', x.kind, {closed:'Closed', chains:'Chains', note:'Heads up'}[x.kind] || 'Note'));
        p.appendChild(document.createTextNode(x.text.replace(/^Closed from/, 'From'))); w.appendChild(p); });
      row.appendChild(w); box.appendChild(row); });
    document.getElementById('tu-roads-at').textContent = 'Caltrans, checked ' + stamp(R.at) + '. '; }
  function showNews(H){ var ul = document.getElementById('tu-news'); ul.textContent = '';
    H.list.slice(0, 6).forEach(function(h){ if (!/^https:\/\//.test(h.link)) return; var li = el('li'), a = el('a', '', h.title); a.href = h.link; a.target = '_blank'; a.rel = 'noopener';
      li.appendChild(a); li.appendChild(el('small', '', when(h.iso, {month:'short', day:'numeric'}))); ul.appendChild(li); });
    document.getElementById('tu-newsbox').hidden = !ul.children.length; }
  function desk(){
    var take = function(d){ if (newer('roads', d.roads)) showRoads(d.roads); if (newer('headlines', d.headlines)) showNews(d.headlines); if (d.cameras && !have.cameras) { have.cameras = 1; showCams(d.cameras); } }, no = function(){};
    return Promise.all([get(DESK + '?t=' + Math.floor(Date.now() / 6e5)).then(take).catch(no), get(HELPER).then(take).catch(no)]).then(function(){
      if (!have.roads || Date.now() - have.roads > 6 * 36e5) { document.getElementById('tu-roads').textContent = NOPE; document.getElementById('tu-roads-at').textContent = ''; } });
  }
  function showCams(C){
    var cams = document.getElementById('tu-cams');
    C.list.filter(function(c){ return /^https:\/\/cwwp2\.dot\.ca\.gov\//.test(c.img); }).slice(0, 4).forEach(function(c){
      var f = el('figure'), i = el('img'); i.alt = 'Live road camera on Highway ' + c.road + ' near ' + c.near; i.width = 320; i.height = 260;
      i.onerror = function(){ f.remove(); if (!cams.children.length) document.getElementById('tu-cambox').hidden = true; };
      function load(){ i.src = c.img + '?t=' + Math.floor(Date.now() / 6e4); } load(); setInterval(function(){ if (!document.hidden) load(); }, 12e4);
      var go = el('button'); go.type = 'button'; go.setAttribute('aria-label', 'Open the Highway ' + c.road + ' camera near ' + c.near + ', big'); if (c.video) go.className = 'live';
      go.appendChild(i); go.addEventListener('click', function(){ openCam(c); }); f.appendChild(go); f.appendChild(el('figcaption', '', 'Highway ' + c.road + ', ' + c.near)); cams.appendChild(f); });
    if (cams.children.length) document.getElementById('tu-cambox').hidden = false;
  }

  // Ask again every 10 minutes while the page is open, and when someone comes back to it
  var last = 0;
  function fresh(){ if (document.hidden || Date.now() - last < 59e4) return; last = Date.now(); warnings(); weather(); rivers(); fires(); quakes(); desk(); }
  fresh(); setInterval(fresh, 6e4); document.addEventListener('visibilitychange', fresh);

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
  var big = document.getElementById('tu-big'), charts = [].slice.call(document.querySelectorAll('a.tu-chart')), at = 0, draw = big.querySelector('.draw');
  function drawn(on){ draw.dataset.on = on ? '1' : ''; draw.textContent = on ? '■' : '▶\uFE0E'; draw.setAttribute('aria-label', on ? 'Stop the drawing' : 'Watch it draw'); }
  function showChart(n){ at = (n + charts.length) % charts.length; var a = charts[at], i = big.querySelector('img'), m = a.querySelector('img');
    big.classList.remove('zoom'); i.src = a.href; i.alt = m.alt; draw.hidden = !m.dataset.draw; drawn(false); big.querySelector('.view').scrollTo(0, 0);
    big.querySelector('.bar b').textContent = a.querySelector('b').textContent; big.querySelector('.say').textContent = a.querySelector('.d').textContent; }
  if (big && big.showModal) { charts.forEach(function(a, n){ a.addEventListener('click', function(e){ if (e.metaKey || e.ctrlKey) return; e.preventDefault(); showChart(n); big.showModal(); }); });
    big.addEventListener('click', function(e){ var b = e.target.closest('button'); if (b && b.dataset.go) showChart(at + +b.dataset.go);
      else if (b === draw) { var go = !draw.dataset.on, c = charts[at]; big.classList.remove('zoom'); big.querySelector('img').src = go ? c.querySelector('img').dataset.draw : c.href; drawn(go); }
      else if (b || e.target === big) big.close();
      else if (e.target.tagName === 'IMG') { var v = big.querySelector('.view'), q = e.target.getBoundingClientRect(), fx = (e.clientX - q.left) / q.width, fy = (e.clientY - q.top) / q.height, on = big.classList.toggle('zoom');
        if (on) v.scrollTo(fx * v.scrollWidth - v.clientWidth / 2, fy * v.scrollHeight - v.clientHeight / 2); } });
    big.addEventListener('keydown', function(e){ if (e.key === 'ArrowRight') showChart(at + 1); else if (e.key === 'ArrowLeft') showChart(at - 1); }); }
  // Line by line draws itself while it is on screen. It is a moving picture, not a video: an iPhone in Low Power
  // Mode won't start a video, and that left a nearly empty square. The finished map is always there underneath.
  var line = document.querySelector('.tu-chart img[data-draw]');
  if (line && !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    var still = [line.getAttribute('src'), line.getAttribute('srcset')], seen = false, moving = null;
    new IntersectionObserver(function(es){ seen = es[es.length - 1].isIntersecting;
      if (!seen) { if (still[1]) line.setAttribute('srcset', still[1]); line.src = still[0]; return; }
      function start(){ if (seen) { line.removeAttribute('srcset'); line.src = moving.src; } }
      if (moving && moving.complete && moving.naturalWidth) start();
      else { moving = new Image(); moving.onload = start; moving.src = line.dataset.draw; }
    }, {threshold:.35}).observe(line); }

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


def rows(n):
    """Row lengths (of 2, 3 or 4) that use up n charts with no gaps: 6 -> 2, 4; 7 -> 3, 4; 9 -> 2, 3, 4."""
    return {0: [], 1: [1] if n == 1 else [2, 3], 2: [2], 3: [3]}[n % 4] + [4] * (n // 4 - (n % 4 == 1 and n > 1))


def mapped():
    out = ['  <section class="tp-sec" id="map" aria-labelledby="map-h">', '    <h2 class="tu-h" id="map-h">🗺️ Find it on the map</h2>',
           '    <p class="tu-sub"><span class="tu-swipe">Swipe to see the whole county. </span>Tap a pin to open that project.</p>',
           '    <figure class="tu-map"><div class="tu-scroll" tabindex="0" role="group" aria-label="Map of Tuolumne County with a pin for each project"><div class="tu-in">',
           f'      <img src="{MAP}" alt="Shaded relief map of Tuolumne County, California, from the gold country foothills on the west to Tioga Pass and the Sierra crest on the east, with highways 49, 108 and 120." decoding="async">']
    for x, y, side, label, url in PINS:
        end = " end" if x > 88 else ""
        out.append(f'      <a class="tu-pin {side}{end}" style="left:{x}%;top:{y}%" href="{esc(url)}"><span>{esc(label)}</span></a>')
    return out + ['    </div></div>',
                  f'    <figcaption class="tu-cap">The map is mine too. It’s called <a href="{BIG_MAP}">Three Roads, Twelve Stops</a>, and it follows Highways 49, 108 and 120.</figcaption></figure>', '  </section>']


def build():
    from hub_pages import card, page
    out = ['  <section class="tp-sec" id="now" aria-labelledby="now-h">', '    <h2 class="tu-h" id="now-h">📡 Right now</h2>',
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
    # WOODS:START (the tree story; written by its install.py)
    out += ['  <section class="tp-sec" id="woods" aria-labelledby="woods-h">', '    <h2 class="tu-h" id="woods-h">🌲 What’s going on in the woods</h2>',
            '    <p class="tu-sub">Satellites keep an eye on the big trees in the Tuolumne River country. By 2024 they had flagged 7,828 of them.</p>',
            '    <a class="tu-play" href="/blog/tuolumne-trees-post.html"><img src="/blog/img/tuolumne-trees/og-1.jpg" alt="Evening over a Sierra forest with snow-dusted granite peaks behind it. Small green squares and points of light lie over the far trees. In front, one ring circles a green tree and another circles a stump." loading="lazy" decoding="async"><span><small>The story</small><b>Counting the Giants</b>Some of those flags sit inside wildfires. Some mark trees that look gone in the photos. And some mark trees that still look green and standing. Here are three places up close, and why it matters.<i>Read the story →</i></span></a>',
            '    <figure style="margin:18px 0 0"><a href="/blog/tuolumne-trees-post.html#where"><picture><source media="(max-width: 700px)" srcset="/blog/img/tuolumne-trees/where-phone.jpg" width="1400" height="1321"><img src="/blog/img/tuolumne-trees/where-wide.jpg" width="2200" height="1409" style="display:block;width:100%;height:auto;border:1px solid var(--mist)" alt="Relief map of Tuolumne County with flagged trees as orange dots and three numbered places: Upper Clavey, a slope in Yosemite, and Cold Springs." loading="lazy" decoding="async"></picture></a>',
            '    <figcaption class="tu-sub" style="margin-top:10px">Here’s where they are. The numbers are the three places in the story. Tap the map to see each one up close. The forest picture is an illustration, made with ChatGPT.</figcaption></figure>', '  </section>']
    # WOODS:END
    url, img, kick, name, d, alt = STORY
    out += ['  <section class="tp-sec" id="story" aria-label="The county’s story">',
            f'    <a class="tu-play" href="{url}"><img src="{img}" alt="{esc(alt)}" loading="lazy" decoding="async"><span><small>{esc(kick)}</small><b>{esc(name)}</b>{esc(d)}<i>Start at the bottom →</i></span></a>', '  </section>']
    out += ['  <section class="tp-sec" id="charts" aria-labelledby="charts-h">', '    <h2 class="tu-h" id="charts-h">📊 Did you know?</h2>',
            f'    <p class="tu-sub">{NUM.get(len(CHARTS) + 1, len(CHARTS) + 1)} charts and three maps I made about the county, and one you can play with. Tap one to see it big, and tap again to zoom in.</p>', '    <div class="tu-charts">',
            f'      <a class="tu-chart half" href="/images/tuolumne/line-by-line.jpg"><span class="pic"><img src="/images/tuolumne/line-by-line.jpg" alt="{esc(LINES_ALT)}" data-draw="/images/tuolumne/line-by-line-draw.webp" loading="lazy" decoding="async"></span>'
            '<b>Tuolumne, line by line</b><span class="d">From about 200 feet in the foothills to more than 13,000 on the Sierra crest, all in one county.</span></a>']

    def chart(c, cls):
        f, t, d, alt = c
        return (f'      <a class="tu-chart {cls}{" tall" if f in TALL else ""}" href="/images/tuolumne/{f}.jpg"><span class="pic"><img src="/images/tuolumne/{f}.jpg" alt="{esc(alt)}" loading="lazy" decoding="async"></span>'
                f'<b>{esc(t)}</b><span class="d">{esc(d)}</span></a>')
    out.append(chart(CHARTS[0], "half"))
    url, img, kick, name, d, alt = PLAY
    out.append(f'      <a class="tu-play" href="{url}"><img src="{img}" alt="{esc(alt)}" loading="lazy" decoding="async"><span><small>{esc(kick)}</small><b>{esc(name)}</b>{esc(d)}<i>Open it →</i></span></a>')
    out += [f'      <a class="tu-chart r3 map3{" odd" if i == 0 else ""}" href="{u}"><span class="pic"><img src="{u}" alt="{esc(alt)}" loading="lazy" decoding="async"></span><b>{esc(t)}</b><span class="d">{esc(d)}</span></a>'
            for i, (u, t, d, alt) in enumerate(MAPS3)]
    for group in ([c for c in CHARTS[1:] if c[0] not in TALL], [c for c in CHARTS[1:] if c[0] in TALL]):
        sizes = [z for z in rows(len(group)) for _ in range(z)]
        out += [chart(c, f"r{z}" + (" odd" if i == 0 and len(group) % 2 else "")) for i, (c, z) in enumerate(zip(group, sizes))]
    out += ['    </div>', '    <dialog class="tu-big" id="tu-big" aria-label="Chart or map, full size"><div class="view"><img alt=""></div><div class="bar"><span><b></b><span class="say"></span></span>'
            '<button type="button" data-go="-1" aria-label="Previous chart">←</button><button type="button" data-go="1" aria-label="Next chart">→</button><button type="button" class="draw" aria-label="Watch it draw" hidden>▶&#xFE0E;</button><button type="button" aria-label="Close">✕</button></div></dialog>', '  </section>']
    out += mapped()
    n = 0
    for sid, h, note, items in SECTIONS:
        out += [f'  <section class="tp-sec" id="{sid}" aria-labelledby="{sid}-h">', f'    <h2 class="tu-h" id="{sid}-h">{esc(h)}</h2>']
        if note:
            out.append(f'    <p class="tu-sub">{esc(note)}</p>')
        out += [f'    <div class="tu-cards{("", " one-over", " two-over")[len(items) % 3]}">'] + [card(*it) for it in items] + ['    </div>', '  </section>']
        n += len(items)
        if sid == "people":
            out += ['  <section class="tp-sec" id="november" aria-labelledby="november-h">', '    <h2 class="tu-h" id="november-h">🗓️ Seven maps from November</h2>',
                    '    <p class="tu-sub">I made thirty maps in thirty days for the <a href="/blog/30daymapchallenge-2026.html">#30DayMapChallenge</a>. Seven of them came home.</p>', '    <div class="tu-days">']
            for d, name, spot in NOVEMBER:
                img = "/images/tuolumne/day-14-thumb.jpg" if d == "14" else f"/blog/img/30daymapchallenge-2026/day-{d}.jpg"
                out.append(f'      <a class="tu-day" href="https://brooksgroves.com/30DayMapChallenge/2026/share/day-{d}.html"><img src="{img}" alt="" loading="lazy" decoding="async" style="object-position:{spot} 50%"><small>Day {int(d)}</small>{esc(name)}</a>')
            out += ['    </div>', '  </section>']
    out += ['  <section class="tp-sec" id="visit" aria-labelledby="visit-h">', '    <h2 class="tu-h" id="visit-h">🧳 Come see it</h2>',
            '    <p class="tu-sub">Where to start if you’d like to visit, or want the history. Check the hours before you go.</p>', '    <div class="tu-visit">']
    out += [f'      <a class="hb-tile" href="{esc(u)}" target="_blank" rel="noopener"><span class="hb-k">{esc(k)}</span><span class="hb-v">{esc(name)}</span><span class="hb-s">{esc(d)}</span></a>' for k, name, u, d in VISIT]
    out += ['    </div>', '  </section>']
    h1, blurb = "🌲 Tuolumne County", ("I grew up in Groveland, on the road to Yosemite. I live in Washington now, but my maps keep finding their way home. "
                                       "Here’s what’s going on in the county right now, and what I’ve made about it.")
    html = page(PATH, "Tuolumne County · Brooks Groves",
                "Maps, live readings and stories from Tuolumne County, California, by Brooks Groves, who grew up in Groveland: Big Creek, the Mother Lode, the Cliff House, fires, roads and people.",
                HERO, h1, blurb, out, LIVE_JS).replace("</head>", CSS + "</head>", 1)
    plain = f'    <h1 class="tp-h1">{h1}</h1>\n    <p class="tp-blurb">{blurb}</p>'
    assert plain in html, "hub_pages.page() changed its heading: fix the top of tuolumne_page.py"
    jump = "".join(f'<a href="#{i}">{t}</a>' for i, t in (("now", "📡 Right now"), ("woods", "🌲 In the woods"), ("story", "📜 The story"), ("charts", "📊 Charts"), ("map", "🗺️ Map and projects"), ("november", "🗓️ November maps"), ("visit", "🧳 Visit")))
    html = html.replace(plain, f'''    <figure class="tu-hero post-cover"><img src="{HERO}" alt="Dusk over Tuolumne County: a small Gold Rush town in golden oak foothills on the left, a river winding through dark canyons, and the snowy Sierra crest on the right. The front edge is cut away to show slate with thin gold veins, an old riverbed filled with dark lava, and granite." width="1672" height="941" fetchpriority="high">
      <figcaption>An imagined slice through home: gold in the slate under the foothills, an old river buried in lava, and granite under the high country. Picture made with ChatGPT.</figcaption></figure>
    <div class="tu-intro"><h1 class="tp-h1">{h1}</h1><p class="tp-blurb">{blurb}</p></div>
    <nav class="tu-jump" aria-label="On this page">{jump}</nav>''', 1)
    return write(ROOT / "tuolumne" / "index.html", html), n


if __name__ == "__main__":
    c, n = build()
    print(f"tuolumne page: {n} projects; {c} changed")
