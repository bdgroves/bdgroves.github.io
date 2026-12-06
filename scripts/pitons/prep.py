"""Step 2: prepare the imagery for rendering.

  sentinel2_*_graded.png  a little more saturation and contrast to offset the renderer's
                          tone mapping. On the steepest faces (the Pitons are 50-70 degree
                          spires) the satellite view is smeared, so faces past ~55 degrees lean
                          toward a dark forest-and-rock tone the renderer's sun can light.
                          The sea: real imagery near the shore, so the reefs and turquoise
                          shallows stay, blending into a clean painted Caribbean offshore
                          (no sun glint, boat wakes or leftover cloud).

    python prep.py
"""
from __future__ import annotations

import sys

import numpy as np
import rasterio
from PIL import Image
from scipy import ndimage

import config

SATURATION = 1.15
CLIFF = np.array([0.20, 0.24, 0.15], dtype=np.float32)     # shaded forest on rock
CLIFF_DEG = (52.0, 72.0)
SHALLOW = np.array([0.10, 0.42, 0.50], dtype=np.float32)   # Caribbean blue-green
DEEP = np.array([0.03, 0.15, 0.32], dtype=np.float32)      # deep water
KEEP_M, BLEND_M, DEEP_M = 180.0, 700.0, 6000.0             # real imagery, blend, fully deep


def slope_deg(z) -> np.ndarray:
    zz = ndimage.gaussian_filter(z, 0.8)
    gy, gx = np.gradient(zz, config.DEM_RES)
    return np.degrees(np.arctan(np.hypot(gx, gy))).astype(np.float32)


def to_image(grid: np.ndarray, left: float, top: float, h: int, w: int, order: int = 1) -> np.ndarray:
    """Sample a DEM-grid array at every image pixel."""
    gl, gt, _, _ = config.grid()
    res = config.IMAGE_RES
    rows = (gt - (top - (np.arange(h) + 0.5) * res)) / config.DEM_RES - 0.5
    cols = (left + (np.arange(w) + 0.5) * res - gl) / config.DEM_RES - 0.5
    out = np.empty((h, w), dtype=np.float32)
    for r0 in range(0, h, 512):
        RR, CC = np.meshgrid(rows[r0:r0 + 512], cols, indexing="ij")
        out[r0:r0 + 512] = ndimage.map_coordinates(grid.astype(np.float32), [RR, CC], order=order, mode="nearest")
    return out


def clouds(rgb: np.ndarray, z: np.ndarray) -> np.ndarray:
    """Mount Gimie and the central peaks are nearly always capped, so even the median keeps a
    few pale wisps on the high forest. Find pale, bluish or grey pixels much brighter than the
    forest around them (above 250 m) and fill them from the clear forest nearby, keeping texture."""
    lum = rgb.mean(-1)
    local = ndimage.uniform_filter(lum, size=41)
    pale = (rgb[..., 2] > 0.78 * rgb[..., 1]) | (rgb.min(-1) > 0.30)
    m = (z > 250) & pale & (lum > 1.35 * local + 0.02)
    m = ndimage.binary_dilation(ndimage.binary_opening(m, iterations=1), iterations=4)
    if not m.any():
        return rgb
    wgt = (~m).astype(np.float32)
    den = ndimage.gaussian_filter(wgt, 10.0)[..., None] + 1e-6
    smooth = np.stack([ndimage.gaussian_filter(rgb[..., c] * wgt, 10.0) for c in range(3)], -1) / den
    detail = rgb - np.stack([ndimage.gaussian_filter(rgb[..., c], 3.0) for c in range(3)], -1)
    fill = np.clip(smooth + 0.8 * np.roll(detail, (37, 53), axis=(0, 1)), 0, 1)
    k = ndimage.gaussian_filter(m.astype(np.float32), 2.0)[..., None]
    print(f"  cloud wisps filled: {m.mean():.2%} of the tile")
    return rgb * (1 - k) + fill * k


