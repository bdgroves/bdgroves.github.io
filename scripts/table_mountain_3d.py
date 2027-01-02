"""
The 3D Table Mountain page: /tuolumne/table-mountain/.

    python3 scripts/table_mountain_3d.py PATH_TO_30DayChartChallenge

Takes the finished page from bdgroves/30DayChartChallenge
(2027/sketches/experimental-table-mountain-3d/index.html, built there from real
elevation by build.py) and dresses it for this site: page title and link
preview, a way back to the county page, the copyright line, and three.js served
from here (r128, MIT) instead of from elsewhere. Change the map itself in that
repo, then run this again. The preview picture, og-1.jpg, is a screenshot.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) / "2027/sketches/experimental-table-mountain-3d/index.html"
OUT = ROOT / "tuolumne/table-mountain/index.html"
URL = "https://brooksgroves.com/tuolumne/table-mountain/"
TITLE = "The River That Turned to Stone"
DESC = ("Table Mountain in Tuolumne County, California, in live 3D. Drag a slider from an old river valley to the lava that filled it, "
        "about 10 million years ago, to the ridge that stands there today.")
HEAD = f"""<title>{TITLE} · Brooks Groves</title>
<meta name="description" content="{DESC}">
<meta name="theme-color" content="#14171c">
<link rel="canonical" href="{URL}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Brooks Groves">
<meta property="og:title" content="{TITLE}">
<meta property="og:description" content="{DESC}">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}og-1.jpg">
<meta property="og:image:width" content="1600">
<meta property="og:image:height" content="900">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@bdgroves">
<meta name="twitter:image" content="{URL}og-1.jpg">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌋</text></svg>">"""
CSS = """.back{pointer-events:auto;display:inline-block;margin:-8px 0 2px;padding:9px 14px 9px 0;color:#d6d0c4;font-size:15px;text-decoration:none}.back:hover{color:#fdfaf4;text-decoration:underline}
footer .cr{max-width:1000px;margin:26px auto 0;display:block;font-size:13.5px;color:#5d564c}
</style>"""


def once(s, old, new):
    assert s.count(old) == 1, (s.count(old), old[:80])
    return s.replace(old, new)


s = SRC.read_text(encoding="utf-8")
s = re.sub(r'<meta name="claude:search"[^>]*>\n?', "", s)
s = once(s, "<title>The river that turned to stone</title>", HEAD)
s = once(s, "</style>", CSS)
s = once(s, "<header><h1>", '<header><a class="back" href="/tuolumne/">← Tuolumne County</a><h1>')
s = once(s, "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "vendor/three.min.js")
s = once(s, "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js", "vendor/OrbitControls.js")
s = once(s, "</div></footer>", '</div><p class="cr">© <span>2027</span><script>document.currentScript.previousElementSibling.textContent=new Date().getFullYear()</script> Brooks Groves · <a href="/tuolumne/">More from Tuolumne County</a> · <a href="/">brooksgroves.com</a></p></footer>')
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(s, encoding="utf-8")
print(OUT.relative_to(ROOT), round(len(s) / 1e6, 2), "MB")
