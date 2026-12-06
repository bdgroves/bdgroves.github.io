"""The flight over Saint Lucia: where the camera is and what it looks at, every frame.

The path is a handful of keyframes (a time, an eye point and an aim point, each
as latitude, longitude and altitude in metres). The eye follows a smooth spline
through its points at a speed that changes smoothly between keyframes; the aim
glides between its points the same way. Nothing here needs the viewer, so

    python flight.py

draws the flight over the terrain (out/flight_map.png) and prints the speed and
the height above the ground along the way.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np
from scipy import ndimage
from scipy.interpolate import PchipInterpolator

import config

LANDMARK = (13.8106, -61.0656, 798)        # Gros Piton, for the map

# (eye (lat, lon, alt m), aim (lat, lon, alt m), speed through this point m/s, lens fov deg, note)
# Times come from the speeds: each stretch takes its length / the average of its two speeds.
KEYS = [
    # 1. Low over the Caribbean south-west of the Pitons, flying straight at the gap between them.
    ((13.7900, -61.1300, 420), (13.8225, -61.0660, 380), 190, 38, "Off the Pitons"),
    ((13.8120, -61.0960, 360), (13.8230, -61.0620, 330), 200, 42, "Gros and Petit Piton"),
    # 2. Between the Pitons, over Sugar Beach, the spires on either side and above the camera.
    ((13.8225, -61.0700, 290), (13.8300, -61.0500, 260), 170, 48, "between the Pitons"),
    # 3. East behind Petit Piton through the low saddle toward the Sulphur Springs, then up over
    #    the Soufriere valley toward Mount Gimie.
    ((13.8270, -61.0570, 340), (13.8400, -61.0420, 330), 210, 48, "behind Petit Piton"),
    ((13.8500, -61.0500, 650), (13.8650, -61.0150, 600), 420, 46, "Soufriere"),
    # 4. North up the west coast, offshore, past Anse La Raye to Marigot Bay.
    ((13.9050, -61.0950, 950), (13.9660, -61.0250, 60), 1100, 48, "west coast"),
    ((13.9560, -61.0560, 620), (13.9665, -61.0255, 10), 650, 42, "Marigot Bay"),
    # 5. Castries harbour, where the cruise ships tie up.
    ((13.9960, -61.0330, 820), (14.0110, -60.9890, 10), 700, 44, "Castries"),
    # 6. Rodney Bay and Pigeon Island at the north end.
    ((14.0560, -61.0050, 900), (14.0880, -60.9620, 20), 850, 44, "Rodney Bay, Pigeon Island"),
    # 7. Up and back for the whole island, looking south to the Pitons on the horizon.
    ((14.1700, -60.9850, 3800), (13.8800, -61.0200, 300), 1300, 40, "the whole island"),
    ((14.1850, -60.9880, 4300), (13.8500, -61.0300, 350), 0, 38, "hold"),
]
# Place names that fade in while the camera is near (name, lat, lon, from key, to key);
# each sits just above the ground under it, so summits are taken from the DEM.
LABELS = [
    ("Gros Piton", 13.8106, -61.0656, 1, 4),
    ("Petit Piton", 13.8337, -61.0645, 1, 4),
    ("Soufriere", 13.8566, -61.0567, 4, 5),
    ("Sulphur Springs", 13.8357, -61.0487, 3, 5),
    ("Mount Gimie", 13.8635, -61.0110, 4, 5),
    ("Marigot Bay", 13.9665, -61.0255, 5, 7),
    ("Castries", 14.0101, -60.9875, 6, 8),
    ("Rodney Bay", 14.0780, -60.9520, 7, 9),
    ("Pigeon Island", 14.0935, -60.9647, 7, 9),
    ("The Pitons", 13.8106, -61.0656, 9, 10),
]
HOLD_S = 4.0
FPS = 30
MIN_CLEARANCE = 110.0          # metres above the highest ground within LOOK_RADIUS of the eye
LOOK_RADIUS = 200.0
FOV = 44.0


def to_utm(lat, lon):
    from rasterio.warp import transform
    xs, ys = transform("EPSG:4326", config.CRS, list(np.atleast_1d(lon)), list(np.atleast_1d(lat)))
    return np.array(xs), np.array(ys)


def catmull_rom(points: np.ndarray, samples: int = 400) -> np.ndarray:
    """Uniform Catmull-Rom through the points; `samples` per segment, keyframe k at index k*samples."""
    p = np.vstack([points[0], points, points[-1]])
    t = np.linspace(0.0, 1.0, samples, endpoint=False)[:, None]
    seg = [0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2
                  + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)
           for p0, p1, p2, p3 in zip(p[:-3], p[1:-2], p[2:-1], p[3:])]
    return np.vstack(seg + [points[-1:]])


@dataclass
class Flight:
    t: np.ndarray        # seconds, per frame
    eye: np.ndarray      # (n, 3) easting, northing, altitude
    aim: np.ndarray      # (n, 3)
    fov: np.ndarray      # lens, degrees
    clearance: np.ndarray
    speed: np.ndarray    # m/s along the path
    lifted: float        # most the clearance check had to raise the path, metres
    key_t: np.ndarray    # when the camera passes each keyframe, seconds


def ground_max(dem: np.ndarray) -> np.ndarray:
    k = max(1, int(round(LOOK_RADIUS / config.DEM_RES)))
    return ndimage.maximum_filter(dem, size=2 * k + 1)


def sample(grid: np.ndarray, x: np.ndarray, y: np.ndarray) -> np.ndarray:
    col = (x - config.LEFT) / config.DEM_RES - 0.5
    row = (config.TOP - y) / config.DEM_RES - 0.5
    return ndimage.map_coordinates(grid, [row, col], order=1, mode="nearest")


def key_times(s_k: np.ndarray) -> np.ndarray:
    v = np.array([k[2] for k in KEYS], dtype=float)
    seg = np.diff(s_k) / np.maximum((v[:-1] + v[1:]) / 2, 20.0)
    return np.concatenate([[0.0], np.cumsum(seg)])


def plan(dem: np.ndarray | None = None, fps: int = FPS) -> Flight:
    ex, ey = to_utm([k[0][0] for k in KEYS], [k[0][1] for k in KEYS])
    ax, ay = to_utm([k[1][0] for k in KEYS], [k[1][1] for k in KEYS])
    eye_k = np.column_stack([ex, ey, [k[0][2] for k in KEYS]])
    aim_k = np.column_stack([ax, ay, [k[1][2] for k in KEYS]])

    samples = 400
    dense = catmull_rom(eye_k, samples)
    arc = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(dense, axis=0), axis=1))])
    s_k = arc[np.arange(len(KEYS)) * samples]
    times = key_times(s_k)
    # the hold: one more key at the same place, HOLD_S later
    times = np.append(times, times[-1] + HOLD_S)
    s_k = np.append(s_k, s_k[-1])
    aim_k = np.vstack([aim_k, aim_k[-1]])
    fov_k = np.array([k[3] for k in KEYS] + [KEYS[-1][3]], dtype=float)
    s_of_t = PchipInterpolator(times, s_k)            # smooth, never runs backwards

    n = int(round(times[-1] * fps)) + 1
    t = np.arange(n) / fps
    s = s_of_t(t)
    eye = np.column_stack([np.interp(s, arc, dense[:, j]) for j in range(3)])
    # where the path has a repeated point (a hold), arc length stalls: hold the eye there
    aim = np.column_stack([PchipInterpolator(times, aim_k[:, j])(t) for j in range(3)])
    fov = PchipInterpolator(times, fov_k)(t)
    speed = np.abs(s_of_t(t, 1))

    lifted = 0.0
    clear = np.full(n, np.nan)
    if dem is not None:
        top = sample(ground_max(dem), eye[:, 0], eye[:, 1])
        need = np.maximum(0.0, top + MIN_CLEARANCE - eye[:, 2])
        if need.max() > 0:
            # raise smoothly: spread each lift over a couple of seconds either side
            lift = ndimage.maximum_filter1d(need, size=2 * fps + 1)
            lift = ndimage.gaussian_filter1d(lift, fps * 0.8)
            lift = np.maximum(lift, need)
            eye[:, 2] += lift
            lifted = float(lift.max())
        clear = eye[:, 2] - sample(dem, eye[:, 0], eye[:, 1])
    return Flight(t, eye, aim, fov, clear, speed, lifted, times)


def camera(eye: np.ndarray, aim: np.ndarray, min_h: float, fov: float = FOV) -> dict:
    """The viewer's orbit camera (target, distance, angles) for an eye looking at an aim point.
    Viewer world: x = easting, y = height above the DEM minimum, z = -northing."""
    def world(p):
        return np.array([p[0], p[2] - min_h, -p[1]])
    e, a = world(eye), world(aim)
    off = e - a
    r = float(np.linalg.norm(off))
    return {"cmd": "set_terrain_camera", "phi_deg": math.degrees(math.atan2(off[2], off[0])),
            "theta_deg": math.degrees(math.acos(np.clip(off[1] / r, -1, 1))), "radius": r,
            "fov_deg": fov, "target": [float(v) for v in a]}


def report(f: Flight) -> None:
    print(f"{len(f.t)} frames, {f.t[-1]:.0f} s at {FPS} fps")
    for t0, k in zip(f.key_t, KEYS):
        i = min(int(round(t0 * FPS)), len(f.t) - 1)
        c = f"{f.clearance[i]:5.0f} m up" if np.isfinite(f.clearance[i]) else ""
        print(f"  {t0:5.1f} s  {k[4]:<22} {f.speed[i]:5.0f} m/s  lens {f.fov[i]:3.0f}  {c}")
    if np.isfinite(f.clearance).any():
        i = int(np.nanargmin(f.clearance))
        print(f"  lowest: {f.clearance[i]:.0f} m above the ground at {f.t[i]:.1f} s; "
              f"path raised by up to {f.lifted:.0f} m to clear the terrain")


def draw_map(f: Flight, dem: np.ndarray, path) -> None:
    """Hillshade with the flight drawn on: eye track coloured by time, aim lines every 2 s."""
    from PIL import Image, ImageDraw
    step = 4
    z = dem[::step, ::step].astype(np.float64)
    gy, gx = np.gradient(z, config.DEM_RES * step)
    az, el = np.radians(315), np.radians(40)
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)
    shade = np.sin(el) * np.cos(slope) + np.cos(el) * np.sin(slope) * np.cos(az - aspect)
    zn = (z - z.min()) / (z.max() - z.min())
    base = np.clip(0.25 + 0.6 * shade, 0, 1)[..., None] * (0.55 + 0.45 * zn[..., None]) * np.array([235, 230, 220])
    img = Image.fromarray(base.astype(np.uint8)).convert("RGB")
    d = ImageDraw.Draw(img)

    def px(x, y):
        return ((x - config.LEFT) / (config.DEM_RES * step), (config.TOP - y) / (config.DEM_RES * step))

    n = len(f.t)
    for i in range(0, n, max(1, FPS * 2)):
        d.line([px(*f.eye[i, :2]), px(*f.aim[i, :2])], fill=(255, 255, 255), width=1)
    for i in range(n - 1):
        u = i / max(n - 1, 1)
        col = (int(255 * u), int(80 + 100 * (1 - u)), int(255 * (1 - u)))
        d.line([px(*f.eye[i, :2]), px(*f.eye[i + 1, :2])], fill=col, width=3)
    for t0, k in zip(f.key_t, KEYS):
        note = k[4]
        i = min(int(round(t0 * FPS)), n - 1)
        x, y = px(*f.eye[i, :2])
        d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(255, 255, 0))
        d.text((x + 6, y - 6), f"{t0:g}s {note}", fill=(255, 255, 0))
    hx, hy = to_utm(LANDMARK[0], LANDMARK[1])
    x, y = px(hx[0], hy[0])
    d.text((x - 20, y + 6), "Gros Piton", fill=(255, 120, 200))
    img.save(path)
    print(f"wrote {path}")


def main() -> int:
    import rasterio
    dem = None
    src_path = config.DEM_PEAKS if config.DEM_PEAKS.exists() else config.DEM
    if src_path.exists():
        with rasterio.open(src_path) as src:
            dem = src.read(1)
    f = plan(dem)
    report(f)
    if dem is not None:
        config.OUT.mkdir(parents=True, exist_ok=True)
        draw_map(f, dem, config.OUT / "flight_map.png")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
