"""Step 2: build what the viewer draws.

  straits_dem.tif        ETOPO 2022 with the sea drained away and the relief exaggerated x5, so the
                         channel between the Florida Keys and Cuba shows as the trench it is.
  base_graded.png        the colour laid over it at 100 m:
                           land, reefs and shallows   Sentinel-2 true colour, a little richer
                           the drained sea floor      blue, deeper with depth, with faint 200 m contours
                           the Gulf Stream            where the satellite sea surface is warmest, the
                                                      floor under it glows amber: the warm river that
                                                      runs east through the straits
  detail_*_graded.png    the 10 m patches, graded the same way so their edges disappear

    python prep.py
"""
from __future__ import annotations

import sys

import numpy as np
import rasterio
from PIL import Image
from rasterio.warp import transform
from scipy import ndimage

import config

SATURATION = 1.12
LAND_FALLBACK = np.array([0.30, 0.37, 0.22], dtype=np.float32)
# depth (m, positive down) -> colour of the drained floor
DEPTH_STOPS = np.array([0, 8, 25, 80, 250, 700, 1400, 2200], dtype=np.float32)
DEPTH_COLS = np.array([[0.34, 0.78, 0.74], [0.17, 0.62, 0.68], [0.13, 0.48, 0.62], [0.09, 0.33, 0.52],
                       [0.05, 0.20, 0.46], [0.04, 0.13, 0.39], [0.03, 0.09, 0.32], [0.02, 0.06, 0.25]],
                      dtype=np.float32)
# The Gulf Stream: a luminous turquoise ribbon over the navy floor. (Amber or rose screened over
# blue comes out grey-mauve, which made the whole straits look washed out.)
AMBER = np.array([0.22, 0.78, 0.88], dtype=np.float32)
AMBER_MAX = 0.40
IMAGE_DEPTH = (6.0, 16.0)        # real imagery to 6 m deep (the flats), faded out by 16 m
WATER_UNIFY = (0.25, 0.70)       # shallow-water imagery leans this far toward the painted floor, near land and
                                 # 4 km out (hides scene seams and glint on the 100 m map)
SCENE_UNIFY = (0.06, 0.30)       # the 6 m close-ups keep far more of the real water
SCENE_IMAGE_DEPTH = (14.0, 34.0)  # ...and show the real sea floor deeper (the Keys' water is clear)
SCENE_TOP = {"keywest": 6.0}      # Key West's highest ground is ~5.5 m; clip lidar spikes (towers, piers)
CONTOUR_M = 200.0


def floor_colour(depth: np.ndarray) -> np.ndarray:
    d = np.clip(depth, 0, DEPTH_STOPS[-1])
    return np.stack([np.interp(d, DEPTH_STOPS, DEPTH_COLS[:, c]) for c in range(3)], -1).astype(np.float32)


def sample_grid(grid: np.ndarray, left: float, top: float, res: float, h: int, w: int, order: int = 1) -> np.ndarray:
    """Sample a DEM-grid array at every pixel of another grid (same CRS)."""
    rows = (config.TOP - (top - (np.arange(h) + 0.5) * res)) / config.DEM_RES - 0.5
    cols = (left + (np.arange(w) + 0.5) * res - config.LEFT) / config.DEM_RES - 0.5
    out = np.empty((h, w), dtype=np.float32)
    for r0 in range(0, h, 512):
        RR, CC = np.meshgrid(rows[r0:r0 + 512], cols, indexing="ij")
        out[r0:r0 + 512] = ndimage.map_coordinates(grid, [RR, CC], order=order, mode="nearest")
    return out


_RANGE = {}


def sst_warmth(left, top, res, h, w):
    """0..1 warmth of the satellite sea surface at each pixel (None without SST)."""
    if not config.SST.exists():
        return None
    z = np.load(config.SST)
    sst, lat, lon = z["sst"], z["lat"], z["lon"]
    step = 16
    ys = top - (np.arange(0, h, step) + 0.5) * res
    xs = left + (np.arange(0, w, step) + 0.5) * res
    XX, YY = np.meshgrid(xs, ys)
    lo, la = transform(config.CRS, "EPSG:4326", XX.ravel().tolist(), YY.ravel().tolist())
    lo, la = np.array(lo).reshape(XX.shape), np.array(la).reshape(XX.shape)
    fi = (la - lat[0]) / (lat[1] - lat[0])
    fj = (lo - lon[0]) / (lon[1] - lon[0])
    filled = sst.copy()
    bad = ~np.isfinite(filled)
    if bad.any():                                           # land in the SST grid: nearest sea value
        idx = ndimage.distance_transform_edt(bad, return_distances=False, return_indices=True)
        filled = filled[idx[0], idx[1]]
    coarse = ndimage.map_coordinates(filled, [fi, fj], order=1, mode="nearest")
    full = ndimage.zoom(coarse, (h / coarse.shape[0], w / coarse.shape[1]), order=1)[:h, :w]
    sea = sst[np.isfinite(sst)]
    if not _RANGE:                                          # one scale for the base and the patches
        _RANGE['r'] = (np.percentile(sea, 30), np.percentile(sea, 97))
    lo_t, hi_t = _RANGE['r']
    print(f"  SST {np.nanmin(sea):.1f}-{np.nanmax(sea):.1f} C; Gulf Stream tint from {lo_t:.1f} to {hi_t:.1f} C")
    warm = np.clip((full - lo_t) / max(hi_t - lo_t, 0.1), 0, 1)
    return ndimage.gaussian_filter(warm, 2.0)


