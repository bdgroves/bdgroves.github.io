"""Build js/site-footer.js: the site header and footer, for the project sites.

The project sites (PELE, Mother Lode, secchi, ...) are separate repos with
their own designs. Each one loads this with a single line:

    <script src="https://brooksgroves.com/js/site-footer.js" defer></script>

and gets the same footer as the main site at the bottom of the page.

Sources, so the footer is still edited in one place:
  * the markup is the <footer> in tags.html (every page here carries the
    same one), with links made absolute and "More here" pointed at the
    main sections;
  * the styles are css/site-footer.css.

The header (January 2027) is the Work page's own: the name, the six doors with
their lists, search, and the phone menu from js/site-menu.js. Under it runs one
row, the same on every project: The story, its field, Code. It only goes on the
sites in HEADER_ON; add a new project there. It lifts the links out of the
page's old "← brooksgroves.com" strip and hides the strip, and it is cream on a
light page and dark on a dark one. The file kept its name because every project
already loads it.

The race guides (GUIDES below) load it too, right after <body>, because they are several megabytes long and the header
should not wait for the last one. It also starts the visitor counter on a project page that doesn't carry it itself.

The header and footer are drawn inside shadow roots, so a project's own CSS can't
restyle them and their styles can't leak into the project. The deploy workflow
runs this before every build, so a change to the footer reaches every
project on the next deploy.

    python scripts/build_footer_js.py
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://brooksgroves.com"

# Colours the footer CSS reads from the main site's :root.
VARS = {"--ink": "#1c1a16", "--stone": "#7a7268", "--white": "#fdfaf4",
        "--gold": "#c8922a", "--mist": "#d6d0c4", "--parchment": "#f5f0e8"}

MORE_HERE = ('<a href="/#work">Projects</a>\n        <a href="/blog/">Blog</a>\n'
             '        <a href="/maps.html">Maps</a>\n        <a href="/writing/">Writing</a>')


def footer_markup() -> str:
    s = (ROOT / "tags.html").read_text(encoding="utf-8")
    m = re.search(r"<footer>.*?</footer>", s, flags=re.S)
    if not m:
        raise SystemExit("no <footer> in tags.html")
    html = m.group(0)
    html = re.sub(r'(<div class="pagelink-row">).*?(</div>)',
                  lambda x: f"{x.group(1)}\n        {MORE_HERE}\n      {x.group(2)}", html, count=1, flags=re.S)
    html = html.replace('href="#top"', 'href="#"')
    # A <script> added through innerHTML never runs, so mount() fills in the year instead.
    html, n = re.subn(r'<span>(\d{4})</span><script>.*?</script>', r'<span class="year">\1</span>', html, flags=re.S)
    if n != 1:
        raise SystemExit("the year in the tags.html footer has moved: fix footer_markup()")
    html = re.sub(r'href="/', f'href="{SITE}/', html)
    return html


def footer_css() -> str:
    css = (ROOT / "css" / "site-footer.css").read_text(encoding="utf-8")
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    css = css.replace("html footer", "footer")
    host = ":host{all:initial;display:block;" + "".join(f"{k}:{v};" for k, v in VARS.items()) + "}\n"
    # The main site's page CSS sets these on the footer's surroundings; a
    # project page has none of it, so the footer brings its own.
    base = ("footer{display:block;font-family:'Libre Baskerville',Georgia,serif;line-height:1.6;"
            "margin-top:0;text-align:left}\n"
            "footer *{box-sizing:border-box}\n footer p{margin:0}\n")
    return host + base + re.sub(r"\s+", " ", css).strip()


# The header goes on these project sites only: not the games, HopLove, MatchaLove or Plate Hunter (they have a look of
# their own), and not the pantry map, which is the Rotary club's. The full-screen 3D pages get theirs from STAGE, below.
# Each one is named with its field page, which goes in the header's second row between The story and Code.
HEADER_ON = {
    "Alpine-watch": "hydrology", "puget-tides": "hydrology", "rainier-snowpack": "hydrology", "secchi": "hydrology",
    "sierra-flow-cobol": "hydrology", "sierra-streamflow": "hydrology",
    "cascadia-wx": "meteorology", "fog-watch": "meteorology", "weather-report-bot": "meteorology", "weather-station": "meteorology",
    "cypress-dome-watch": "geospatial", "lidar-explore": "geospatial", "ridgeline": "geospatial", "sentinel-stockpile": "geospatial",
    "wildfire-response-gaps": "geospatial",
    "aftershock": "geology", "mother-lode": "geology", "lahar-watch": "volcanology", "PELE": "volcanology",
    "project-ice-wave": "paleontology", "project-paleowave": "paleontology", "project-kiva": "archaeology", "solstice": "archaeology",
    "peavine-watch": "geospatial", "dipodomys": "ecology", "EDGAR": "outside"}

# "Updated ..." at the right end of the second row, on the projects that refresh themselves. Each one names a file the project
# already publishes and the word that stands right before the time in it; those times are all UTC. Ridgeline prints the date
# in its page instead. A project with no robot of its own (Mother Lode, Kiva, ...) has no line here and shows nothing.
UPDATED = {
    "Alpine-watch": ["data/space.json", "updated_utc"], "EDGAR": ["assets/data/health.json", "generated"], "PELE": ["data/volcanoes.json", "generated"],
    "aftershock": ["data/earthquakes.json", "generated"], "cascadia-wx": ["summary.csv", "run_utc"], "puget-tides": ["summary.csv", "run_utc"],
    "fog-watch": ["data/fog_grid.json", "updated"], "lahar-watch": ["data/stations.json", "fetched_at"], "peavine-watch": ["https://raw.githubusercontent.com/bdgroves/peavine-watch/main/out/timeseries.json", "updated_utc"],
    "project-ice-wave": ["site/live.json", "checked"], "project-paleowave": ["site/live.json", "checked"], "rainier-snowpack": ["data/processed/snotel_latest.json", "generated"],
    "ridgeline": ["", "Updated"], "secchi": ["assets/latest.json", "generated_at"], "sentinel-stockpile": ["data/sites.json", "updated"], "sierra-flow-cobol": ["job-log.txt", "JOB SIERRAFL"],
    "sierra-streamflow": ["data/processed/streamflow.json", "generated_at"], "solstice": ["data/sky.json", "generated"], "weather-report-bot": ["weather_data.json", "generated_at"],
    "weather-station": ["data/weather.json", "generated_utc"], "wildfire-response-gaps": ["output/ytd_summary.json", "generated_at"]}

# The full-page race guides on this site get the same header and footer when they're opened on their own (never inside
# a race page's frame). Each one is named with the race page it belongs to.
GUIDES = {
    "TDU-2027-Stage-Guide.html": "tdu-2027", "Classics-2027-Race-Guide.html": "classics-2027", "Dakar-2027-Stage-Guide.html": "dakar-2027",
    "Paris-Nice-2027-Stage-Guide.html": "paris-nice-2027", "Tirreno-Adriatico-2027-Stage-Guide.html": "tirreno-2027",
    "Volta-a-Catalunya-2027-Stage-Guide.html": "catalunya-2027", "Itzulia-2027-Stage-Guide.html": "itzulia-2027",
    "Tour-de-Romandie-2027-Stage-Guide.html": "romandie-2027", "Giro-2027-Stage-Guide.html": "giro-2027",
    "Tour-de-Suisse-2027-Stage-Guide.html": "suisse-2027", "Tour-2027-Stage-Guide.html": "tdf-2027"}


def count_token() -> str:
    """The visitor counter's public token, the same one scripts/analytics.py puts on this site's own pages."""
    return json.loads((ROOT / "data/analytics.json").read_text(encoding="utf-8")).get("cloudflare_token", "").strip()


def one(text: str, old: str, new: str) -> str:
    if text.count(old) != 1:
        raise SystemExit(f"build_footer_js.py: expected one {old[:60]!r}")
    return text.replace(old, new)


def header_markup() -> str:
    """The Work page's own header, menu and all."""
    s = (ROOT / "work" / "index.html").read_text(encoding="utf-8")
    html = re.search(r'<header class="tp-header">.*?</header>', s, flags=re.S).group(0)
    html = re.sub(r"<script.*?</script>", "", html, flags=re.S)
    html = re.sub(r'<button[^>]*id="theme-toggle".*?</button>', "", html, flags=re.S)
    html = re.sub(r'(href|action)="/', rf'\1="{SITE}/', html)
    return re.sub(r">\s+<", "><", html)


