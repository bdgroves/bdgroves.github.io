"""California by decibel: build per-park data from the NPS geospatial sound model.

Sound: NPS Natural Sounds and Night Skies Division, geospatial sound model (Mennitt), DataStore 2217356:
  existing and natural A-weighted L50, typical summer daytime hour, 270 m CONUS grid.
Boundaries: NPS Land Resources Division. Terrain: USGS 3DEP. Basemaps: USGS The National Map.
Stats use every native 270 m cell whose centre is inside the park boundary. Rise = existing - natural.
"""
import io, json, math, os, sys, time, urllib.parse, urllib.request
import numpy as np, rasterio
from rasterio.windows import Window
from rasterio.warp import transform_geom, transform as warp_xy
from shapely.geometry import shape, mapping, Point
from shapely.ops import unary_union
from shapely import prepared
from PIL import Image

UA = {"User-Agent": "brooksgroves.com california-by-decibel (github actions)"}
FILES = {"exi": (576975, "CONUS_L50dBA_sumDay_exi.tif"), "nat": (519895, "CONUS_sumDay_L50dBA_nat.tif"), "imp": (519898, "CONUS_sumDay_L50dBA_imp.tif")}
PARKS = [  # id, name, unit codes, short blurb
    ("yosemite", "Yosemite", ["YOSE"]),
    ("sequoia-kings", "Sequoia & Kings Canyon", ["SEQU", "KICA"]),
    ("joshua-tree", "Joshua Tree", ["JOTR"]),
    ("death-valley", "Death Valley", ["DEVA"]),
    ("redwood", "Redwood", ["REDW"]),
    ("lassen", "Lassen Volcanic", ["LAVO"]),
    ("pinnacles", "Pinnacles", ["PINN"]),
    ("channel-islands", "Channel Islands", ["CHIS"]),
    ("olympic", "Olympic", ["OLYM"]),
    ("mount-rainier", "Mount Rainier", ["MORA"]),
    ("north-cascades", "North Cascades", ["NOCA"]),
    ("crater-lake", "Crater Lake", ["CRLA"]),
    ("great-basin", "Great Basin", ["GRBA"]),
]
MAXCELLS = 120   # display grid long side
DEM_LONG = 192   # terrain mesh long side
TEX_LONG = 1600  # basemap texture long side
OUT = "out"

def fetch(url, dest=None, tries=5, timeout=600):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                if dest:
                    with open(dest, "wb") as f:
                        while True:
                            b = r.read(1 << 22)
                            if not b: break
                            f.write(b)
                    return dest
                return r.read()
        except Exception as e:
            print("  retry", k + 1, url[:120], e, flush=True); time.sleep(10 * (k + 1))
    raise RuntimeError("failed " + url)

