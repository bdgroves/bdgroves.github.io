import json, time, urllib.parse, pathlib, re
from gather_get import get
OUT = pathlib.Path("out"); (OUT/"full").mkdir(exist_ok=True)
COM = "https://commons.wikimedia.org/w/api.php?format=json&formatversion=2&"
P = {}
for f in ("wiki.json","wiki2.json"):
    for w in json.load(open(OUT/f)).values():
        for p in w["pics"]:
            if "k" in p: P[p["k"]] = p
for v in json.load(open(OUT/"cats.json")).values():
    for p in v: P[p["k"]] = p
R = {}
for k in json.load(open("keys.json")):
    p = P[k]
    d = get(COM + urllib.parse.urlencode({"action":"query","titles":p["file"],"prop":"imageinfo|categories","cllimit":30,"iiprop":"url|size|extmetadata|user","iiurlwidth":1280}))
    x = d["query"]["pages"][0]["imageinfo"][0]; m = x["extmetadata"]
    R[k] = {"file":p["file"],"page":x["descriptionurl"],"user":x.get("user"),"w":x["width"],"h":x["height"], "cats":[c["title"] for c in d["query"]["pages"][0].get("categories",[])], **{n: m.get(n,{}).get("value","") for n in ("Artist","Credit","LicenseShortName","LicenseUrl","ImageDescription","Attribution","AttributionRequired","Restrictions","DateTimeOriginal")}}
    b = get(x["thumburl"] if x["width"] > 1280 else x["url"], True, 6)
    if b: (OUT/"full"/(k+".img")).write_bytes(b); print(k, len(b), flush=True)
    time.sleep(1.2)
json.dump(R, open(OUT/"credits.json","w"), ensure_ascii=False, indent=1)
