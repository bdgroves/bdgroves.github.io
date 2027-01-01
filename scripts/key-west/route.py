import json, pathlib, time
from gather_get import get
OUT = pathlib.Path("out"); OUT.mkdir(exist_ok=True)
V = {"direct": [(-122.3331,47.6089),(-81.8003,24.5551)],
 "scenic": [(-122.3331,47.6089),(-117.4235,47.6588),(-112.5348,46.0038),(-107.4275,45.5702),(-104.7060,44.5860),(-103.2310,44.0805),(-102.2410,43.9930),(-98.0269,43.7145),(-96.7220,43.5570),(-95.9250,41.2590),(-94.5850,39.0800),(-90.1910,38.6250),(-88.7320,37.1510),(-86.8133,36.1497),(-85.3070,35.0560),(-84.3880,33.7490),(-83.6080,32.8380),(-82.3000,29.6000),(-80.6820,28.5240),(-80.1937,25.7743),(-81.8003,24.5551)]}
for n, pts in V.items():
    for host in ("https://router.project-osrm.org/route/v1/driving/", "https://routing.openstreetmap.de/routed-car/route/v1/driving/"):
        d = get(host + ";".join(f"{x:.5f},{y:.5f}" for x, y in pts) + "?overview=full&geometries=geojson&steps=false", tries=3)
        if d and d.get("code") == "Ok":
            r = d["routes"][0]; json.dump({"miles": r["distance"] / 1609.344, "legs": [l["distance"] / 1609.344 for l in r["legs"]], "host": host, "line": r["geometry"]["coordinates"]}, open(OUT / f"route-{n}.json", "w")); print(n, host, round(r["distance"] / 1609.344, 1), [round(l["distance"] / 1609.344) for l in r["legs"]]); break
    time.sleep(2)