def download():
    os.makedirs("raw", exist_ok=True)
    for k, (fid, name) in FILES.items():
        p = f"raw/{name}"
        if os.path.exists(p) and os.path.getsize(p) > 1e6: continue
        print("download", name, flush=True)
        fetch(f"https://irmaservices.nps.gov/datastore/v7/rest/DownloadFile/{fid}", p, timeout=1800)
        print("  ", os.path.getsize(p) // 1e6, "MB", flush=True)
        with open(p, "rb") as f: head = f.read(4)
        if head[:2] == b"PK":  # zipped
            import zipfile
            with zipfile.ZipFile(p) as z:
                tif = [n for n in z.namelist() if n.lower().endswith(".tif")][0]
                z.extract(tif, "raw"); os.replace(f"raw/{tif}", p + ".x"); os.replace(p + ".x", p)

def boundary(codes):
    base = "https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/NPS_Land_Resources_Division_Boundary_and_Tract_Data_Service/FeatureServer/2/query"
    where = " OR ".join(f"UNIT_CODE='{c}'" for c in codes)
    q = urllib.parse.urlencode({"where": where, "outFields": "UNIT_CODE,UNIT_NAME", "outSR": 4326, "f": "geojson"})
    gj = json.loads(fetch(base + "?" + q))
    feats = gj.get("features", [])
    print("  boundary features", [f["properties"].get("UNIT_CODE") for f in feats], flush=True)
    assert feats, codes
    return unary_union([shape(f["geometry"]) for f in feats])

def wkid_for(crs):
    e = crs.to_epsg()
    if e: return e
    wkt = crs.to_wkt()
    return 102039 if "USGS" in wkt or "Contiguous" in wkt else 5070

def export(service_url, bbox, wkid, size, extra, dest):
    q = {"bbox": ",".join(f"{v:.1f}" for v in bbox), "bboxSR": wkid, "imageSR": wkid, "size": f"{size[0]},{size[1]}", "f": "image"}
    q.update(extra)
    b = fetch(service_url + "?" + urllib.parse.urlencode(q))
    with open(dest, "wb") as f: f.write(b)
    return dest

HYPSO = [(-200, (201, 180, 126)), (0, (214, 194, 138)), (300, (196, 182, 116)), (900, (150, 163, 104)), (1600, (110, 138, 94)),
         (2300, (128, 136, 112)), (2900, (176, 171, 158)), (3500, (226, 222, 213)), (4300, (255, 255, 255))]
OCEAN = (43, 90, 115)
STATE = {"olympic": "WA", "mount-rainier": "WA", "north-cascades": "WA", "crater-lake": "OR", "great-basin": "NV"}  # the rest are CA
COASTAL = {"redwood", "channel-islands", "olympic"}  # only these touch the sea; elsewhere a DEM gap is not water

def s2_imagery(pid, bbox, crs, tw, th):
    """Sentinel-2 cloudless 2016 (EOX, CC BY 4.0), fetched in Web Mercator and warped onto the sound grid."""
    from rasterio.warp import reproject, Resampling, transform_bounds
    from rasterio.transform import from_bounds
    l, b, r, t = transform_bounds(crs, "EPSG:3857", *bbox, densify_pts=41)
    padx, pady = (r - l) * 0.03, (t - b) * 0.03; l -= padx; r += padx; b -= pady; t += pady
    sw = 2048; sh = max(2, round(sw * (t - b) / (r - l)))
    if sh > 2048: sh = 2048; sw = max(2, round(sh * (r - l) / (t - b)))
    q = {"service": "WMS", "request": "GetMap", "version": "1.1.1", "layers": "s2cloudless_3857", "styles": "", "srs": "EPSG:3857",
         "bbox": f"{l:.1f},{b:.1f},{r:.1f},{t:.1f}", "width": sw, "height": sh, "format": "image/jpeg"}
    raw = fetch("https://tiles.maps.eox.at/wms?" + urllib.parse.urlencode(q))
    src = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB")).transpose(2, 0, 1)
    dst = np.zeros((3, th, tw), np.uint8)
    reproject(src, dst, src_transform=from_bounds(l, b, r, t, sw, sh), src_crs="EPSG:3857",
              dst_transform=from_bounds(*bbox, tw, th), dst_crs=crs, resampling=Resampling.bilinear)
    a = dst.astype(np.float32) / 255; m = float(a.mean())  # lift the dark conifer forests of the northwest
    if m < 0.30:
        gam = max(0.62, math.log(0.30) / math.log(max(m, 0.02))); a = np.power(a, gam); print(f"  imagery mean {m:.2f} gamma {gam:.2f}")
    im = Image.fromarray((a * 255).astype(np.uint8).transpose(1, 2, 0))
    path = f"tex/{pid}-imagery.jpg"; im.save(f"{OUT}/{path}", quality=82, optimize=True, progressive=True)
    print("  tex imagery (s2cloudless 2016)", im.size, os.path.getsize(f"{OUT}/{path}") // 1000, "KB", flush=True)
    return path

def tinted_relief(pid, bbox, wkid, tw, th):
    """USGS shaded relief multiplied by an elevation tint in California park colors; sea in blue."""
    export("https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage", bbox, wkid, (tw, th),
           {"format": "tiff", "pixelType": "F32", "interpolation": "RSP_BilinearInterpolation", "noDataInterpretation": "esriNoDataMatchAny"}, "demhi.tif")
    with rasterio.open("demhi.tif") as d:
        z = d.read(1).astype(np.float32)
    nod = ~np.isfinite(z) | (z < -500) | (z > 6000)
    z[nod] = 0
    export("https://basemap.nationalmap.gov/arcgis/rest/services/USGSShadedReliefOnly/MapServer/export", bbox, wkid, (tw, th),
           {"format": "png", "transparent": "false", "dpi": 96}, "hs.png")
    hs = np.asarray(Image.open("hs.png").convert("L").resize((tw, th))).astype(np.float32) / 255
    zs = [p[0] for p in HYPSO]; cols = np.array([p[1] for p in HYPSO], np.float32)
    rgb = np.stack([np.interp(z, zs, cols[:, c]) for c in range(3)], -1)
    shade = np.power(np.clip(hs, 0, 1), 0.85)[..., None]
    out = rgb * (0.35 + 0.65 * shade)
    sea = ((nod | (z <= 0.5)) & (hs > 0.97)) if pid in COASTAL else np.zeros_like(nod)
    out[sea] = OCEAN
    im = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    path = f"tex/{pid}-relief.jpg"; im.save(f"{OUT}/{path}", quality=82, optimize=True, progressive=True)
    print("  tex relief (tinted)", im.size, f"sea {sea.mean():.2f}", os.path.getsize(f"{OUT}/{path}") // 1000, "KB", flush=True)
    return path

def blockpick(rise, exi, nat, inside, k):
    """Per k x k block, the inside cell with the largest rise (like a peak meter)."""
    H, W = rise.shape; h, w = math.ceil(H / k), math.ceil(W / k)
    R = np.full((h, w), np.nan, np.float32); E = R.copy(); N_ = R.copy(); I = np.zeros((h, w), np.float32)
    for j in range(h):
        for i in range(w):
            sl = (slice(j * k, (j + 1) * k), slice(i * k, (i + 1) * k))
            ins = inside[sl] & np.isfinite(rise[sl])
            I[j, i] = inside[sl].mean() if inside[sl].size else 0
            if ins.any():
                r = np.where(ins, rise[sl], -np.inf); a = np.unravel_index(np.argmax(r), r.shape)
                R[j, i] = rise[sl][a]; E[j, i] = exi[sl][a]; N_[j, i] = nat[sl][a]
    return R, E, N_, I

def r1(a):
    return [None if not np.isfinite(v) else round(float(v), 1) for v in a.ravel()]

def main():
    os.makedirs(OUT + "/tex", exist_ok=True)
    download()
    srcs = {k: rasterio.open(f"raw/{n}") for k, (_, n) in FILES.items()}
    exi_ds = srcs["exi"]
    print("raster", exi_ds.crs.to_string()[:80], exi_ds.res, exi_ds.shape, exi_ds.nodata, exi_ds.dtypes, flush=True)
    for k in ("nat", "imp"):
        assert srcs[k].transform == exi_ds.transform and srcs[k].shape == exi_ds.shape, ("grid mismatch", k, srcs[k].transform, exi_ds.transform)
    wkid = wkid_for(exi_ds.crs); print("wkid", wkid)
    summary = []
    for pid, name, codes in PARKS:
        print("==", name, flush=True)
        geom4326 = boundary(codes)
        g = shape(transform_geom("EPSG:4326", exi_ds.crs, mapping(geom4326)))
        frame = g
        if pid == "crater-lake":  # two specks of land ~50 km off would triple the frame; they hold no 270 m cell centres
            frame = max(g.geoms, key=lambda q: q.area)
        minx, miny, maxx, maxy = frame.bounds; pad = 0.06 * max(maxx - minx, maxy - miny)
        win = rasterio.windows.from_bounds(minx - pad, miny - pad, maxx + pad, maxy + pad, exi_ds.transform).round_offsets().round_lengths()
        win = Window(max(0, win.col_off), max(0, win.row_off), win.width, win.height)
        def rd(ds):
            a = ds.read(1, window=win, boundless=True, fill_value=np.nan).astype(np.float32)
            if ds.nodata is not None: a[a == ds.nodata] = np.nan
            a[(a < -50) | (a > 200)] = np.nan
            return a
        exi, nat, imp = rd(srcs["exi"]), rd(srcs["nat"]), rd(srcs["imp"])
        rise = exi - nat
        tr = rasterio.windows.transform(win, exi_ds.transform)
        H, W = exi.shape
        pg = prepared.prep(g)
        xs = tr.c + (np.arange(W) + 0.5) * tr.a; ys = tr.f + (np.arange(H) + 0.5) * tr.e
        inside = np.zeros((H, W), bool)
        for j in range(H):
            for i in range(W):
                inside[j, i] = pg.contains(Point(xs[i], ys[j]))
        valid = inside & np.isfinite(rise)
        rv = rise[valid]
        if rv.size == 0:
            print("  no valid cells, skip"); continue
        frac_left = np.power(10, -np.clip(rv, 0, None) / 10)
        jmax = np.unravel_index(np.nanargmax(np.where(valid, rise, -np.inf)), rise.shape)
        st = {
            "cells": int(rv.size), "area_km2": round(rv.size * abs(tr.a * tr.e) / 1e6),
            "median": round(float(np.median(rv)), 2), "p90": round(float(np.percentile(rv, 90)), 2), "max": round(float(rv.max()), 2),
            "n3": int((rv >= 3).sum()), "n6": int((rv >= 6).sum()), "n10": int((rv >= 10).sum()), "median_raw": float(np.median(rv)),
            "share3": round(float((rv >= 3).mean()), 4), "share6": round(float((rv >= 6).mean()), 4), "share10": round(float((rv >= 10).mean()), 4),
            "exi_median": round(float(np.median(exi[valid])), 1), "nat_median": round(float(np.median(nat[valid])), 1),
            "listening_left_mean": round(float(frac_left.mean()), 4),
            "imp_vs_rise_maxdiff": round(float(np.nanmax(np.abs(imp[valid] - rv))) if np.isfinite(imp[valid]).any() else -1, 2),
            "peak": {"exi": round(float(exi[jmax]), 1), "nat": round(float(nat[jmax]), 1), "rise": round(float(rise[jmax]), 1)},
        }
        # histogram for the share curve: share of cells >= T, T = 0..30 step .5
        st["curve"] = [round(float((rv >= T).mean()), 4) for T in np.arange(0, 30.01, 0.5)]
        k = max(1, math.ceil(max(H, W) / MAXCELLS))
        R, E, Nn, I = blockpick(rise, exi, nat, inside, k)
        h, w = R.shape
        # peak block
        pk = np.unravel_index(np.nanargmax(np.where(np.isfinite(R), R, -np.inf)), R.shape)
        # bbox of the display grid (k-aligned)
        bx0, by1 = tr.c, tr.f; bx1, by0 = tr.c + w * k * tr.a, tr.f + h * k * tr.e
        bbox = (bx0, by0, bx1, by1)
        # DEM
        aspect = (bx1 - bx0) / (by1 - by0)
        dw, dh = (DEM_LONG, max(2, round(DEM_LONG / aspect))) if aspect >= 1 else (max(2, round(DEM_LONG * aspect)), DEM_LONG)
        export("https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage", bbox, wkid, (dw, dh),
               {"format": "tiff", "pixelType": "F32", "interpolation": "RSP_BilinearInterpolation", "noDataInterpretation": "esriNoDataMatchAny"}, "dem.tif")
        with rasterio.open("dem.tif") as d:
            dem = d.read(1).astype(np.float32)
        dem[~np.isfinite(dem) | (dem < -500) | (dem > 6000)] = 0
        print("  dem", dem.shape, float(dem.min()), float(dem.max()), flush=True)
        zz = dem[np.clip(((np.arange(H) + .5) / (h * k) * dem.shape[0]).astype(int), 0, dem.shape[0] - 1)][:, np.clip(((np.arange(W) + .5) / (w * k) * dem.shape[1]).astype(int), 0, dem.shape[1] - 1)]
        hot = valid & (rise >= 6)
        if hot.any():
            print("  elev park median", round(float(np.median(zz[valid]))), "| >=6 dB cells median", round(float(np.median(zz[hot]))), "| share of >=6 cells above 1800 m", round(float((zz[hot] > 1800).mean()), 3), "| above 2500 m", round(float((zz[hot] > 2500).mean()), 3), flush=True)
        # textures
        tw, th = (TEX_LONG, round(TEX_LONG / aspect)) if aspect >= 1 else (round(TEX_LONG * aspect), TEX_LONG)
        texs = {}
        try:
            texs["imagery"] = s2_imagery(pid, bbox, exi_ds.crs, tw, th)
        except Exception as e:
            print("  s2 fail", e)
        try:
            texs["relief"] = tinted_relief(pid, bbox, wkid, tw, th)
        except Exception as e:
            print("  relief fail", e)
        for key, svc in (("topo", "USGSTopo"),):
            try:
                export(f"https://basemap.nationalmap.gov/arcgis/rest/services/{svc}/MapServer/export", bbox, wkid, (tw, th),
                       {"format": "jpg", "transparent": "false", "dpi": 96}, "t.jpg")
                im = Image.open("t.jpg").convert("RGB")
                im.save(f"{OUT}/tex/{pid}-{key}.jpg", quality=80, optimize=True, progressive=True)
                texs[key] = f"tex/{pid}-{key}.jpg"; print("  tex", key, im.size, os.path.getsize(f"{OUT}/tex/{pid}-{key}.jpg") // 1000, "KB", flush=True)
            except Exception as e:
                print("  tex fail", key, e)
        # boundary in display-grid coordinates (cols, rows of the k-block grid)
        gs = frame.simplify(abs(tr.a) * k * 0.4)
        polys = [gs] if gs.geom_type == "Polygon" else list(gs.geoms)
        rings = []
        for p in polys:
            for ring in [p.exterior] + list(p.interiors):
                cs = [((x - bx0) / (tr.a * k), (y - by1) / (tr.e * k)) for x, y in ring.coords]
                if len(cs) > 3: rings.append([[round(a, 2), round(b, 2)] for a, b in cs])
        c = geom4326.representative_point() if not geom4326.centroid.within(geom4326) else geom4326.centroid
        cx, cy = geom4326.centroid.x, geom4326.centroid.y
        pkx = bx0 + (pk[1] + 0.5) * k * tr.a; pky = by1 + (pk[0] + 0.5) * k * tr.e
        plon, plat = warp_xy(exi_ds.crs, "EPSG:4326", [pkx], [pky]); st["peak"]["lat"] = round(plat[0], 4); st["peak"]["lon"] = round(plon[0], 4)
        data = {"id": pid, "name": name, "bbox": [round(v, 1) for v in bbox], "crs": "ESRI:102039", "units": codes, "w": w, "h": h, "k": k, "cellM": round(abs(tr.a)), "blockM": round(abs(tr.a) * k),
                "center": {"lat": round(cy, 4), "lon": round(cx, 4)}, "kmW": round((bx1 - bx0) / 1000, 1), "kmH": round((by1 - by0) / 1000, 1),
                "rise": r1(R), "existing": r1(E), "natural": r1(Nn), "inside": [round(float(v), 2) for v in I.ravel()],
                "peakBlock": int(pk[0] * w + pk[1]), "dem": {"w": dem.shape[1], "h": dem.shape[0], "min": round(float(dem.min())), "max": round(float(dem.max())),
                "v": [int(round(v)) for v in dem.ravel()]}, "boundary": rings, "tex": texs, "stats": st}
        with open(f"{OUT}/{pid}.json", "w") as f: json.dump(data, f, separators=(",", ":"))
        print("  ", name, "cells", st["cells"], "k", k, "grid", w, h, "median", st["median"], "share6", st["share6"], "max", st["max"], "imp diff", st["imp_vs_rise_maxdiff"], flush=True)
        summary.append({"id": pid, "name": name, "state": STATE.get(pid, "CA"), "peak": st["peak"], "center": data["center"], **{x: st[x] for x in ("cells", "area_km2", "n3", "n6", "n10", "median_raw", "median", "p90", "max", "share3", "share6", "share10", "exi_median", "nat_median", "listening_left_mean")}})
    with open(f"{OUT}/summary.json", "w") as f: json.dump(summary, f, indent=1)
    print(json.dumps(summary, indent=1))

if __name__ == "__main__":
    main()
