"""
The site menu: the same six doors on every page.

    python3 scripts/site_nav.py

Work · Writing · Maps & films · Live data · Outside · About, with the page's
own door marked (aria-current). Each door has the same dropdown as on the
homepage: the lists are read from the homepage's own menu, so editing a
dropdown there and re-running this changes it everywhere. Dropdowns open on
hover or keyboard focus on screens with a mouse; phones and tablets get a ☰
button and a drawer with the same lists (js/site-menu.js), on the homepage too.
The homepage's menu is the original and is left alone; so are the full-screen
games (their own chrome) and the 404 page.

Pages carry their header inline, in three shapes; each is handled:

  A  <header><div class="masthead-inner"> ... <nav> links + theme button </nav>
  B  <header class="top"> ... <nav class="topnav"> links + theme button </nav>
  C  <header><div class="masthead-inner"> ... <a class="header-link">← Back</a>

In every case the links are replaced and the page's own theme-toggle button
is kept exactly as it was, since each page's script looks it up by id. The
result is <nav class="site-nav" ...>, which a re-run recognises, so running
it again only changes pages whose door or links changed. Styles for
.site-nav are in css/site-footer.css ("SITE MENU").

New pages: copy any post's header; this script (run by the Home topics
workflow) brings it into line.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOORS = [("Work", "/work/"), ("Writing", "/writing/"), ("Maps &amp; films", "/maps.html"),
         ("Live data", "/live/"), ("Outside", "/outside.html"), ("About", "/about.html")]
SKIP = {"index.html", "404.html"}
SKIP_DIRS = {".git", "node_modules", "_site", ".pixi", "tools", "hightimes-db"}

WORK = {"meteorology.html", "hydrology.html", "geospatial.html", "volcanology.html", "paleontology.html",
        "ecology.html", "geology.html", "archaeology.html", "gisp-cheat-sheet.html"}
OUTSIDE = {"outside.html", "fuelcast.html", "concerts.html", "sports.html", "games.html", "dakar-2027.html", "giro-2026.html",
           "tdf-2026.html", "vuelta-2026.html", "giro-2027.html", "tdf-2027.html", "tdu-2027.html", "classics-2027.html",
           "paris-nice-2027.html", "tirreno-2027.html", "catalunya-2027.html", "itzulia-2027.html", "romandie-2027.html", "suisse-2027.html"}


def door_for(rel: str) -> str | None:
    name = rel.split("/")[-1]
    if rel == "maps.html" or rel.startswith(("tuolumne/", "range-finder/")):
        return "Maps &amp; films"
    if rel == "about.html":
        return "About"
    if name in OUTSIDE and "/" not in rel:
        return "Outside"
    if name in WORK and "/" not in rel:
        return "Work"
    if rel.startswith(("blog/", "writing/", "learning/", "recipes")) or rel in ("tags.html", "recipes.html", "quotes.html"):
        return "Writing"
    if rel.startswith("topics/"):
        return "Writing"
    if rel.startswith(("work/", "radio/", "outpost/")):
        return "Work"
    if rel.startswith("live/"):
        return "Live data"
    if rel.startswith(("calculators/", "games/")):
        return "Outside"
    return None


# Set by --other-site: absolute links, one fixed door, and the page's own
# "← Memoir"-style back link kept (it's how readers get around a collection).
BASE = ""
FIXED_DOOR = None
KEEP_BACK = False


# The search box in the menu. On a story site (--other-site) it searches that
# site's own /search.html; everywhere else, the main site's /search/.
SEARCH_URL = "/search/"
SEARCH_PH = "Search"
SEARCH_LABEL = "Search brooksgroves.com"


def search_form() -> str:
    return (f'<form class="nav-search" action="{SEARCH_URL}" role="search"><input type="search" name="q" '
            f'placeholder="{SEARCH_PH}" aria-label="{SEARCH_LABEL}" autocomplete="off">'
            f'<button type="submit" aria-label="Search">⌕</button></form>')


def menu_tail() -> str:
    """The end of every menu: the search box, and the script for the phone drawer."""
    return search_form() + f'<script src="{BASE}/js/site-menu.js"></script>'


_MENUS: dict | None = None


def menus() -> dict:
    """{door href: [dropdown lines]} from the homepage's <nav class="section-nav">."""
    global _MENUS
    if _MENUS is None:
        _MENUS = {}
        home = (Path(__file__).resolve().parent.parent / "index.html").read_text(encoding="utf-8")
        navm = re.search(r'<nav class="section-nav"[^>]*>(.*?)</nav>', home, re.S)
        items = re.findall(r'<div class="section-nav-item">\s*<a class="section-nav-btn" href="([^"]+)"[^>]*>.*?</a>'
                           r'\s*<div class="dropdown">(.*?)</div>\s*</div>', navm.group(1) if navm else "", re.S)
        for href, body in items:
            lines = []
            for m in re.finditer(r'<div class="dropdown-label">(.*?)</div>|<a ([^>]*)>(.*?)</a>', body, re.S):
                if m.group(1) is not None:
                    lines.append(f'<span class="sn-label">{m.group(1).strip()}</span>')
                    continue
                attrs = m.group(2)
                attrs = re.sub(r'href="(/[^"]*)"', lambda h: f'href="{BASE}{h.group(1)}"', attrs)
                attrs = attrs.replace('class="dropdown-contact"', 'class="sn-contact"').replace('class="dim"', 'class="sn-dim"')
                lines.append(f'<a {attrs.strip()}>{m.group(3).strip()}</a>')
            _MENUS[href] = lines
    return _MENUS


