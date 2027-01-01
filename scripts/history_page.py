"""
From the Rock Up: the history of Tuolumne County, /tuolumne/history/.

    python3 scripts/history_page.py        (hub_pages.py runs it too)

Eight chapters, oldest first. Brooks's ChatGPT slice through the county
(images/features/tuolumne-county.jpg) is the menu: three see-through shapes
over the rock layers and eight numbered pins, all plain links, no script.
The shapes in the <svg> use the picture's own pixels (1672 x 941); the pins
are percents of it.

Chapter 1 (the rock) is the long one. The rest are short on purpose and will
grow. To change one, edit its <section> in BODY. Every fact was checked by a
separate checker on Dec 30, 2026; check anything new the same way.

The one-day clock: 240 million years = 24 hours, so an hour is 10 million
years. A bar's left edge is (240 - age) / 240, in percent.

Chapter 3, the first people, is the Me-Wuk Tribes' story to tell. It keeps to
what the Tuolumne Band and the Chicken Ranch Rancheria publish about
themselves, and links to both. Spell it Me-Wuk, the way they do. Present
tense: they are still here. No pictures of people or made by AI, no village,
burial or sacred places, nothing about ceremonies past what they have said
themselves. If a Tribe asks for a change, make it.

Chapter 6 is the short version of /tuolumne/hetch-hetchy/ (scripts/hetch_page.py),
so the two have to agree.

Pictures: slate.jpg, lava.jpg and granite.jpg are pieces of the slice. ice.jpg,
gold-rush.jpg, steam.jpg, road.jpg and fire.jpg (chapters 2, 4, 5, 7 and 8) are his
ChatGPT pictures, and so is chapter 6's, which is the Hetch Hetchy page's own
(og-1.jpg there). Each says so in its caption. Chapter 3 has none on purpose.
og-1.jpg, the stone stairs (Dec 31, 2026), is for link previews and the card on
/tuolumne/. The rest already lived on the site.
"""
from __future__ import annotations

from home_topics import ROOT
from topic_pages import write

PATH = "/tuolumne/history/"
CARD = "/tuolumne/history/og-1.jpg"

