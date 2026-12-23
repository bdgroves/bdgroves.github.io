"""Winners of the men's WorldTour races, from Wikipedia's season page.

fetch-cycling.yml uses this for every race on the Outside page's list except the
Grand Tours (fetch-race-results.yml owns those). ProCyclingStats blocks GitHub
most days, which left Il Lombardia 2026 without a winner for months.

    python3 scripts/worldtour_winners.py 2026     # print what it finds
"""
import re
import sys
import unicodedata

import requests
from selectolax.lexbor import LexborHTMLParser as HTMLParser

# our name -> words that must all be in Wikipedia's race name (any one tuple)
MATCH = {
    "Santos Tour Down Under": [("down under",)],
    "Omloop Het Nieuwsblad": [("omloop",)],
    "Strade Bianche": [("strade bianche",)],
    "Paris-Nice": [("paris-nice",)],
    "Tirreno-Adriatico": [("tirreno",)],
    "Milan–San Remo": [("san remo",), ("sanremo",)],
    "Volta a Catalunya": [("catalunya",)],
    "E3 Saxo Classic": [("e3",)],
    "In Flanders Fields": [("wevelgem",), ("flanders fields",)],
    "Dwars door Vlaanderen": [("dwars door",)],
    "Ronde van Vlaanderen": [("tour of flanders",), ("ronde van vlaanderen",)],
    "Itzulia Basque Country": [("basque country",)],
    "Paris–Roubaix": [("paris-roubaix",)],
    "Amstel Gold Race": [("amstel",)],
    "La Flèche Wallonne": [("fleche wallonne",)],
    "Liège–Bastogne–Liège": [("bastogne",)],
    "Tour de Romandie": [("romandie",)],
    "Eschborn-Frankfurt": [("frankfurt",)],
    "Tour de Suisse": [("tour de suisse",)],
    "ADAC Cyclassics": [("cyclassics",)],
    "GP Québec": [("quebec",)],
    "GP Montréal": [("montreal",)],
    "Il Lombardia": [("lombardia",)],
}


def plain(s):
    s = re.sub(r"[‐-―]", "-", s or "")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", s).strip().lower()


def rider(text):
    """'Jay Vine (AUS)[3]' -> 'Jay Vine'; None if the cell has no name yet."""
    t = re.sub(r"\[[^\]]*\]", "", text or "")
    t = re.sub(r"\([A-Z]{3}\)", "", t)
    t = re.sub(r"\s+", " ", t.replace("\xa0", " ")).strip()
    if not t or re.search(r"\d", t) or len(t.split()) < 2 or re.search(r"cancel|postpone", t, re.I):
        return None
    return t


def parse(html):
    out = {}
    for table in HTMLParser(html).css("table.wikitable"):
        rows = table.css("tr")
        head = [plain(c.text()) for c in rows[0].css("th, td")] if rows else []
        win = next((i for i, h in enumerate(head) if h.startswith(("winner", "first"))), None)
        if win is None or not any(h.startswith("race") for h in head):
            continue
        for tr in rows[1:]:
            cells = tr.css("th, td")
            if len(cells) <= win:
                continue
            race, who = plain(cells[0].text()), rider(cells[win].text())
            for ours, options in MATCH.items():
                if who and ours not in out and any(all(w in race for w in o) for o in options):
                    out[ours] = who
    return out


def winners(season):
    r = requests.get("https://en.wikipedia.org/w/api.php", timeout=30,
                     params={"action": "parse", "page": f"{season} UCI World Tour", "format": "json",
                             "prop": "text", "redirects": 1, "formatversion": "2"},
                     headers={"User-Agent": "brooksgroves.com race list (contact@brooksgroves.com)"})
    r.raise_for_status()
    data = r.json()
    if "error" in data:
        raise RuntimeError(data["error"].get("info"))
    return parse(data["parse"]["text"])


if __name__ == "__main__":
    got = winners(sys.argv[1])
    for n in MATCH:
        print(f"{n}: {got.get(n, '-')}")
    print(f"{len(got)} of {len(MATCH)} found")
