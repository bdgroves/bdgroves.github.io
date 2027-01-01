"""
The Valley Under the Water: the story of Hetch Hetchy, /tuolumne/hetch-hetchy/.

    python3 scripts/hetch_page.py        (hub_pages.py runs it too)

Three parts: before the dam, the fight and the building, and now. Chapter 6 of
/tuolumne/history/ (scripts/history_page.py) is the short version and links
here, so the two have to agree.

Every fact was checked by a separate checker on Dec 30, 2026; check anything
new the same way. Rules for this page:
  - Both sides of "Should the valley come back?" get the same room, in words
    each side would accept. Brooks's own view isn't on the page. Don't add one
    unless he gives it.
  - The Me-Wuk and Paiute lines follow chapter 3's rules (see history_page.py):
    present tense, no village, burial or sacred places.
  - Keep the footbridge warning at Wapama Falls.
  - The October 2026 lawsuit will move. Look it up before touching that part.

The film of the valley without the lake ("Let the water out", #film) sits right
after the 1911 meadow. It is made in the private repo bdgroves/sierra-engine,
projects/hetch-hetchy/film-1080p; the videos are in reel-2. Keep the two
paragraphs under it that say what was measured and what is a guess, and keep the
Copernicus line in the sources: the satellite data's license asks for it.

Pictures are in tuolumne/hetch-hetchy/. valley-1908.jpg and valley-2019.jpg were
lined up on the same cliffs by hand-picked points. The 2019 photo (Vulpinus2) and
dam-2011.jpg (King of Hearts) are CC BY-SA 4.0: keep the credits, and anything
made from them, og.jpg included, carries the same license. The rest are public
domain or have no known restrictions. og-1.jpg, the link preview since Dec 31,
2026, is Brooks's ChatGPT picture; the history page's chapter 6 and the card on
/tuolumne/ use it too. og.jpg (the old one) stays for links already shared. dam-1926-left/right are the two halves of
one stereo card.
"""
from __future__ import annotations

from home_topics import ROOT
from topic_pages import write

PATH = "/tuolumne/hetch-hetchy/"
CARD = "/tuolumne/hetch-hetchy/og-1.jpg"
P = PATH

