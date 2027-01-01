"""Key West checkpoints: the road route and the Wikipedia facts. Runs on GitHub Actions, branch keywest-data."""
import json, time, urllib.request, urllib.parse, pathlib, re, sys
UA = {"User-Agent": "brooksgroves.com road-trip checkpoints (https://brooksgroves.com)"}
OUT = pathlib.Path("out"); OUT.mkdir(exist_ok=True)
def get(u, raw=False, tries=6):
    for i in range(tries):
        try:
            b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()
            return b if raw else json.loads(b)
        except Exception as e:
            print("retry", i, str(e)[:120], u[:110], flush=True); time.sleep(4 * (i + 1))
    return None
TITLES = """Bighorn Mountains|Lake De Smet|Fort Phil Kearny|Lake Francis Case|Loess Bluffs National Wildlife Refuge|Cache River (Illinois)|Cache River State Natural Area|Tunnel Hill State Trail|Fort Massac State Park|The General (locomotive)|Great Locomotive Chase|Suwannee River|Pelican Island National Wildlife Refuge|Powder River Basin|White Springs, Florida|Mount Jumbo (Missoula County, Montana)|Atchison, Topeka and Santa Fe Railway|Big Pine Key, Florida|Old Seven|Pigeon Key|Arrow Rock, Missouri|Vantage, Washington|Columbia River|1980 eruption of Mount St. Helens|Superman|Snow goose|Florida Keys Memorial|Hurricane Monument|Matecumbe Key|Lower Matecumbe Key|Upper Matecumbe Key|Missouri River|Gallatin River|Cherry-Crest|Southern Museum of Civil War and Locomotive History|The Blue Marble|Cordele, Georgia|Polydactyl cat|Apollo 11|Vehicle Assembly Building""".split("|")
QUERIES = """Main Street Buffalo Wyoming|Bighorn Mountains Wyoming Interstate 90|Bob Kerrey Pedestrian Bridge Omaha|Katy Trail Rocheport Missouri bluffs|Seven Mile Bridge Florida Keys aerial|Key deer Big Pine Key|Florida Keys hurricane memorial Islamorada 1935|Atlanta BeltLine Eastside Trail|Negro Leagues Baseball Museum Kansas City|Sergeant Floyd Monument Sioux City|Chamberlain South Dakota Missouri River bridge|Glacial Lake Missoula shorelines Missoula|Loess Bluffs snow geese|Cache River Illinois cypress swamp|Tunnel Hill State Trail Illinois|Pelican Island National Wildlife Refuge pelicans|Suwannee River White Springs|Wall Drug South Dakota|Ginkgo Petrified Forest Vantage|Wild Horses Monument Vantage Columbia River|Berkeley Pit Butte|Missouri Headwaters State Park|Greycliff prairie dog|Pictograph Cave State Park Montana|Ritzville Washington|Cordele Georgia|Metropolis Illinois Fort Massac|Old Stone Fort Tennessee waterfall|Walnut Street Bridge Chattanooga|Glass bottom boat Silver Springs|Paynes Prairie bison|Jupiter Inlet Lighthouse|Pennekamp coral reef snorkel|Kentucky Lake Land Between the Lakes bison|Garnet ghost town Montana|Devils Tower prairie|Badlands National Park sunrise|Gateway Arch St. Louis|Monks Mound Cahokia|Hermann Missouri vineyard|Gillette Wyoming coal mine|Dinosaur Park Rapid City|Deadwood South Dakota main street|Corn Palace Mitchell|Falls Park Sioux Falls|Nashville Parthenon|Ocmulgee Earth Lodge|Valdosta Georgia courthouse|Little Havana Calle Ocho|Hemingway House cat Key West|Kennedy Space Center launch pad 39A|Pony Express stables St. Joseph|Snoqualmie Pass winter|Wallace Idaho downtown|Little Bighorn Indian Memorial""".split("|")
API = "https://en.wikipedia.org/w/api.php?format=json&formatversion=2&"
COM = "https://commons.wikimedia.org/w/api.php?format=json&formatversion=2&"
wiki = {}
for t in TITLES:
    d = get(API + urllib.parse.urlencode({"action": "query", "redirects": 1, "titles": t, "prop": "extracts|coordinates|info|pageimages|images|pageprops", "explaintext": 1, "inprop": "url", "piprop": "name", "imlimit": 60}))
    if not d: continue
    p = d["query"]["pages"][0]
    if p.get("missing") or "disambiguation" in p.get("pageprops", {}): print("MISSING/DISAMBIG", t); continue
    wiki[t] = {"title": p["title"], "url": p.get("canonicalurl"), "rev": p.get("lastrevid"), "coord": [p["coordinates"][0]["lon"], p["coordinates"][0]["lat"]] if p.get("coordinates") else None,
               "text": p.get("extract", ""), "lead": p.get("pageimage"), "images": [i["title"] for i in p.get("images", []) if re.search(r"\.(jpe?g|png)$", i["title"], re.I)]}
    time.sleep(.5)