CSS = """
<style>
  html { scroll-behavior:smooth; scroll-padding-top:12px; } @media (prefers-reduced-motion:reduce) { html { scroll-behavior:auto; } }
  .ru-nb { white-space:nowrap; }
  .ru-slice { position:relative; margin:22px 0 0; overflow:hidden; background:#1b2036; } .ru-slice img { display:block; width:100%; height:auto; aspect-ratio:1672/941; }
  .ru-slice svg { position:absolute; inset:0; width:100%; height:100%; }
  .ru-slice path { fill:#fff; fill-opacity:0; stroke:#ffd277; stroke-opacity:.55; stroke-width:2.5; stroke-dasharray:9 8; transition:fill-opacity .2s, stroke-opacity .2s; cursor:pointer; }
  .ru-slice svg a:is(:hover,:focus-visible,:active) path { fill-opacity:.16; stroke-opacity:1; stroke-dasharray:none; } .ru-slice svg a:focus-visible { outline:none; }
  .ru-lay { position:absolute; transform:translate(-50%,-50%); pointer-events:none; padding:5px 11px; border-radius:99px; background:#14171ce0; color:#ffd277; font-weight:700; font-size:clamp(12.5px,1.5vw,17px); line-height:1.25; white-space:nowrap; }
  .ru-pin { position:absolute; width:46px; height:46px; margin:-23px 0 0 -23px; display:grid; place-items:center; text-decoration:none; }
  .ru-pin i { width:28px; height:28px; border-radius:50%; display:grid; place-items:center; background:#fdfaf4; color:#8b3a2a; border:2px solid #8b3a2a; font:400 15px/1 'DM Mono',monospace; box-shadow:0 2px 8px #0008; }
  .ru-pin span { position:absolute; left:41px; top:50%; transform:translateY(-50%); padding:4px 10px; border-radius:4px; background:#14171cd9; color:#fdfaf4; font-size:14px; line-height:1.3; white-space:nowrap; } .ru-flip span { left:auto; right:41px; }
  .ru-pin:is(:hover,:focus-visible) i { background:#8b3a2a; color:#fff; } .ru-pin:focus-visible { outline:3px solid #ffd277; outline-offset:-4px; border-radius:50%; }
  .ru-cap { margin:10px 0 0; font-size:14px; line-height:1.55; color:var(--stone); }
  .ru-menu { list-style:none; margin:22px 0 0; padding:0; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; }
  .ru-menu a { display:grid; grid-template-columns:auto minmax(0,1fr); gap:2px 11px; height:100%; padding:13px 14px 14px; border:1px solid var(--mist); background:var(--white); color:var(--ink); text-decoration:none; align-content:start; }
  .ru-menu b { font-family:'Playfair Display',serif; font-size:18px; line-height:1.25; } .ru-menu a:hover b { color:var(--rust); }
  .ru-menu i { grid-row:1/3; width:27px; height:27px; border-radius:50%; display:grid; place-items:center; border:2px solid var(--rust); color:var(--rust); font:400 14px/1 'DM Mono',monospace; } .ru-menu span { font-size:14px; line-height:1.5; color:var(--stone); }
  .ru-ch { margin:56px 0 0; padding:40px 0 0; border-top:1px solid var(--mist); } .ru-ch p { margin:0 0 1em; } .ru-ch img { display:block; width:100%; height:auto; } .ru-ch figure { margin:0 0 16px; }
  .ru-ch h2 { margin:0 0 14px; font-family:'Playfair Display',serif; font-weight:900; font-size:clamp(30px,5vw,44px); line-height:1.1; letter-spacing:-.01em; }
  .ru-ch h3 { margin:0 0 4px; font-family:'Playfair Display',serif; font-weight:900; font-size:clamp(24px,3.4vw,32px); line-height:1.15; } .ru-ch figcaption { margin:8px 0 0; font-size:14px; line-height:1.5; color:var(--stone); }
  .ru-lede { font-size:19px; line-height:1.65; max-width:36em; }
  .ru-clock { margin:30px 0 0; padding:26px clamp(16px,3vw,32px) 24px; background:#14171c; color:#f0e9da; } .ru-ch .ru-clock h3 { margin:0 0 8px; font-size:clamp(23px,3.2vw,30px); } .ru-ch .ru-clock p { max-width:40em; margin:0 0 18px; color:#cfc7b7; }
  .ru-bar { position:relative; height:46px; background:#2b3039; overflow:hidden; } .ru-bar i { position:absolute; top:0; bottom:0; }
  .ru-hrs { display:flex; justify-content:space-between; margin:6px 0 18px; font:13px/1.4 'DM Mono',monospace; color:#cfc7b7; }
  .ru-day { list-style:none; margin:0; padding:0; columns:2; column-gap:40px; } .ru-day li { break-inside:avoid; display:grid; grid-template-columns:14px 8.6em minmax(0,1fr); gap:0 11px; padding:9px 0; border-top:1px solid #343a44; font-size:15px; line-height:1.5; }
  .ru-day li::before { content:""; width:13px; height:13px; margin-top:5px; border-radius:3px; background:var(--c,#59606c); } .ru-day b { color:#ffd277; font-weight:400; }
  .ru-lyr { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.18fr); gap:18px 40px; align-items:start; margin:48px 0 0; } .ru-lyr > div:first-child { position:sticky; top:18px; } .ru-ch .ru-when { margin:0 0 12px; font-size:15.5px; color:var(--rust); }
  .ru-btns { display:flex; flex-wrap:wrap; gap:10px; margin:4px 0 1em; } .ru-btn { display:inline-flex; align-items:center; min-height:46px; padding:9px 18px; border:1px solid #8b3a2a; border-radius:99px; background:#8b3a2a; color:#fff; text-decoration:none; font-size:15px; line-height:1.25; } .ru-btn.ru-o { background:none; border-color:var(--rust); color:var(--rust); }
  .ru-tale { margin:1.4em 0; padding:16px 18px; border:1px solid var(--mist); background:var(--white); font-size:15.5px; } .ru-ch .ru-tale p:last-child { margin:0; }
  .ru-see { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; margin:18px 0 0; } .ru-see div { padding:17px 18px; border:1px solid var(--mist); background:var(--white); font-size:15px; line-height:1.6; } .ru-see b { display:block; margin:0 0 6px; font-family:'Playfair Display',serif; font-size:20px; line-height:1.25; }
  .ru-up { display:inline-block; margin:14px 0 0; padding:10px 0; font-size:15px; }
  .ru-sk { display:grid; grid-template-columns:minmax(0,1.18fr) minmax(0,1fr); gap:18px 40px; align-items:start; }
  .ru-tall { display:grid; gap:9px; margin:4px 0 0; font-size:15px; line-height:1.4; } .ru-tall div { padding:13px 12px; color:#14171c; white-space:nowrap; }
  .ru-hear { padding:20px; border:1px solid var(--mist); background:var(--white); } .ru-ch .ru-hear h3 { margin:0 0 6px; font-size:23px; } .ru-hear a { display:block; padding:13px 0; border-top:1px solid var(--mist); color:var(--stone); font-size:14.5px; line-height:1.5; text-decoration:none; } .ru-hear h3 + a { border-top:0; } .ru-hear a b { display:block; color:var(--rust); font-size:16.5px; } .ru-hear a:hover b { text-decoration:underline; }
  .ru-src { margin:60px 0 0; padding:30px 0 6px; border-top:4px solid var(--gold); font-size:14.5px; line-height:1.65; } .ru-src h2 { margin:0 0 12px; font-family:'Playfair Display',serif; font-weight:900; font-size:26px; } .ru-src ul { margin:0; padding:0 0 0 1.1em; columns:2; column-gap:44px; } .ru-src li { break-inside:avoid; margin:0 0 8px; }
  @media (max-width:980px) { .ru-menu { grid-template-columns:repeat(2,minmax(0,1fr)); } }
  @media (max-width:820px) {
    .ru-pin span { display:none; } .ru-pin i { width:26px; height:26px; font-size:14px; } .ru-day, .ru-src ul { columns:1; } .ru-see { grid-template-columns:minmax(0,1fr); }
    .ru-lyr, .ru-sk { grid-template-columns:minmax(0,1fr); } .ru-lyr { margin-top:40px; } .ru-lyr > div:first-child { position:static; }
  }
  @media (max-width:760px) { .ru-slice { margin:18px calc(-1*clamp(16px,4vw,32px)) 0; } }
  @media (max-width:560px) { .ru-menu { grid-template-columns:minmax(0,1fr); gap:8px; } .ru-menu a { padding:11px 13px 12px; } }
  @media (max-width:420px) { .ru-day li { grid-template-columns:14px minmax(0,1fr); } .ru-day span { grid-column:2; } }
</style>
"""

