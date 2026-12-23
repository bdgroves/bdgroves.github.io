"""Bake the Crater Lake map layers. All UTM 10N, metres, 20 m cells, origin 560000 E, 4768000 N.
In : 3DEP tiles dem20_ij.tif, imagery.jpg, USGS DDS-72 multibeam grid. Out: height.png, ground.jpg, data.js
usage: bake.py <source folder> <bathyg grid folder> <output folder>"""
import sys, json, numpy as np, rasterio
from rasterio.transform import from_origin
from rasterio.warp import reproject, Resampling
from pyproj import Transformer
from scipy import ndimage as ndi
from PIL import Image
S, BATH, OUT = sys.argv[1:4]
N, C = 1300, 20
T = from_origin(560000, 4768000, C, C)
dem = np.zeros((N, N), 'f4')
for i in (0, 1):
    for j in (0, 1):
        dem[(1 - j) * 650:(2 - j) * 650, i * 650:(i + 1) * 650] = rasterio.open('%s/dem20_%d%d.tif' % (S, i, j)).read(1)
v, c = np.unique(np.round(dem, 1), return_counts=True)
SURF = float(v[c.argmax()])
print('dem', dem.min(), dem.max(), 'flat lake level', SURF, 'cells', c.max())
b = rasterio.open(BATH)
ba = np.full((N, N), np.nan, 'f4')
reproject(b.read(1, masked=True).filled(np.nan).astype('f4'), ba, src_transform=b.transform, src_crs='EPSG:26910', dst_transform=T, dst_crs='EPSG:26910', resampling=Resampling.average, src_nodata=np.nan, dst_nodata=np.nan)
lake = np.abs(dem - SURF) < .6
lab, k = ndi.label(lake)
lake = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1
print('bathy', np.nanmin(ba), np.nanmax(ba), 'lake km2', lake.sum() * 4e-4, 'uncovered', (lake & np.isnan(ba)).sum())
ba = ba + (SURF - 1882.6)  # survey used 1,882.6 m for the lake surface
z = dem.copy()
z[lake] = np.minimum(np.nan_to_num(ba[lake], nan=np.nan), SURF - .3)
gap = lake & np.isnan(z)   # thin unsurveyed strip along the shore: blend between shore and survey
if gap.any():
    src = ~gap
    d_all, ix = ndi.distance_transform_edt(gap, return_indices=True)
    f = np.where(gap, z[tuple(ix)], z)
    for _ in range(60):
        g = ndi.uniform_filter(f, 3)
        f = np.where(gap, g, f)
    z = np.where(gap, np.minimum(f, SURF - .3), z)
depth = np.where(lake, SURF - z, 0)
print('max depth', depth.max(), 'volume km3', depth.sum() * 400 / 1e9)
cy, cx = [float(x) for x in ndi.center_of_mass(lake)]
yy, xx = np.mgrid[:N, :N]
rr = np.hypot(xx - cx, yy - cy) * C
az = np.arctan2(yy - cy, xx - cx)
nb = 180
rimr, rimh = np.zeros(nb), np.zeros(nb)
for q in range(nb):
    a = -np.pi + (q + .5) * 2 * np.pi / nb
    rs = np.arange(2500, 6500, 20)
    px, py = cx + rs / C * np.cos(a), cy + rs / C * np.sin(a)
    p = ndi.map_coordinates(dem, [py, px], order=1)
    li = ndi.map_coordinates(lake.astype('f4'), [py, px], order=0) > .5
    e = np.where(li)[0].max() if li.any() else 0
    w = p[e:e + 75]             # look for the rim within 1.5 km of the shore
    m = int(np.argmax(w)); rimr[q] = rs[e + m]; rimh[q] = w[m]
rimr = ndi.gaussian_filter1d(ndi.median_filter(rimr, 7, mode='wrap'), 3, mode='wrap')
rimh = ndi.gaussian_filter1d(ndi.median_filter(rimh, 5, mode='wrap'), 3, mode='wrap')
print('rim radius', rimr.min(), rimr.max(), 'rim height', rimh.min(), rimh.max())
qi = (az + np.pi) / (2 * np.pi) * nb - .5
R0 = ndi.map_coordinates(rimr, [qi.ravel()], order=1, mode='grid-wrap').reshape(N, N)
H0 = ndi.map_coordinates(rimh, [qi.ravel()], order=1, mode='grid-wrap').reshape(N, N)
t = np.clip(1 - rr / R0, 0, 1)
for top in (3300, 3660, 3700):
    G = np.where(t > 0, H0 + (top - H0) * t ** 1.18, z)
    G = np.maximum(G, z)
    print('summit', top, 'missing rock km3 (down to the lake floor)', round(float((G - z).sum() * 400 / 1e9), 1), 'above lake surface', round(float((G - np.maximum(z, SURF)).sum() * 400 / 1e9), 1))