def colour(rgba: np.ndarray, depth: np.ndarray, warm, res: float, unify_range=WATER_UNIFY,
           image_depth=IMAGE_DEPTH) -> np.ndarray:
    """Land and shallows from the imagery, deeper water as drained floor, the Gulf Stream as amber."""
    rgb = rgba[..., :3].astype(np.float32) / 255.0
    have = (rgba[..., 3] > 127) if rgba.shape[-1] == 4 else np.ones(depth.shape, bool)
    lum = (rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
    rgb = np.clip(lum + (rgb - lum) * SATURATION, 0, 1)
    rgb += 0.08 * (rgb - 0.5) * (1.0 - np.abs(2.0 * rgb - 1.0))
    floor = floor_colour(depth)
    # gentle relief shading on the floor so the channel walls read even from straight above
    gy, gx = np.gradient(ndimage.gaussian_filter(-depth, 3000.0 / res / 3), res)
    shade = np.clip(1.0 + 6.0 * (gx * -0.7 + gy * 0.7), 0.75, 1.2)[..., None]
    floor = floor * shade
    land = depth <= 0
    dist_km = ndimage.distance_transform_edt(~land) * res / 1000.0
    if warm is not None:                                    # a glow, not a stain: screen-blend amber
        # strongest in the stream's core, out in the open straits (it fades toward the coasts)
        off = np.clip((dist_km - 3.0) / 9.0, 0, 1)
        off = off * off * (3 - 2 * off)
        wgt = (np.clip((depth - 40.0) / 160.0, 0, 1) * warm ** 2.0 * AMBER_MAX * off)[..., None]
        floor = 1 - (1 - floor) * (1 - AMBER * wgt)
    # contours every CONTOUR_M of depth on the open floor
    band = np.floor(depth / CONTOUR_M)
    edge = (band != ndimage.grey_erosion(band, size=3)) & (depth > CONTOUR_M * 0.5)
    edge = ndimage.gaussian_filter(edge.astype(np.float32), max(0.6, 50.0 / res))[..., None]
    floor = floor * (1 - 0.35 * np.clip(edge * 2, 0, 1)) + np.array([0.75, 0.86, 0.95]) * 0.35 * np.clip(edge * 2, 0, 1)
    a, b = image_depth
    k = (1 - np.clip((depth - a) / (b - a), 0, 1))
    k = (k * k * (3 - 2 * k) * have)[..., None]
    # away from land the shallow-water imagery leans further to the painted floor (scene seams, glint)
    u0, u1 = unify_range
    unify = np.clip(u0 + (dist_km - 1.0) / 3.0 * (u1 - u0), u0, u1)[..., None]
    water_img = rgb * (1 - unify) + floor * unify
    out = np.where(land[..., None], np.where(have[..., None], rgb, LAND_FALLBACK), floor * (1 - k) + water_img * k)
    return np.clip(out, 0, 1)


def smooth01(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def fill_gaps(img: np.ndarray) -> np.ndarray:
    """Fill transparent pixels from the nearest clear one (no light rims where imagery runs out)."""
    gap = img[..., 3] < 128
    if gap.any() and not gap.all():
        idx = ndimage.distance_transform_edt(gap, return_distances=False, return_indices=True)
        img = img[idx[0], idx[1]]
        img[..., 3] = 255
    return img


def edge_weight(h, w, res):
    rr = np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]
    cc = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :]
    return smooth01((np.minimum(rr, cc) * res - 200.0) / config.SCENE_FEATHER).astype(np.float32)


