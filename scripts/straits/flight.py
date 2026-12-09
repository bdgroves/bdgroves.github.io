"""The flight across the Florida Straits: where the camera is and what it looks at, every frame.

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

LANDMARK = (24.5550, -81.8000, 0)            # Key West, for the map

# Altitudes are in the film's exaggerated metres (x2): sea level stays 0, the drained floor of the
# straits sits near -3,600.
# (eye (lat, lon, alt), aim (lat, lon, alt), speed through this point m/s, lens fov deg, note)
KEYS = [
    # 1. Havana: over the old city at the harbour mouth, the Morro across the channel.
    ((23.0850, -82.3900, 3200), (23.1480, -82.3560, 0), 950, 40, "Havana"),
    ((23.1180, -82.3700, 1300), (23.1500, -82.3500, 0), 850, 44, "Old Havana, the harbour mouth"),
    # 2. Out of the harbour and east along the coast toward Cojimar and Bacuranao.
    ((23.1750, -82.3300, 1800), (23.1600, -82.2200, 0), 1500, 46, "east along the coast"),
    # 3. Down into the drained straits: the channel the Gulf Stream runs through.
    ((23.4500, -82.1500, 2500), (24.0000, -81.8500, -3600), 4000, 50, "into the straits"),
    ((23.9000, -81.9000, -1500), (24.4500, -81.8200, 0), 4000, 50, "across the Gulf Stream"),
    # 4. Up the reef wall at Sand Key and in up the ship channel to Key West.
    ((24.3800, -81.8800, 900), (24.5400, -81.8000, 0), 1500, 46, "Sand Key, the reef"),
    ((24.5050, -81.8250, 1600), (24.5530, -81.8060, 0), 650, 46, "up the ship channel"),
    # 5. A slow tour of Key West: Fort Taylor, the Navy Yard and Mallory Square; east along the south
    #    shore over Old Town (Whitehead and Duval); round to Garrison Bight and the old fishing docks.
    ((24.5360, -81.8230, 1500), (24.5585, -81.8045, 0), 420, 46, "the Navy Yard and Mallory Square"),
    ((24.5370, -81.7920, 1500), (24.5545, -81.8030, 0), 420, 46, "Old Town from the south shore"),
    ((24.5660, -81.7750, 1600), (24.5625, -81.7985, 0), 480, 46, "Garrison Bight"),
    ((24.5850, -81.8120, 1900), (24.5480, -81.8600, 0), 950, 44, "out over the Gulf side"),
    # 6. West over the flats to Woman Key, where Harry hides in the mangroves in Part Two.
    ((24.5450, -81.9000, 1300), (24.5243, -81.9737, 0), 1700, 44, "Woman Key"),
    # 7. Up and back: the whole sea, Havana to the Matecumbes.
    ((25.1000, -82.4000, 42000), (23.8500, -81.7000, -2500), 5200, 42, "the whole sea"),
    ((25.1500, -82.4500, 46000), (23.8000, -81.6800, -2500), 0, 40, "hold"),
]
# Place names that fade in while the camera is near:
# (name, second line, lat, lon, from key, to key)
LABELS = [
    # Part One: Havana
    ("Pearl of San Francisco", "the caf\u00e9 where the book opens", 23.1380, -82.3497, 0, 2),
    ("Morro Castle", "", 23.1500, -82.3564, 0, 2),
    ("Coj\u00edmar", "later, The Old Man and the Sea", 23.1670, -82.2960, 1, 3),
    ("Bacuranao", "Mr. Sing's twelve men", 23.1530, -82.2280, 2, 3),
    # Part Two: the liquor run
    ("Sand Key light", "Parts Two and Three", 24.4539, -81.8775, 4, 6),
    # Key West, on the tour
    ("Fort Zachary Taylor", "", 24.5457, -81.8107, 6.45, 7),
    ("Navy Yard", "the Queen Conch towed in", 24.5525, -81.8090, 6.45, 8, 0.8),
    ("Mallory Square", "cruise ships and sunsets", 24.5597, -81.8076, 6.45, 6.8, 1.2),
    ("The bank", "Front & Duval", 24.5602, -81.8063, 7, 8, 2.8),
    ("Freddy's", "Sloppy Joe's, 428 Greene St", 24.5592, -81.8054, 7, 9, 1.7),
    ("Hemingway House", "907 Whitehead St", 24.5512, -81.8006, 7, 9, 1.3),
    ("Southernmost Point", "90 miles to Cuba", 24.5466, -81.7975, 8, 9),
    ("Key West Bight", "the fishing docks", 24.5612, -81.8003, 8, 9.4, 1.2),
    ("Garrison Bight", "Harry runs for harbour", 24.5680, -81.7920, 8, 10, 1.8),
    ("Woman Key", "Harry hides in the mangroves", 24.5243, -81.9737, 10, 12),
    # the whole sea
    ("Havana", "", 23.1380, -82.3600, 12, 13),
    ("Key West", "", 24.5550, -81.7900, 12, 13),
    ("Lower Matecumbe", "the veterans' camps, 1935", 24.8540, -80.7340, 12, 13),
]
# Captions in the lower left: (text, from key, to key); the first line is the headline.
CAPTIONS = [
    ("PART ONE  \u00b7  SPRING\nHavana, the caf\u00e9, and the night run from Bacuranao", 1, 3),
    ("THE GULF STREAM\nthe warmest water, from NASA\u2019s satellite sea temperatures", 3, 5),
    ("PART TWO  \u00b7  FALL\nthe liquor run: Sand Key light, Woman Key, Garrison Bight", 5, 6),
    ("KEY WEST, 1934\nbroke, and handed over to a federal relief administrator", 6, 7),
    ("PART THREE  \u00b7  WINTER\nFreddy\u2019s bar, the bank, the yachts and the vets", 7, 9),
    ("PART TWO  \u00b7  FALL\nHarry lies up in the mangroves at Woman Key", 10, 11),
    ("THE STRAITS\nHavana to Key West is about 100 miles of open water", 12, 13),
]
# Close-up scenes (config.SCENES) and when to use them, as fractional keyframe numbers:
# (ease in from, fully in at, ease out from, gone at); None = from the start / to the end.
SCENE_KEYS = {
    "havana": (None, None, 2.45, 2.70),
    "keywest": (4.65, 5.00, 11.25, 11.45),
}
HOLD_S = 4.0
FPS = 30
MIN_CLEARANCE = 350.0          # film metres above the highest ground within LOOK_RADIUS of the eye
LOOK_RADIUS = 600.0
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
    step = 1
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
    d.text((x - 20, y + 6), "Key West", fill=(255, 120, 200))
    img.save(path)
    print(f"wrote {path}")


def main() -> int:
    import rasterio
    dem = None
    src_path = config.DEM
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
