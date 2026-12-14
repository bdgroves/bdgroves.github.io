"""Stage winners for the Dakar card and tracker, from Wikipedia.

Reads the "Stage winners" table of the "<year> Dakar Rally" article through
the public MediaWiki API (one request per run) and writes it into dakar.json:

  stage_winners: [{"stage": "P"|"1".., "winners": {"cars": {"name", "country"}, ...}}]
  rally_winners: {"cars": {"name", "country"}, ...}   (once the rally is over)
  edition.stages_done, edition.status   (worked out from the table and the dates)

Editors fill that table within hours of each stage, and it has kept the same
shape for years (Stage | Bikes | Cars | ... one row per stage). If the table is
missing or its headers change, the script changes nothing and says why, so a
bad run can never blank the card.

Run:  python3 scripts/fetch_dakar.py [--wikitext FILE] [--dry-run]
"""
import json, re, sys, urllib.parse, urllib.request
from datetime import date

ROOT = __file__.rsplit("/scripts/", 1)[0]
DATA = f"{ROOT}/dakar.json"
UA = "BrooksGrovesSiteBot/1.0 (https://brooksgroves.com; Dakar card, a few requests a day)"

# Wikipedia column heading -> our category key (dakar.json categories[].key)
COLS = {"bikes": "bikes", "cars": "cars", "stock": "stock", "challenger": "challenger",
        "ssv": "ssv", "trucks": "trucks", "classics": "classic", "classic": "classic"}


def clean(cell):
    s = re.sub(r"<ref[^>]*/>|<ref.*?</ref>", "", cell, flags=re.S)
    flag = re.search(r"\{\{\s*flag(?:icon|athlete|deco)?\s*\|\s*([A-Za-z]{2,3})", s)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"'''?|<[^>]+>", "", s)
    s = re.sub(r"^\s*(?:[a-z-]+=\"[^\"]*\"\s*)+\|", "", s)   # cell attributes: style="..." | text
    s = re.sub(r"\s+", " ", s).strip()
    return s, (flag.group(1).upper() if flag else None)


def parse(wikitext):
    m = re.search(r"==\s*Stage winners\s*==(.*?)(?:\n==[^=]|\Z)", wikitext, re.S)
    if not m:
        return None, "no 'Stage winners' section yet"
    t = re.search(r"\{\|(.*?)\n\|\}", m.group(1), re.S)
    if not t:
        return None, "no table in 'Stage winners'"
    body = t.group(1)
    rows = re.split(r"\n\|-[^\n]*", body)
    head = [h.strip() for h in re.findall(r"^!\s*(.*)$", rows[0], re.M)]
    if len(head) == 1 and "!!" in head[0]:
        head = [h.strip() for h in head[0].split("!!")]
    keys = []
    for h in head:
        name = clean(h)[0].lower()
        name = re.sub(r"\s*\(.*?\)", "", name).strip()
        keys.append(COLS.get(name))
    if not head or "stage" not in clean(head[0])[0].lower() or "cars" not in keys:
        return None, f"unexpected headings: {head}"
    out, final = [], {}
    for r in rows[1:]:
        bang = re.findall(r"^!\s?(.*)$", r, re.M)
        if bang and "winner" in clean(bang[0])[0].lower():      # "Rally winners" row at the foot
            for k, c in zip(keys[1:], bang[1:]):
                name, cc = clean(c)
                if k and name:
                    final[k] = {"name": name, "country": cc}
            continue
        cells = re.findall(r"^\|\s?(.*)$", r, re.M)
        if len(cells) == 1 and "||" in cells[0]:
            cells = cells[0].split("||")
        if not cells:
            continue
        label = clean(cells[0])[0]
        n = "P" if label.lower().startswith("prologue") else (re.search(r"\d+", label) or [None])[0]
        if n is None:
            continue
        winners = {}
        for k, c in zip(keys[1:], cells[1:]):
            if not k:
                continue
            name, cc = clean(c)
            if name and name not in ("—", "-", "–", "Cancelled", "cancelled"):
                winners[k] = {"name": name, "country": cc}
        if winners:
            out.append({"stage": n, "winners": winners})
    return (out, final), None


def main():
    args = sys.argv[1:]
    dry = "--dry-run" in args
    d = json.load(open(DATA, encoding="utf-8"))
    e = d["edition"]
    year = e["year"]
    if "--wikitext" in args:
        wikitext = open(args[args.index("--wikitext") + 1], encoding="utf-8").read()
        if wikitext.lstrip().startswith("{"):
            wikitext = json.loads(wikitext)["parse"]["wikitext"]
    else:
        q = urllib.parse.urlencode({"action": "parse", "page": f"{year} Dakar Rally", "prop": "wikitext",
                                    "format": "json", "formatversion": "2", "redirects": "1"})
        req = urllib.request.Request("https://en.wikipedia.org/w/api.php?" + q, headers={"User-Agent": UA})
        try:
            wikitext = json.loads(urllib.request.urlopen(req, timeout=30).read())["parse"]["wikitext"]
        except Exception as ex:
            print("fetch failed, nothing changed:", ex)
            return 0
    got, why = parse(wikitext)
    if got is None:
        print("nothing changed:", why)
        return 0
    winners, final = got

    today = date.today().isoformat()
    numbered = [w for w in winners if w["stage"] != "P"]
    status = "upcoming" if today < e["start_date"] else ("done" if today > e["end_date"] else "running")
    new = dict(d)
    new["stage_winners"] = winners
    new["stage_winners_source"] = f"https://en.wikipedia.org/wiki/{year}_Dakar_Rally#Stage_winners"
    new["edition"] = dict(e, stages_done=len(numbered), status=status)
    if final and status == "done":
        new["rally_winners"] = final
    if new == d:
        print("no change")
        return 0
    new["updated"] = today
    print(f"{len(winners)} stage rows, stages_done={len(numbered)}, status={status}")
    if winners:
        print("latest:", winners[-1]["stage"], {k: v["name"] for k, v in winners[-1]["winners"].items()})
    if not dry:
        with open(DATA, "w", encoding="utf-8") as f:
            json.dump(new, f, ensure_ascii=False, indent=2)
            f.write("\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