CSS = """
<style>
  html { scroll-behavior:smooth; scroll-padding-top:12px; } @media (prefers-reduced-motion:reduce) { html { scroll-behavior:auto; } }
  .hh-nb { white-space:nowrap; } .hh img { display:block; width:100%; height:auto; } .hh figure { margin:0; } .hh p { margin:0 0 1em; }
  .hh figcaption, .hh .hh-cap { margin:9px 0 0; font-size:14px; line-height:1.55; color:var(--stone); }
  .hh-ba { --x:50%; position:relative; margin:22px 0 0; overflow:hidden; background:#1b2036; touch-action:pan-y; }
  .hh .hh-ba img { aspect-ratio:1900/1033; object-fit:cover; object-position:40% 50%; user-select:none; -webkit-user-select:none; -webkit-user-drag:none; }
  .hh .hh-ba .hh-new { position:absolute; inset:0; height:100%; clip-path:inset(0 0 0 var(--x)); }
  .hh-ba::after { content:""; position:absolute; top:0; bottom:0; left:var(--x); width:3px; margin-left:-1.5px; background:#fff; pointer-events:none; box-shadow:0 0 8px #0009; }
  .hh-knob { position:absolute; z-index:1; top:50%; left:var(--x); width:52px; height:52px; margin:-26px 0 0 -26px; border-radius:50%; background:#fff; color:#1c1a16; display:grid; place-items:center; font:700 27px/1 sans-serif; letter-spacing:1px; padding-bottom:5px; box-shadow:0 2px 12px #000a; pointer-events:none; }
  .hh-ba input { position:absolute; z-index:2; inset:0; width:100%; height:100%; margin:0; opacity:0; cursor:ew-resize; } .hh-ba:focus-within .hh-knob { outline:3px solid #e9b04c; }
  .hh-ba b { position:absolute; top:14px; padding:5px 13px; border-radius:99px; background:#14171cd9; color:#fdfaf4; font-size:15px; line-height:1.4; pointer-events:none; } .hh-ba b:first-of-type { left:14px; } .hh-ba b:last-of-type { right:14px; }
  .hh-parts { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin:24px 0 0; }
  .hh-parts a { padding:14px 16px 15px; border:1px solid var(--mist); background:var(--white); color:var(--stone); font-size:14.5px; line-height:1.5; text-decoration:none; } .hh-parts b { display:block; font:900 23px/1.2 'Playfair Display',serif; color:var(--ink); } .hh-parts a:hover b { color:var(--rust); }
  .hh-part { margin:60px 0 0; padding:42px 0 0; border-top:1px solid var(--mist); }
  .hh-part h2 { margin:0; font-family:'Playfair Display',serif; font-weight:900; font-size:clamp(36px,6vw,56px); line-height:1.1; letter-spacing:-.015em; } .hh .hh-sub { margin:4px 0 22px; font-size:18.5px; color:var(--rust); }
  .hh-part h3 { margin:44px 0 12px; font-family:'Playfair Display',serif; font-weight:900; font-size:clamp(25px,3.5vw,33px); line-height:1.12; } .hh-part h3.hh-first { margin-top:0; }
  .hh-txt { max-width:41em; } .hh-two { display:grid; grid-template-columns:minmax(0,1.12fr) minmax(0,1fr); gap:20px 44px; align-items:start; } .hh-gap { margin-top:44px; }
  .hh-pan { overflow-x:auto; -webkit-overflow-scrolling:touch; background:#1c1a16; } .hh .hh-pan img { min-width:880px; }
  .hh-film video { display:block; width:100%; height:auto; aspect-ratio:16/9; background:#1c1a16; } .hh-real { margin-top:22px; }
  .hh-vote { display:grid; gap:15px; padding:20px; background:var(--white); border:1px solid var(--mist); } .hh-vote h4 { margin:0; font:900 22px/1.2 'Playfair Display',serif; }
  .hh .hh-vote p { margin:0 0 5px; font-size:15px; line-height:1.45; } .hh-vote div div { display:flex; height:34px; font-size:15px; line-height:34px; color:#fff; } .hh-vote small { font-size:13.5px; line-height:1.5; color:var(--stone); } .hh-vote h4 + small { margin-top:-9px; }
  .hh-vote i { font-style:normal; padding:0 10px; white-space:nowrap; } .hh-y { background:#24506b; } .hh-n { background:#4a5c45; text-align:right; } .hh-o { background:#6b645a; }
  .hh-st { position:relative; padding:0; border:0; width:100%; display:block; background:#1c1a16; cursor:pointer; } .hh .hh-st img { aspect-ratio:387/397; object-fit:cover; } .hh .hh-st img + img { position:absolute; inset:0; height:100%; opacity:0; }
  .hh .hh-st.on img + img { animation:hh-eye .34s steps(1) infinite; } @keyframes hh-eye { 0% { opacity:0; } 50% { opacity:1; } }
  .hh-st span { position:absolute; left:12px; bottom:12px; padding:8px 15px; border-radius:99px; background:#14171ce0; color:#ffd277; font:15px/1.4 'Libre Baskerville',serif; } .hh-st:focus-visible { outline:3px solid #e9b04c; outline-offset:3px; }
  @media (prefers-reduced-motion:reduce) { .hh .hh-st.on img + img { animation:none; opacity:1; } }
  .hh-big { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; margin:26px 0 0; padding:0; list-style:none; } .hh-big li { padding:15px 16px; background:#14171c; color:#d6d0c4; font-size:14.5px; line-height:1.5; } .hh-big b { display:block; font:900 32px/1.15 'Playfair Display',serif; color:#ffd277; }
  .hh-sides { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; margin:20px 0 26px; } .hh-sides div { padding:20px 22px; background:var(--white); border:1px solid var(--mist); font-size:15.5px; line-height:1.65; } .hh-sides h4 { margin:0 0 10px; font:900 24px/1.2 'Playfair Display',serif; } .hh-sides ul { margin:0; padding:0 0 0 1.1em; } .hh-sides li { margin:0 0 9px; }
  .hh-btns { display:flex; flex-wrap:wrap; gap:10px; margin:30px 0 0; } .hh-btn { display:inline-flex; align-items:center; min-height:46px; padding:9px 18px; border:1px solid #8b3a2a; border-radius:99px; background:#8b3a2a; color:#fff; text-decoration:none; font-size:15px; line-height:1.25; } .hh-btn.hh-line { background:none; border-color:var(--rust); color:var(--rust); }
  .hh-src { margin:60px 0 0; padding:30px 0 6px; border-top:4px solid var(--gold); font-size:14.5px; line-height:1.65; } .hh-src h2 { margin:0 0 12px; font-family:'Playfair Display',serif; font-weight:900; font-size:26px; } .hh-src ul { margin:0 0 28px; padding:0 0 0 1.1em; columns:2; column-gap:44px; } .hh-src li { break-inside:avoid; margin:0 0 8px; }
  @media (max-width:820px) { .hh-two { grid-template-columns:minmax(0,1fr); } .hh-big { grid-template-columns:repeat(2,minmax(0,1fr)); } .hh-src ul { columns:1; } }
  @media (max-width:760px) { .hh-ba { margin:18px calc(-1*clamp(16px,4vw,32px)) 0; } }
  @media (max-width:720px) { .hh-sides { grid-template-columns:minmax(0,1fr); } }
  @media (max-width:640px) { .hh .hh-ba img { aspect-ratio:5/4; } .hh-parts { grid-template-columns:minmax(0,1fr); gap:8px; } .hh-parts a { padding:11px 14px; } }
</style>
"""

