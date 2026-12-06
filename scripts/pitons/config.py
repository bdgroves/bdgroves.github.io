"""Shared settings for the Saint Lucia / Pitons flyover."""
from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
OUT = ROOT / "out"
FONTS = ROOT / "fonts"

CRS = "EPSG:32620"             # WGS 84 / UTM zone 20N, metres (Sentinel-2's own grid here)

# The whole island with sea all round, and room to the north for the closing pull-back.
WEST, EAST = -61.20, -60.80
SOUTH, NORTH = 13.66, 14.24
DEM_RES = 12.0                 # metres; the source is the 30 m Copernicus DEM
IMAGE_RES = 10.0               # Sentinel-2 native
IMAGE_TILES = 4                # four north-to-south strips, to keep each texture a sensible size

DEM = DATA / "stlucia_dem_12m.tif"
SEA = DATA / "sea_mask.png"    # 255 = open sea (DEM grid)
DEM_PEAKS = DATA / "stlucia_dem_peaks.tif"   # the DEM with surveyed summit heights restored (prep.py)

# A 30 m model blunts narrow spires: Petit Piton comes out at ~444 m against 743 m surveyed.
# prep.py stretches each peak's relief above `base` so its top meets the surveyed height,
# fading to no change at `radius` metres from the summit.
# (name, summit lat, lon as found in the DEM, surveyed height m, base m, radius m)
PEAKS = [("Gros Piton", 13.8106, -61.0656, 798.0, 250.0, 1000.0),
         ("Petit Piton", 13.8337, -61.0645, 743.0, 150.0, 700.0),
         ("Mount Gimie", 13.8635, -61.0110, 950.0, 600.0, 1500.0)]

# Saint Lucia's peaks are usually cloud-capped, so instead of one pass the imagery is a
# median of every clear look over three dry seasons (January to May).
IMAGE_WINDOWS = [("2024-01-01", "2024-05-31"), ("2025-01-01", "2025-05-31"), ("2026-01-01", "2026-05-31")]
MAX_CLOUD = 75
MAX_SCENES = 45


def image_path(k: int) -> Path:
    return DATA / f"sentinel2_{k}.png"


def graded(path: Path) -> Path:
    return path.with_name(path.stem + "_graded.png")


# Golden hour on the west coast: December 6, 2026, 4:40 pm AST (UTC-4).
SUN_UTC = (2026, 12, 6, 20, 40, 0)
SUN_LATLON = (13.9, -61.0)

VIDEO = OUT / "pitons_flyover.mp4"


def grid():
    """(left, top, width px, height px) of the DEM grid in CRS metres."""
    from rasterio.warp import transform_bounds
    l, b, r, t = transform_bounds("EPSG:4326", CRS, WEST, SOUTH, EAST, NORTH)
    left, top = round(l / 100) * 100, round(t / 100) * 100
    w, h = int((r - left) // DEM_RES), int((top - b) // DEM_RES)
    return left, top, w, h


def bounds():
    left, top, w, h = grid()
    return left, top, left + w * DEM_RES, top - h * DEM_RES


def image_tiles():
    """(path, left, top, right, bottom) for each imagery tile, north first."""
    left, top, right, bottom = bounds()
    edges = [top - (top - bottom) * k / IMAGE_TILES for k in range(IMAGE_TILES + 1)]
    edges = [round(e / IMAGE_RES) * IMAGE_RES for e in edges]
    edges[0], edges[-1] = top, bottom
    return [(image_path(k), left, edges[k], right, edges[k + 1]) for k in range(IMAGE_TILES)]


LEFT, TOP, RIGHT, BOTTOM = bounds()
