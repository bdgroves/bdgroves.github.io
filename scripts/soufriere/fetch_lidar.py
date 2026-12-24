"""La Soufriere, Saint Vincent: the USGS airborne lidar flown after the 2021 eruption (public domain).
Diefenbach, A.K., 2024, https://doi.org/10.5066/P13ZHRG3
Lists what is in the release, then cuts the volcano out of every raster found and saves it on UTM 20N grids."""
import json, os, re, subprocess, sys, urllib.request, zipfile
import numpy as np, rasterio
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_origin
from rasterio.enums import Resampling

ITEM = '65baeb12d34e18c6baf2df6c'
OUT = 'data'
os.makedirs(OUT, exist_ok=True); os.makedirs('raw', exist_ok=True)
# UTM 20N boxes, metres: the whole cone, and the crater
BOX = {'cone': (690500, 1469000, 703500, 1481400, 3.0), 'crater': (695400, 1472900, 699400, 1476900, 1.0)}


def get(url, path):
    subprocess.run(['curl', '-fL', '--retry', '5', '--retry-delay', '10', '-sS', '-o', path, url], check=True)


item = json.loads(urllib.request.urlopen(f'https://www.sciencebase.gov/catalog/item/{ITEM}?format=json', timeout=120).read())
json.dump(item, open(f'{OUT}/item.json', 'w'), indent=1)
files = list(item.get('files', []))
for f in item.get('facets', []):
    files += f.get('files', [])
seen = {}
for f in files:
    seen[f.get('name')] = f
print('FILES'); [print(' ', f['name'], round(f.get('size', 0) / 1e6), 'MB', f.get('title')) for f in seen.values()]
rasters = []
for f in sorted(seen.values(), key=lambda f: f.get('size', 0)):
    name = f['name']; p = 'raw/' + name
    if f.get('size', 0) > 9e9:
        continue
    get(f.get('downloadUri') or f['url'], p)
    if name.lower().endswith(('.jpg', '.xml', '.txt', '.pdf')):
        subprocess.run(['cp', p, OUT]); continue
    if zipfile.is_zipfile(p):
        z = zipfile.ZipFile(p)
        L = z.infolist(); print('\n' + name, len(L), 'entries')
        for i in L[:80]:
            print('   ', i.filename, round(i.file_size / 1e6, 1), 'MB')
        ext = sorted({os.path.splitext(i.filename)[1].lower() for i in L}); print('   types', ext)
        for i in L:
            if re.search(r'\.(tif|tiff|img|asc|dem|vrt)$', i.filename, re.I) or re.search(r'(hdr|w001001)\.adf$', i.filename):
                rasters.append((name, i.filename))
        if ext and any(e in ('.xml', '.txt', '.pdf') for e in ext):
            for i in L:
                if i.filename.lower().endswith(('.xml', '.txt')) and i.file_size < 3e6 and '.aux' not in i.filename:
                    open(f'{OUT}/meta_' + re.sub(r'[^\w.]+', '_', os.path.basename(i.filename)), 'wb').write(z.read(i))
print('\nRASTERS', len(rasters))
for zname, inner in rasters:
    try:
        d = subprocess.run(['unzip', '-o', '-q', 'raw/' + zname, os.path.dirname(inner) + '/*' if inner.endswith('.adf') else inner, '-d', 'raw/x'], check=False)
        with rasterio.open('raw/x/' + inner) as r:
            print(inner, r.size if hasattr(r, 'size') else '', r.width, r.height, r.count, r.dtypes[0], r.res, r.crs.to_string()[:80] if r.crs else None, 'nodata', r.nodata, tuple(round(v) for v in r.bounds))
            if r.crs is None:
                continue
            tag = re.sub(r'[^\w]+', '_', os.path.splitext(os.path.basename(inner))[0])
            for b, (x0, y0, x1, y1, res) in BOX.items():
                w, h = int((x1 - x0) / res), int((y1 - y0) / res)
                with WarpedVRT(r, crs='EPSG:32620', transform=from_origin(x0, y1, res, res), width=w, height=h,
                               resampling=Resampling.average if r.res[0] < res * .7 else Resampling.bilinear, nodata=r.nodata if r.nodata is not None else -9999) as v:
                    a = v.read(1).astype('f4'); nd = v.nodata
                a[(a == nd) | (a < -500) | (a > 5000)] = np.nan
                ok = np.isfinite(a)
                print('   ', b, 'cover', round(float(ok.mean()), 3), 'min/max', np.nanmin(a) if ok.any() else None, np.nanmax(a) if ok.any() else None)
                if ok.mean() < .05:
                    continue
                q = np.where(ok, np.round(a * 20) / 20, -9999).astype('f4')      # 5 cm steps keep the file small
                path = f'{OUT}/{b}_{tag}.tif'
                with rasterio.open(path, 'w', driver='GTiff', width=w, height=h, count=1, dtype='float32', crs='EPSG:32620', transform=from_origin(x0, y1, res, res),
                                   nodata=-9999, compress='deflate', predictor=3, zlevel=9, tiled=True) as o:
                    o.write(q, 1)
                print('    saved', path, round(os.path.getsize(path) / 1e6, 1), 'MB')
    except Exception as e:
        print('  FAILED', inner, repr(e)[:300])
sys.stdout.flush()