BODY = """
<div class="ru-slice" id="picture">
<img src="/images/features/tuolumne-county.jpg" width="1672" height="941" alt="A cutaway picture of Tuolumne County at dusk. On top, a small Gold Rush town in oak foothills, forested river canyons and the snowy Sierra crest. Underneath, tilted dark slate with gold veins on the left, an old riverbed filled with dark lava in the middle, and pale granite on the right.">
<svg viewBox="0 0 1672 941" preserveAspectRatio="none">
<a href="#slate" aria-label="Slate and gold"><path d="M0 668 515 668 560 740 640 810 760 848 900 846 1022 815 962 941 0 941Z"/></a>
<a href="#lava" aria-label="The lava river"><path d="M515 662 1178 655 1130 732 1022 814 900 846 760 848 640 810 560 740Z"/></a>
<a href="#granite" aria-label="Granite"><path d="M1180 655 1240 632 1480 602 1672 566 1672 941 966 941 1026 816 1132 733Z"/></a>
</svg>
<span class="ru-lay" style="left:17%;top:89%">Slate and gold</span><span class="ru-lay" style="left:50.5%;top:78%">Lava</span><span class="ru-lay" style="left:83%;top:82%">Granite</span>
<a class="ru-pin" style="left:6%;top:62%" href="#ch-rock" aria-label="Chapter 1, The rock"><i>1</i><span>The rock</span></a>
<a class="ru-pin ru-flip" style="left:84%;top:23.5%" href="#ch-ice" aria-label="Chapter 2, The ice"><i>2</i><span>The ice</span></a>
<a class="ru-pin" style="left:8.5%;top:45%" href="#ch-people" aria-label="Chapter 3, The first people"><i>3</i><span>The first people</span></a>
<a class="ru-pin" style="left:23%;top:56%" href="#ch-gold" aria-label="Chapter 4, The Gold Rush"><i>4</i><span>The Gold Rush</span></a>
<a class="ru-pin" style="left:43%;top:49.5%" href="#ch-steam" aria-label="Chapter 5, Steam and timber"><i>5</i><span>Steam and timber</span></a>
<a class="ru-pin" style="left:77%;top:42.5%" href="#ch-hetch" aria-label="Chapter 6, The valley under the water"><i>6</i><span>Under the water</span></a>
<a class="ru-pin ru-flip" style="left:63%;top:28%" href="#ch-road" aria-label="Chapter 7, The road to Yosemite"><i>7</i><span>The road to Yosemite</span></a>
<a class="ru-pin" style="left:67.5%;top:58%" href="#ch-today" aria-label="Chapter 8, Fire and today"><i>8</i><span>Fire and today</span></a>
</div>
<div><p class="ru-cap">An imagined slice through the county, not to scale. Picture made with ChatGPT.</p>
<ul class="ru-menu">
<li><a href="#ch-rock"><i>1</i><b>🪨 The rock</b><span>Slate, gold, granite and a river of lava</span></a></li>
<li><a href="#ch-ice"><i>2</i><b>🧊 The ice</b><span>A glacier nearly 50 miles long</span></a></li>
<li><a href="#ch-people"><i>3</i><b>🌳 The first people</b><span>The <span class="ru-nb">Me-Wuk</span>, then and now</span></a></li>
<li><a href="#ch-gold"><i>4</i><b>⛏️ The Gold Rush</b><span>Who came, and what it cost</span></a></li>
<li><a href="#ch-steam"><i>5</i><b>🚂 Steam and timber</b><span>A railroad, big mills and a movie star</span></a></li>
<li><a href="#ch-hetch"><i>6</i><b>💧 The valley under the water</b><span>Hetch Hetchy, before and after</span></a></li>
<li><a href="#ch-road"><i>7</i><b>🛣️ The road to Yosemite</b><span>A mine road, a hotel and a lot of snow</span></a></li>
<li><a href="#ch-today"><i>8</i><b>🔥 Fire and today</b><span>The last hundred years, and this morning</span></a></li>
</ul>
<p class="ru-cap">The rock is the long one. The other chapters are short for now, and they’ll fill in over time.</p></div>

<section class="ru-ch" id="ch-rock"><h2>🪨 1. The rock</h2>
<p class="ru-lede">Cut the county open and you’d find three kinds of ground. Dark slate with gold in it, under the foothills. An old riverbed full of lava, standing up as a mountain. And granite, a great deal of it, under the high country.</p>
<p class="ru-lede">None of it started out up here, or looking like that.</p>

<div class="ru-clock"><h3>The whole story in one day</h3>
<p>These numbers get silly, so here’s some help. Squeeze the last 240 million years into one day. Every hour is 10 million years.</p>
<div class="ru-bar" role="img" aria-label="A 24-hour bar. Gold fills 10 am to 1 pm, granite about 2:20 to 3:30 pm, ash just after 9 pm, and lava just before 11 pm. Ice and people are too thin to see at the right-hand edge.">
<i style="left:0;width:8.33%;background:#3f6d86"></i><i style="left:8.33%;width:33.4%;background:#4b5361"></i><i style="left:41.67%;width:12.5%;background:#e9b04c"></i><i style="left:59.6%;width:5%;background:#c9c0b1"></i><i style="left:88%;width:2.2%;background:#9b8f9e"></i><i style="left:95.4%;width:.7%;background:#e4572e"></i><i style="right:0;width:2px;background:#fff"></i></div>
<div class="ru-hrs"><span>midnight</span><span>6 am</span><span>noon</span><span>6 pm</span><span>midnight</span></div>
<ul class="ru-day">
<li style="--c:#3f6d86"><b>Midnight</b><span>Lime from an old sea floor has already piled up. It’ll be Columbia’s marble one day.</span></li>
<li style="--c:#4b5361"><b>2:00 am</b><span>One of the Earth’s plates starts sliding under the edge of North America.</span></li>
<li style="--c:#e9b04c"><b>10 am to 1 pm</b><span>Hot water leaves gold in the cracks.</span></li>
<li style="--c:#c9c0b1"><b>About 2:20 to 3:30 pm</b><span>The granite around Tuolumne Meadows cools, miles underground.</span></li>
<li><b>About 5:25 pm</b><span>Goodbye, dinosaurs.</span></li>
<li style="--c:#9b8f9e"><b>Just after 9 pm</b><span>Volcanic ash pours in from Nevada.</span></li>
<li style="--c:#e4572e"><b>Just before 11 pm</b><span>Lava fills a river canyon. Someday it’ll be Table Mountain.</span></li>
<li style="--c:#fff"><b>7 seconds to midnight</b><span>The last big glaciers are at their biggest.</span></li>
<li style="--c:#fff"><b>The last few seconds</b><span>People make their home here. On our clocks that’s thousands of years.</span></li>
<li style="--c:#fff"><b>The last tenth of a second</b><span>The Gold Rush, and everything since.</span></li>
</ul></div>

<div class="ru-lyr" id="slate"><div><figure><img src="/tuolumne/history/slate.jpg" width="1280" height="572" loading="lazy" decoding="async" alt="Close-up of the picture's lower left: tilted black slate with thin white and gold veins."><figcaption>Slate, tipped on end, with veins of quartz and gold.</figcaption></figure></div>
<div><h3>Slate and gold</h3><p class="ru-when">Foothills. Gold from about 140 to 110 million years ago.</p>
<p>Slate used to be mud. It settled on the floor of an ocean, a little at a time.</p>
<p>About 220 million years ago, one of the Earth’s plates started sliding under the edge of North America. Mud was still settling out there 60 million years later. All of it got squeezed, heated, broken and stacked. The mud turned to slate. Limestone that was a lot older turned to marble. Layers that used to lie flat were stood almost on end, and that’s why foothill slate sticks up out of the grass in thin dark slabs.</p>
<p>All that shoving left a long, broken seam in the ground. Geologists call it the Melones fault zone, and it runs for more than 200 miles. Hot water came up through it, carrying dissolved quartz and a little gold. When the water cooled, it left both behind in white veins.</p>
<p>That took tens of millions of years. The miners who found it called it the Mother Lode.</p>
<div class="ru-tale"><p><b>Why Columbia is full of strange white rocks.</b> The town sits on marble, and rain can slowly dissolve marble. Over millions of years the top of it rotted into pits and potholes. Old streams ran across it, and the gold, being heavy, fell into the holes and stayed there.</p><p>In the 1850s and ’60s the miners washed the gravel away to get at it. Those pale, lumpy boulders are what was underneath.</p></div>
<div class="ru-btns"><a class="ru-btn ru-o" href="https://brooksgroves.com/mother-lode/">See the mines on a map</a></div></div></div>

<div class="ru-lyr" id="granite"><div><figure><img src="/tuolumne/history/granite.jpg" width="1280" height="572" loading="lazy" decoding="async" alt="Close-up of the picture's lower right: pale, cracked granite."><figcaption>Granite, most of the way up.</figcaption></figure></div>
<div><h3>Granite</h3><p class="ru-when">High country. Most of it from 105 to 85 million years ago.</p>
<p>While one plate was sinking, rock above it was melting. Some of the melt came out of volcanoes. A lot of it never made it. It stopped miles underground and cooled so slowly that the crystals had time to grow. That’s granite.</p>
<p>One whole family of it shares a name with Tuolumne Meadows. It’s called the Tuolumne Intrusive Suite, which sounds like a nice room at a hotel. In one member of the family, the Cathedral Peak Granodiorite, look for blocky pale crystals as long as your thumb.</p>
<p>All the rock on top of it had to wear away before anybody could stand on it. On our one-day clock, that took the rest of the afternoon and a slow evening.</p></div></div>

<div class="ru-lyr" id="lava"><div><figure><img src="/tuolumne/history/lava.jpg" width="1280" height="572" loading="lazy" decoding="async" alt="Close-up of the middle of the picture: a curved old riverbed lined with rounded cobbles and filled with dark lava."><figcaption>An old river, still full of its gravel, with lava on top.</figcaption></figure></div>
<div><h3>The river that turned to stone</h3><p class="ru-when">Near Jamestown. About 10.4 million years ago.</p>
<p>For a long time after the granite, the mountains mostly wore down. Rivers picked gold out of the veins and buried it in their gravel.</p>
<p>Then the volcanoes came back. The first ash came from Nevada, between about 29 and 24 million years ago. It could get here because old river canyons ran from Nevada right across what’s now the top of the Sierra. After the ash came mudflows, one on top of another, until the valleys were choked with them.</p>
<p>And then lava. It came out near what’s now Sonora Pass, found a river canyon, and ran down it for something like 80 miles, out to where Knights Ferry is today.</p>
<p>The canyon walls were soft and the lava was hard. The walls wore away. The riverbed was left standing up in the air, bends and all. That’s Table Mountain, and you can walk on it.</p>
<figure style="margin:0 0 14px"><a href="/tuolumne/table-mountain/"><img src="/tuolumne/table-mountain/card.jpg" width="1600" height="900" loading="lazy" decoding="async" alt="A 3D map of dark hills with Table Mountain in gold, winding like a river past a blue lake."></a><figcaption>Table Mountain in gold. It still bends like a river.</figcaption></figure>
<div class="ru-btns"><a class="ru-btn" href="/tuolumne/table-mountain/">Spin it in 3D</a><a class="ru-btn ru-o" href="/blog/river-to-stone-post.html">Read the whole story</a></div>
<div class="ru-tale"><p><b>Something else in the gravel.</b> In 1858, gold miners somewhere in the county turned up a mastodon’s tooth. A paleontologist who has tracked down California’s mastodons thinks it may be the first one from the state that ever went to a museum. It’s in Berkeley now.</p></div></div></div>

<div class="ru-lyr"><div><h3>How did it get so high?</h3></div><div>
<p>People are still arguing about it.</p>
<p>The Park Service says the Sierra has been rising and tilting southwest for the last 20 million years or so, and it hasn’t stopped. Other geologists think a lot of the height was there long before that. Table Mountain is one of the things they argue with, because lava only runs downhill, and parts of that old flow don’t slope downhill anymore.</p>
<p>Either way, by the time the cold came there was a big, high place for the snow to pile up. Which brings us to the ice.</p></div></div>

<div style="margin:48px 0 0"><h3 style="font-size:clamp(23px,3.2vw,30px)">Go put your hand on it</h3>
<div class="ru-see"><div><b>Lava</b>Table Mountain, outside Jamestown. There’s a steep trail to the top from the end of Shell Road. April and May are best. Bring water, watch for rattlesnakes and poison oak, and <a target="_blank" rel="noopener" href="https://www.usbr.gov/mp/ccao/newmelones/planning-visit/trails.html">check with the Bureau of Reclamation</a> first.</div><div><b>Marble</b>Columbia State Historic Park. The white boulders are all over the edge of town.</div><div><b>Granite</b>Lembert Dome and Pothole Dome, at Tuolumne Meadows. Tioga Road is only open part of the year, so check first.</div></div>
<p class="ru-cap" style="margin-top:14px">Please stay out of old mine openings. They’re not safe, and a lot of them are on private land.</p></div>
<a class="ru-up" href="#picture">↑ Back to the picture</a></section>


<section class="ru-ch" id="ch-ice"><h2>🧊 2. The ice</h2>
<figure><img src="/tuolumne/history/ice.jpg" width="1672" height="941" loading="lazy" decoding="async" alt="A huge glacier curving down between snowy granite peaks in low evening light."><figcaption>What it might have looked like. An imagined picture, made with ChatGPT.</figcaption></figure>
<div class="ru-sk"><div>
<p>About 20,000 years ago the top of the county was under ice. One of the biggest glaciers in the Sierra started up at Mount Lyell and slid nearly 50 miles, down the Grand Canyon of the Tuolumne and through Hetch Hetchy.</p>
<p>At Tuolumne Meadows the ice was more than 1,600 feet deep. It went right over the top of domes that look plenty tall today.</p>
</div><div><div class="ru-tall" role="img" aria-label="Bars comparing the ice at Tuolumne Meadows, more than 1,600 feet, with the Empire State Building, 1,454 feet to the tip."><div style="width:100%;background:#a9d3e2">Ice at Tuolumne Meadows: 1,600+ feet</div><div style="width:90.9%;background:#d9c7a3">Empire State Building: 1,454 feet</div></div></div></div>
<a class="ru-up" href="#picture">↑ Back to the picture</a></section>

<section class="ru-ch" id="ch-people"><h2>🌳 3. The first people</h2>
<div class="ru-sk"><div>
<p>The <span class="ru-nb">Me-Wuk</span> have lived in these foothills for thousands of years. They still do.</p>
<p>This is their story to tell. So what’s here is what the two local Tribes say about themselves, with links to where they say it.</p>
<p>Two <span class="ru-nb">Me-Wuk</span> Tribes have their home in the county today. The Tuolumne Band of <span class="ru-nb">Me-Wuk</span> Indians is near the town of Tuolumne. The Chicken Ranch Rancheria of <span class="ru-nb">Me-Wuk</span> Indians is just below Table Mountain. <a target="_blank" rel="noopener" href="https://chickenranchrancheria.org/about">The Tribe says</a> its hunting and gathering grounds once reached from there to the lower Red Hills, and that mining, logging and settlers took nearly all of that land.</p>
<p>The Tuolumne Band <a target="_blank" rel="noopener" href="https://mewuk.com/cultural/history/">tells its own history</a>, and that’s the best place to hear it. They write about homes made of cedar bark, about acorns, deer and fish, and about the women who made the family’s baskets and took care of them.</p>
<p>They also write about what the Gold Rush did. Mining tore up the streams and ruined the fishing. Cattle took over the places where people gathered food. New diseases killed many people. And they write that miners, and militias commissioned by the federal government, tried to control them or wipe them out. People had to leave their homes for places that were harder to reach.</p>
<p>By the Tribe’s estimate there were around 10,000 Sierra <span class="ru-nb">Me-Wuk</span> before outsiders came. The 1910 census counted 679.</p>
<p>They’re still here. The Tuolumne Rancheria began in 1910 with about 290 acres, and the Tribe has more than 1,700 now. The Tribe runs health clinics in Tuolumne and Sonora. Dances are still held in the roundhouse, to give thanks and show respect. There’s an Acorn Festival every September. The first one was in 1966.</p>
</div><div class="ru-hear"><h3>Hear it from them</h3>
<a target="_blank" rel="noopener" href="https://mewuk.com/cultural/history/"><b>Tuolumne Band of <span class="ru-nb">Me-Wuk</span> Indians</b>Their history, on their own website</a>
<a target="_blank" rel="noopener" href="https://chickenranchrancheria.org/about"><b>Chicken Ranch Rancheria of <span class="ru-nb">Me-Wuk</span> Indians</b>About the Tribe, on their own website</a></div></div>
<a class="ru-up" href="#picture">↑ Back to the picture</a></section>

<section class="ru-ch" id="ch-gold"><h2>⛏️ 4. The Gold Rush</h2>
<figure><img src="/tuolumne/history/gold-rush.jpg" width="1672" height="941" loading="lazy" decoding="async" alt="Pale, water-worn marble boulders crowded together in golden foothills at sunset. A thin, level line of copper light runs above their tops to a grassy bank with an oak’s roots hanging out of it."><figcaption>The thin line is where the ground used to be, before the miners washed it away. An imagined picture, made with ChatGPT.</figcaption></figure>
<div class="ru-sk"><div>
<p>Gold was found here in 1848, on <span class="ru-nb">Me-Wuk</span> land. In 1851 the government signed treaties with Native leaders from these foothills that set land aside for them. In 1852 the Senate turned the treaties down behind closed doors, and it kept its copies secret until 1905.</p>
<p>Sonora is named for the miners who came up from Sonora, Mexico. Many of them were soon pushed off their claims. Some struck it rich at Columbia in 1850, and were pushed off again. That summer a tax of $20 a month on foreign miners drove more of them away.</p>
<p>Chinese miners were thrown out of a nearby camp, and taxed as well. The place where they settled is still called Chinese Camp. A wildfire burned much of the old town in September 2025.</p>
<p>The easy gold didn’t last. The census counted 16,229 people in the county in 1860, and 6,082 thirty years later.</p>
<div class="ru-btns"><a class="ru-btn ru-o" href="https://brooksgroves.com/mother-lode/">The mine map</a><a class="ru-btn ru-o" href="/blog/mother-lode-post.html">The holes in the hills</a></div>
</div><div><figure><img src="/images/tuolumne/population.jpg" width="1600" height="1600" loading="lazy" decoding="async" alt="Line chart of Tuolumne County's population: 16,229 in 1860, down to 6,082 in 1890, and 55,620 in 2020."></figure></div></div>
<a class="ru-up" href="#picture">↑ Back to the picture</a></section>

<section class="ru-ch" id="ch-steam"><h2>🚂 5. Steam and timber</h2>
<figure><img src="/tuolumne/history/steam.jpg" width="1672" height="941" loading="lazy" decoding="async" alt="A small steam engine pulling loads of logs across a tall wooden trestle in a misty canyon. Toward us, the trestle’s posts turn into living trees."><figcaption>A trestle that turns back into the trees it was cut from. An imagined picture, made with ChatGPT.</figcaption></figure>
<div class="ru-sk"><div>
<p>The Sierra Railway got going in 1897, and that changed what you could sell. Now you could cut a big tree up in the mountains and ship the boards out of the county.</p>
<p>The West Side Lumber Company built its mill at what’s now the town of Tuolumne. The railroad kept a steam engine that wound up in the movies. Sierra No. 3 has at least 78 screen credits, and it still lives in Jamestown.</p>
</div><div><figure><img src="/images/tuolumne/movie-engine.jpg" width="1600" height="2000" loading="lazy" decoding="async" alt="Chart listing decades of films and TV shows that used the steam engine Sierra No. 3."></figure></div></div>
<a class="ru-up" href="#picture">↑ Back to the picture</a></section>

<section class="ru-ch" id="ch-hetch"><h2>💧 6. The valley under the water</h2>
<figure><img src="/tuolumne/hetch-hetchy/og-1.jpg" width="1672" height="941" loading="lazy" decoding="async" alt="A still mountain reservoir at dawn between granite cliffs and a waterfall. The mist on the water has taken the shape of big oak trees."><figcaption>Mist, in the shape of the oaks that used to grow there. An imagined picture, made with ChatGPT.</figcaption></figure>
<div class="ru-sk"><div>
<p>Hetch Hetchy was a valley a lot like Yosemite’s, with waterfalls and a meadow full of oaks. <span class="ru-nb">Me-Wuk</span> and Paiute people lived there, some for a season and maybe some all year. It had acorns, good hunting and mild winters. The name is usually traced to a <span class="ru-nb">Me-Wuk</span> word for a grass with seeds you can eat.</p>
<p>San Francisco wanted the water. In December 1913 Congress said yes. The dam was finished in 1923, and the valley’s been underwater ever since.</p>
<p>There’s a lot more to it, and people are still arguing about it.</p>
<div class="ru-btns"><a class="ru-btn" href="/tuolumne/hetch-hetchy/">Read the whole story</a></div>
</div><div><figure><a href="https://brooksgroves.com/30DayMapChallenge/2026/share/day-12.html"><img src="/blog/img/30daymapchallenge-2026/day-12.jpg" width="720" height="286" loading="lazy" decoding="async" alt="Map of the Hetch Hetchy aqueduct and San Francisco’s power lines, running from Hetch Hetchy across the Central Valley to the Bay Area."></a><figcaption>Where the water and the power go now. One of my maps from November.</figcaption></figure></div></div>
<a class="ru-up" href="#picture">↑ Back to the picture</a></section>

<section class="ru-ch" id="ch-road"><h2>🛣️ 7. The road to Yosemite</h2>
<figure><img src="/tuolumne/history/road.jpg" width="1672" height="941" loading="lazy" decoding="async" alt="A wet mountain highway curving between plowed walls of snow taller than a truck, with granite domes ahead. Deep in the blue ice at the bottom of the wall is an old wagon wheel."><figcaption>A wagon wheel, under all that snow. An imagined picture, made with ChatGPT.</figcaption></figure>
<div class="ru-sk"><div>
<p>Tioga Road started in 1883 as a way to reach a silver mine that never paid off. About 160 men, Chinese and European, built it in 130 days. Now it’s the highest highway pass in California, at 9,945 feet, and the snow decides when it opens.</p>
<p>Lower down, the old Big Oak Flat Road ran right past the front door of the Cliff House, above Rainbow Pool. A flood took the first one in 1934. Fire took the second in 1939 and the last in 1958.</p>
<div class="ru-btns"><a class="ru-btn ru-o" href="/blog/cliff-house/visit.html">Look around the Cliff House</a></div>
</div><div><figure><img src="/blog/img/cliff-house/cover.jpg" width="1600" height="900" loading="lazy" decoding="async" alt="A rebuilt view of the Cliff House hotel on its rock above Rainbow Pool."><figcaption>The Cliff House, rebuilt from postcards, a family map and lidar.</figcaption></figure></div></div>
<a class="ru-up" href="#picture">↑ Back to the picture</a></section>

<section class="ru-ch" id="ch-today"><h2>🔥 8. Fire and today</h2>
<figure><img src="/tuolumne/history/fire.jpg" width="1672" height="941" loading="lazy" decoding="async" alt="Silver, burned tree trunks on a ridge at sunrise. Young oaks, pines and lupine are growing in the long shadows they cast, and a woodpecker clings to the nearest trunk."><figcaption>Young oaks and pines, coming up in the shade of the old trees. An imagined picture, made with ChatGPT.</figcaption></figure>
<div class="ru-sk"><div>
<p>About 36 percent of the county has been inside a fire at least once since the early 1900s. More burned in the 2010s than in the first eight decades on record put together, and most of that was one fire, the Rim Fire of 2013.</p>
<p>Three of every four acres are public land. And the story’s still going, so this chapter ends on the live page, with what the weather, the roads and the river are doing right now.</p>
<div class="ru-btns"><a class="ru-btn" href="/tuolumne/">What’s happening today</a></div>
</div><div><figure><img src="/images/tuolumne/fires-by-decade.jpg" width="1600" height="2000" loading="lazy" decoding="async" alt="Small maps of Tuolumne County by decade showing burned ground, with the 2010s by far the largest."></figure></div></div>
<a class="ru-up" href="#picture">↑ Back to the picture</a></section>
"""

