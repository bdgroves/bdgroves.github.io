"""La Soufriere before the 2021 eruption: 2 m surface model from 2014 Pleiades images, gaps filled with Copernicus.
Grandin, R. & Delorme, A. (2021), https://doi.org/10.5281/zenodo.4668734, CC BY-NC 4.0.
Saves the volcano on a 2 m UTM 20N grid, in decimetres."""
import json, os, subprocess, sys, time, urllib.request, zipfile
import numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_origin
from rasterio.enums import Resampling
os.makedirs('data', exist_ok=True); os.makedirs('raw', exist_ok=True)
X0, Y0, X1, Y1 = [int(v) for v in sys.argv[1:5]]
for k in range(6):
    try:
        rec = json.loads(urllib.request.urlopen(urllib.request.Request('https://zenodo.org/api/records/4668734', headers={'User-Agent': 'brooksgroves.com map project'}), timeout=120).read()); break
    except Exception as e:
        print('try', k + 1, repr(e)[:200], flush=True); time.sleep(40)
print(rec['metadata'].get('license'), [(f['key'], round(f['size'] / 1e6)) for f in rec['files']])
for f in rec['files']:
    if f['size'] < 5e6:
        continue
    p = 'raw/' + os.path.basename(f['key'])
    subprocess.run(['curl', '-fL', '--retry', '8', '--retry-delay', '20', '-sS', '-o', p, f['links']['self']], check=True)
    if zipfile.is_zipfile(p):
        zipfile.ZipFile(p).extractall('raw/x')
found = [os.path.join(d, f) for d, _, F in os.walk('raw') for f in F if f.endswith('.tif')]
print('\n'.join(f'{os.path.getsize(f)} {f}' for f in found))
src = next(f for f in found if 'merged' in f and os.path.getsize(f) > 1e6)
W, H = (X1 - X0) // 2, (Y1 - Y0) // 2
with rasterio.open(src) as r:
    print(src, r.width, r.height, r.dtypes, r.res, r.crs, r.nodata, r.bounds)
    with WarpedVRT(r, crs='EPSG:32620', transform=from_origin(X0, Y1, 2, 2), width=W, height=H, resampling=Resampling.cubic, nodata=-9999) as v:
        a = v.read(1).astype('f4')
bad = (a < -200) | (a > 3000) | ~np.isfinite(a)
print('cover', 1 - bad.mean(), 'min', a[~bad].min(), 'max', a[~bad].max())
q = np.where(bad, -32768, np.round(a * 10)).astype('i2')
with rasterio.open('data/dsm2014.tif', 'w', driver='GTiff', width=W, height=H, count=1, dtype='int16', crs='EPSG:32620', transform=from_origin(X0, Y1, 2, 2), nodata=-32768, compress='deflate', predictor=2, zlevel=9, tiled=True) as o:
    o.write(q, 1)
print('saved', os.path.getsize('data/dsm2014.tif') / 1e6, 'MB')
open('data/README.md', 'w').write('''La Soufriere, Saint Vincent, before the 2021 eruption: 2 m surface heights in decimetres, UTM 20N.
Resampled and cropped from Grandin, R. & Delorme, A. (2021), "La Soufriere volcano (Saint Vincent): Fusion of Pleiades (2014, 2 m) and Copernicus (2018, 30 m) digital elevation models", https://doi.org/10.5281/zenodo.4668734, CC BY-NC 4.0 (attribution, non-commercial).
The underlying dataset from which this work has been derived includes Pleiades material (c) CNES (2014), distributed by AIRBUS DS, and EO material (c) CCME (2018), provided under COPERNICUS by the European Union and ESA, all rights reserved.
''')
