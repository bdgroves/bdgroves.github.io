"""Step 1: download the terrain and imagery for the Saint Lucia flyover into data/.

  stlucia_dem_12m.tif   Copernicus GLO-30 elevation (ESA, free), reprojected to 12 m UTM 20N;
                        the sea is set to exactly 0 m
  sea_mask.png          open sea on the DEM grid (255), connected to the edge of the map
  sentinel2_*.png       Sentinel-2 true colour at 10 m: a per-pixel median of every clear look
                        (scene classification: vegetation, bare, water) over three dry seasons,
                        because the island's peaks are almost always wearing a cloud

Both come from public AWS buckets (no account needed). Files that exist are skipped.

    python fetch_data.py
"""
from __future__ import annotations

import json
import math
import sys
import time
import urllib.request

import numpy as np
import rasterio
from PIL import Image
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject, transform_geom
from scipy import ndimage
from shapely.geometry import box, shape

import config

COP = "https://copernicus-dem-30m.s3.amazonaws.com"
STAC = "https://earth-search.aws.element84.com/v1/search"
GOOD_SCL = {4, 5, 6, 7}        # vegetation, bare soil, water, unclassified (no cloud, shadow, cirrus)
GDAL_ENV = dict(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",
                GDAL_HTTP_MULTIRANGE="YES", GDAL_HTTP_MERGE_CONSECUTIVE_RANGES="YES", VSI_CACHE="TRUE",
                GDAL_HTTP_MAX_RETRY="4", GDAL_HTTP_RETRY_DELAY="3")


def cop_url(lat: int, lon: int) -> str:
    ns = f"N{lat:02d}" if lat >= 0 else f"S{-lat:02d}"
    ew = f"E{lon:03d}" if lon >= 0 else f"W{-lon:03d}"
    name = f"Copernicus_DSM_COG_10_{ns}_00_{ew}_00_DEM"
    return f"{COP}/{name}/{name}.tif"


def build_dem() -> None:
    if config.DEM.exists() and config.SEA.exists():
        print(f"Terrain already present: {config.DEM.name}")
        return
    left, top, w, h = config.grid()
    tf = from_origin(left, top, config.DEM_RES, config.DEM_RES)
    dem = np.full((h, w), np.nan, dtype=np.float32)
    tiles = [(la, lo) for la in range(math.floor(config.SOUTH), math.floor(config.NORTH) + 1)
             for lo in range(math.floor(config.WEST), math.floor(config.EAST) + 1)]
    print(f"Copernicus DEM: {len(tiles)} tiles -> {w} x {h} at {config.DEM_RES:g} m")
    with rasterio.Env(**GDAL_ENV):
        for la, lo in tiles:
            url = cop_url(la, lo)
            print(f"  {url.rsplit('/', 1)[-1]}")
            part = np.full_like(dem, np.nan)
            try:
                with rasterio.open("/vsicurl/" + url) as src:
                    reproject(rasterio.band(src, 1), part, dst_transform=tf, dst_crs=config.CRS,
                              src_nodata=src.nodata, dst_nodata=np.nan, resampling=Resampling.cubic)
            except Exception as e:                     # open-ocean tiles don't exist
                print(f"    (no tile: {e.__class__.__name__})")
                continue
            fill = np.isnan(dem) & np.isfinite(part)
            dem[fill] = part[fill]
    dem[np.isnan(dem)] = 0.0
    # Open sea: low ground connected to the map edge. Set it to exactly 0 m.
    low = dem <= 0.8
    lab, _ = ndimage.label(low)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    sea = np.isin(lab, edge[edge > 0])
    dem[sea] = 0.0
    dem = np.maximum(dem, 0.0)
    prof = {"driver": "GTiff", "width": w, "height": h, "count": 1, "dtype": "float32", "crs": config.CRS,
            "transform": tf, "nodata": None, "compress": "deflate", "tiled": True}
    config.DATA.mkdir(parents=True, exist_ok=True)
    tmp = config.DEM.with_suffix(".part.tif")
    with rasterio.open(tmp, "w", **prof) as dst:
        dst.write(dem, 1)
    tmp.replace(config.DEM)
    Image.fromarray((sea * 255).astype(np.uint8)).save(config.SEA)
    print(f"Saved {config.DEM.name}: max {dem.max():,.0f} m; sea {sea.mean():.0%} of the map")


