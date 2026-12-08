"""Step 1: download the data for the Florida Straits film into data/.

  etopo_raw.tif   NOAA ETOPO 2022 (15 arc-seconds), land and sea floor in one surface. Out in the
                  straits the depths come from ship soundings filled in with depths worked out from
                  satellite altimetry (sea-surface height follows the pull of the sea floor).
  sst.npz         NASA JPL MUR sea-surface temperature, the mean of the last seven days: the warm
                  ribbon of the Gulf Stream (the Florida Current) running through the straits.
  base.png        Sentinel-2 true colour at 100 m over the whole map: a median of the clearest dry-
                  season passes for each Sentinel-2 tile (open sea far from land isn't imaged).
  detail_*.png    Sentinel-2 at 10 m for Key West, Havana and the Marquesas.

All public, no account needed. Files that exist are skipped.

    python fetch_data.py
"""
from __future__ import annotations

import io
import json
import sys
import time
import urllib.request
import warnings
from collections import defaultdict

import numpy as np
import rasterio
from PIL import Image
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject, transform_geom
from scipy import ndimage
from shapely.geometry import box, shape

import config

ETOPO = [
    "https://www.ngdc.noaa.gov/thredds/fileServer/global/ETOPO2022/15s/15s_surface_elev_gtif/ETOPO_2022_v1_15s_N30W090_surface.tif",
    "https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/15s/15s_surface_elev_gtif/ETOPO_2022_v1_15s_N30W090_surface.tif",
]
ERDDAP = ["https://coastwatch.pfeg.noaa.gov/erddap/griddap/jplMURSST41.nc",
          "https://upwell.pfeg.noaa.gov/erddap/griddap/jplMURSST41.nc"]
STAC = "https://earth-search.aws.element84.com/v1/search"
GOOD_SCL = {4, 5, 6, 7}
GDAL_ENV = dict(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",
                GDAL_HTTP_MULTIRANGE="YES", GDAL_HTTP_MERGE_CONSECUTIVE_RANGES="YES", VSI_CACHE="TRUE",
                GDAL_HTTP_MAX_RETRY="4", GDAL_HTTP_RETRY_DELAY="3")


