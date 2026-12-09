"""Step 3: fly across the Florida Straits and write the MP4.

    python render.py --stills 3,20,40,60,72,95,118                 # a few frames -> out/stills/
    python render.py --frames-dir out/frames --chunk 0 --chunks 40 --lite   # one slice of the film
    python render.py --encode out/frames                            # frames -> out/straits_film.mp4

Terrain: ETOPO 2022 with the sea drained and the relief exaggerated x5. Colour: Sentinel-2 on the
land, reefs and shallows; the drained floor in blues with 200 m contours; the Gulf Stream in amber
where NASA's MUR satellite sea surface is warmest. Each frame gets a painted late-afternoon sky,
place names from the novel, captions and an opening title.
"""
from __future__ import annotations

import argparse
import math
import shutil
import subprocess
import sys
import time
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

import config
import flight

import forge3d as f3d

ZENITH = np.array([0.16, 0.34, 0.62])        # deep Caribbean blue overhead...
HORIZON = np.array([1.00, 0.80, 0.60])       # ...to a warm, peachy horizon
WARM = np.array([0.07, 0.025, -0.05])
COOL = np.array([-0.05, 0.0, 0.06])
CONTRAST = 1.16
HAZE_MAX = 0.11
SATURATE = 1.26
PBR = {"enabled": True, "exposure": 0.92, "msaa": 8, "shadow_technique": "none",
       "height_ao": {"enabled": True, "strength": 0.7, "max_distance": 6000.0},
       "sun_visibility": {"enabled": True, "mode": "soft", "max_distance": 60000.0}}
LITE = {"msaa": 4}
SUN_INTENSITY = 0.45
TERRAIN = {"zscale": 1.0, "ambient": 0.44}
MAGENTA = [1.0, 0.0, 1.0]     # the close-up viewers' background, so their edges are easy to find
FPS = flight.FPS
WHITE = (255, 255, 255)
GOLD = (253, 196, 72)


class _Tee:
    def __init__(self, stream, log):
        self._s, self._log = stream, log

    def _keep(self, line):
        if line:
            self._log.write(line)
            self._log.flush()
        return line

    def readline(self, *a):
        return self._keep(self._s.readline(*a))

    def read(self, *a):
        return self._keep(self._s.read(*a))

    def __iter__(self):
        for line in self._s:
            yield self._keep(line)

    def __getattr__(self, name):
        return getattr(self._s, name)


def open_viewer(log_path, **kw):
    """open_viewer_async, with the viewer's own messages saved to a log file."""
    import forge3d.viewer as fv
    log = open(log_path, "w", encoding="utf-8", errors="replace")
    real_popen = fv.subprocess.Popen

    def popen(*a, **k):
        proc = real_popen(*a, **k)
        if proc.stdout is not None:
            proc.stdout = _Tee(proc.stdout, log)
        return proc

    fv.subprocess.Popen = popen
    try:
        return f3d.open_viewer_async(timeout=180.0, **kw)
    finally:
        fv.subprocess.Popen = real_popen


MIN_RADIUS = 6000.0
MAX_RADIUS = 25000.0    # keep the orbit target this close on the line of sight (far plane ~250 km)     # the viewer's far plane scales with the orbit radius (about 10x)


def camera(eye, aim, min_h, fov):
    """The viewer's orbit camera for an eye looking at an aim point. The orbit target sits on
    the line of sight at least MIN_RADIUS ahead, since the viewer's far plane grows with the
    orbit radius (a 600 m radius cut the view off ~6 km out)."""
    def world(p):
        return np.array([p[0], p[2] - min_h, -p[1]])
    e, a = world(eye), world(aim)
    off = e - a
    r = float(np.linalg.norm(off))
    if r < MIN_RADIUS:
        a = e - off * (MIN_RADIUS / r)
        off = e - a
        r = MIN_RADIUS
    elif r > MAX_RADIUS:                 # the viewer pulls a far-off camera in toward its target
        a = e - off * (MAX_RADIUS / r)
        off = e - a
        r = MAX_RADIUS
    return {"cmd": "set_terrain_camera", "phi_deg": math.degrees(math.atan2(off[2], off[0])),
            "theta_deg": math.degrees(math.acos(np.clip(off[1] / r, -1, 1))), "radius": r,
            "fov_deg": float(fov), "target": [float(v) for v in a]}


