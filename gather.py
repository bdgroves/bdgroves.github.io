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
TITLES = """Space Needle|Pike Place Market|Snoqualmie Pass|Snoqualmie Falls|Ellensburg, Washington|Ginkgo Petrified Forest State Park|Moses Lake, Washington|Ritzville, Washington|Spokane, Washington|Riverfront Park (Spokane, Washington)|Lake Coeur d'Alene|Wallace, Idaho|Lookout Pass Ski and Recreation Area|Missoula, Montana|Glacial Lake Missoula|Garnet, Montana|Grant-Kohrs Ranch National Historic Site|Butte, Montana|Berkeley Pit|Lewis and Clark Caverns State Park|Missouri Headwaters State Park|Museum of the Rockies|Bozeman, Montana|Livingston, Montana|Greycliff Prairie Dog Town State Park|Pictograph Cave (Billings, Montana)|Pompeys Pillar National Monument|Little Bighorn Battlefield National Monument|Sheridan, Wyoming|Buffalo, Wyoming|Occidental Hotel (Buffalo, Wyoming)|Gillette, Wyoming|Devils Tower|Vore Buffalo Jump|Sturgis Motorcycle Rally|Deadwood, South Dakota|Mount Rushmore|Dinosaur Park|Wall Drug|Badlands National Park|Minuteman Missile National Historic Site|Kadoka, South Dakota|Dignity (statue)|Chamberlain, South Dakota|Corn Palace|Porter Sculpture Park|Falls Park|Sioux Falls, South Dakota|Sergeant Floyd Monument|Sioux City, Iowa|Loess Hills|DeSoto National Wildlife Refuge|Omaha, Nebraska|Bob Kerrey Pedestrian Bridge|Henry Doorly Zoo and Aquarium|Pony Express Museum|St. Joseph, Missouri|Kansas City, Missouri|Negro Leagues Baseball Museum|National World War I Museum and Memorial|Arabia Steamboat Museum|Katy Trail State Park|Rocheport, Missouri|Columbia, Missouri|Hermann, Missouri|Gateway Arch National Park|Cahokia|Mount Vernon, Illinois|Metropolis, Illinois|Shawnee National Forest|National Quilt Museum|Land Between the Lakes National Recreation Area|Clarksville, Tennessee|Parthenon (Nashville)|Ryman Auditorium|Jack Daniel's|Manchester, Tennessee|Old Stone Fort (Tennessee)|Walnut Street Bridge (Chattanooga)|Rock City (attraction)|Tennessee Aquarium|Etowah Indian Mounds|Beltline (Atlanta)|Atlanta|Ocmulgee Mounds National Historical Park|Macon, Georgia|Cordele, Georgia|Tifton, Georgia|Valdosta, Georgia|Okefenokee Swamp|Stephen Foster Folk Culture Center State Park|Ichetucknee Springs State Park|Ginnie Springs|Paynes Prairie Preserve State Park|Gainesville, Florida|Silver Springs (attraction)|Silver Springs State Park|Weeki Wachee Springs|Bok Tower Gardens|Kennedy Space Center|Kissimmee, Florida|Yeehaw Junction, Florida|Lake Okeechobee|Jupiter Inlet Light|Miami|Little Havana|Everglades National Park|Everglades|John Pennekamp Coral Reef State Park|Key Largo|Islamorada, Florida|Florida Keys Memorial|1935 Labor Day hurricane|Indian Key Historic State Park|Marathon, Florida|Dolphin Research Center|Seven Mile Bridge|Bahia Honda State Park|National Key Deer Refuge|Key deer|Ernest Hemingway House|Southernmost point buoy|Key West|Duval Street|Overseas Highway|Interstate 90|U.S. Route 1""".split("|")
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
json.dump(wiki, open(OUT / "wiki.json", "w"), ensure_ascii=False)
(OUT / "th").mkdir(exist_ok=True); n = 0
import hashlib
for t, w in wiki.items():
    for p in w["pics"][:6]:
        k = hashlib.md5(p["file"].encode()).hexdigest()[:10]; p["k"] = k; f = OUT / "th" / (k + ".jpg")
        if not f.exists() and p["thumb"]:
            b = get(p["thumb"], True, 4)
            if b: f.write_bytes(b); n += 1
            time.sleep(.6)
json.dump(wiki, open(OUT / "wiki.json", "w"), ensure_ascii=False); print(n, "thumbs")
