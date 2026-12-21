"""How much of the added sound sits near a road? Distance from every native 270 m park cell to the
nearest road in the Census TIGER/Line county road files (S1100/S1200/S1400: highways and ordinary roads)."""
import json, zipfile
import numpy as np, rasterio, shapefile
from rasterio.warp import transform_geom, transform
from shapely.geometry import shape, mapping, LineString, box
from shapely.strtree import STRtree
import shapely
from build import fetch, download, FILES, PARKS, boundary
CO = {"yosemite": "06043 06109 06039 06051", "sequoia-kings": "06107 06019 06027", "joshua-tree": "06065 06071", "death-valley": "06027 06071 32023 32009",
      "redwood": "06023 06015", "lassen": "06089 06035 06063 06103", "pinnacles": "06069 06053", "channel-islands": "06111 06083",
      "olympic": "53009 53031 53027 53045", "mount-rainier": "53053 53041 53077", "north-cascades": "53073 53057 53007 53047", "crater-lake": "41035 41029 41019", "great-basin": "32033"}
CLASSES = {"S1100", "S1200", "S1400"}
download()
E_, N_ = (rasterio.open(f"raw/{FILES[k][1]}") for k in ("exi", "nat")); crs = E_.crs
cache = {}
def roads(fips):
    if fips not in cache:
        fetch(f"https://www2.census.gov/geo/tiger/TIGER2024/ROADS/tl_2024_{fips}_roads.zip", f"{fips}.zip")
        zipfile.ZipFile(f"{fips}.zip").extractall(fips)
        r = shapefile.Reader(f"{fips}/tl_2024_{fips}_roads"); out = []
        keep = [(sr.shape.points, sr.record["FULLNAME"] or "", sr.record["MTFCC"]) for sr in r.iterShapeRecords() if sr.record["MTFCC"] in CLASSES and len(sr.shape.points) > 1]
        P = np.concatenate([np.asarray(k[0]) for k in keep]); xs, ys = transform("EPSG:4269", crs, P[:, 0].tolist(), P[:, 1].tolist())  # one batch per county
        Q = np.column_stack([xs, ys]); o = 0
        for pts, nm, m in keep: out.append((LineString(Q[o:o + len(pts)]), nm, m)); o += len(pts)
        print("roads", fips, len(out), flush=True)
        cache[fips] = out
    return cache[fips]
BANDS = [(0, 500), (500, 1000), (1000, 2000), (2000, 5000), (5000, 1e9)]
allr, alld, allp = [], [], []
for pid, name, codes in PARKS:
    g = shape(transform_geom("EPSG:4326", crs, mapping(boundary(codes))))
    a, b, c, d = g.bounds; win = rasterio.windows.from_bounds(a - 300, b - 300, c + 300, d + 300, E_.transform).round_offsets().round_lengths()
    e, n = (q.read(1, window=win).astype(float) for q in (E_, N_)); t = rasterio.windows.transform(win, E_.transform)
    X, Y = np.meshgrid(t.c + (np.arange(e.shape[1]) + .5) * t.a, t.f + (np.arange(e.shape[0]) + .5) * t.e)
    shapely.prepare(g); ok = shapely.contains_xy(g, X, Y) & (e > -50) & (n > -50); r = (e - n)[ok]; pts = shapely.points(X[ok], Y[ok])
    near = box(a, b, c, d).buffer(15000); rd = [x for f in CO[pid].split() for x in roads(f) if x[0].intersects(near)]
    tree = STRtree([x[0] for x in rd]); idx, dist = tree.query_nearest(pts, return_distance=True, all_matches=False); D = np.full(len(pts), 1e9); D[idx[0]] = dist
    hot = r >= 6
    row = {"park": name, "cells": len(r), "within1km_all": round(float((D < 1000).mean()), 3), "hot": int(hot.sum()), "within1km_hot": round(float((D[hot] < 1000).mean()), 3) if hot.any() else None,
           "median_by_band": [round(float(np.median(r[(D >= lo) & (D < hi)])), 2) if ((D >= lo) & (D < hi)).any() else None for lo, hi in BANDS], "n_by_band": [int(((D >= lo) & (D < hi)).sum()) for lo, hi in BANDS],
           "share6_by_band": [round(float((r[(D >= lo) & (D < hi)] >= 6).mean()), 4) if ((D >= lo) & (D < hi)).any() else None for lo, hi in BANDS]}
    print("ROADS", json.dumps(row), flush=True); allr.append(r); alld.append(D); allp.append(np.full(len(r), pid))
    if pid == "great-basin":
        print("GRBA names", sorted({(x[1], x[2]) for x in rd if x[0].distance(g) < 500}))
        for key in ("Wheeler", "488", "Baker", "Lehman"):
            L = [x[0] for x in rd if key in x[1]]
            if not L: continue
            dd = np.min([shapely.distance(pts, l) for l in L], axis=0)
            for lim in (200, 500):
                s = dd < lim
                if s.any(): print("GRBA", key, "<", lim, "n", int(s.sum()), "median", round(float(np.median(r[s])), 2), "max", round(float(r[s].max()), 2), "exi", round(float(np.median(e[ok][s])), 1), "nat", round(float(np.median(n[ok][s])), 1))
        print("GRBA park median", round(float(np.median(r)), 2), "far >2km", round(float(np.median(r[D > 2000])), 2))
r, D, P = map(np.concatenate, (allr, alld, allp))
for lab, m in (("ALL", np.ones(len(r), bool)), ("ALL but Rainier", P != "mount-rainier")):
    h = m & (r >= 6)
    print("TOTAL", lab, "cells", int(m.sum()), "within1km", round(float((D[m] < 1000).mean()), 3), "| hot", int(h.sum()), "within1km", round(float((D[h] < 1000).mean()), 3), "| median by band", [round(float(np.median(r[m & (D >= lo) & (D < hi)])), 2) for lo, hi in BANDS], "share6", [round(float((r[m & (D >= lo) & (D < hi)] >= 6).mean()), 4) for lo, hi in BANDS])
