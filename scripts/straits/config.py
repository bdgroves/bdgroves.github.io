"""Shared settings for the Florida Straits / To Have and Have Not film."""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
OUT = ROOT / "out"
FONTS = ROOT / "fonts"

CRS = "EPSG:32617"             # WGS 84 / UTM zone 17N, metres

# Havana to Key West and up the Keys to the Matecumbes: Harry Morgan's sea, with room around it.
WEST, EAST = -83.15, -80.45
SOUTH, NORTH = 22.90, 25.15
DEM_RES = 50.0                 # metres. ETOPO 2022 is ~460 m, but the viewer drapes the colour at the
                               # terrain grid's size, so a fine grid is what keeps the imagery sharp
EXAG = 2.0                     # vertical exaggeration, baked into the DEM (the straits are ~1,800 m deep)
BASE_RES = 100.0               # metres, the whole-map colour layer

DEM_RAW = DATA / "etopo_raw_50m.tif"    # metres, sea floor negative
DEM = DATA / "straits_dem.tif"          # exaggerated, sea level at 0: the flight and the labels use it
DEM_VIEW = DATA / "straits_dem_view.tif"  # the same, lifted so its lowest point is 0: what the viewer loads
SST = DATA / "sst.npz"                  # satellite sea-surface temperature, a week's mean
BASE = DATA / "base.png"                # Sentinel-2 at 100 m (gaps are transparent)
BASE_GRADED = DATA / "base_graded.png"  # land, reefs, drained sea floor and the Gulf Stream

# Detail patches at Sentinel-2's own 10 m, laid over the base where the camera comes close.
# (name, west, south, east, north)
DETAILS = [
    ("keywest", -81.835, 24.535, -81.735, 24.590),
    ("havana", -82.420, 23.085, -82.170, 23.190),
    ("womankey", -82.030, 24.495, -81.925, 24.555),
]

# Close-up scenes: the viewer drapes its colour at the terrain grid's own size, so the whole-straits
# map can never be sharper than 50 m. Where the camera comes low, each frame is also rendered from a
# small terrain of its own at 6 m and laid over the big one (whose render fills in past its edges).
# (name, west, south, east, north, metres per pixel)
SCENES = [
    ("keywest", -82.060, 24.420, -81.700, 24.640, 6.0),   # Key West, the flats, Woman Key
    ("havana", -82.480, 23.040, -82.150, 23.250, 6.0),    # Havana to Bacuranao
]
SCENE_FEATHER = 1500.0         # metres: each scene eases into the big map's terrain and colour at its edges

# Elevation for the close-ups.
#   Key West: NOAA NCEI CUDEM, the continuously updated topobathy DEM at 1/9 arc-second (~3 m), built
#   from NOAA's topobathy lidar surveys; gaps filled from NOAA NGS's 2016 Key West topobathy lidar DEM.
#   Havana: Copernicus GLO-30 (30 m) on land, ETOPO below the sea.
CUDEM = "https://chs.coast.noaa.gov/htdata/raster2/elevation/NCEI_ninth_Topobathy_2014_8483/FL/"
CUDEM_TILES = ["ncei19_n24x75_w082x25_2022v1.tif", "ncei19_n24x75_w082x00_2022v1.tif",
               "ncei19_n24x75_w081x75_2022v1.tif"]
NGS_KEYWEST = ("https://chs.coast.noaa.gov/htdata/raster2/elevation/NGS_FL_key_west_DEM_2016_6366/"
               "2016_key_west_mosaic_m6366.tif")
COP30 = ("https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N23_00_W083_00_DEM/"
         "Copernicus_DSM_COG_10_N23_00_W083_00_DEM.tif")
NAIP_SCENES = {"keywest"}      # USDA NAIP aerial photos (0.6 m) on the land, where they exist


def scene(name):
    for s in SCENES:
        if s[0] == name:
            return s
    raise KeyError(name)


def scene_grid(name):
    """(left, top, width px, height px, res) of a close-up scene's grid in CRS metres."""
    from rasterio.warp import transform_bounds
    _, w_, s_, e_, n_, res = scene(name)
    l, b, r, t = transform_bounds("EPSG:4326", CRS, w_, s_, e_, n_)
    left, top = round(l / 60) * 60, round(t / 60) * 60
    return left, top, int((r - left) // res), int((top - b) // res), res


def scene_path(name, kind):
    """kind: raw (metres, sea floor negative), dem (exaggerated), view (lifted to 0), s2, naip, graded."""
    ext = {"raw": "tif", "dem": "tif", "view": "tif", "s2": "png", "naip": "png", "graded": "png"}[kind]
    kind = {"s2": "s2pool"}.get(kind, kind)      # one median over every tile's passes (no tile seams)
    return DATA / f"scene_{name}_{kind}.{ext}"


# Winter and spring, the dry season, when Hemingway's Key West chapters are set.
IMAGE_WINDOWS = [("2024-12-01", "2025-04-30"), ("2025-11-15", "2026-04-30")]
MAX_CLOUD = 40
PER_TILE = 12                  # clearest passes kept per Sentinel-2 tile

# Late afternoon over the straits, December 10, 2026 (our day in Key West), 4:30 pm EST.
SUN_UTC = (2026, 12, 10, 21, 30, 0)
SUN_LATLON = (24.0, -81.8)

VIDEO = OUT / "straits_film.mp4"


def grid(res: float = DEM_RES):
    """(left, top, width px, height px) of a grid in CRS metres. The map is a whole number of
    200 m blocks, so the 50 m terrain and the 100 m colour layer share the same edges."""
    from rasterio.warp import transform_bounds
    l, b, r, t = transform_bounds("EPSG:4326", CRS, WEST, SOUTH, EAST, NORTH)
    left, top = round(l / 1000) * 1000, round(t / 1000) * 1000
    w200, h200 = int((r - left) // 200), int((top - b) // 200)
    return left, top, int(w200 * 200 / res), int(h200 * 200 / res)


def bounds():
    left, top, w, h = grid()
    return left, top, left + w * DEM_RES, top - h * DEM_RES


def detail_box(west, south, east, north):
    """A detail patch snapped to 10 m inside the map: (left, top, right, bottom)."""
    from rasterio.warp import transform_bounds
    l, b, r, t = transform_bounds("EPSG:4326", CRS, west, south, east, north)
    return round(l / 10) * 10, round(t / 10) * 10, round(r / 10) * 10, round(b / 10) * 10


def detail_path(name):
    return DATA / f"detail_{name}.png"


def graded(path: Path) -> Path:
    return path.with_name(path.stem + "_graded.png")


LEFT, TOP, RIGHT, BOTTOM = bounds()