def stac_search(dates) -> list[dict]:
    body = {"collections": ["sentinel-2-l2a"], "bbox": [config.WEST, config.SOUTH, config.EAST, config.NORTH],
            "datetime": f"{dates[0]}T00:00:00Z/{dates[1]}T23:59:59Z", "limit": 200,
            "query": {"eo:cloud_cover": {"lt": config.MAX_CLOUD}}}
    req = urllib.request.Request(STAC, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    for k in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.load(r)["features"]
        except Exception as e:                       # noqa: BLE001
            print(f"  search attempt {k + 1}: {e}")
            time.sleep(4 * (k + 1))
    raise RuntimeError("Sentinel-2 search failed")


def scenes() -> list[dict]:
    feats, seen = [], set()
    for win in config.IMAGE_WINDOWS:
        for f in stac_search(win):
            if f["id"] not in seen and "visual" in f["assets"] and "scl" in f["assets"]:
                seen.add(f["id"])
                feats.append(f)
    feats.sort(key=lambda f: f["properties"].get("eo:cloud_cover", 100))
    return feats


def build_image(path, left, top, right, bottom, items) -> None:
    if path.exists():
        print(f"Imagery already present: {path.name}")
        return
    res = config.IMAGE_RES
    w, h = round((right - left) / res), round((top - bottom) / res)
    tf = from_origin(left, top, res, res)
    tile = box(left, bottom, right, top)
    stack, masks = [], []
    print(f"{path.name}: {w} x {h} px at {res:g} m")
    with rasterio.Env(**GDAL_ENV):
        for f in items:
            if len(stack) >= config.MAX_SCENES:
                break
            p = f["properties"]
            foot = shape(transform_geom("EPSG:4326", config.CRS, f["geometry"]))
            if not foot.intersects(tile):
                continue
            try:
                scl = np.zeros((h, w), dtype=np.uint8)
                with rasterio.open("/vsicurl/" + f["assets"]["scl"]["href"]) as src:
                    reproject(rasterio.band(src, 1), scl, dst_transform=tf, dst_crs=config.CRS,
                              src_nodata=0, dst_nodata=0, resampling=Resampling.nearest)
                good = np.isin(scl, list(GOOD_SCL))
                good = ndimage.binary_erosion(good, iterations=3)       # stay clear of cloud edges
                if good.mean() < 0.03:
                    continue
                part = np.zeros((3, h, w), dtype=np.uint8)
                with rasterio.open("/vsicurl/" + f["assets"]["visual"]["href"]) as src:
                    for b in range(3):
                        reproject(rasterio.band(src, b + 1), part[b], dst_transform=tf, dst_crs=config.CRS,
                                  src_nodata=0, dst_nodata=0, resampling=Resampling.average)
            except Exception as e:                     # noqa: BLE001
                print(f"  skip {f['id'][:24]}: {e.__class__.__name__}")
                continue
            good &= part.max(axis=0) > 0
            stack.append(part)
            masks.append(good)
            print(f"  {p.get('datetime', '')[:10]} {f['id'][:24]:<24} cloud {p.get('eo:cloud_cover', 0):4.1f}%"
                  f"  clear here {good.mean():5.1%}  ({len(stack)} looks)", flush=True)
    if not stack:
        raise RuntimeError("no usable Sentinel-2 passes")
    S = np.stack(stack)                                # (n, 3, h, w) uint8
    M = np.stack(masks)                                # (n, h, w)
    del stack, masks
    rgb = np.empty((3, h, w), dtype=np.float32)
    for r0 in range(0, h, 128):                        # median in row blocks to save memory
        blk = S[:, :, r0:r0 + 128].astype(np.float32)
        blk[np.broadcast_to(~M[:, None, r0:r0 + 128], blk.shape)] = np.nan
        with np.errstate(all="ignore"):
            import warnings
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")
                rgb[:, r0:r0 + 128] = np.nanmedian(blk, axis=0)
    have = np.isfinite(rgb).all(axis=0)
    print(f"  clear look at {have.mean():.2%} of pixels; looks per pixel: median {np.median(M.sum(0)):.0f}")
    if not have.all():
        idx = ndimage.distance_transform_edt(~have, return_distances=False, return_indices=True)
        rgb = rgb[:, idx[0], idx[1]]
    tmp = path.with_suffix(".part.png")
    Image.fromarray(np.moveaxis(np.clip(rgb, 0, 255).astype(np.uint8), 0, -1)).save(tmp)
    tmp.replace(path)
    print(f"Saved {path.name}")


def main() -> int:
    config.DATA.mkdir(parents=True, exist_ok=True)
    build_dem()
    tiles = config.image_tiles()
    if all(p.exists() for p, *_ in tiles):
        print("Imagery already present")
    else:
        items = scenes()
        print(f"Sentinel-2: {len(items)} dry-season passes, clearest first")
        for t in tiles:
            build_image(*t, items)
    print("Data ready. Next: python prep.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())