SOURCES = """
<section class="ru-src" aria-labelledby="src-h"><h2 id="src-h">Where this comes from</h2>
<ul>
<li>The Tuolumne Band of <span class="nb">Me-Wuk</span> Indians, <a target="_blank" rel="noopener" href="https://mewuk.com/cultural/history/">their history</a> in their own words</li>
<li>The Chicken Ranch Rancheria of <span class="nb">Me-Wuk</span> Indians, <a target="_blank" rel="noopener" href="https://chickenranchrancheria.org/about">about the Tribe</a></li>
<li>National Park Service, <a target="_blank" rel="noopener" href="https://www.nps.gov/yose/learn/nature/geology.htm">Yosemite’s geology</a>, <a target="_blank" rel="noopener" href="https://www.nps.gov/yose/learn/nature/granite.htm">granite</a> and <a target="_blank" rel="noopener" href="https://www.nps.gov/yose/learn/nature/tiogaglaciers.htm">past glaciers</a></li>
<li>California Geological Survey, <a target="_blank" rel="noopener" href="https://www.conservation.ca.gov/cgs/documents/publications/preliminary-geologic-maps/PGM_23-01-Columbia-24k-a11y.pdf">geologic map of Columbia</a> (2023) and the <a target="_blank" rel="noopener" href="https://www.conservation.ca.gov/cgs/documents/publications/geologic-data-maps/GDM_009-Appendix-A-Description-of-Map-Units-a11y.pdf">Sierra Nevada atlas</a></li>
<li>When the gold came: the U.S. Geological Survey, <a target="_blank" rel="noopener" href="https://pubs.usgs.gov/publication/70188277">dates from the foothill deposits</a> and <a target="_blank" rel="noopener" href="https://www.usgs.gov/publications/mother-lode-gold">Mother Lode gold</a></li>
<li>The Mother Lode and Columbia’s marble: Ted Konigsmark, <a target="_blank" rel="noopener" href="https://www.geologictrips.com/sn/snttml.pdf">Geologic Trips, Sierra Nevada</a></li>
<li>The mastodon’s tooth: Alton Dooley, <a target="_blank" rel="noopener" href="https://life-from-a-certain-point-of-view.ghost.io/167-years-of-california-mastodons/">167 years of California mastodons</a></li>
<li>The treaties: <a target="_blank" rel="noopener" href="https://www.archives.gov/publications/prologue/2013/fall-winter/treaties.pdf">National Archives</a> and <a target="_blank" rel="noopener" href="https://treaties.okstate.edu/tribes/successors-in-interest/tuolumne-band-of-me-wuk-indians-of-the-tuolumne-rancheria-of-california">Oklahoma State University</a></li>
<li>Columbia’s first miners: <a target="_blank" rel="noopener" href="https://parks.ca.gov/?page_id=30226">California State Parks</a>. Chinese Camp: <a target="_blank" rel="noopener" href="https://www.smithsonianmag.com/smart-news/wildfire-sweeps-through-historic-california-gold-rush-town-settled-by-chinese-miners-180987294/">Smithsonian</a></li>
<li>Railroad and mills: the <a target="_blank" rel="noopener" href="https://tchistory.org/timber-lumber-industry/">Tuolumne County Historical Society</a></li>
<li>Hetch Hetchy’s name and first people: <a target="_blank" rel="noopener" href="https://hetchhetchy.org/history-of-the-valley/">Restore Hetch Hetchy</a>, a group that wants the valley drained, and the <a target="_blank" rel="noopener" href="https://www.nps.gov/yose/planyourvisit/hh.htm">National Park Service</a></li>
<li>Building Tioga Road: <a target="_blank" rel="noopener" href="https://www.nps.gov/yose/learn/historyculture/encroaching-civilization-transportation.htm">National Park Service</a></li>
</ul>
</section>
"""


def build():
    from hub_pages import page
    h1, blurb = "From the Rock Up", "The story of Tuolumne County, starting at the bottom. Tap a layer or a number to go there."
    html = page(PATH, "From the Rock Up: Tuolumne County’s Story · Brooks Groves",
                "The story of Tuolumne County, California, from the rock up: slate and gold, granite, a river of lava, the ice, the Me-Wuk, the Gold Rush, steam trains, Hetch Hetchy, the road to Yosemite and fire.",
                CARD, h1, blurb, [BODY.strip(), SOURCES.strip()]).replace("</head>", CSS + "</head>", 1)
    for a, b in (('<section class="tp-sec" style="border-bottom:4px solid var(--gold)">', '<section class="tp-sec" style="border:0;padding-bottom:0">'),
                 ('<a class="tp-back" href="/">&larr; Home</a>', '<a class="tp-back" href="/tuolumne/">&larr; Tuolumne County</a>')):
        assert a in html, "hub_pages.page() changed its heading: fix history_page.py"
        html = html.replace(a, b, 1)
    return write(ROOT / "tuolumne" / "history" / "index.html", html)


if __name__ == "__main__":
    print(f"history page: {build()} changed")
