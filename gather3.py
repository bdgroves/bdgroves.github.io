import json, time, urllib.parse, pathlib, re, hashlib
from gather_get import get
OUT = pathlib.Path("out"); COM = "https://commons.wikimedia.org/w/api.php?format=json&formatversion=2&"
CATS = ["Sergeant Floyd Monument","Negro Leagues Baseball Museum","18th and Vine-Downtown East","Atlanta BeltLine","Eastside Trail","Katy Trail State Park","Katy Trail (Missouri)","Rocheport, Missouri","Old Stone Fort State Archaeological Park","Paynes Prairie Preserve State Park","Paynes Prairie","Rock City Gardens","Rock City (attraction)","Florida Keys Memorial","Occidental Hotel (Buffalo, Wyoming)","Lake De Smet","Cordele, Georgia","Titan I missile (Cordele, Georgia)","Ocmulgee National Monument","Loess Bluffs National Wildlife Refuge","Squaw Creek National Wildlife Refuge","Gateway Arch","Seven Mile Bridge","Máximo Gómez Park","Domino Park","Suwannee River","Old Seven Mile Bridge","Pigeon Key","Snow on Snoqualmie Pass","Missoula, Montana","Chamberlain, South Dakota","Museum of the Rockies","Mount Sentinel"]
R = {}
for c in CATS:
    d = get(COM + urllib.parse.urlencode({"action":"query","generator":"categorymembers","gcmtitle":"Category:"+c,"gcmtype":"file","gcmlimit":40,"prop":"imageinfo","iiprop":"url|size|extmetadata","iiurlwidth":500}))
    L = []
    for p in (d or {}).get("query",{}).get("pages",[]):
        x = p["imageinfo"][0]; m = x["extmetadata"]; g = lambda k: re.sub("<[^>]+>","",m.get(k,{}).get("value","")).strip()
        lic = g("LicenseShortName")
        if x["width"] <= x["height"]*1.1 or x["width"] < 1000 or not re.search(r"\.(jpe?g|png)$", p["title"], re.I) or not re.search(r"public domain|^cc|no restrictions|^pd", lic, re.I) or re.search(r"nc|nd", lic.lower()): continue
        k = hashlib.md5(p["title"].encode()).hexdigest()[:10]
        L.append({"file":p["title"],"k":k,"thumb":x["thumburl"],"url":x["url"],"page":x["descriptionurl"],"w":x["width"],"h":x["height"],"license":lic,"lic_url":g("LicenseUrl"),"artist":g("Artist")[:160],"desc":g("ImageDescription")[:300],"date":g("DateTimeOriginal")[:40]})
    R[c] = L[:12]; print(c, len(L), flush=True); time.sleep(1.5)
    for p in R[c]:
        f = OUT/"th"/(p["k"]+".jpg")
        if not f.exists():
            b = get(p["thumb"], True, 4)
            if b: f.write_bytes(b)
            time.sleep(.5)
json.dump(R, open(OUT/"cats.json","w"), ensure_ascii=False)
