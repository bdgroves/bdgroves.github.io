"""
The Range Finder page: /range-finder/.

    python3 scripts/range_finder.py PATH_TO_natgeo-style-species-maps

The app lives in bdgroves/natgeo-style-species-maps and works there on its own.
This copies it here and dresses it for the site: the menu, the site's colors and
typefaces in light and dark, the link preview and the footer. Change the app in
that repo, then run this again, then scripts/site_nav.py for the menu.
The preview picture, og-2.jpg, is Brooks's snow leopard, made with ChatGPT (Dec 31,
2026). og-1.jpg, the old one, was that repo's build/og.jpg. Give a new one a new number.
It's also on the page (PIC below), with a caption that says it's imagined.
"""
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

from topic_pages import HEAD, nav_html

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = Path(sys.argv[1]), ROOT / "range-finder"
TITLE = "Range Finder: type any species, get its map · Brooks Groves"
DESC = ("Type any animal or plant and get a magazine-style map of where it lives, drawn on the spot from open data. "
        "Change the title, color and photo, then save it or print it.")
IMG = "/range-finder/og-2.jpg"
CSS = """
  <link rel="stylesheet" href="app.css">
  <style>
    .rf { --rf-ink:var(--ink); --rf-soft:var(--stone); --rf-paper:var(--parchment); --rf-line:var(--mist); --rf-field:var(--white); --rf-hover:var(--cream);
          --rf-accent:var(--rust); --rf-on:var(--parchment); --rf-band:transparent; --rf-warn:var(--cream); --rf-round:0; --rf-pill:0;
          --rf-text:'Libre Baskerville',Georgia,serif; --rf-head:'Playfair Display',Georgia,serif;
          --rf-button:400 13px/1.3 'DM Mono',monospace; --rf-track:.1em; --rf-case:uppercase; font-size:16px; line-height:1.7; }
    .rf .inner { max-width:1040px; padding-left:clamp(16px,4vw,32px); padding-right:clamp(16px,4vw,32px); }
    .rf .find-band { padding:32px 0 28px; }
    .rf .find-band .inner::after { content:""; display:block; height:4px; margin-top:30px; background:var(--gold); }
    .rf h1 { font-weight:900; font-size:clamp(38px,6vw,58px); letter-spacing:-.02em; margin:8px 0 0; }
    .rf .lede { font-size:18px; color:var(--stone); margin:12px 0 20px; }
    .rf .try button { font:400 13px/1.3 'DM Mono',monospace; letter-spacing:.04em; border-color:var(--mist); }
    .rf .try button:hover { border-color:var(--ink); }
    .rf .small { font-size:14.5px; }
    .rf canvas { border-radius:0; border:1px solid var(--mist); box-shadow:0 18px 40px -26px rgba(28,26,22,.55); }
    .rf-pic { margin:0 0 20px; } .rf-pic img { display:block; width:100%; height:auto; border:1px solid var(--mist); }
    .rf-pic figcaption { margin-top:8px; font-size:13.5px; line-height:1.5; color:var(--stone); }
    @media (min-width:900px) {
      .rf .find-band .inner { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.12fr); column-gap:40px; align-content:start; }
      .rf .find-band .inner > * { grid-column:1; } .rf .find-band .tp-back { justify-self:start; }
      .rf .find-band .rf-pic { grid-column:2; grid-row:1 / span 5; align-self:center; margin:0; }
      .rf .find-band .inner::after { grid-column:1 / -1; }
    }
    .rf-about { border-top:1px solid var(--mist); margin-top:36px; padding-top:4px; }
    .rf-about p { max-width:66ch; }
  </style>
</head>"""
BACK = '<a class="tp-back" href="/maps.html">← Maps &amp; films</a>\n    <h1>'
PIC = """    <figure class="rf-pic"><img src="/range-finder/og-2.jpg" width="1672" height="941" fetchpriority="high" decoding="async" alt="A snow leopard looks back from a snowy ridge. Behind it, part of the mountains is washed in gold with a crisp edge, like the range on a map, and its tracks lead off across it."><figcaption>A snow leopard, and where it lives. An imagined picture, made with ChatGPT.</figcaption></figure>
"""   # beside the search on a wide screen, above it on a phone
ABOUT = """
    <section class="rf-about">
      <h2>What it knows, and what it doesn’t</h2>
      <p>The color comes from the iNaturalist Open Range Maps, a computer model of where each species is likely to live. Range Finder checks that model against real sightings shared through GBIF, fades it out where the sightings stop, and leaves the model out when the two disagree. For many plants and small animals there is no model yet, so it draws the sightings instead and says so on the map.</p>
      <p>Good for finding your way around a species. For conservation work, use the official range from the <a href="https://www.iucnredlist.org/">IUCN Red List</a>, which you can download for free with an account and open right here.</p>
      <p>Ten finished maps at print size, and all the code: <a href="https://github.com/bdgroves/natgeo-style-species-maps">species maps on GitHub</a>.</p>
    </section>
  </main>"""
