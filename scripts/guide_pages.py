"""The eleven full-page race guides (*-2027-*-Guide.html): site header and footer, and a link preview.

    python3 scripts/guide_pages.py

The guides are one big file each and are mostly seen inside their race page's
frame. Opened on their own they had no way back to the site, and shared as a
bare link. For each guide in GUIDES (scripts/build_footer_js.py) this puts in:

  * the shared header and footer, js/site-footer.js, right after <body>, so the
    header is there before the rest of a five megabyte page arrives. That file
    stays away inside a frame and with ?embed=1;
  * og: and twitter: tags, with the race page's own picture;
  * a slightly narrower map on computers, so the whole map and its buttons
    still fit under the header.

Run it after scripts/race-guides/build.py. Running it again changes nothing.
"""
from __future__ import annotations

import html
import re

from build_footer_js import GUIDES, ROOT, SITE

START, END = "<!-- link-preview tags: scripts/guide_pages.py -->", "<!-- /link-preview tags -->"
LOADER = '<script src="/js/site-footer.js"></script>'


def main() -> None:
    changed = 0
    for name, race in GUIDES.items():
        f = ROOT / name
        s0 = s = f.read_text(encoding="utf-8")
        s = re.sub(re.escape(START) + ".*?" + re.escape(END) + "\n", "", s, flags=re.S)
        head = s[:s.index("<style>")]
        title = html.unescape(re.search(r"<title>(.*?)</title>", head).group(1)).split(" · Brooks Groves")[0]
        desc = html.unescape(re.search(r'<meta name="description" content="([^"]*)"', head).group(1))
        pic = re.search(r'property="og:image" content="([^"]*)"', (ROOT / f"{race}.html").read_text(encoding="utf-8")).group(1)
        e = lambda v: html.escape(v, quote=True)
        block = "\n".join([START, '<meta property="og:type" content="website">', '<meta property="og:site_name" content="Brooks Groves">',
                           f'<meta property="og:title" content="{e(title)}">', f'<meta property="og:description" content="{e(desc)}">',
                           f'<meta property="og:url" content="{SITE}/{name}">', f'<meta property="og:image" content="{e(pic)}">',
                           '<meta name="twitter:card" content="summary_large_image">', END]) + "\n"
        i = s.index("<style>")
        s = s[:i] + block + s[i:]
        if LOADER not in s:
            if s.count("\n<body>\n") != 1:
                raise SystemExit(f"{name}: no single <body> line")
            s = s.replace("\n<body>\n", f"\n<body>\n{LOADER}\n")
        s = s.replace("calc(177.77vh - 390px)", "calc(177.77vh - 560px)", 1)
        if s != s0:
            f.write_text(s, encoding="utf-8")
            changed += 1
    print(f"race guides: {len(GUIDES)} checked, {changed} changed")


if __name__ == "__main__":
    main()
