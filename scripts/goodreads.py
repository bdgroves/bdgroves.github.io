"""
The Bookshelf on Outside: writes books.json from Goodreads.

    python3 scripts/goodreads.py            (run daily by .github/workflows/fetch-goodreads.yml)

Goodreads stopped serving its public shelf RSS feeds in October 2026 (every /review/list_rss/
request now answers 404), and the shelf pages need a sign-in. So the books come from three places,
best first, and a failure never empties the shelf:

  1. The RSS feeds, in case Goodreads brings them back.
  2. Currently reading: the public profile page (goodreads.com/user/show/<id>), which still lists it.
  3. Finished books: a Goodreads library export, if one is in the repo at
     data/goodreads_library_export.csv (Goodreads → My Books → Import and export → Export Library).
     Drop a fresh one in whenever; the newest 12 finished books go on the shelf.

Anything that can't be read keeps the last good list from books.json. Covers come from the last
good list or from Goodreads' export ISBNs via Open Library.
"""
from __future__ import annotations

import csv
import html
import json
import re
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "books.json"
EXPORT = ROOT / "data" / "goodreads_library_export.csv"
USER_ID = "9579797"
SHELF_SIZE = 12
UAS = ["Mozilla/5.0 (compatible; brooksgroves-bot/1.0; +https://brooksgroves.com)",
       "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"]


def get(url: str) -> str:
    """The page's text, trying each user agent twice; raises with the last reason."""
    last = "no attempt"
    for ua in UAS:
        for attempt in range(2):
            try:
                req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept-Language": "en-US,en;q=0.8"})
                with urllib.request.urlopen(req, timeout=20) as r:
                    body = r.read().decode("utf-8", "replace")
                if len(body) >= 500:
                    return body
                # Dec 2026: the profile page started answering 200 with an empty body
                # for the bot user agent; treat that as a miss and try the next one
                last = f"empty page ({len(body)} chars)"
                print(f"  {url}: {last} (ua {UAS.index(ua) + 1}, try {attempt + 1})")
                break
            except urllib.error.HTTPError as e:
                last = f"HTTP {e.code} {e.reason}"
                if e.code == 404:          # a retired feed won't come back on a retry
                    raise RuntimeError(last)
            except Exception as e:
                last = f"{type(e).__name__}: {e}"
            print(f"  {url}: {last} (ua {UAS.index(ua) + 1}, try {attempt + 1})")
            time.sleep(4)
    raise RuntimeError(last)


def from_rss(shelf: str, limit: int) -> list[dict]:
    body = get(f"https://www.goodreads.com/review/list_rss/{USER_ID}?shelf={shelf}")
    if "<rss" not in body[:500]:
        raise RuntimeError("not RSS")
    books = []
    for item in ET.fromstring(body).find("channel").findall("item")[:limit]:
        def tag(name):
            el = item.find(name)
            return el.text.strip() if el is not None and el.text else ""
        books.append({"title": tag("title"), "author": tag("author_name"), "image": tag("book_medium_image_url"),
                      "link": tag("link"), "rating": tag("user_rating"), "shelf": tag("user_shelves"),
                      "read_at": tag("user_read_at")})
    return books