def prep_scene(name: str, base_graded: np.ndarray, have_sst: bool) -> None:
    """A close-up: its terrain for the viewer, and its colour at 6 m (NAIP photos on the land where
    they exist), easing into the big map's colour at the edges."""
    raw, s2p = config.scene_path(name, "raw"), config.scene_path(name, "s2")
    if not (raw.exists() and s2p.exists()):
        print(f"{name}: missing {raw.name if not raw.exists() else s2p.name}, skipped")
        return
    with rasterio.open(raw) as src:
        z = src.read(1).astype(np.float32)
        prof = src.profile
    if name in SCENE_TOP:
        z = np.minimum(z, SCENE_TOP[name])
    with rasterio.open(config.scene_path(name, "dem"), "w", **prof) as dst:
        dst.write(z * config.EXAG, 1)
    with rasterio.open(config.scene_path(name, "view"), "w", **prof) as dst:
        dst.write(z * config.EXAG - float((z * config.EXAG).min()), 1)
    left, top, w, h, res = config.scene_grid(name)
    assert z.shape == (h, w), (z.shape, h, w)
    img = fill_gaps(np.asarray(Image.open(s2p).convert("RGBA")).copy())
    land = z > 0.3
    np_ = config.scene_path(name, "naip")
    if np_.exists():
        nai = np.asarray(Image.open(np_).convert("RGBA"))
        nh = nai[..., 3] > 127
        both = nh & land
        if both.sum() > 5000:
            s2f, nf = img[..., :3].astype(np.float32), nai[..., :3].astype(np.float32)
            out = s2f.copy()
            for c in range(3):                              # match the photos' colour to Sentinel-2
                a = s2f[..., c][both].std() / max(nf[..., c][both].std(), 1.0)
                b = s2f[..., c][both].mean() - a * nf[..., c][both].mean()
                out[..., c] = nf[..., c] * a + b
            d_land = ndimage.distance_transform_edt(~land) * res
            wn = (1 - smooth01((d_land - 60.0) / 120.0)) * smooth01(ndimage.distance_transform_edt(nh) * res / 60.0)
            wn = wn[..., None].astype(np.float32)
            img[..., :3] = np.clip(out * wn + s2f * (1 - wn), 0, 255).astype(np.uint8)
            print(f"  {name}: NAIP photos on {(wn[..., 0] > 0.5).mean():.1%} of the scene")
    warm = sst_warmth(left, top, res, h, w) if have_sst else None
    col = colour(img, -z, warm, res, SCENE_UNIFY, SCENE_IMAGE_DEPTH)
    # the big map's colour under the scene, to ease into at the edges
    gh, gw = base_graded.shape[:2]
    rows = (config.TOP - (top - (np.arange(h) + 0.5) * res)) / config.BASE_RES - 0.5
    cols = (left + (np.arange(w) + 0.5) * res - config.LEFT) / config.BASE_RES - 0.5
    we = edge_weight(h, w, res)[..., None]
    for r0 in range(0, h, 512):
        RR, CC = np.meshgrid(rows[r0:r0 + 512], cols, indexing="ij")
        under = np.stack([ndimage.map_coordinates(base_graded[..., c], [RR, CC], order=1, mode="nearest")
                          for c in range(3)], -1)
        col[r0:r0 + 512] = col[r0:r0 + 512] * we[r0:r0 + 512] + under * (1 - we[r0:r0 + 512])
    save(col, config.scene_path(name, "graded"))


def save(arr, path):
    Image.fromarray((arr * 255 + 0.5).astype(np.uint8)).save(path)
    print(f"wrote {path.name}")


def main() -> int:
    missing = [p.name for p in [config.DEM_RAW, config.BASE] if not p.exists()]
    if missing:
        print("Missing", ", ".join(missing), "- run: python fetch_data.py")
        return 1
    Image.MAX_IMAGE_PIXELS = None
    with rasterio.open(config.DEM_RAW) as src:
        z = src.read(1).astype(np.float32)
        prof = src.profile
    with rasterio.open(config.DEM, "w", **prof) as dst:
        dst.write(z * config.EXAG, 1)
    # The viewer measures heights from the terrain's lowest point; the camera maths assumes the same,
    # so hand it a copy whose lowest point is 0 (the floor of the straits).
    with rasterio.open(config.DEM_VIEW, "w", **prof) as dst:
        dst.write(z * config.EXAG - float((z * config.EXAG).min()), 1)
    print(f"wrote {config.DEM.name} (x{config.EXAG:g}): deepest {z.min():,.0f} m, highest {z.max():,.0f} m")
    depth_grid = -z
    base = np.asarray(Image.open(config.BASE).convert("RGBA"))
    h, w = base.shape[:2]
    depth = sample_grid(depth_grid, config.LEFT, config.TOP, config.BASE_RES, h, w)
    warm = sst_warmth(config.LEFT, config.TOP, config.BASE_RES, h, w)
    base_col = colour(base, depth, warm, config.BASE_RES)
    save(base_col, config.BASE_GRADED)
    for name, *b in config.DETAILS:
        p = config.detail_path(name)
        if not p.exists():
            continue
        l, t, r, bt = config.detail_box(*b)
        # the cloud mask's erosion leaves a few unclear pixels at the patch's own edge; fill every
        # gap from the nearest clear pixel so the patch has no light rim where it meets the base
        img = fill_gaps(np.asarray(Image.open(p).convert("RGBA")).copy())
        hh, ww = img.shape[:2]
        d = sample_grid(depth_grid, l, t, 10.0, hh, ww)
        wm = sst_warmth(l, t, 10.0, hh, ww) if warm is not None else None
        save(colour(img, d, wm, 10.0), config.graded(p))
    for name, *_ in config.SCENES:
        prep_scene(name, base_col.astype(np.float32), warm is not None)
    return 0


if __name__ == "__main__":
    sys.exit(main())