def header_css() -> str:
    css = (ROOT / "css" / "site-footer.css").read_text(encoding="utf-8")
    menu = css[css.index("SITE MENU — the six doors"):css.index("POSTS — cover picture")]
    find = css[css.index("SEARCH BOX in the menu"):css.index("/* Picture strip at the top")]
    css = re.sub(r"/\*.*?\*/", "", "/*" + menu + "*/ /*" + find, flags=re.S)
    css = re.sub(r'html\[data-theme="dark"\] ', ".dark ", css)
    css = css.replace("html.sm-open { overflow: hidden; }", "").replace("html.sm-on ", ".sm-on ").replace("html ", "")
    page = (ROOT / "work" / "index.html").read_text(encoding="utf-8")
    own = "\n".join(re.findall(r"^\s*(\.tp-(?:header|header-in|name)\s*\{.*\})\s*$", page, flags=re.M))
    light = {**VARS, "--cream": "#ede8dc", "--rust": "#8b3a2a"}
    dark = {"--ink": "#ece6da", "--parchment": "#17150f", "--stone": "#a2988a", "--mist": "#3a352d", "--white": "#12100d",
            "--gold": "#d9a63f", "--rust": "#cf6b52", "--cream": "#1d1b14"}
    base = (":host{all:initial;display:block;position:relative;z-index:10}\n:host(:hover),:host(:focus-within){z-index:1200}\n@media print{:host{display:none}}\n"
            ".bar{" + "".join(f"{k}:{v};" for k, v in light.items()) + "background:var(--parchment);color:var(--ink);font-family:'Libre Baskerville',Georgia,serif;text-align:left}\n"
            ".bar.dark{" + "".join(f"{k}:{v};" for k, v in dark.items()) + "}\n.bar.dark .tp-header{border-bottom:1px solid var(--mist)}\n"
            ".row{border-bottom:1px solid var(--mist);background:var(--cream)}\n.row div{max-width:1200px;margin:0 auto;padding:0 clamp(16px,4vw,32px);display:flex;flex-wrap:wrap;gap:0 22px}\n"
            ".row a{font:400 11px/1.3 'DM Mono',monospace;letter-spacing:.1em;text-transform:uppercase;text-decoration:none;color:#645d53;padding:10px 0}\n.dark .row a{color:var(--stone)}\n.row a:hover{color:var(--rust)}\n.row a:focus-visible{outline:2px solid var(--rust);outline-offset:-2px}\n"
            ".row .up{margin-left:auto;font:400 11px/1.3 'DM Mono',monospace;color:#645d53;padding:10px 0;white-space:nowrap}\n.dark .row .up{color:var(--stone)}\n"
            "@media(max-width:430px){.row div{gap:0 14px}.row a{letter-spacing:.06em}}\n"
            ".bar *{box-sizing:border-box}\n.bar::before{content:'';display:block;height:4px;background:linear-gradient(90deg,#8b3a2a,#c8922a,#4a5c45)}\n")
    css = base + own + css
    css = re.sub(r"(\d*\.?\d+)rem", lambda m: f"{float(m.group(1)) * 16:g}px", css)   # a project's own text size can't stretch it
    return re.sub(r"\s+", " ", css).strip()


