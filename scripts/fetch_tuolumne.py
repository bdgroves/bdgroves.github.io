"""
What's going on in Tuolumne County: roads, road cameras and local headlines.

    python3 scripts/fetch_tuolumne.py OUT.json

Run every half hour by .github/workflows/fetch-tuolumne.yml, which keeps the
result on the side branch `tuolumne-live` (one commit, replaced each time), so
the site doesn't rebuild. /tuolumne/ reads it from raw.githubusercontent.com.
Standard library only. Each part stands alone: if one source fails, the others
still go out, and the failed part keeps its last good copy, with its old time.

  roads      Caltrans highway conditions (roads.dot.ca.gov) for 49, 108 and 120,
             only the paragraphs about Tuolumne County and the road to Yosemite.
  cameras    Caltrans road cameras in the county (the public CWWP2 feed). Only
             the addresses are kept; the page shows Caltrans's own pictures.
  headlines  myMotherLode.com's local news: headline and link only. Stories about
             crime, injuries and deaths, and politicians' opinion pieces, are
             left out: this is a friendly page, and those name private people.
"""
from __future__ import annotations

import html
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

LIVE = "https://raw.githubusercontent.com/bdgroves/bdgroves.github.io/tuolumne-live/tuolumne.json"
UA = {"User-Agent": "Mozilla/5.0 (compatible; brooksgroves.com Tuolumne page; contact@brooksgroves.com)"}
NOW = datetime.now(timezone.utc)

PLACES = (r"tuolumne|sonora|groveland|big oak flat|jamestown|columbia|twain harte|pinecrest|strawberry|mi-?wuk|soulsbyville|chinese camp|"
          r"moccasin|don pedro|new melones|hetch hetchy|yosemite|tioga|dodge ridge|stanislaus national forest|mother lode|ml fair|"
          r"(?:highway|hwy|sr)\s?-?\s?(?:49|108|120)")
SKIP = re.compile(r"\b(arrest\w*|suspects?|murder\w*|homicide|stab\w*|shoot\w*|shot|gun\w*|sex\w*|abus\w*|assault\w*|molest\w*|rape\w*|victims?|"
                  r"dies|died|dead|deaths?|deadly|kill\w*|fatal\w*|drown\w*|overdos\w*|suicid\w*|jail\w*|prison\w*|sentenc\w*|burglar\w*|thefts?|thie\w+|"
                  r"stolen|steal\w*|robb\w*|dui|drugs?|meth|fentanyl|crash\w*|injur\w*|missing|bod(?:y|ies)|remains|coroner|embezzl\w*|charged|charges|"
                  r"pursuit|chase|custody|wanted|weapons?|threat\w*|trafficking|court|lawsuit|trial|k-?9|sheriff|police|identified)\b", re.I)
OPINION = re.compile(r"^[A-Z][\w.’'-]+(?: [A-Z][\w.’'-]+)?: ")      # "Schumer: ...", "Trump: ..."


def get(url, tries=3):
    err = None
    for _ in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r:
                return r.read()
        except Exception as e:      # noqa: BLE001
            err = e
    raise err


def text(b):
    s = b.decode("utf-8", "replace")
    s = re.sub(r"<(script|style)\b.*?</\1>", " ", s, flags=re.S | re.I)
    s = re.sub(r"</?(p|br|div|h\d|li|tr|td)\b[^>]*>", "\n", s, flags=re.I)
    s = html.unescape(re.sub(r"<[^>]+>", " ", s)).replace("\xa0", " ")
    return re.sub(r"\n\s*\n+", "\n\n", re.sub(r"[ \t\r]+", " ", s)).strip()


def roads():
    out = []
    for n in ("108", "120", "49"):
        t = text(get(f"https://roads.dot.ca.gov/roadscell.php?roadnumber={n}"))
        print(f"--- SR {n} raw ---\n{t[:3500]}\n---")
        out.append({"road": n, "raw": t[:6000]})
    return out


def cameras():
    d = json.loads(get("https://cwwp2.dot.ca.gov/data/d10/cctv/cctvStatusD10.json"))
    out = []
    for x in d.get("data", []):
        c = x["cctv"]; loc = c["location"]
        if loc.get("county", "").lower() != "tuolumne":
            continue
        print("camera", json.dumps(c)[:900])
        out.append({"name": loc.get("locationName"), "near": loc.get("nearbyPlace"), "route": loc.get("route"), "lat": loc.get("latitude"), "lon": loc.get("longitude"),
                    "elev": loc.get("elevation"), "on": c.get("inService"), "img": c.get("imageData", {}).get("static", {}).get("currentImageURL")})
    return out


def headlines():
    out = []
    for item in ET.fromstring(get("https://www.mymotherlode.com/category/news/local/feed")).iter("item"):
        g = lambda k: (item.findtext(k) or "").strip()      # noqa: E731
        title = html.unescape(re.sub(r"\s+", " ", g("title")))
        cats = " ".join(c.text or "" for c in item.findall("category"))
        when = parsedate_to_datetime(g("pubDate")).astimezone(timezone.utc)
        near = re.search(PLACES, " ".join((title, re.sub(r"<[^>]+>", " ", html.unescape(g("description"))))), re.I)
        why = ("old" if NOW - when > timedelta(days=8) else "skip" if SKIP.search(title) else
               "opinion" if OPINION.match(title) and "olitics" in cats else "elsewhere" if not near else "")
        print("news", why or "KEEP", "|", title, "|", cats)
        if not why and g("link").startswith("https://"):
            out.append({"title": title, "link": g("link"), "iso": when.strftime("%Y-%m-%dT%H:%M:%SZ")})
    return out[:6]


def main():
    try:
        old = json.loads(get(LIVE, 1))
    except Exception as e:      # noqa: BLE001
        old = {}; print("no earlier copy:", e)
    out = {}
    for name, fn in (("roads", roads), ("cameras", cameras), ("headlines", headlines)):
        try:
            v = fn()
            if not v:
                raise ValueError("nothing came back")
            out[name] = {"at": NOW.strftime("%Y-%m-%dT%H:%M:%SZ"), "list": v}
            print(f"OK {name}: {len(v)}")
        except Exception as e:      # noqa: BLE001
            print(f"::warning title=Tuolumne {name}::{type(e).__name__}: {e}")
            if name in old:
                out[name] = old[name]
    if not out:
        sys.exit("nothing loaded")
    with open(sys.argv[1], "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