BODY = """
<div class="hh"><div class="hh-ba" id="hh-ba"><img src="{P}valley-1908.jpg" width="1900" height="1033" alt="Hetch Hetchy Valley around 1908, in black and white: a flat, open valley floor with the Tuolumne River winding through it, two waterfalls on the left and granite domes behind."><img class="hh-new" src="{P}valley-2019.jpg" width="1900" height="1033" alt="The same cliffs in 2019, in color, with a deep blue reservoir covering the whole valley floor.">
<b>About 1908</b><b>2019</b><span class="hh-knob" aria-hidden="true">‹ ›</span><input type="range" id="hh-wipe" min="0" max="100" value="50" aria-label="Slide between the valley in 1908 and the reservoir in 2019"></div>
<p class="hh-cap">Drag the handle to go back and forth. Look for Wapama Falls, in the notch: it’s in both pictures. The taller one, Tueeulala, had dried up by the time of the 2019 photo. The photos were lined up by hand, and the newer one is bent a little to fit. <a href="#credits">Photo credits</a></p>
<nav class="hh-parts" aria-label="Parts of the story"><a href="#before"><b>Before</b>The other Yosemite</a><a href="#during"><b>During</b>The fight, and the building</a><a href="#now"><b>Now</b>The water, and the argument</a></nav>

<section class="hh-part" id="before"><h2>Before</h2><p class="hh-sub">The other Yosemite</p>
<div class="hh-txt">
<p>It had all the same parts. Granite walls, big waterfalls, a long flat meadow, and the Tuolumne River wandering down the middle of it. A glacier had been through here too. John Muir called it the “Tuolumne Yosemite.”</p>
<p>People had known about it for thousands of years before he did. <span class="hh-nb">Me-Wuk</span> and Paiute people lived in the valley, some for a season and maybe some all year. The Mono Lake Kutzadika’a, who are Paiute, moved between Mono Lake and the Hetch Hetchy and Yosemite valleys with the seasons. They’re all still here. The name is usually traced to a <span class="hh-nb">Me-Wuk</span> word for a grass with seeds you can eat.</p>
<p>The first outsiders we know of came through in 1850. In 1890 Congress drew the lines for Yosemite National Park, and Hetch Hetchy was inside them. That didn’t settle it.</p></div>
<figure><div class="hh-pan" tabindex="0" role="group" aria-label="Wide photo, scrolls sideways"><img src="{P}meadow-1911.jpg" width="1928" height="630" loading="lazy" decoding="async" alt="A wide photo from 1911 of tall grass and wildflowers across the floor of Hetch Hetchy, with trees and granite cliffs behind and Kolana Rock rising on the right."></div><figcaption>The meadow in 1911, two years before the vote. That’s Kolana Rock on the right. Everything below the cliffs is under water now. The lines are in the old print. On a phone, swipe it sideways.</figcaption></figure>
<h3 id="film">Let the water out</h3>
<div class="hh-txt"><p>Here’s the valley without the lake. The film starts at the dam, with the water all the way up. Then the lake drains, the two waterfalls come into view, and you fly back down the valley over the river. It’s 72 seconds, and it has sound.</p></div>
<figure class="hh-film"><video controls playsinline preload="none" width="1920" height="1080" poster="{P}film-poster.jpg" aria-label="A 72-second computer-made flight. It starts over O’Shaughnessy Dam with the reservoir full. The water drains away to show a green valley floor, Tueeulala and Wapama Falls pour down the cliffs with small rainbows in the mist, and the camera flies back down the valley above the winding Tuolumne River."><source src="/reel-2/hetch-hetchy-film.mp4" type="video/mp4" media="(max-width:760px)"><source src="/reel-2/hetch-hetchy-film-1080.mp4" type="video/mp4"></video><figcaption>Hetch Hetchy without the reservoir · 72 sec · sound on. Look for the rainbows in the falls, starting at 42 seconds.</figcaption></figure>
<div class="hh-txt hh-real"><p><b>How much of it is real?</b> The cliffs and domes are. Airplanes measured them with lasers in 2019. The valley floor and the bends in the river come from a survey map made in 1902, before the dam, plus satellite pictures from times when the lake was low. About half of the ground that’s under the lake had to be filled in between those measurements.</p>
<p>The rest is a best guess. Nobody mapped every tree, flower and boulder, the small streams below the falls, or the stains on the rock. The colors, the light and the sound were made on a computer.</p></div>
</section>

<section class="hh-part" id="during"><h2>During</h2><p class="hh-sub">The fight, and the building</p>
<div class="hh-two"><div>
<h3 class="hh-first">San Francisco needs water</h3>
<p>The city sits on the end of a peninsula with no big river of its own, and one private company controlled the water nearby. So it went looking in the Sierra. In 1901 the mayor, James Phelan, filed for Hetch Hetchy.</p>
<p>The Secretary of the Interior said no. The city asked again. He said no again. He said it a third time in 1905.</p>
<p>Then came April 18, 1906. The earthquake broke the water mains, and San Francisco burned for three days. After that, the city went looking for water in earnest. In 1908 a new Secretary of the Interior said yes, as long as San Francisco used nearby Lake Eleanor first. In 1913 another one said it was up to Congress.</p>
<h3>Everybody picks a side</h3>
<p>John Muir was 70 in 1908. He spent a good part of the years he had left fighting it. “Dam Hetch Hetchy!” he wrote. “As well dam for water-tanks the people’s cathedrals and churches.”</p>
<p>It wasn’t nature people on one side and city people on the other, though. Gifford Pinchot, who ran the Forest Service, was for the dam. He thought a river ought to do the most good for the most people. Even in Muir’s own Sierra Club, about one voter in five didn’t go along.</p>
<p>In 1913 the Army’s engineers said the city could find enough water in other places. They also said Hetch Hetchy would cost about $20 million less. So both sides had something to wave around.</p>
</div><div class="hh-vote"><h4>How the votes went</h4><small>Blue is for the dam. Green is against it, or for saving the valley.</small>
<div><p>Sierra Club members, 1910: save the valley?</p><div role="img" aria-label="581 yes, 161 no"><i class="hh-o" style="width:21.7%">161 no</i><i class="hh-n" style="width:78.3%">581 yes</i></div></div>
<div><p>U.S. House, September 3, 1913</p><div role="img" aria-label="183 for the dam, 43 against"><i class="hh-y" style="width:81%">183 for the dam</i><i class="hh-n" style="width:19%">43</i></div></div>
<div><p>U.S. Senate, December 6, 1913</p><div role="img" aria-label="43 for the dam, 25 against"><i class="hh-y" style="width:63.2%">43 for the dam</i><i class="hh-n" style="width:36.8%">25 against</i></div></div>
<small>President Wilson signed it on December 19. Muir died on Christmas Eve a year later. In 1916 Congress created the National Park Service.</small></div></div>

<div class="hh-two hh-gap"><div>
<h3 class="hh-first">Groveland gets a railroad</h3>
<p>This is where my hometown comes in. The city made Groveland its construction headquarters in 1914. In came railroad shops, a roundhouse and a hospital, and the number of people in town more than doubled.</p>
<p>To haul the cement, San Francisco built its own railroad, 68 miles of it, from a junction about 26 miles east of Oakdale, up through Groveland and on to the rim of Hetch Hetchy. It was finished in October 1917. The dam took nearly four years to build, with crews working day and night. It was dedicated on July 7, 1923, and named for Michael O’Shaughnessy, the engineer who ran the whole job.</p>
<p>But that was only the top end. The water still had to get across California. One tunnel, under the Coast Range, ran 25 miles without a break, the longest in the world when they finished it. In July 1931 gas exploded in there and killed 12 men. The city’s own history counts 89 lives lost on the project.</p>
<p>The water finally got to the Bay Area in October 1934. O’Shaughnessy missed it. He’d died that same month, days before.</p>
<p>Four years later they came back and made the dam 85 feet taller.</p>
</div><figure><button class="hh-st" id="hh-st" type="button" aria-pressed="false" aria-label="Old photo of the dam. Press to see it in 3D"><img src="{P}dam-1926-left.jpg" width="774" height="794" loading="lazy" decoding="async" alt="Five people by the railroad track, looking down at the new dam as water shoots out of its side."><img src="{P}dam-1926-right.jpg" width="774" height="794" loading="lazy" decoding="async" alt=""><span>Tap to see it in 3D</span></button><figcaption>The new dam, about 1926, from a card made for a 3D viewer. The card has two pictures, one for each eye. Flip between them fast and you get the depth. That’s the railroad in front.</figcaption></figure></div>
<figure class="hh-gap"><img src="{P}damsite-1915.jpg" width="1110" height="782" loading="lazy" decoding="async" alt="Black and white view down on the end of the valley, with the river, cut logs, two small buildings and a road climbing the far hillside."><figcaption>The west end of the valley, around 1915, where the dam was about to go. You can see cut logs, the new road across the hill, and a steep line running down toward the river.</figcaption></figure>
</section>

<section class="hh-part" id="now"><h2>Now</h2><p class="hh-sub">The water, and the argument</p>
<div class="hh-two"><div>
<p>It’s still running, and it’s very good water. It’s so clean that it doesn’t have to be filtered. It travels 167 miles to the Bay Area, nearly all of it downhill, and it makes electricity on the way.</p>
<p>Some of it never leaves the county. Groveland drinks it too. The town’s pumps reach down more than 500 feet to San Francisco’s tunnel, which runs right under the hills by town.</p>
<p>They could have had it sooner. In 1935, with the springs and wells going dry, the city offered Groveland a hookup for $3,000, plus upkeep and the water itself. The town decided that was too much money. It took another thirty years.</p>
<p>There was some trouble over the electricity, as well. The law that allowed the dam said the city couldn’t sell its power through a private company. The city sold it through PG&amp;E. In 1940 the Supreme Court said that broke the deal.</p>
<p>And in August 2013 the Rim Fire burned to within a mile of the reservoir. The governor declared a state of emergency for San Francisco, more than 150 miles away.</p>
</div><figure><img src="{P}dam-2011.jpg" width="1139" height="789" loading="lazy" decoding="async" alt="Two big jets of white water shooting out of the tall concrete face of O'Shaughnessy Dam."><figcaption>O’Shaughnessy Dam letting water go, May 2011.</figcaption></figure></div>
<ul class="hh-big"><li><b>2.7 million</b>people get water from the system</li><li><b>85%</b>of its water comes from Hetch Hetchy</li><li><b>430 feet</b>from the dam’s base to its top</li><li><b>Up to 300 feet</b>of water over the meadow, when the lake’s full</li></ul>

<h3>Should the valley come back?</h3>
<p class="hh-txt">People have been asking that for a long time. In 1987 it was President Reagan’s Interior Secretary, Donald Hodel, who brought it up. Here’s how each side puts it.</p>
<div class="hh-sides"><div><h4>Take the water out</h4><ul><li>It’s a national park, and this is one of its two great valleys.</li><li>The cliffs and waterfalls are all still there. People would have a second great valley to visit.</li><li>A group called Restore Hetch Hetchy says the whole system, San Francisco and its neighbors together, used 19 percent less water from 2012 to 2022 than in the ten years before. In a January 2026 report it says San Francisco could do without the reservoir by hooking up Cherry Lake, which it already owns.</li></ul></div>
<div><h4>Leave it be</h4><ul><li>2.7 million people count on it, and it’s clean, it runs downhill, and it makes power without burning anything.</li><li>A state study in 2006 made a rough guess at the cost: $3 billion to $10 billion, counting new water and power.</li><li>Droughts happen, and the city’s water agency says it has to plan for a very bad one.</li><li>In 2012 San Francisco voted on a plan to look into draining it. About 77 percent said no.</li></ul></div></div>
<div class="hh-txt"><p>And there are the people who were there first. In 2005 state officials met in Tuolumne with about 20 Native people to talk about it. They said the Tribes have to be part of any decision.</p>
<p>It’s in court right now, in fact. In October 2026 the Sierra Club, Muir’s old club, sued San Francisco’s water agency. This one isn’t about taking out the dam. The club says the agency is overstating how much water people will need, and that the river pays for it. The city says it’s protecting the river and making sure people have enough water.</p>
<p>That’s more than 110 years since the vote, and they’re still at it.</p></div>
<h3>Go see it</h3>
<p class="hh-txt">You can walk across the top of the dam, go through a tunnel in the rock and follow the shore to Wapama Falls. That’s about five miles there and back. In spring and early summer the falls can run right over the footbridges, and people have died there. If there’s water on the bridge, turn around.</p>
<p class="hh-txt">It’s open in the daytime only, and the hours change with the season, so <a target="_blank" rel="noopener" href="https://www.nps.gov/yose/planyourvisit/hh.htm">check with the Park Service</a> first. There’s no swimming and no boating. It’s somebody’s drinking water.</p>
<div class="hh-btns"><a class="hh-btn" href="/tuolumne/history/">The rest of the county’s story</a><a class="hh-btn hh-line" href="https://brooksgroves.com/30DayMapChallenge/2026/share/day-12.html">My map of where the water goes</a></div>
</section>
</div>
"""

