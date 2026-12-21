"""Model vs microphones: sample the native 270 m model at NPS acoustic monitoring sites, and pull the
matching passages out of the two reports so the numbers can be checked against the source text."""
import csv, os, re, subprocess
import rasterio
from rasterio.warp import transform
from build import fetch, download, FILES
SITES = [  # id, name, lat, lon  (coordinates as printed in the reports)
    ("GRBA010", "Visitor Center", 39.00513, -114.2178), ("GRBA011", "Shingle Creek", 39.00370, -114.3463), ("GRBA012", "Decathon", 38.82026, -114.2812),
    ("MORA001", "Trail of Shadows", 46.752277, -121.814901), ("MORA002", "Green Lake", 46.97857, -121.85757), ("MORA003", "Crystal Mountain", 46.93457, -121.50273),
    ("MORA004", "Shriner's Trail", 46.80028, -121.55295), ("MORA005", "Lakes Trail", 46.77542, -121.71903), ("MORA006", "Sunrise Ridge", 46.92060, -121.58393),
    ("MORA008", "Summerland", 46.863193, -121.658732), ("MORA009", "Van Trump", 46.804500, -121.768369)]
download()
ds = {k: rasterio.open(f"raw/{n}") for k, (_, n) in FILES.items()}
xs, ys = transform("EPSG:4326", ds["exi"].crs, [s[3] for s in SITES], [s[2] for s in SITES])
os.makedirs("out", exist_ok=True)
with open("out/mics.csv", "w", newline="") as f:
    w = csv.writer(f); w.writerow("id name lat lon model_existing model_natural model_added max_added_3x3".split())
    for s, x, y in zip(SITES, xs, ys):
        e, n = (float(next(ds[k].sample([(x, y)]))[0]) for k in ("exi", "nat"))
        nb = [float(next(ds["exi"].sample([(x + i * 270, y + j * 270)]))[0]) - float(next(ds["nat"].sample([(x + i * 270, y + j * 270)]))[0]) for i in (-1, 0, 1) for j in (-1, 0, 1)]
        row = [*s, round(e, 2), round(n, 2), round(e - n, 2), round(max(nb), 2)]; w.writerow(row); print("MIC", row, flush=True)
for name, url in (("mora", "https://www.nps.gov/mora/learn/nature/upload/Accoustical-Monitoring-Report_2011.pdf"), ("grba", "https://www.npshistory.com/publications/grba/sr-2026-438.html")):
    try:
        b = fetch(url)
        if url.endswith("pdf"):
            open("r.pdf", "wb").write(b); subprocess.run(["pdftotext", "-layout", "r.pdf", f"out/{name}.txt"], check=True)
        else:
            t = b.decode("utf-8", "replace"); t = re.sub(r"(?is)<(script|style).*?</\1>", " ", t); t = re.sub(r"</(p|tr|h\d|li|div)>", "\n", t); t = re.sub(r"</t[dh]>", " | ", t); t = re.sub(r"<[^>]+>", " ", t)
            open(f"out/{name}.txt", "w").write(re.sub(r"[ \t]+", " ", t))
    except Exception as e:
        print("REPORT FAIL", name, e)