hyp = []
lv = [round(float(x), 1) for x in np.linspace(float(z[lake].min()), SURF, 40)]
for L in lv:
    m = lake & (z < L)
    hyp.append([L, round(float(m.sum() * 4e-4), 3), round(float((L - z[m]).sum() * 400 / 1e9), 4)])
ll = Transformer.from_crs('EPSG:4269', 'EPSG:26910', always_xy=True)
P = []
for k_, n, la, lo in [('wizard', 'Wizard Island', 42.9385, -122.1463), ('phantom', 'Phantom Ship', 42.9031, -122.0878), ('merriam', 'Merriam Cone', 42.9660, -122.1190), ('scott', 'Mount Scott', 42.9229, -122.0161), ('llao', 'Llao Rock', 42.9689, -122.1486), ('garfield', 'Garfield Peak', 42.9069, -122.1310), ('hillman', 'Hillman Peak', 42.9530, -122.1690), ('cleetwood', 'Cleetwood Cove', 42.9780, -122.0850), ('village', 'Rim Village', 42.9115, -122.1450), ('desert', 'Pumice Desert', 43.0270, -122.1330)]:
    e, n_ = ll.transform(lo, la)
    x, y = (e - 560000) / C, (4768000 - n_) / C
    if 0 < x < N and 0 < y < N:
        yi, xi = int(y), int(x)
        print(n, round(x), round(y), 'z', round(float(z[yi, xi])), 'near max', round(float(z[max(0, yi - 15):yi + 15, max(0, xi - 15):xi + 15].max())), 'lake' if lake[yi, xi] else '')
        P.append(dict(id=k_, name=n, x=round(x, 1), y=round(y, 1)))
# ground picture
im = np.asarray(Image.open(S + '/imagery.jpg').convert('RGB')).astype('f4')
h = im.shape[0]
up = lambda a, o=1: ndi.zoom(a, h / N, order=o)[:h, :h]
Z = up(z)
L = np.clip(ndi.gaussian_filter(up(lake.astype('f4')), 1.2) * 1.4 - .1, 0, 1)
D = np.clip((SURF - Z) / 594, 0, 1)
stops = np.array([[196, 186, 160], [146, 150, 136], [98, 112, 118], [70, 82, 104], [52, 60, 88]], 'f4')
q = D * 4
i0 = np.clip(q.astype(int), 0, 3)
bed = stops[i0] + (stops[i0 + 1] - stops[i0]) * (q - i0)[..., None]
im = im * (1 - L[..., None]) + bed * L[..., None]
cs = 26000 / h
g = ndi.gaussian_filter(Z, .7) * 1.35
gx, gy = ndi.sobel(g, 1) / 8 / cs, ndi.sobel(g, 0) / 8 / cs
sh = (gx * .5 + gy * .5 + .707) / np.sqrt(gx ** 2 + gy ** 2 + 1)
k = .55 + .55 * L
shade = np.clip(1 + (sh - .707) * k * 1.5, .42, 1.32) + np.clip((Z - ndi.gaussian_filter(Z, 24)) / 500, -.2, .15)
im = (np.clip(im, 0, 255) / 255) ** .8 * 255 * 1.08 * shade[..., None]
Image.fromarray(np.clip(im, 0, 255).astype('u1')).save(OUT + '/ground.jpg', quality=86)
val = np.clip(np.round((z - 1200) * 16), 0, 65535).astype('u4')
Image.fromarray(np.dstack([val >> 8, val & 255, lake * 255]).astype('u1')).save(OUT + '/height.png', optimize=True)
json_s = json.dumps(dict(N=N, cell=C, surf=round(SURF, 1), cx=round(cx, 1), cy=round(cy, 1), rimr=[round(float(a)) for a in rimr], rimh=[round(float(a)) for a in rimh], hyp=hyp, places=P), separators=(',', ':'))
open(OUT + '/data.js', 'w').write('/* Crater Lake map data. hyp: [lake level m, area km2, volume km3] counted on the 20 m grid. rimr, rimh: rim distance and height (m) every 2 degrees from west, clockwise on screen, used to rebuild the lost summit. */\nwindow.CRATER=' + json_s + ';\n')