TAIL = """
<script src="/js/site-footer.js" defer></script>
<script>
(function(){ var root = document.documentElement, btn = document.getElementById('theme-toggle');
  function sync(){ var d = root.getAttribute('data-theme') === 'dark', l = d ? 'Switch to light mode' : 'Switch to dark mode'; btn.textContent = d ? '\\u25D0' : '\\u25D1'; btn.setAttribute('aria-label', l); btn.setAttribute('title', l); }
  sync();
  btn.addEventListener('click', function(){ var d = root.getAttribute('data-theme') === 'dark'; if (d) root.removeAttribute('data-theme'); else root.setAttribute('data-theme','dark');
    try { localStorage.setItem('bg_theme', d ? 'light' : 'dark'); } catch(e) {} sync(); });
})();
</script>
</body>
</html>
"""


def once(s, old, new):
    assert s.count(old) == 1, (s.count(old), old[:80])
    return s.replace(old, new)


app = re.search(r"<!-- RANGE FINDER:START -->\n(.*?)<!-- RANGE FINDER:END -->", (SRC / "index.html").read_text(encoding="utf-8"), re.S).group(1)
app = once(app, "<h1>", BACK)
app = once(app, "\n  </main>", ABOUT)
app = once(app, '    <form id="find" role="search">', PIC + '    <form id="find" role="search">')
head = HEAD.format(title=TITLE, desc=DESC, path="/range-finder/", img=IMG, nav=nav_html("Maps &amp; films"))
head = once(head, "</head>", CSS)
head = once(head, 'class="tp-nav site-nav"', 'class="site-nav"')       # so site_nav.py keeps this menu up to date
head = re.sub(r"\n    (?:\.tp-(?:hero|h1|blurb|count|sec|label|dash|card|noimg|chips?|post|date|thumb|empty|others?)\b|@media[^\n]*\.tp-|html\[data-theme=\"dark\"\] \.tp-)[^\n]*", "", head)
# Every file's address carries the version, so a browser never mixes yesterday's code with today's.
v = hashlib.sha1(b"".join(f.read_bytes() for f in sorted([*SRC.glob("js/*.js"), SRC / "app.css"]))).hexdigest()[:8]
head = once(head, 'href="app.css"', f'href="app.css?v={v}"')
app = once(app, '<script type="module">', '<script type="importmap">' + json.dumps({"imports": {f"/range-finder/js/{f.name}": f"/range-finder/js/{f.name}?v={v}" for f in sorted(SRC.glob("js/*.js"))}}) + '</script>\n<script type="module">')
OUT.mkdir(exist_ok=True)
for d in ("js", "data", "vendor", "fonts"):
    shutil.rmtree(OUT / d, ignore_errors=True)
    shutil.copytree(SRC / d, OUT / d)
shutil.copy(SRC / "app.css", OUT / "app.css")
(OUT / "index.html").write_text(head + app + TAIL, encoding="utf-8")
print("range-finder/", round(sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file()) / 1e6, 1), "MB")