def menu_js() -> str:
    """js/site-menu.js, pointed at the header's own little world instead of the page."""
    js = (ROOT / "js" / "site-menu.js").read_text(encoding="utf-8")
    js = js[js.index("(function () {"):js.index("})();") + 5]      # the menu only; the rest of the file is the tap-to-enlarge loader
    js = one(js, "(function () {", "function menu(nav, root) {")
    js = js[:js.rindex("})();")] + "}"
    js = one(js, "  var nav = document.currentScript && document.currentScript.parentElement;\n", "")
    js = one(js, "  var root = document.documentElement;\n", "")
    js = one(js, "document.getElementById('theme-toggle')", "null")
    js = one(js, "document.body.appendChild(box)", "root.appendChild(box)")
    js = one(js, "root.classList.remove('sm-open')", "document.documentElement.style.overflow = ''")
    return one(js, "root.classList.add('sm-open')", "document.documentElement.style.overflow = 'hidden'")


JS = """/* site-footer.js: the brooksgroves.com header and footer for the project sites.
   GENERATED by scripts/build_footer_js.py from work/index.html, tags.html, js/site-menu.js
   and css/site-footer.css. Edit those, not this. */
(function () {
  if (document.querySelector('bg-site-footer')) return;
  var CSS = %s;
  var HTML = %s;
  var HEAD_CSS = %s;
  var HEAD_HTML = %s;
  var HEADER_ON = %s;
  var GUIDES = %s;
  var UPDATED = %s;
  var COUNT = %s;
  var FONTS = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Libre+Baskerville&family=DM+Mono:wght@400&display=swap';
  %s
  // Full width even when the page pads or centres its <body>.
  function wide(host, top) {
    function bleed() {
      host.style.marginLeft = host.style.width = '';
      var r = host.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      if (r.left > 0.5 || r.width < vw - 0.5) { host.style.marginLeft = (-r.left) + 'px'; host.style.width = vw + 'px'; }
      if (top) { host.style.marginTop = ''; var y = host.getBoundingClientRect().top + scrollY; if (y > 0.5) host.style.marginTop = (-y) + 'px'; }
    }
    bleed(); addEventListener('resize', bleed);
  }
  // When the project last refreshed itself, in the reader's own time: 6:42 AM, yesterday, or Dec 28.
  function updated(from, row) {
    var el = document.createElement('span');
    el.className = 'up'; el.textContent = 'Updated 12:00 AM'; el.style.visibility = 'hidden'; row.appendChild(el);      // keeps its place while the time loads
    var page = document.location.pathname.split('/').slice(0, 2).join('/') + '/', STAMP = '[^0-9]{1,12}(20\\\\d\\\\d-\\\\d\\\\d-\\\\d\\\\d(?:[T ]\\\\d\\\\d:\\\\d\\\\d)?)', re = new RegExp(from[1] + STAMP);
    function show(t) {
      var day = t.length < 12, d = /^20/.test(t) ? new Date(day ? t + 'T12:00' : t.replace(' ', 'T') + 'Z') : new Date(t + ' 12:00'), now = new Date(), was = new Date(now - 864e5);
      if (isNaN(d)) return;
      if (/^[A-Z]/.test(t)) day = true;
      var same = function (a, b) { return a.toDateString() === b.toDateString(); };
      el.textContent = 'Updated ' + (same(d, now) ? (day ? 'today' : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })) : same(d, was) ? 'yesterday' :
        d.toLocaleDateString('en-US', now - d > 26e9 ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' }));
      el.title = d.toLocaleString('en-US', day ? { dateStyle: 'long' } : { dateStyle: 'long', timeStyle: 'short' });
      el.style.visibility = '';
    }
    if (!from[0]) { var m = document.body.textContent.match(/Updated ([A-Z][a-z]+ \\d{1,2}, 20\\d\\d)/); if (m) show(m[1]); return; }
    fetch(/^https/.test(from[0]) ? from[0] : page + from[0]).then(function (r) {
      if (!r.ok) return;
      var rd = r.body.getReader(), dec = new TextDecoder(), t = '';
      return (function next() {                                  // stop reading at the first match: one of these files is big
        return rd.read().then(function (x) {
          if (x.value) t += dec.decode(x.value, { stream: true });
          var m = t.match(re);
          if (m) { rd.cancel(); show(m[1]); } else if (!x.done) return next();
        });
      })();
    }).catch(function () {});
  }
  function header() {
    var site = location.pathname.split('/')[1], race = GUIDES[site];
    if (!(race || HEADER_ON.hasOwnProperty(site)) || window.top !== window || document.querySelector('bg-site-header, nav.site-nav')) return;
    // Each page had its own little strip: a way home, the story, the code. Lift its links into the header's second
    // row, worded the same everywhere, and put the strip away. A strip is anything up top that holds only links.
    var links = {}, n = 0, SEP = /^[\\s\\u00a0\\u00b7\\/|\\u2013\\u2014-]*$/;
    function onlyLinks(el) {
      var t = el.textContent, as = el.querySelectorAll('a');
      as.forEach(function (a) { t = t.replace(a.textContent, ''); });
      return as.length < 7 && SEP.test(t) && !el.querySelector('img,svg,button,input,select,h1,h2');
    }
    document.querySelectorAll('a[href="https://brooksgroves.com/"], a[href="https://brooksgroves.com"]').forEach(function (a) {
      if (a.closest('footer') || a.getBoundingClientRect().top + scrollY > 420 || !/^\\W*(brooksgroves\\.com|home|brooks groves)$/i.test(a.textContent.trim())) return;
      var strip = a;
      while (strip.parentElement !== document.body && onlyLinks(strip.parentElement)) strip = strip.parentElement;
      var as = strip === a ? [] : [].slice.call(strip.querySelectorAll('a')), put = [strip];
      if (strip === a) {            // the links sit loose among other things: take the ones right after the way home
        for (var s = a.nextSibling; s && (s.nodeType === 3 ? SEP.test(s.nodeValue) : s.tagName === 'A'); s = s.nextSibling) {
          if (s.nodeType === 3) s.nodeValue = ' '; else { as.push(s); put.push(s); }
        }
      }
      as.forEach(function (b) {
        var h = b.href, m = h.match(/^https:\\/\\/brooksgroves\\.com\\/([a-z]+)\\.html$/);
        if (/^https:\\/\\/brooksgroves\\.com\\/?$/.test(h)) return;
        var t = /^https:\\/\\/brooksgroves\\.com\\/blog\\/./.test(h) ? 'The story' : /^https:\\/\\/github\\.com\\//.test(h) ? 'Code' : m ? m[1][0].toUpperCase() + m[1].slice(1) : b.textContent.replace(/[\\u2190-\\u21ff]/g, '').trim();
        if (!links[t]) links[t] = { h: h, o: t === 'The story' ? 0 : t === 'Code' ? 99 : ++n };
      });
      put.forEach(function (e) {
        // A page whose first line would touch the header keeps a little air; IceWave's strip sits on its blue band, which stays.
        var air = { 'mother-lode': '14px', 'sierra-flow-cobol': '16px' }[site];
        if (site === 'project-ice-wave' && strip.matches('.top')) e.style.visibility = 'hidden';
        else if (air && strip !== a) e.style.cssText += ';visibility:hidden;height:' + air + ';padding:0;margin:0;overflow:hidden';
        else e.style.setProperty('display', 'none', 'important');
      });
    });
    if (race) links = { 'The race page': { h: 'https://brooksgroves.com/' + race + '.html', o: 0 }, '2027 races': { h: 'https://brooksgroves.com/races-2027.html', o: 1 }, Outside: { h: 'https://brooksgroves.com/outside.html', o: 2 } };
    else {
    var f = HEADER_ON[site], F = f[0].toUpperCase() + f.slice(1);
    if (!links[F]) links[F] = { h: 'https://brooksgroves.com/' + f + '.html', o: 1 };
    var story = { 'lahar-watch': 'lahar-watch-revisited-post', 'peavine-watch': 'watching-a-mountain-burn' }[site];       // lahar-watch's other tabs and Peavine have no strip
    if (!links['The story'] && story) links['The story'] = { h: 'https://brooksgroves.com/blog/' + story + '.html', o: 0 };
    if (!links.Code) links.Code = { h: 'https://github.com/bdgroves/' + site, o: 99 };
    }
    var row = Object.keys(links).sort(function (x, y) { return links[x].o - links[y].o; });
    var host = document.createElement('bg-site-header'), root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + HEAD_CSS + '</style><div class="bar">' + HEAD_HTML + (row.length ? '<nav class="row" aria-label="This project"><div></div></nav>' : '') + '</div>';
    row.forEach(function (t) { var a = document.createElement('a'); a.href = links[t].h; a.textContent = t; root.querySelector('.row div').appendChild(a); });
    if (UPDATED.hasOwnProperty(site)) updated(UPDATED[site], root.querySelector('.row div'));
    var bar = root.querySelector('.bar');
    if (race) root.querySelectorAll('nav.site-nav a').forEach(function (a) {          // a race guide belongs to Outside, not Work
      if (a.pathname === '/outside.html' && a.textContent.trim() === 'Outside') a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    // Cream on a light page, dark on a dark one: read it off the colour of the page's own text.
    function tone() { var c = getComputedStyle(document.body).color.match(/[\\d.]+/g) || [0, 0, 0]; bar.classList.toggle('dark', 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] > 127); }
    tone(); new MutationObserver(tone).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    var y = scrollY, seen = (performance.getEntriesByType && performance.getEntriesByType('paint').length) > 0;
    document.body.insertBefore(host, document.body.firstChild);
    wide(host, true);
    menu(root.querySelector('nav.site-nav'), bar);
    var h = host.offsetHeight;
    if (y > 5) { if (Math.abs(scrollY - y) < 2) scrollTo(0, y + h); }          // opened part way down: stay on the same spot
    else if (seen && host.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      host.animate([{ height: 0, overflow: 'hidden' }, { height: h + 'px', overflow: 'hidden' }], { duration: 240, easing: 'ease-out' });
  }
  // The visitor counter (Cloudflare Web Analytics, no cookies), on the live site only, for a page that doesn't carry it itself.
  function count() {
    if (!COUNT || location.hostname !== 'brooksgroves.com' || window.top !== window || document.querySelector('script[data-cf-beacon]') || /^\\/little-free-pantry\\//.test(location.pathname)) return;      // the pantry page is the Rotary club's
    var c = document.createElement('script');
    c.defer = true; c.src = 'https://static.cloudflareinsights.com/beacon.min.js'; c.setAttribute('data-cf-beacon', JSON.stringify({ token: COUNT }));
    document.head.appendChild(c);
  }
  function mount() {
    var guide = GUIDES.hasOwnProperty(location.pathname.split('/')[1]);
    if (guide && (window.top !== window || /[?&]embed/.test(location.search))) return;      // a guide inside its race page's frame
    fonts();
    header();
    if (guide && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', footer); else footer();
    if (document.readyState === 'complete') count(); else addEventListener('load', count);
  }
  function fonts() {
    if (document.querySelector('link[href*="Playfair+Display"]')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = FONTS; document.head.appendChild(l);
  }
  function footer() {
    // The small (c) on his maps joins each map's own credits. Not the pantry map: that one is the Rotary club's.
    if (!/^\\/little-free-pantry\\//.test(location.pathname)) {
      var cr = document.createElement('style');
      cr.textContent = '.leaflet-control-attribution::before,.maplibregl-ctrl-attrib-inner::before,.mapboxgl-ctrl-attrib-inner::before{content:"\\\\a9  Brooks Groves \\\\b7  "}';
      document.head.appendChild(cr);
    }
    var host = document.createElement('bg-site-footer');
    var root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + CSS + '</style>' + HTML;
    root.querySelector('.year').textContent = new Date().getFullYear();
    var top = root.querySelector('a[href="#"]');
    if (top) top.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(host);
    wide(host);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
"""