def grade(path, left, top, slope, coast_m, z) -> None:
    Image.MAX_IMAGE_PIXELS = None
    rgb = np.asarray(Image.open(path).convert("RGB"), dtype=np.float32) / 255.0
    h, w = rgb.shape[:2]
    rgb = clouds(rgb, to_image(z, left, top, h, w))
    # land: steep faces toward a dark forest-and-rock tone
    lo, hi = CLIFF_DEG
    s = to_image(slope, left, top, h, w)
    k = np.clip((s - lo) / (hi - lo), 0, 1)
    k = (k * k * (3 - 2 * k) * 0.6)[..., None]
    lum = rgb.mean(axis=-1, keepdims=True)
    local = ndimage.uniform_filter(lum[..., 0], size=11)[..., None] + 1e-3
    rock = CLIFF * np.clip(0.85 + 0.4 * (lum / local - 1.0), 0.7, 1.2)
    rgb = rgb * (1 - k) + rock * k
    lumc = (rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
    rgb = np.clip(lumc + (rgb - lumc) * SATURATION, 0.0, 1.0)
    rgb += 0.10 * (rgb - 0.5) * (1.0 - np.abs(2.0 * rgb - 1.0))     # gentle S-curve
    # sea: distance from the shore decides real imagery -> painted water
    d = to_image(coast_m, left, top, h, w)
    sea = d > 0
    t = np.clip((d - KEEP_M) / (BLEND_M - KEEP_M), 0, 1)[..., None]
    t = t * t * (3 - 2 * t)
    deep_t = np.clip((d - KEEP_M) / (DEEP_M - KEEP_M), 0, 1)[..., None] ** 0.6
    paint = SHALLOW * (1 - deep_t) + DEEP * deep_t
    rng = np.random.default_rng(7)                                # a faint swell so it isn't plastic
    swell = ndimage.gaussian_filter(rng.standard_normal((h, w)).astype(np.float32), 3.0)
    swell = (swell / (swell.std() + 1e-6) * 0.012)[..., None]
    paint = paint + swell
    rgb = np.where(sea[..., None], rgb * (1 - t) + paint * t, rgb)
    Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)).save(config.graded(path))
    print(f"wrote {config.graded(path).name}")


def restore_peaks(z: np.ndarray) -> np.ndarray:
    """Stretch each listed peak's relief above its base so the summit meets its surveyed height."""
    from rasterio.warp import transform
    gl, gt, w, h = config.grid()
    z = z.copy()
    for name, lat, lon, true_h, base, radius in config.PEAKS:
        xs, ys = transform("EPSG:4326", config.CRS, [lon], [lat])
        r0, c0 = int((gt - ys[0]) / config.DEM_RES), int((xs[0] - gl) / config.DEM_RES)
        n = int(radius / config.DEM_RES) + 2
        rs, cs = slice(max(r0 - n, 0), r0 + n + 1), slice(max(c0 - n, 0), c0 + n + 1)
        sub = z[rs, cs]
        rr, cc = np.mgrid[rs, cs]
        d = np.hypot(rr - r0, cc - c0) * config.DEM_RES
        top = float(sub[d < 150].max())
        k = (true_h - base) / max(top - base, 1.0)
        t = np.clip(1 - d / radius, 0, 1)
        k_eff = 1 + (k - 1) * t * t * (3 - 2 * t)
        above = sub > base
        sub[above] = base + (sub[above] - base) * k_eff[above]
        print(f"  {name}: DEM top {top:.0f} m -> {float(sub[d < 150].max()):.0f} m (surveyed {true_h:.0f} m)")
    return z


def main() -> int:
    tiles = config.image_tiles()
    missing = [p.name for p in [config.DEM, config.SEA] + [t[0] for t in tiles] if not p.exists()]
    if missing:
        print("Missing", ", ".join(missing), "- run: python fetch_data.py")
        return 1
    with rasterio.open(config.DEM) as src:
        z = src.read(1).astype(np.float32)
        prof = src.profile
    z = restore_peaks(z)
    with rasterio.open(config.DEM_PEAKS, "w", **prof) as dst:
        dst.write(z, 1)
    print(f"wrote {config.DEM_PEAKS.name}")
    sea = np.asarray(Image.open(config.SEA)) > 127
    coast_m = ndimage.distance_transform_edt(sea) * config.DEM_RES      # metres from land, 0 on land
    slope = slope_deg(z)
    for path, left, top, _, _ in tiles:
        grade(path, left, top, slope, coast_m, z)
    return 0


if __name__ == "__main__":
    sys.exit(main())