def project(pts, eye, aim, fov, w, h):
    pts = np.atleast_2d(pts).astype(float)
    fwd = (aim - eye) / np.linalg.norm(aim - eye)
    right = np.cross(fwd, [0, 0, 1.0]); right /= np.linalg.norm(right)
    up = np.cross(right, fwd)
    d = pts - eye
    z = d @ fwd
    t = math.tan(math.radians(fov) / 2)
    with np.errstate(divide="ignore", invalid="ignore"):
        x = (d @ right) / z / (t * w / h)
        y = (d @ up) / z / t
    px, py = (x + 1) * w / 2, (1 - y) * h / 2
    px[z <= 0] = py[z <= 0] = np.nan
    return px, py, np.linalg.norm(d, axis=1)


def sky_mask(img):
    lo, hi = img.min(axis=2), img.max(axis=2)
    lum = img.mean(axis=2).astype(np.float32)
    smooth = np.abs(lum - ndimage.uniform_filter(lum, 3)) < 1.5
    cand = (lo >= 228) & (hi - lo <= 10) & smooth
    lab, _ = ndimage.label(cand)
    sky = np.isin(lab, np.unique(lab[0][lab[0] > 0]))
    sky = ndimage.binary_dilation(ndimage.binary_closing(sky, iterations=2) | sky, iterations=1)
    # specks of background where the far edge of the map is ragged: pale pixels just under the sky
    near = ndimage.binary_dilation(sky, structure=np.ones((41, 3), bool))
    pale = (lo >= 215) & (hi - lo <= 16)
    return sky | ndimage.binary_dilation(pale & near, iterations=1)


EARTH_R = 6371000.0


def horizon_row(eye, aim, fov, h):
    """Image row of the true sea horizon (with the earth's dip) for this camera."""
    d = aim - eye
    pitch = math.atan2(d[2], math.hypot(d[0], d[1]))
    dip = math.acos(EARTH_R / (EARTH_R + max(float(eye[2]), 1.0)))
    a = -dip - pitch
    return h / 2 - math.tan(a) / math.tan(math.radians(fov) / 2) * h / 2


def sea_to_horizon(x, sky, y_h):
    """The map stops ~15-40 km out; past its edge the viewer shows background. Paint the open
    sea from the edge out to the true horizon, continuing each column's own sea colour and
    fading into horizon haze."""
    h, w = sky.shape
    if y_h >= h:
        return x, sky
    rows = np.arange(h)[:, None]
    below = sky & (rows >= max(y_h, 0))
    if not below.any():
        return x, sky
    # take in the thin rim of background-tinted pixels where the map ends
    rim = ndimage.binary_dilation(below, structure=np.ones((5, 1), bool), iterations=1) & (rows >= max(y_h, 0))
    rim &= np.asarray(x.min(axis=2) > 0.55)             # only pale rim pixels, never the sea itself
    below |= rim
    first = np.argmin(sky, axis=0)                      # first non-sky row per column
    has = ~sky.all(axis=0)
    idx = np.clip(first[None, :] + np.arange(2, 7)[:, None], 0, h - 1)
    edge = x[idx, np.arange(w)[None, :]].mean(axis=0)   # (w, 3) what lies just under the edge
    seaish = has & (edge[:, 2] > edge[:, 0] + 0.08) & (edge[:, 2] > edge[:, 1])
    if seaish.sum() > 20:
        cols = np.arange(w)
        for c in range(3):
            edge[:, c] = np.interp(cols, cols[seaish], edge[seaish, c])
            edge[:, c] = ndimage.gaussian_filter1d(edge[:, c], 40, mode="nearest")
    else:
        edge[:] = np.array([0.20, 0.30, 0.55])
    haze = HORIZON * 0.55 + np.array([0.20, 0.30, 0.55]) * 0.45
    yh = max(y_h, 0.0)
    span = np.maximum(np.where(has, first, h) - yh, 1.0)
    t = np.clip((np.where(has, first, h)[None, :] - rows) / span[None, :], 0, 1)[..., None] ** 0.7
    paint = edge[None, :, :] * (1 - t) + haze * t
    x = np.where(below[..., None], paint, x)
    return x, sky & ~below


