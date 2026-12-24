"""Sentinel-2 over La Soufriere, one clear picture per period: before the eruption, the ash months, then each year since.
10 m, UTM 20N, bands red green blue nir. Per pixel: only cloud-free looks (scene classes), low percentile to drop leftover haze."""
import json, os, sys, time, urllib.request, warnings
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_origin
from rasterio.enums import Resampling
from scipy import ndimage as ndi
warnings.simplefilter('ignore')
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='6', GDAL_HTTP_RETRY_DELAY='2', AWS_NO_SIGN_REQUEST='YES')
X0, Y0, X1, Y1 = [int(v) for v in sys.argv[1:5]]
R = 10; W, H = (X1 - X0) // R, (Y1 - Y0) // R
PER = {'before': ('2018-01-01', '2020-12-20'), 'ash': ('2021-04-23', '2021-10-31'), 'y2022': ('2021-12-01', '2022-12-31'), 'y2023': ('2023-01-01', '2023-12-31'),
       'y2024': ('2024-01-01', '2024-12-31'), 'y2025': ('2025-01-01', '2025-12-31'), 'y2026': ('2026-01-01', '2026-12-23')}


def search(a, b):
    F, body = [], {"collections": ["sentinel-2-l2a"], "bbox": [-61.20, 13.31, -61.16, 13.36], "datetime": f"{a}T00:00:00Z/{b}T23:59:59Z", "query": {"eo:cloud_cover": {"lt": 85}}, "limit": 200}
    while True:
        j = json.loads(urllib.request.urlopen(urllib.request.Request("https://earth-search.aws.element84.com/v1/search", data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'}), timeout=90).read())
        F += j['features']; nx = [l for l in j.get('links', []) if l.get('rel') == 'next']
        if not nx or not j['features']:
            return F
        body = nx[0].get('body', body)


def read(u, alg=Resampling.nearest):
    for k in range(4):
        try:
            with rasterio.open(u) as r, WarpedVRT(r, crs='EPSG:32620', transform=from_origin(X0, Y1, R, R), width=W, height=H, resampling=alg, nodata=0) as v:
                return v.read(1)
        except Exception as e:
            err = e; time.sleep(3)
    print('  fail', u, repr(err)[:120]); return None


def scene(f):
    A = f['assets']; s = read(A['scl']['href'])
    if s is None:
        return None
    bad = np.isin(s, [0, 1, 3, 8, 9, 10]); bad = ndi.binary_dilation(bad, iterations=4)
    if (~bad).mean() < .04:
        return None
    B = [read(A[k]['href']) for k in ('red', 'green', 'blue', 'nir')]
    if any(b is None for b in B):
        return None
    im = np.stack(B).astype('f4'); P = f['properties']; pb = float(P.get('s2:processing_baseline', '0') or 0)
    if pb >= 4 and not P.get('earthsearch:boa_offset_applied', False):
        im -= 1000
    im[:, bad | (B[0] == 0)] = np.nan
    return f['id'], round(float((~bad).mean()), 2), im


for n, (a, b) in PER.items():
    F = search(a, b); by = {}
    for f in F:                              # one look per day and grid
        by.setdefault(f['id'].rsplit('_', 2)[0], f)
    with ThreadPoolExecutor(8) as ex:
        S = [s for s in ex.map(scene, by.values()) if s]
    print(n, len(F), 'found', len(S), 'used', [(i, c) for i, c, _ in sorted(S, key=lambda s: -s[1])[:4]])
    if not S:
        continue
    st = np.stack([s[2] for s in S]); cnt = np.isfinite(st[:, 0]).sum(0)
    out = np.zeros((5, H, W), 'u2')
    for y in range(0, H, 100):
        out[:4, y:y + 100] = np.nan_to_num(np.clip(np.nanpercentile(st[:, :, y:y + 100], 35, axis=0), 1, 12000)).astype('u2')
    out[4] = cnt
    print('   looks per pixel: median', int(np.median(cnt)), 'none', round(float((cnt == 0).mean()), 4), 'summit', int(cnt[H // 2 - 40:H // 2 + 40, W // 2 - 40:W // 2 + 40].min()))
    with rasterio.open(f'data/s2_{n}.tif', 'w', driver='GTiff', width=W, height=H, count=5, dtype='uint16', crs='EPSG:32620', transform=from_origin(X0, Y1, R, R), compress='deflate', predictor=2, tiled=True) as o:
        o.write(out)
    sys.stdout.flush()
# older radar terrain (2010-2014) for a before view
with rasterio.open('/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N13_00_W062_00_DEM/Copernicus_DSM_COG_10_N13_00_W062_00_DEM.tif') as r, \
        WarpedVRT(r, crs='EPSG:32620', transform=from_origin(X0, Y1, R, R), width=W, height=H, resampling=Resampling.cubic_spline) as v:
    d = v.read(1)
with rasterio.open('data/glo30.tif', 'w', driver='GTiff', width=W, height=H, count=1, dtype='float32', crs='EPSG:32620', transform=from_origin(X0, Y1, R, R), compress='deflate', predictor=3) as o:
    o.write(d, 1)
print('DONE')
