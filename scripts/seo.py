"""Canonical tags and sitemap.xml for brooksgroves.com.

Google Search Console reported "Duplicate without user-selected canonical":
the same page answers at more than one address (/blog/ and /blog/index.html,
with and without a trailing slash), and no page said which one is the real
one. This script:

  1. adds <link rel="canonical"> to every indexable page that lacks one, and
  2. writes sitemap.xml listing those same canonical addresses, plus the
     front page of every project site the main pages link to. Blog posts
     carry the date printed on them, so Google can tell which are new.

Pages marked noindex, the 404 page and Google's verification file are left
out. It only covers pages in this repo; the project sites (PELE, secchi,
HopLove...) are separate repos.

Safe to run any time: a page that already has a canonical is not touched.
The deploy workflow runs it before every build, so new pages are covered
without anyone remembering to.

    python scripts/seo.py
"""
from __future__ import annotations

import re
from pathlib import Path

SITE = "https://brooksgroves.com"
ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", "node_modules", "_site", ".pixi", "tools"}
SKIP_FILES = {"404.html"}
PROJECT_SKIP = {"hoplove", "cdn-cgi"}  # HopLove lists its own pages


def canonical_url(rel: str) -> str:
    if rel == "index.html":
        return SITE + "/"
    if rel.endswith("/index.html"):
        return f"{SITE}/{rel[: -len('index.html')]}"
    return f"{SITE}/{rel}"


MONTHS = {m: i for i, m in enumerate(
    "January February March April May June July August September October November December".split(), 1)}


def post_date(rel: str, s: str) -> str | None:
    """The date printed at the top of a blog post, as YYYY-MM-DD, for <lastmod>.

    Only blog posts: a file's git date would change every time a robot or a
    menu edit touches the page, and Google ignores dates that cry wolf.
    """
    if not re.fullmatch(r"blog/[^/]+\.html", rel) or rel == "blog/index.html":
        return None
    body = re.sub(r"<(script|style|nav)\b.*?</\1>", " ", s.split("</head>", 1)[-1], flags=re.S | re.I)
    i = body.find("<h1")
    m = re.search(r"\b(%s)\s+(\d{1,2}),\s+(20\d\d)\b" % "|".join(MONTHS),
                  re.sub(r"<[^>]+>", " ", body[i:i + 2500] if i >= 0 else ""))
    return f"{m.group(3)}-{MONTHS[m.group(1)]:02d}-{int(m.group(2)):02d}" if m else None


def pages():
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT).as_posix()
        if set(p.relative_to(ROOT).parts[:-1]) & SKIP_DIRS:
            continue
        if p.name in SKIP_FILES or p.name.startswith("google"):
            continue
        yield p, rel


def main() -> None:
    added, listed, dates = 0, [], {}
    for p, rel in pages():
        s = p.read_text(encoding="utf-8")
        head = s.split("</head>", 1)[0].lower()
        if "</head>" not in s.lower() or re.search(r'<meta[^>]+name=["\']robots["\'][^>]+noindex', head):
            continue
        if 'http-equiv="refresh"' in head:
            continue
        url = canonical_url(rel)
        listed.append(url)
        if d := post_date(rel, s):
            dates[url] = d
        if 'rel="canonical"' in head:
            continue
        tag = f'<link rel="canonical" href="{url}">'
        m = re.search(r"</title>[ \t]*\n", s, flags=re.I)
        if m:
            indent = re.match(r"[ \t]*", s[s.rfind("\n", 0, m.start()) + 1 :]).group(0)
            s = s[: m.end()] + indent + tag + "\n" + s[m.end() :]
        else:
            i = s.lower().index("</head>")
            s = s[:i] + "  " + tag + "\n" + s[i:]
        p.write_text(s, encoding="utf-8")
        added += 1

    # The project sites (PELE, Mother Lode, secchi...) are separate repos
    # served under this domain. Add the front page of every one the site
    # links to, so Google gets the whole list. HopLove has its own sitemap.
    projects = set()
    for p, rel in pages():
        if rel.startswith("blog/"):
            continue
        for name in re.findall(r'href="(?:https://brooksgroves\.com)?/([A-Za-z0-9_-]+)/?"',
                               p.read_text(encoding="utf-8")):
            if name in PROJECT_SKIP or (ROOT / name).exists() or (ROOT / f"{name}.html").exists():
                continue
            projects.add(name)
    listed += [f"{SITE}/{name}/" for name in sorted(projects, key=str.lower)]

    xml = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    xml += [f"  <url><loc>{u}</loc>" + (f"<lastmod>{dates[u]}</lastmod>" if u in dates else "") + "</url>"
            for u in listed]
    xml.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(xml) + "\n", encoding="utf-8")
    print(f"canonical tags added: {added}; sitemap.xml: {len(listed)} pages ({len(projects)} project sites, {len(dates)} dated posts)")


if __name__ == "__main__":
    main()