def blend_scene(big: np.ndarray, close: np.ndarray, wgt: float) -> np.ndarray:
    """A close-up render over the big one: wherever the close-up shows its background (past the
    edge of its small terrain) the big render shows through."""
    c = close.astype(np.int16)
    lo, hi = c.min(axis=2), c.max(axis=2)
    lum = c.mean(axis=2).astype(np.float32)
    smooth = np.abs(lum - ndimage.uniform_filter(lum, 5)) < 2.0
    # the viewer's plain background, wherever it shows: big smooth patches of pale grey, whether at
    # the top of the frame or under the camera where the small terrain hasn't begun yet
    cand = (lo >= 185) & (hi - lo <= 16) & smooth
    lab, n = ndimage.label(cand)
    keep = np.zeros(n + 1, bool)
    if n:
        size = np.bincount(lab.ravel(), minlength=n + 1)
        keep = size > 0.004 * lab.size
        keep[np.unique(lab[0][lab[0] > 0])] = True
        keep[0] = False
    bg = keep[lab] | ((c[..., 0] - c[..., 1] > 90) & (c[..., 2] - c[..., 1] > 90)) | sky_mask(c)
    bg = ndimage.binary_closing(bg, iterations=2) | bg
    bg = ndimage.binary_dilation(bg, iterations=3)
    soft = ndimage.gaussian_filter(bg.astype(np.float32), 1.0)[..., None]
    comp = close.astype(np.float32) * (1 - soft) + big.astype(np.float32) * soft
    out = big.astype(np.float32) * (1 - wgt) + comp * wgt
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


def finish(src, eye=None, aim=None, fov=None) -> np.ndarray:
    """Caribbean evening: painted sky, warm highlights and cool shadows, haze under the skyline."""
    if isinstance(src, np.ndarray):
        img = src.astype(np.int16)
    else:
        img = np.asarray(Image.open(src).convert("RGB")).astype(np.int16)
    sky = sky_mask(img)
    h = img.shape[0]
    x = img.astype(np.float64) / 255.0
    if eye is not None:
        x, sky = sea_to_horizon(x, sky, horizon_row(eye, aim, fov, h))
    first = np.argmin(sky, axis=0)
    first[sky.all(axis=0)] = h
    horizon = int(np.clip(np.median(first), 0.22 * h, h))
    lum = x @ np.array([0.2126, 0.7152, 0.0722])
    hi = np.clip((lum - 0.2) / 0.6, 0, 1)[..., None]
    hi = hi * hi * (3 - 2 * hi)
    x = x * (1 + hi * WARM) * (1 + (1 - hi) * COOL)
    x = np.clip((x - 0.5) * CONTRAST + 0.5, 0, 1)
    g = (x @ np.array([0.2126, 0.7152, 0.0722]))[..., None]
    x = np.clip(g + (x - g) * SATURATE, 0, 1)
    below = np.arange(h)[:, None] - first[None, :]
    f = HAZE_MAX * (1 - np.clip(below / (0.25 * h), 0, 1)[..., None]) ** 2
    x = x * (1 - f) + (HORIZON * 0.45 + np.array([0.36, 0.56, 0.78]) * 0.55) * f   # sea haze, not peach (peach on blue reads grey)
    t = np.clip(np.arange(h) / max(horizon, 1), 0, 1)[:, None] ** 1.4
    paint = ZENITH * (1 - t) + HORIZON * t
    a = ndimage.gaussian_filter(sky.astype(float), 0.8)[..., None]
    x = x * (1 - a) + np.broadcast_to(paint[:, None, :], x.shape) * a
    return np.clip(x * 255 + 0.5, 0, 255).astype(np.uint8)