SOURCES = """
<section class="hh-src" aria-labelledby="credits"><h2 id="credits">Photo credits</h2><ul>
<li>The valley, about 1908: Isaiah West Taber, from the Sierra Club Bulletin. Public domain, <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:Hetch_Hetchy_Valley.jpg">Wikimedia Commons</a></li>
<li>The reservoir, July 2019: Vulpinus2, <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:Hetch-Hetchy-Valley-1.jpg">Wikimedia Commons</a>, <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Cropped and bent to line up with the old photo. This version, and the picture made from it for link previews, have the same license.</li>
<li>The meadow, 1911: Matt Ashby Wolfskill, <a target="_blank" rel="noopener" href="https://www.loc.gov/item/2007660475/">Library of Congress</a></li>
<li>The dam in 3D, about 1926: Keystone View Company, <a target="_blank" rel="noopener" href="https://www.loc.gov/pictures/item/2008675495/">Library of Congress</a></li>
<li>The dam site: François Matthes, U.S. Geological Survey, <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:Hetch-Hetchy-dam-site.jpg">Wikimedia Commons</a></li>
<li>The dam, May 2011: King of Hearts, <a target="_blank" rel="noopener" href="https://commons.wikimedia.org/wiki/File:Hetch_Hetchy_May_2011_006.jpg">Wikimedia Commons</a>, <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, cropped</li></ul>
<h2>Where this comes from</h2><ul>
<li>National Park Service: <a target="_blank" rel="noopener" href="https://www.nps.gov/jomu/learn/historyculture/the-hetch-hetchy-timeline.htm">the Hetch Hetchy timeline</a> and <a target="_blank" rel="noopener" href="https://www.nps.gov/yose/planyourvisit/hh.htm">visiting today</a>. The footbridges: the <a target="_blank" rel="noopener" href="https://www.nps.gov/yose/learn/news/vfallsar11b.htm">Park Service, 2011</a></li>
<li>First peoples: <a target="_blank" rel="noopener" href="https://hetchhetchy.org/history-of-the-valley/">history of the valley</a> from Restore Hetch Hetchy, which wants the valley drained, Linda Greene’s <a target="_blank" rel="noopener" href="https://www.yosemite.ca.us/library/yosemite_resources/early_history.html">Yosemite history for the Park Service</a>, <a target="_blank" rel="noopener" href="https://hetchhetchy.org/wp-content/uploads/2020/09/hetch_hetchy_restoration_study_report.1-41.pdf">the state’s 2006 report</a>, and a <a target="_blank" rel="noopener" href="https://oehha.ca.gov/sites/default/files/media/downloads/climate-change/document/eslistensessnsummary.pdf">listening session with eastern Sierra Tribes</a></li>
<li>The film: made by Brooks Groves with ChatGPT and Claude. Ground from the 1902 reservoir survey, U.S. Geological Survey lidar (2019) and satellite pictures; rock colors from U.S. Department of Agriculture air photos. Contains modified Copernicus Sentinel data 2018&ndash;2026</li>
<li>The votes: the Park Service timeline and the <a target="_blank" rel="noopener" href="https://www.archives.gov/legislative/features/hetch-hetchy/hr7207.html">National Archives</a></li>
<li>The building: San Francisco’s own <a target="_blank" rel="noopener" href="https://www.sfpuc.gov/sites/default/files/about-us/HH_historybook-2005.pdf">history of the Hetch Hetchy system</a></li>
<li>Groveland: the <a target="_blank" rel="noopener" href="https://www.gcsd.org/a-brief-history-of-groveland-and-the-formation-of-the-groveland-community-services-district">Groveland Community Services District</a></li>
<li>The power case: <a target="_blank" rel="noopener" href="https://supreme.justia.com/cases/federal/us/310/16/">United States v. San Francisco, 1940</a></li>
<li>The system today: <a target="_blank" rel="noopener" href="https://www.sfpuc.gov/water-treatment-process">San Francisco Public Utilities Commission</a>, <a target="_blank" rel="noopener" href="https://sf.gov/es/node/9346">the city</a> and <a target="_blank" rel="noopener" href="https://kqed.org/news/11674188/hetch-hetchy-waters-epic-journey-from-mountains-to-tap">KQED</a></li>
<li>The argument: <a target="_blank" rel="noopener" href="https://hetchhetchy.org/the-cherry-solution/">Restore Hetch Hetchy’s 2026 report</a>, the <a target="_blank" rel="noopener" href="https://ballotpedia.org/San_Francisco_Hetch_Hetchy_Reservoir_Initiative,_Proposition_F_(November_2012)">2012 vote</a>, the <a target="_blank" rel="noopener" href="https://hetchhetchy.org/wp-content/uploads/2020/09/hetch_hetchy_restoration_study_report.1-41.pdf">state’s 2006 report</a> and the <a target="_blank" rel="noopener" href="https://mymotherlode.com/news/local/11204038/lawsuit-filed-by-sierra-club-in-connection-to-hetch-hetchy-reservoir-demand-forecasts.html">2026 lawsuit</a></li>
</ul>
</section>
"""