def get(url, timeout=600):
    req = urllib.request.Request(url, headers={"User-Agent": "brooksgroves-straits/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def build_dem() -> None:
    if config.DEM_RAW.exists():
        print(f"Terrain already present: {config.DEM_RAW.name}")
        return
    left, top, w, h = config.grid()
    tf = from_origin(left, top, config.DEM_RES, config.DEM_RES)
    dem = np.full((h, w), np.nan, dtype=np.float32)
    for url in ETOPO:
        try:
            print(f"ETOPO 2022: {url}")
            raw = get(url, timeout=1200)
            with rasterio.MemoryFile(raw) as mf, mf.open() as src:
                reproject(rasterio.band(src, 1), dem, dst_transform=tf, dst_crs=config.CRS,
                          src_nodata=src.nodata, dst_nodata=np.nan, resampling=Resampling.cubic)
            break
        except Exception as e:                                 # noqa: BLE001
            print(f"  failed: {e}")
    if not np.isfinite(dem).any():
        raise RuntimeError("no ETOPO tile")
    dem[np.isnan(dem)] = 0.0
    prof = {"driver": "GTiff", "width": w, "height": h, "count": 1, "dtype": "float32", "crs": config.CRS,
            "transform": tf, "nodata": None, "compress": "deflate"}
    config.DATA.mkdir(parents=True, exist_ok=True)
    with rasterio.open(config.DEM_RAW, "w", **prof) as dst:
        dst.write(dem, 1)
    print(f"Saved {config.DEM_RAW.name}: {w} x {h}, {dem.min():,.0f} to {dem.max():,.0f} m; "
          f"land {np.mean(dem > 0):.0%} of the map")


def build_sst() -> None:
    if config.SST.exists():
        print("SST already present")
        return
    q = (f"?analysed_sst[last-6:1:last][({config.SOUTH - 0.05}):1:({config.NORTH + 0.05})]"
         f"[({config.WEST - 0.05}):1:({config.EAST + 0.05})]")
    from scipy.io import netcdf_file
    for base in ERDDAP:
        try:
            print(f"MUR SST: {base}{q}")
            raw = get(base + q.replace("[", "%5B").replace("]", "%5D").replace(":", "%3A"), timeout=600)
            with netcdf_file(io.BytesIO(raw), mmap=False) as nc:
                sst = nc.variables["analysed_sst"][:].astype(np.float32)
                fill = getattr(nc.variables["analysed_sst"], "_FillValue", None)
                lat = nc.variables["latitude"][:].astype(np.float64)
                lon = nc.variables["longitude"][:].astype(np.float64)
                times = nc.variables["time"][:]
            if fill is not None:
                sst[sst == fill] = np.nan
            sst[(sst < -2) | (sst > 400)] = np.nan             # packed fill values (land, ice)
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                mean = np.nanmean(sst, axis=0)
            if np.nanmean(mean) > 200:
                mean -= 273.15
            days = [time.strftime("%Y-%m-%d", time.gmtime(float(t))) for t in times]
            np.savez_compressed(config.SST, sst=mean, lat=lat, lon=lon, days=np.array(days))
            print(f"Saved sst.npz: {days[0]} to {days[-1]}, {np.nanmin(mean):.1f} to {np.nanmax(mean):.1f} C")
            return
        except Exception as e:                                 # noqa: BLE001
            print(f"  failed: {e}")
    print("No SST (the film will go without the Gulf Stream tint)")


def stac_search(dates) -> list[dict]:
    feats, token = [], None
    for _ in range(40):
        body = {"collections": ["sentinel-2-l2a"], "bbox": [config.WEST, config.SOUTH, config.EAST, config.NORTH],
                "datetime": f"{dates[0]}T00:00:00Z/{dates[1]}T23:59:59Z", "limit": 100,
                "query": {"eo:cloud_cover": {"lt": config.MAX_CLOUD}}}
        if token:
            body["next"] = token
        req = urllib.request.Request(STAC, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
        for k in range(4):
            try:
                with urllib.request.urlopen(req, timeout=120) as r:
                    page = json.load(r)
                break
            except Exception as e:                             # noqa: BLE001
                print(f"  search attempt {k + 1}: {e}")
                time.sleep(10 * (k + 1))
        else:
            raise RuntimeError("Sentinel-2 search failed")
        feats += page["features"]
        nxt = [l for l in page.get("links", []) if l.get("rel") == "next"]
        token = nxt[0].get("body", {}).get("next") if nxt else None
        if not token:
            break
    return feats


def scenes() -> dict[str, list[dict]]:
    by_tile, seen = defaultdict(list), set()
    for win in config.IMAGE_WINDOWS:
        for f in stac_search(win):
            p = f["properties"]
            if f["id"] in seen or "visual" not in f["assets"] or "scl" not in f["assets"]:
                continue
            seen.add(f["id"])
            tile = p.get("grid:code") or p.get("s2:mgrs_tile") or f["id"].split("_")[1]
            by_tile[tile].append(f)
    for t in by_tile:
        by_tile[t].sort(key=lambda f: f["properties"].get("eo:cloud_cover", 100))
    return by_tile


def look(f, tf, h, w):
    """One pass on the given grid: (rgb uint8 (3,h,w), clear mask) or None."""
    scl = np.zeros((h, w), dtype=np.uint8)
    with rasterio.open("/vsicurl/" + f["assets"]["scl"]["href"]) as src:
        reproject(rasterio.band(src, 1), scl, dst_transform=tf, dst_crs=config.CRS,
                  src_nodata=0, dst_nodata=0, resampling=Resampling.nearest)
    good = ndimage.binary_erosion(np.isin(scl, list(GOOD_SCL)), iterations=2)
    if good.mean() < 0.002:
        return None
    part = np.zeros((3, h, w), dtype=np.uint8)
    with rasterio.open("/vsicurl/" + f["assets"]["visual"]["href"]) as src:
        for b in range(3):
            reproject(rasterio.band(src, b + 1), part[b], dst_transform=tf, dst_crs=config.CRS,
                      src_nodata=0, dst_nodata=0, resampling=Resampling.average)
    good &= part.max(axis=0) > 0
    return part, good


def median(stack, masks):
    S, M = np.stack(stack), np.stack(masks)
    h = S.shape[2]
    out = np.full((3, h, S.shape[3]), np.nan, dtype=np.float32)
    for r0 in range(0, h, 128):
        blk = S[:, :, r0:r0 + 128].astype(np.float32)
        blk[np.broadcast_to(~M[:, None, r0:r0 + 128], blk.shape)] = np.nan
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            out[:, r0:r0 + 128] = np.nanmedian(blk, axis=0)
    return out


def composite(path, left, top, right, bottom, res, by_tile, per_tile) -> None:
    """Median of the clearest passes, tile by tile; pixels with no clear look stay transparent."""
    if path.exists():
        print(f"Imagery already present: {path.name}")
        return
    w, h = round((right - left) / res), round((top - bottom) / res)
    tf = from_origin(left, top, res, res)
    area = box(left, bottom, right, top)
    rgb = np.full((3, h, w), np.nan, dtype=np.float32)
    print(f"{path.name}: {w} x {h} px at {res:g} m")
    with rasterio.Env(**GDAL_ENV):
        for tile, items in sorted(by_tile.items()):
            stack, masks = [], []
            for f in items:
                if len(stack) >= per_tile:
                    break
                foot = shape(transform_geom("EPSG:4326", config.CRS, f["geometry"]))
                if not foot.intersects(area):
                    continue
                try:
                    got = look(f, tf, h, w)
                except Exception as e:                         # noqa: BLE001
                    print(f"  skip {f['id'][:28]}: {e.__class__.__name__}")
                    continue
                if got is None:
                    continue
                stack.append(got[0])
                masks.append(got[1])
            if not stack:
                continue
            med = median(stack, masks)
            fill = np.isnan(rgb[0]) & np.isfinite(med[0])
            rgb[:, fill] = med[:, fill]
            print(f"  tile {tile}: {len(stack)} passes; map covered {np.isfinite(rgb[0]).mean():.1%}", flush=True)
    have = np.isfinite(rgb[0])
    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[..., :3] = np.moveaxis(np.nan_to_num(np.clip(rgb, 0, 255)), 0, -1).astype(np.uint8)
    out[..., 3] = have * 255
    Image.fromarray(out, "RGBA").save(path)
    print(f"Saved {path.name}: imagery on {have.mean():.1%} of it")


def main() -> int:
    config.DATA.mkdir(parents=True, exist_ok=True)
    build_dem()
    build_sst()
    todo = [config.BASE] + [config.detail_path(n) for n, *_ in config.DETAILS]
    if all(p.exists() for p in todo):
        print("Imagery already present")
    else:
        by_tile = scenes()
        print(f"Sentinel-2: {sum(len(v) for v in by_tile.values())} dry-season passes over {len(by_tile)} tiles")
        composite(config.BASE, config.LEFT, config.TOP, config.RIGHT, config.BOTTOM, config.BASE_RES,
                  by_tile, config.PER_TILE)
        for name, *b in config.DETAILS:
            l, t, r, bt = config.detail_box(*b)
            composite(config.detail_path(name), l, t, r, bt, 10.0, by_tile, 20)
    print("Data ready. Next: python prep.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
