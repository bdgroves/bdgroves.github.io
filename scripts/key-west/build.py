"""Builds the Key West card's data and pictures: data/key-west.json and images/key-west/*.webp.

  python3 scripts/key-west/build.py SOURCE

SOURCE is a folder with out/ (route-scenic.json, wiki*.json, credits.json, full/*.img: what the
side branch keywest-data gathered from OSRM, Wikipedia and Wikimedia Commons) and map/map.json
(from map.js). To change only the words, edit stops.py and run it again with the same SOURCE.
"""
import html, io, json, math, pathlib, re, sys
from PIL import Image, ImageOps
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from stops import S
ROOT = pathlib.Path(__file__).resolve().parents[2]; SRC = pathlib.Path(sys.argv[1]); OUT = SRC / "out"
W = {**json.load(open(OUT / "wiki2.json")), **json.load(open(OUT / "wiki.json"))}
CRED = json.load(open(OUT / "credits.json")); M = json.load(open(SRC / "map/map.json")); R = json.load(open(OUT / "route-scenic.json"))
IMG = ROOT / "images/key-west"; IMG.mkdir(exist_ok=True)
NAMES = {"c0de73980b": "Americasroof", "a362f72f9e": "Justinleif", "ab229206c2": "US National Archives", "1a5e995eb3": "Richard, Kansas City",
         "fec4a62cf7": "Gary Todd", "8a6bd831e9": "NASA/Jim Ross", "8bc870ddb3": "George Gentry, US Fish & Wildlife Service", "aac66ef465": "Tony Webster",
         "fdfedf18f3": "Matt Kieffer", "b163a89a05": "Mark Wagner", "76480a1f09": "Jerrye & Roy Klotz MD", "c12e8026b1": "US Department of Transportation",
         "43a4b6919f": "Infrogmation", "94be8bfda3": "Judson McCranie"}
FOCUS = {"d8d03d7dde": (.5, .45), "1c4940db74": (.5, .3), "0d2236b452": (.5, .35), "c39047396b": (.5, .5), "5d9be0c3cc": (.5, .4), "a8c4cdf073": (.5, .55),
         "8a6bd831e9": (.5, .5), "84601fe360": (.5, .5)}
# What to call a stop in the middle of a sentence, where its title would read oddly.
SAY = {"The bottom of a lake": "Missoula", "Where the Missouri begins": "the start of the Missouri", "Devils Tower, or Bear Lodge": "Devils Tower", "The Missouri again": "Chamberlain",
       "The falls of Sioux Falls": "Sioux Falls", "Sergeant Floyd Monument": "the Sergeant Floyd Monument", "Negro Leagues Baseball Museum": "the Negro Leagues Baseball Museum",
       "The General": "Kennesaw", "The Beltline": "Atlanta", "The Parthenon": "Nashville", "Cache River wetlands": "the Cache River", "Jupiter Inlet Light": "the Jupiter lighthouse",
       "Key deer country": "Big Pine Key", "John Pennekamp Coral Reef": "Key Largo", "Museum of the Rockies": "the Museum of the Rockies", "Ginkgo Petrified Forest": "the Ginkgo Petrified Forest",
       "Little Bighorn Battlefield": "the Little Bighorn", "Seven Mile Bridge": "the Seven Mile Bridge", "Badlands National Park": "the Badlands", "Kennedy Space Center": "the Kennedy Space Center"}
strip = lambda s: html.unescape(re.sub(r"\s+", " ", re.sub("<[^>]+>", "", s))).strip()

def hav(a, b):
    p1, p2 = math.radians(a[1]), math.radians(b[1])
    d = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[0] - a[0]) / 2) ** 2
    return 2 * 3958.8 * math.asin(math.sqrt(d))
L = R["line"]; c = [0]
for a, b in zip(L, L[1:]): c.append(c[-1] + hav(a, b))
k = R["miles"] / c[-1]

def at(mile):  # the point on the drawn route
    r = M["route"]
    for (x1, y1, m1), (x2, y2, m2) in zip(r, r[1:]):
        if m1 <= mile <= m2: t = (mile - m1) / ((m2 - m1) or 1); return round(x1 + t * (x2 - x1), 1), round(y1 + t * (y2 - y1), 1)
    return r[-1][:2]

stops, seen = [], set()
for s in S:
    wiki, lon, lat, name, place, text, pic = s[:7]
    q = (lon, lat) if lon else W[wiki]["coord"]; cs = math.cos(math.radians(q[1])) ** 2
    i = min(range(len(L)), key=lambda i: (L[i][0] - q[0]) ** 2 * cs + (L[i][1] - q[1]) ** 2); mi = round(c[i] * k)
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower().replace("’", "")).strip("-"); assert slug not in seen; seen.add(slug)
    im = ImageOps.exif_transpose(Image.open(io.BytesIO((OUT / "full" / (pic + ".img")).read_bytes()))).convert("RGB")
    ImageOps.fit(im, (960, 600), Image.LANCZOS, centering=FOCUS.get(pic, (.5, .5))).save(IMG / (slug + ".webp"), quality=74, method=6)
    cr = CRED[pic]; who = NAMES.get(pic) or strip(cr["Artist"]); x, y = at(mi)
    d = {"m": mi, "x": x, "y": y, "n": name, "p": place, "t": text, "w": W[wiki]["url"], "i": slug, "c": who, "l": cr["LicenseShortName"], "g": cr["page"]}
    if cr["LicenseUrl"]: d["u"] = cr["LicenseUrl"].replace("http://", "https://")
    say = SAY.get(name) or re.sub("^The ", "the ", name)
    if say != name: d["a"] = say
    if len(s) > 7: d["s"] = 1
    stops.append(d)
assert all(a["m"] <= b["m"] for a, b in zip(stops, stops[1:])); assert stops[-1]["m"] == round(R["miles"])
json.dump({"miles": round(R["miles"]), "quickest": round(json.load(open(OUT / "route-direct.json"))["miles"]), "w": M["w"], "h": M["h"], "land": M["land"], "inner": M["inner"], "route": M["route"], "stops": stops},
          open(ROOT / "data/key-west.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(stops), "stops,", round(R["miles"]), "miles,", sum(f.stat().st_size for f in IMG.iterdir()) // 1024, "KB of pictures")