def font(name, size):
    cand = sorted(config.FONTS.glob(name + "*.ttf"))
    return ImageFont.truetype(str(cand[0]), int(size)) if cand else ImageFont.load_default()


def ease(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


class Overlay:
    """Opening title and place names, drawn on each finished frame."""

    def __init__(self, path, dem):
        self.path = path
        self.dem = dem
        kts = np.asarray(path.key_t)
        n_k = len(kts)

        class _KT:                       # key times by (possibly fractional) keyframe number
            def __getitem__(self, k):
                return float(np.interp(k, np.arange(n_k), kts))

            def __len__(self):
                return n_k
        kt = _KT()
        self.labels = []
        gl, gt, _, _ = config.grid()
        for name, sub, lat, lon, k0, k1, *rest in flight.LABELS:
            x, y = flight.to_utm(lat, lon)
            r, c = int((gt - y[0]) / config.DEM_RES), int((x[0] - gl) / config.DEM_RES)
            alt = max(float(dem[max(r - 2, 0):r + 3, max(c - 2, 0):c + 3].max()), 0.0) + 60.0
            t0 = kt[min(k0, len(kt) - 1)] - 1.0
            t1 = kt[min(k1, len(kt) - 1)] + (2.5 if k1 >= len(kt) - 1 else 0.5)
            self.labels.append((name, sub, np.array([x[0], y[0], alt]), t0, t1, rest[0] if rest else 1.0))
        self.captions = [(text, kt[min(k0, len(kt) - 1)] - 0.5, kt[min(k1, len(kt) - 1)] + 0.5)
                         for text, k0, k1 in flight.CAPTIONS]
        self.gl, self.gt = gl, gt
        self._seen = {}

    def _clear(self, p, i):
        """True when nothing in the DEM rises above the line from the eye to the label point."""
        key = (tuple(p), i)
        if key not in self._seen:
            e = self.path.eye[i]
            f = np.linspace(0.04, 0.93, 160)[:, None]
            q = e + (p - e) * f
            r = ((self.gt - q[:, 1]) / config.DEM_RES).astype(int)
            c = ((q[:, 0] - self.gl) / config.DEM_RES).astype(int)
            ok = (r >= 0) & (r < self.dem.shape[0]) & (c >= 0) & (c < self.dem.shape[1])
            g = np.zeros(len(q))
            g[ok] = self.dem[r[ok], c[ok]]
            self._seen[key] = bool((g < q[:, 2] - 40.0).all())
        return self._seen[key]

    def visible(self, p, i):
        """Share of nearby frames (about half a second either side) with a clear line of sight."""
        n = len(self.path.t)
        js = [min(max(i + d, 0), n - 1) for d in range(-15, 16, 3)]
        return float(np.mean([self._clear(p, j) for j in js]))

    def draw(self, rgb, i, w, h):
        S = h / 1080
        t = self.path.t[i]
        im = Image.fromarray(rgb).convert("RGBA")
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        fm = font("DMMono-Medium", 24 * S)
        fi = font("LibreBaskerville-Italic", 19 * S)
        eye, aim, fov = self.path.eye[i], self.path.aim[i], float(self.path.fov[i])
        for name, sub, p, t0, t1, lift in self.labels:
            a = ease((t - t0) / 1.0) * (1 - ease((t - t1) / 1.0))
            if a <= 0:
                continue
            a *= ease(self.visible(p, i))
            if a <= 0.02:
                continue
            px, py, dist = project(p, eye, aim, fov, w, h)
            if not np.isfinite(px[0]) or not (40 < px[0] < w - 40 and 60 < py[0] < h - 40):
                continue
            al = int(255 * a)
            X, Y = px[0], py[0]
            stem = 46 * S * lift
            d.line([(X, Y), (X, Y - stem)], fill=(255, 255, 255, int(al * 0.85)), width=max(1, int(2 * S)))
            d.ellipse([X - 4 * S, Y - 4 * S, X + 4 * S, Y + 4 * S], fill=(255, 255, 255, al))
            top = Y - stem - 6 * S
            if sub:
                d.text((X, top), sub, font=fi, fill=(253, 214, 140, al), anchor="ms",
                       stroke_width=max(1, int(3 * S)), stroke_fill=(10, 24, 40, int(al * 0.8)))
                top -= 30 * S
            d.text((X, top), name.upper(), font=fm, fill=(255, 255, 255, al), anchor="ms",
                   stroke_width=max(1, int(3 * S)), stroke_fill=(10, 24, 40, int(al * 0.8)))
        # captions, lower left: only the strongest one at a time, so two never overlap
        cap = [(ease((t - t0) / 1.0) * (1 - ease((t - t1) / 1.0)), text) for text, t0, t1 in self.captions]
        cap = [max(cap)] if cap and max(cap)[0] > 0 else []
        for ca, text in cap:
            al = int(255 * ca)
            x0, y0 = 80 * S, h - 120 * S
            d.line([(x0, y0 - 18 * S), (x0 + 120 * S, y0 - 18 * S)], fill=GOLD + (al,), width=max(2, int(3 * S)))
            for k, line in enumerate(text.split("\n")):
                f = font("DMMono-Medium", 24 * S) if k == 0 else font("LibreBaskerville-Italic", 22 * S)
                col = (255, 255, 255, al) if k == 0 else (240, 232, 214, al)
                d.text((x0, y0 + k * 36 * S), line, font=f, fill=col,
                       stroke_width=max(1, int(2 * S)), stroke_fill=(10, 24, 40, int(al * 0.7)))
        # opening title
        ta = ease((t - 0.6) / 1.2) * (1 - ease((t - 6.5) / 1.4))
        if ta > 0:
            al = int(255 * ta)
            ft = font("PlayfairDisplay-Black", 96 * S)
            fs = font("DMMono-Regular", 26 * S)
            x0, y0 = 90 * S, 110 * S
            d.text((x0, y0), "To Have and Have Not", font=ft, fill=(255, 255, 255, al),
                   stroke_width=max(1, int(2 * S)), stroke_fill=(10, 24, 40, int(al * 0.5)))
            d.line([(x0 + 4 * S, y0 + 132 * S), (x0 + 230 * S, y0 + 132 * S)], fill=GOLD + (al,), width=max(2, int(4 * S)))
            d.text((x0 + 4 * S, y0 + 150 * S), "HARRY MORGAN’S SEA  ·  HAVANA TO KEY WEST  ·  AFTER HEMINGWAY, 1937", font=fs,
                   fill=(255, 255, 255, al), stroke_width=max(1, int(2 * S)), stroke_fill=(10, 24, 40, int(al * 0.6)))
        # credit at the very end
        ca = ease((t - (self.path.t[-1] - 3.0)) / 1.0)
        if ca > 0:
            al = int(255 * ca)
            d.text((w - 40 * S, h - 36 * S), "NOAA ETOPO 2022 & CUDEM lidar · Copernicus DEM · NASA JPL MUR SST · Sentinel-2 · USDA NAIP · forge3d · brooksgroves.com",
                   font=font("DMMono-Regular", 20 * S), fill=(255, 255, 255, al), anchor="rs",
                   stroke_width=max(1, int(2 * S)), stroke_fill=(10, 24, 40, int(al * 0.6)))
        return np.asarray(Image.alpha_composite(im, lay).convert("RGB"))


def uv(left, top, right, bottom):
    W, H = config.RIGHT - config.LEFT, config.TOP - config.BOTTOM
    return ((left - config.LEFT) / W, (config.TOP - top) / H, (right - config.LEFT) / W, (config.TOP - bottom) / H)


def setup(viewer, overlays, sun, pbr, first_cam, background=None):
    for k, (name, png, ext) in enumerate(overlays):
        viewer.load_overlay(name, png, extent=ext, z_order=k, preserve_colors=False)
    viewer.send_ipc({"cmd": "set_terrain_sun", "azimuth_deg": float(sun.azimuth),
                     "elevation_deg": float(sun.elevation), "intensity": SUN_INTENSITY})
    viewer.send_ipc({"cmd": "set_terrain_pbr", **pbr})
    terr = dict(TERRAIN)
    if background is not None:
        terr["background"] = background
    viewer.send_ipc({"cmd": "set_terrain", **terr})
    viewer.send_ipc(first_cam)
    time.sleep(2.0)


def scene_weights(path) -> dict:
    """Per scene, per frame: how much of the close-up to use (0..1, eased in and out)."""
    kt = np.asarray(path.key_t)
    at = lambda k: float(np.interp(k, np.arange(len(kt)), kt))   # noqa: E731
    t = path.t
    out = {}
    for name, (a0, a1, b0, b1) in flight.SCENE_KEYS.items():
        if not config.scene_path(name, "graded").exists():
            print(f"(no close-up for {name})")
            continue
        win = np.ones_like(t)
        if a0 is not None:
            win *= np.array([ease((x - at(a0)) / max(at(a1) - at(a0), 1e-3)) for x in t])
        if b0 is not None:
            win *= 1 - np.array([ease((x - at(b0)) / max(at(b1) - at(b0), 1e-3)) for x in t])
        out[name] = win
    return out


def render(frames, path, dem, w, h, lite, out_for):
    min_h = float(dem.min())
    sun = f3d.sun_position_utc(*config.SUN_LATLON, *config.SUN_UTC)
    print(f"Sun: azimuth {sun.azimuth:.0f} deg, {sun.elevation:.0f} deg up")
    pbr = dict(PBR, **LITE) if lite else dict(PBR)
    ov = Overlay(path, dem)
    config.OUT.mkdir(parents=True, exist_ok=True)
    snap = config.OUT / "_frame.png"
    held = config.OUT / "_big"
    held.mkdir(exist_ok=True)
    weights = scene_weights(path)
    close = {i: [(n, float(wt[i])) for n, wt in weights.items() if wt[i] > 0.002] for i in frames}
    n_close = sum(len(v) for v in close.values())
    total, done = len(frames) + n_close, [0]
    start = time.perf_counter()

    def tick(i, what):
        done[0] += 1
        el = time.perf_counter() - start
        print(f"  {done[0]}/{total}  ({path.t[i]:.1f} s {what})  ~{el / done[0] * (total - done[0]) / 60:.0f} min left",
              flush=True)

    def deliver(n, i, raw):
        out_for(n, i, ov.draw(finish(raw, path.eye[i], path.aim[i], float(path.fov[i])), i, w, h))

    big = [("base", config.BASE_GRADED, uv(config.LEFT, config.TOP, config.RIGHT, config.BOTTOM))]
    for name, *b in config.DETAILS:
        g = config.graded(config.detail_path(name))
        if g.exists():
            big.append((f"detail_{name}", g, uv(*config.detail_box(*b))))
    viewer = open_viewer(config.OUT / "viewer.log", width=w, height=h, terrain_path=str(config.DEM_VIEW),
                         fov_deg=flight.FOV, title="Florida Straits")
    try:
        i = frames[0]
        setup(viewer, big, sun, pbr, camera(path.eye[i], path.aim[i], min_h, path.fov[i]))
        for n, i in enumerate(frames):
            viewer.send_ipc(camera(path.eye[i], path.aim[i], min_h, path.fov[i]))
            viewer.snapshot(snap, w, h)
            raw = np.asarray(Image.open(snap).convert("RGB"))
            if close[i]:
                Image.fromarray(raw).save(held / f"{i:05d}.png")
            else:
                deliver(n, i, raw)
            tick(i, "straits")
    finally:
        viewer.close()
    order = {i: n for n, i in enumerate(frames)}
    for name in weights:
        todo = [i for i in frames if any(nm == name for nm, _ in close[i])]
        if not todo:
            continue
        with rasterio.open(config.scene_path(name, "dem")) as src:
            smin = float(src.read(1).min())
        viewer = open_viewer(config.OUT / f"viewer_{name}.log", width=w, height=h,
                             terrain_path=str(config.scene_path(name, "view")), fov_deg=flight.FOV, title=name)
        try:
            i = todo[0]
            setup(viewer, [(name, config.scene_path(name, "graded"), (0.0, 0.0, 1.0, 1.0))], sun, pbr,
                  camera(path.eye[i], path.aim[i], smin, path.fov[i]), background=MAGENTA)
            for i in todo:
                viewer.send_ipc(camera(path.eye[i], path.aim[i], smin, path.fov[i]))
                viewer.snapshot(snap, w, h)
                near = np.asarray(Image.open(snap).convert("RGB"))
                bigraw = np.asarray(Image.open(held / f"{i:05d}.png").convert("RGB"))
                wt = dict(close[i])[name]
                deliver(order[i], i, blend_scene(bigraw, near, wt))
                (held / f"{i:05d}.png").unlink(missing_ok=True)
                tick(i, name)
        finally:
            viewer.close()
    snap.unlink(missing_ok=True)


def encode(frames: Path, out: Path, n_frames: int) -> int:
    ff = shutil.which("ffmpeg") or "ffmpeg"
    nums = sorted(int(p.stem.split("_")[1]) for p in frames.glob("frame_*.jpg"))
    if nums != list(range(n_frames)):
        missing = sorted(set(range(n_frames)) - set(nums))
        print(f"{len(nums)} of {n_frames} frames; missing {missing[:20]}")
        return 1
    cmd = [ff, "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", str(frames / "frame_%05d.jpg"),
           "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)]
    if subprocess.run(cmd).returncode:
        return 1
    print(f"wrote {out} ({out.stat().st_size / 1e6:.1f} MB)")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--stills", type=str, help="comma-separated seconds")
    ap.add_argument("--size", default="1920x1080")
    ap.add_argument("--lite", action="store_true")
    ap.add_argument("--frames-dir", type=str)
    ap.add_argument("--chunk", type=int, default=0)
    ap.add_argument("--chunks", type=int, default=1)
    ap.add_argument("--encode", type=str)
    ap.add_argument("--out", type=str)
    a = ap.parse_args()
    w, h = map(int, a.size.lower().split("x"))

    with rasterio.open(config.DEM) as src:
        dem = src.read(1)
    path = flight.plan(dem)
    n_frames = len(path.t)
    if a.encode:
        config.OUT.mkdir(parents=True, exist_ok=True)
        return encode(Path(a.encode), Path(a.out) if a.out else config.VIDEO, n_frames)
    for p in (config.DEM, config.DEM_VIEW, config.BASE_GRADED):
        if not p.exists():
            print(f"Missing {p.name}. Run fetch_data.py, then prep.py")
            return 1
    flight.report(path)
    if a.stills:
        frames = [min(int(round(float(s) * FPS)), n_frames - 1) for s in a.stills.split(",")]
        d = config.OUT / "stills"
        d.mkdir(parents=True, exist_ok=True)
        render(frames, path, dem, w, h, a.lite,
               lambda n, i, rgb: Image.fromarray(rgb).save(d / f"still_{path.t[i]:05.1f}s.png"))
        return 0
    fd = Path(a.frames_dir or (config.OUT / "frames"))
    fd.mkdir(parents=True, exist_ok=True)
    lo, hi = n_frames * a.chunk // a.chunks, n_frames * (a.chunk + 1) // a.chunks
    todo = [i for i in range(lo, hi) if not (fd / f"frame_{i:05d}.jpg").exists()]
    print(f"chunk {a.chunk + 1}/{a.chunks}: frames {lo}-{hi - 1}, {len(todo)} to render")
    if not todo:
        return 0

    def save(n, i, rgb):
        tmp = fd / f"frame_{i:05d}.part.jpg"
        Image.fromarray(rgb).save(tmp, quality=95)
        tmp.replace(fd / f"frame_{i:05d}.jpg")
    render(todo, path, dem, w, h, a.lite, save)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (TimeoutError, f3d.viewer.ViewerError) as err:
        log = config.OUT / "viewer.log"
        print(f"\nThe viewer stopped answering ({err}).")
        if log.exists():
            print("\n".join("  " + s for s in log.read_text(encoding="utf-8", errors="replace").splitlines()[-25:]))
        sys.exit(1)