# js/site-stage.js: the same header for the full-screen 3D pages (Three Sisters, Crater Lake, Little Reno ...), one row
# high. Each page loads it with a plain <script> right after <body>, so the header is there before anything is drawn and
# the scene is sized to the room that's left. It shows nothing inside a frame, on a phone held sideways or in full screen.
STAGE = """/* site-stage.js: the brooksgroves.com header for the full-screen 3D pages. GENERATED by scripts/build_footer_js.py
   from work/index.html, js/site-menu.js and css/site-footer.css. Edit those, not this.

   <script src="/js/site-stage.js"></script>                    a scene that fills the window (its parts are position: fixed)
   <script src="/js/site-stage.js" data-flow></script>          an ordinary page that scrolls
   <script src="/js/site-stage.js" data-flow="820"></script>    fills the window above 820px wide, scrolls below it
   A page can use var(--bg-head) in its CSS and window.bgHead in its code: the header's height now, 0 when it's hidden. */
(function () {
  window.bgHead = 0;
  if (window.top !== window || /[?&]embed/.test(location.search) || document.querySelector('bg-site-header')) return;
  var HEAD_CSS = %s;
  var HEAD_HTML = %s;
  var FONTS = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Mono:wght@400&display=swap';
  %s
  var root = document.documentElement, body = document.body, flow = document.currentScript.getAttribute('data-flow');
  var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONTS; document.head.appendChild(l);
  var css = document.createElement('style');
  // The page's own body becomes the stage. The transform is what makes its fixed parts sit inside it instead of the window.
  css.textContent = 'bg-site-header{display:none}.bg-on bg-site-header{display:block}.bg-on a#home,.bg-on a.back[href="/"]{display:none!important}' + (flow === null ?
    '.bg-on bg-site-header{position:fixed;top:0;left:0;right:0}.bg-on body{position:fixed!important;top:var(--bg-head);left:0;right:0;bottom:0;width:auto!important;height:auto!important;margin:0!important;overflow:visible!important;transform:translateZ(0)}' :
    flow ? '@media(min-width:' + (+flow + 1) + 'px){.bg-on body{height:calc(100%% - var(--bg-head))!important}}' : '');
  document.head.appendChild(css);
  var host = document.createElement('bg-site-header'), sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = '<style>' + HEAD_CSS + '</style><div class="bar">' + HEAD_HTML + '</div>';
  sh.querySelectorAll('nav.site-nav a').forEach(function (a) {          // these belong to Maps & films, not Work
    if (a.pathname === '/maps.html' && a.parentElement.className.indexOf('sn-item') === 0) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  root.insertBefore(host, body);
  var bar = sh.querySelector('.bar');
  menu(sh.querySelector('nav.site-nav'), bar);
  ['keydown', 'keypress', 'keyup'].forEach(function (k) { host.addEventListener(k, function (e) { e.stopPropagation(); }); });      // typing in Search must not fly the camera
  function tone() { var c = getComputedStyle(body).color.match(/[\\d.]+/g) || [0, 0, 0], d = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2] > 127; bar.classList.toggle('dark', flow === null || d); }
  tone(); new MutationObserver(tone).observe(body, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  // The scenes size themselves by innerHeight, so here that means the height of the stage.
  var real = Object.getOwnPropertyDescriptor(window, 'innerHeight'), full = function () { return real && real.get ? real.get.call(window) : root.clientHeight; }, high = full();
  function fit() {
    var on = full() > 480 && !document.fullscreenElement && !document.webkitFullscreenElement;
    root.classList.toggle('bg-on', on);
    window.bgHead = on ? host.offsetHeight : 0;
    root.style.setProperty('--bg-head', window.bgHead + 'px');
    high = flow === null && on ? body.clientHeight : full();
  }
  fit();
  if (flow === null) try { Object.defineProperty(window, 'innerHeight', { configurable: true, get: function () { return high; } }); } catch (e) {}
  addEventListener('resize', fit); document.addEventListener('fullscreenchange', fit); document.addEventListener('webkitfullscreenchange', fit);
  if (window.ResizeObserver) new ResizeObserver(function () { if (host.offsetHeight !== window.bgHead && root.classList.contains('bg-on')) { fit(); dispatchEvent(new Event('resize')); } }).observe(host);
})();
"""


def main() -> None:
    out = ROOT / "js" / "site-footer.js"
    out.parent.mkdir(exist_ok=True)
    out.write_text(JS % (json.dumps(footer_css()), json.dumps(footer_markup(), ensure_ascii=False), json.dumps(header_css()),
                         json.dumps(header_markup(), ensure_ascii=False), json.dumps(HEADER_ON), json.dumps(GUIDES), json.dumps(UPDATED), json.dumps(count_token()), menu_js().replace("\n", "\n  ")), encoding="utf-8")
    print(f"wrote {out.relative_to(ROOT)} ({out.stat().st_size:,} bytes)")
    stage = ROOT / "js" / "site-stage.js"
    stage.write_text(STAGE % (json.dumps(header_css()), json.dumps(header_markup(), ensure_ascii=False), menu_js().replace("\n", "\n  ")), encoding="utf-8")
    print(f"wrote {stage.relative_to(ROOT)} ({stage.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