JS = """<script>{
  const ba = document.getElementById('hh-ba'), wipe = document.getElementById('hh-wipe'), st = document.getElementById('hh-st'), pan = document.querySelector('.hh-pan');
  const set = () => ba.style.setProperty('--x', wipe.value + '%');
  wipe.addEventListener('input', set); set();
  pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) * .62;
  st.addEventListener('click', () => { const on = st.classList.toggle('on'); st.setAttribute('aria-pressed', on); st.lastElementChild.textContent = on ? 'Tap to hold still' : 'Tap to see it in 3D'; });
}</script>
"""


def build():
    from hub_pages import page
    html = page(PATH, "The Valley Under the Water: Hetch Hetchy’s Story · Brooks Groves",
                "Yosemite used to have two great valleys. One is at the bottom of a reservoir. Drag between 1908 and 2019, then the story of Hetch Hetchy: before the dam, the fight, and now.",
                CARD, "The Valley Under the Water",
                "Yosemite National Park used to have two great valleys. One of them is at the bottom of a reservoir. This is the story of Hetch Hetchy, and it isn’t over.",
                [BODY.strip().replace("{P}", P), SOURCES.strip()], JS).replace("</head>", CSS + "</head>", 1)
    for a, b in (('<section class="tp-sec" style="border-bottom:4px solid var(--gold)">', '<section class="tp-sec" style="border:0;padding-bottom:0">'),
                 ('<a class="tp-back" href="/">&larr; Home</a>', '<a class="tp-back" href="/tuolumne/history/#ch-hetch">&larr; From the Rock Up</a>')):
        assert a in html, "hub_pages.page() changed its heading: fix hetch_page.py"
        html = html.replace(a, b, 1)
    return write(ROOT / "tuolumne" / "hetch-hetchy" / "index.html", html)


if __name__ == "__main__":
    print(f"hetch hetchy page: {build()} changed")