print(len(wiki), "pages")

for q in QUERIES:
    d = get(COM + urllib.parse.urlencode({"action": "query", "generator": "search", "gsrsearch": "filetype:bitmap " + q, "gsrnamespace": 6, "gsrlimit": 10}))
    wiki["Q " + q] = {"title": "", "url": "", "coord": None, "text": "", "lead": None, "images": [p["title"] for p in sorted((d or {}).get("query", {}).get("pages", []), key=lambda p: p["index"])]}; time.sleep(.8)
# pictures: the lead picture and up to seven more, free licenses only
want = {}
for t, w in wiki.items():
    L = ([("File:" + w["lead"]).replace("_", " ")] if w["lead"] else []) + [i for i in w["images"]]
    L = list(dict.fromkeys(L)); L = [f for f in L if not re.search(r"(map|seal|flag|logo|icon|locator|coat of arms|diagram|chart|symbol|shield)", f, re.I)][:8]
    for f in L: want.setdefault(f, []).append(t)
files = list(want); info = {}
for i in range(0, len(files), 25):
    d = get(COM + urllib.parse.urlencode({"action": "query", "titles": "|".join(files[i:i + 25]), "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": 500}))
    if not d: continue
    nm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
    for p in d["query"]["pages"]:
        if p.get("missing") or not p.get("imageinfo"): continue
        x = p["imageinfo"][0]; m = x["extmetadata"]; g = lambda k: re.sub("<[^>]+>", "", m.get(k, {}).get("value", "")).strip()
        info[nm.get(p["title"], p["title"])] = {"thumb": x.get("thumburl"), "url": x["url"], "page": x["descriptionurl"], "w": x["width"], "h": x["height"], "license": g("LicenseShortName"), "lic_url": g("LicenseUrl"), "artist": g("Artist")[:160], "desc": g("ImageDescription")[:300], "date": g("DateTimeOriginal")[:40]}
    time.sleep(1)
for t, w in wiki.items(): w["pics"] = [dict(file=f, **info[f]) for f, ts in want.items() if t in ts and f in info and info[f]["w"] > info[f]["h"] * 1.1 and info[f]["w"] >= 1000 and re.search(r"public domain|^cc|no restrictions|^pd", info[f]["license"], re.I) and not re.search(r"nc|nd", info[f]["license"].lower().replace("and", ""))]
json.dump(wiki, open(OUT / "wiki2.json", "w"), ensure_ascii=False)
(OUT / "th").mkdir(exist_ok=True); n = 0
import hashlib
for t, w in wiki.items():
    for p in w["pics"][:6]:
        k = hashlib.md5(p["file"].encode()).hexdigest()[:10]; p["k"] = k; f = OUT / "th" / (k + ".jpg")
        if not f.exists() and p["thumb"]:
            b = get(p["thumb"], True, 4)
            if b: f.write_bytes(b); n += 1
            time.sleep(.6)
json.dump(wiki, open(OUT / "wiki2.json", "w"), ensure_ascii=False); print(n, "thumbs")