def strip(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


_PROFILE: list[str] = []


def profile() -> str:
    if not _PROFILE:
        _PROFILE.append(get(f"https://www.goodreads.com/user/show/{USER_ID}"))
    return _PROFILE[0]


_STARTED: list[dict] = []   # 'is currently reading' / 'started reading' entries, filled by from_updates()


def from_updates() -> list[dict]:
    """Books finished lately, from the profile's 'Recent updates': each 'rated a book' or
    'finished reading' entry, newest first. (The shelf itself now needs a sign-in.)"""
    # the profile page loads its updates afterwards, from this address
    page = get(f"https://www.goodreads.com/user/delayable_user_show/{USER_ID}?csm_scope=delayable_user_show&skip_cache=false")
    books = []
    for m in re.finditer(r"""<tr class=['"]update['"][^>]*data-timestamp=['"]([^'"]*)['"][^>]*>(.*?)</tr>""", page, re.S):
        when, row = m.group(1), m.group(2)
        action = strip((re.search(r"""class=['"]updateAction['"]>(.*?)</div>""", row, re.S) or [None, ""])[1])
        t = re.search(r'<a class="bookTitle" href="([^"]+)">(.*?)</a>', row, re.S)
        if t and re.search(r"\b(is currently reading|started reading|is reading|is on page|is \d+% done)\b", action):
            a = re.search(r'class="authorName"[^>]*>(.*?)</a>', row, re.S)
            img = re.search(r'<img[^>]+src="([^"]+)"', row)
            _STARTED.append({"title": strip(t.group(2)), "author": strip(a.group(1)) if a else "",
                             "image": img.group(1) if img else "",
                             "link": "https://www.goodreads.com" + t.group(1).split("?")[0],
                             "rating": "", "shelf": "currently-reading", "read_at": ""})
            continue
        if not re.search(r"\b(rated a book|finished reading|has read|marked .* as read)\b", action):
            if action:
                print(f"  update skipped: {action[:80]}")
            continue
        if not t:
            continue
        if not strip(t.group(2)):
            ctx = re.sub(r"\s+", " ", row[:1500])
            print(f"  clue [blank title]: {ctx}")
        a = re.search(r'class="authorName"[^>]*>(.*?)</a>', row, re.S)
        img = re.search(r'<img[^>]+src="([^"]+)"', row)
        stars = sum(int(x) for x in re.findall(r'staticStar p(\d+)', row)) / 10
        try:
            read_at = datetime.strptime(when.strip(), "%B %d, %Y %H:%M").strftime("%a, %d %b %Y")
        except ValueError:
            read_at = ""
        books.append({"title": strip(t.group(2)), "author": strip(a.group(1)) if a else "",
                      "image": img.group(1) if img else "",
                      "link": "https://www.goodreads.com" + t.group(1).split("?")[0],
                      "rating": f"{stars:g}" if stars else "", "shelf": "read", "read_at": read_at})
    print(f"  updates: {len(books)} finished lately: {', '.join(b['title'][:30] for b in books[:4]) or '-'}")
    return books


def from_profile() -> list[dict]:
    """Currently reading, from the public profile page's 'currently reading' block."""
    page = profile()
    i = page.find('id="currentlyReadingReviews"')
    if i < 0 and re.search(r'shelf=currently-reading">\s*currently-reading(?:&lrm;|\u200e)?\s*\(0\)', page):
        print("  profile: currently-reading shelf is empty (0)")
        return []
    if i < 0:
        # leave clues in the run log for the next layout fix
        for k in ("urrently", "currently-reading", "currentlyReading", "bookTitle"):
            for m in list(re.finditer(k, page))[:3]:
                ctx = re.sub(r"\s+", " ", page[max(0, m.start() - 300):m.start() + 500])
                print(f"  clue [{k}] @{m.start()}: {ctx}")
        raise RuntimeError(f"no currently-reading block (page {len(page):,} chars; "
                           f"{'sign-in page' if 'sign_in' in page[:5000] else 'layout changed?'})")
    block = page[i:i + 20000]
    ends = [j for j in (block.find(k, 40) for k in ("Recent updates", "updatesTable", "favoriteGenres",
                                                     "Quotes", "Bookshelves", 'id="friends')) if j > 0]
    block = block[:min(ends)] if ends else block
    print(f"  profile: block of {len(block):,} chars")
    books, seen = [], set()
    for b in re.finditer(r'<a[^>]+class="bookTitle"[^>]+href="([^"]+)"[^>]*>(.*?)</a>', block, re.S):
        link = "https://www.goodreads.com" + b.group(1).split("?")[0] if b.group(1).startswith("/") else b.group(1)
        if link in seen:
            continue
        seen.add(link)
        tail = block[b.end():b.end() + 1500]
        head = block[max(0, b.start() - 2000):b.start()]
        author = re.search(r'class="authorName"[^>]*>(.*?)</a>', tail, re.S)
        img = re.findall(r'<img[^>]+src="([^"]+)"', head)
        books.append({"title": strip(b.group(2)), "author": strip(author.group(1)) if author else "",
                      "image": img[-1] if img else "", "link": link,
                      "rating": "", "shelf": "currently-reading", "read_at": ""})
    print(f"  profile: {len(books)} currently reading")
    return books[:3]


def from_export(limit: int, old: list[dict]) -> list[dict]:
    """Newest finished books from a Goodreads library export, covers kept from the last shelf."""
    rows = list(csv.DictReader(open(EXPORT, encoding="utf-8-sig")))
    done = [r for r in rows if (r.get("Exclusive Shelf") or "").strip() == "read"]

    def when(r):
        for k in ("Date Read", "Date Added"):
            try:
                return datetime.strptime((r.get(k) or "").strip(), "%Y/%m/%d")
            except ValueError:
                pass
        return datetime.min
    done.sort(key=when, reverse=True)
    covers = {b["title"].lower(): b.get("image", "") for b in old}
    books = []
    for r in done[:limit]:
        title = r["Title"].strip()
        isbn = re.sub(r"\D", "", r.get("ISBN13") or "") or re.sub(r"\D", "", r.get("ISBN") or "")
        image = covers.get(title.lower()) or (f"https://covers.openlibrary.org/b/isbn/{isbn}-M.jpg" if isbn else "")
        d = when(r)
        books.append({"title": title, "author": r.get("Author", "").strip(), "image": image,
                      "link": f"https://www.goodreads.com/book/show/{r['Book Id']}" if r.get("Book Id") else "",
                      "rating": (r.get("My Rating") or "").strip(), "shelf": "read",
                      "read_at": d.strftime("%a, %d %b %Y") if d != datetime.min else ""})
    print(f"  export: {len(done)} finished books in {EXPORT.name}; newest: {books[0]['title'] if books else '-'}")
    return books


def main() -> None:
    try:
        out = json.loads(OUT.read_text())
    except Exception:
        out = {}
    out.setdefault("currently_reading", [])
    out.setdefault("recently_read", [])

    # the profile's recent updates feed both lists, so read them once, first
    try:
        fresh = from_updates()
    except Exception as e:
        fresh = []
        print(f"read updates: {e}")
    print(f"  updates: {len(_STARTED)} started lately: {', '.join(b['title'][:30] for b in _STARTED[:4]) or '-'}")

    # 1 + 2: currently reading
    try:
        out["currently_reading"] = from_rss("currently-reading", 3)
        print(f"currently-reading (RSS): {len(out['currently_reading'])}")
    except Exception as e:
        print(f"currently-reading RSS: {e}")
        try:
            out["currently_reading"] = from_profile()
            print(f"currently-reading (profile): {len(out['currently_reading'])}")
        except Exception as e2:
            print(f"currently-reading profile: {e2}; keeping the last {len(out['currently_reading'])}")
        # books started lately (from the updates) go on top, newest first
        if _STARTED:
            seen = {b["title"].lower() for b in _STARTED}
            out["currently_reading"] = (_STARTED + [b for b in out["currently_reading"]
                                                    if b["title"].lower() not in seen])
            print(f"currently-reading (updates): {len(_STARTED)} on top; now {len(out['currently_reading'])}")

    # 1 + 3: finished
    fresh_finished = []
    try:
        books = from_rss("read", SHELF_SIZE)
        if books:
            out["recently_read"] = books
        print(f"read (RSS): {len(books)}")
    except Exception as e:
        print(f"read RSS: {e}")
        if EXPORT.exists():
            books = from_export(SHELF_SIZE, out["recently_read"])
            if books:
                out["recently_read"] = books
        fresh_finished = [b for b in fresh if b["title"].strip()]
        if fresh:
            key = lambda b: b.get("link") or b["title"].lower()
            have = {key(b) for b in fresh}
            out["recently_read"] = (fresh + [b for b in out["recently_read"] if key(b) not in have
                                             and b["title"].lower() not in {f["title"].lower() for f in fresh}])[:SHELF_SIZE]
            print(f"read (updates): {len(fresh)} new on top; shelf of {len(out['recently_read'])}")
        elif not EXPORT.exists():
            print(f"read: keeping the last {len(out['recently_read'])}")

    # a book you just finished comes off "currently reading", even when that list is the
    # last good copy because the profile couldn't be read; otherwise a book being read
    # isn't also shown as finished
    def key(b):
        return (b.get("link") or "").split("-")[0] or b["title"].lower()
    done_now = {key(b) for b in fresh_finished} | {b["title"].lower() for b in fresh_finished}
    out["currently_reading"] = [b for b in out["currently_reading"]
                                if key(b) not in done_now and b["title"].lower() not in done_now][:3]
    reading = {b["title"].lower() for b in out["currently_reading"]}
    out["recently_read"] = [b for b in out["recently_read"] if b["title"].lower() not in reading]
    out["recently_read"] = [b for b in out["recently_read"] if b["title"].strip()]
    # One copy of each book per shelf: the updates feed can list the same
    # start twice (Dec 2026: To Have and Have Not showed up two times).
    for shelf in ("currently_reading", "recently_read"):
        seen, keep = set(), []
        for b in out.get(shelf, []):
            k = b.get("link") or (b.get("title", "").lower(), b.get("author", "").lower())
            if k in seen:
                continue
            seen.add(k); keep.append(b)
        out[shelf] = keep
    OUT.write_text(json.dumps(out, indent=2))


if __name__ == "__main__":
    main()