def nav(rel: str, toggle: str, indent: str = "    ") -> str:
    cur = FIXED_DOOR or door_for(rel)
    links = ""
    for i, (t, h) in enumerate(DOORS):
        door = f'<a href="{BASE}{h}"{" aria-current=\"page\"" if t == cur else ""}>{t}</a>'
        drop = menus().get(h)
        if not drop:
            links += f'\n{indent}  {door}'
            continue
        end = " sn-end" if i >= len(DOORS) - 2 else ""
        inner = "".join(f"\n{indent}      {x}" for x in drop)
        links += (f'\n{indent}  <div class="sn-item{end}">{door}'
                  f'\n{indent}    <div class="sn-drop">{inner}\n{indent}    </div>\n{indent}  </div>')
    links += f'\n{indent}  ' + menu_tail()
    tog = f"\n{indent}  {toggle.strip()}" if toggle else ""
    return f'<nav class="site-nav" aria-label="Main">{links}{tog}\n{indent}</nav>'


TOGGLE = re.compile(r'<button[^>]*id="theme-toggle".*?</button>', re.S)
A = re.compile(r'(<header>\s*<div class="masthead-inner">.*?)<nav(?:\s+class="site-nav"[^>]*)?>(.*?)</nav>', re.S)
B = re.compile(r'(<header class="top">.*?)<nav class="(?:topnav|site-nav)"[^>]*>(.*?)</nav>', re.S)
D = re.compile(r'(<header class="masthead">.*?|<header class="tp-header">\s*<div class="tp-header-in">\s*<a class="tp-name"[^>]*>[^<]*</a>\s*)'
               r'<nav[^>]*>(.*?)</nav>', re.S)
C = re.compile(r'(<header>\s*<div class="masthead-inner">.*?)<a [^>]*class="header-link"[^>]*>.*?</a>', re.S)


def fix(rel: str, s: str) -> str | None:
    m = A.search(s)
    if m and m.start(2) - m.start(0) < 1200:          # the nav is in the header, not further down
        tog = TOGGLE.search(m.group(2))
        new = m.group(1) + nav(rel, tog.group(0) if tog else "")
        return s[:m.start()] + new + s[m.end():]
    m = B.search(s)
    if m:
        tog = TOGGLE.search(m.group(2))
        new = m.group(1) + nav(rel, tog.group(0) if tog else "")
        return s[:m.start()] + new + s[m.end():]
    m = D.search(s)
    if m and m.start(2) - m.start(0) < 1200:
        tog = TOGGLE.search(m.group(2))
        new = m.group(1) + nav(rel, tog.group(0) if tog else "")
        return s[:m.start()] + new + s[m.end():]
    m = C.search(s)
    if m and m.end() - m.start() < 1200:
        head = m.group(1)
        tog = TOGGLE.search(head)                    # move the button into the menu
        if tog:
            head = head[:tog.start()].rstrip() + "\n    " + head[tog.end():].lstrip()
        back = m.group(0)[len(m.group(1)):] + "\n    " if KEEP_BACK else ""
        rest = s[m.end():]
        if not tog:                                  # the button may follow the back link instead
            t2 = TOGGLE.search(rest[:400])
            if t2 and not rest[:t2.start()].strip():
                tog, rest = t2, rest[t2.end():]
        return s[:m.start()] + head + back + nav(rel, tog.group(0) if tog else "") + rest
    return None


def main():
    """python3 scripts/site_nav.py [--other-site DIR]

    --other-site DIR runs it on one of the story sites (journal, memoir,
    Y2K, Westin), or on ../fuelcast/site: links point at https://brooksgroves.com, "Writing" is the
    current door, and each page's back link to its collection is kept.
    """
    import argparse
    global ROOT, BASE, FIXED_DOOR, KEEP_BACK, SEARCH_URL, SEARCH_PH, SEARCH_LABEL
    ap = argparse.ArgumentParser()
    ap.add_argument("--other-site")
    a = ap.parse_args()
    if a.other_site:
        ROOT, BASE, FIXED_DOOR, KEEP_BACK = Path(a.other_site).resolve(), "https://brooksgroves.com", "Writing", True
        SKIP.discard("index.html")                   # a story site's index is its collection page
        SKIP.add("search.html")                      # its own search page has the box built in
        name = {"brooks-memoir": "the memoir", "westin-stories": "Westin Stories", "y2k-journal": "the Y2K Journal",
                "brooks-journal": "the Journal"}.get(ROOT.name, "this site")
        SEARCH_URL, SEARCH_PH, SEARCH_LABEL = "/search.html", "Search", f"Search {name}"
        if ROOT.parent.name == "fuelcast":           # --other-site ../fuelcast/site: under Outside, main site's search
            FIXED_DOOR, KEEP_BACK = "Outside", False
            SEARCH_URL, SEARCH_LABEL = BASE + "/search/", "Search brooksgroves.com"
    changed, done, missed = 0, 0, []
    for f in sorted(ROOT.rglob("*.html")):
        rel = f.relative_to(ROOT).as_posix()
        if rel in SKIP or set(rel.split("/")[:-1]) & SKIP_DIRS or rel.startswith("google"):
            continue
        s = f.read_text(encoding="utf-8")
        if rel.startswith("games/") and 'class="site-nav"' not in s:
            continue                                 # full-screen games have their own chrome
        if "tp-nav site-nav" in s:
            continue                                 # written whole by topic_pages.py and hub_pages.py
        out = fix(rel, s)
        if out is None:
            missed.append(rel)
            continue
        done += 1
        if out != s:
            f.write_text(out, encoding="utf-8")
            changed += 1
    print(f"site nav: {done} pages, {changed} changed; no header found in: {', '.join(missed) or 'none'}")


if __name__ == "__main__":
    main()
