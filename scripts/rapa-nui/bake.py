"""Bake the Rapa Nui flight layers from a Sentinel-2 blend and Copernicus GLO-30.
usage: bake.py <data folder> <site folder>   writes island-color.jpg, island-h.png, island-aux.png and area.json"""
import sys, json, os, numpy as np, rasterio, cv2
from scipy import ndimage as ndi
from PIL import Image
S, O = sys.argv[1] + '/', sys.argv[2] + '/'; os.makedirs(O, exist_ok=True)
OX, OY = 668000.0, 6998000.0; AZ = 250.0
R = rasterio.open(S + 's2_rapanui.tif'); W = rasterio.windows.from_bounds(651400, 6988200, 677800, 7006800, R.transform)
a = R.read(window=W).astype('f4'); dem = rasterio.open(S + 'dem_rapanui.tif').read(1, window=W); px = 10.
a = np.maximum(a, 1)
sm = lambda q, lo, hi: (lambda t: t * t * (3 - 2 * t))(np.clip((q - lo) / (hi - lo), 0, 1))
nir, red, grn, blu = a[3], a[0], a[1], a[2]
near = ndi.maximum_filter(dem, 5) > .5
wet = (nir < 620) & (blu > red * 1.1)
land = ((nir > 700) & near) | ((dem > 3) & ~wet) | (dem > 60)
land = ndi.binary_opening(land); land = ndi.binary_fill_holes(land)
lab, k = ndi.label(land); big = np.bincount(lab.ravel()) > 25; big[0] = False; land = big[lab]
sd = (ndi.distance_transform_edt(land) - ndi.distance_transform_edt(~land)) * px
h = ndi.gaussian_filter(np.maximum(dem, 0), 1.2)
ss = ndi.gaussian_filter(np.clip(sd, -120, 120), 1.) + px * .05
h = np.where(ss > 0, np.maximum(h * sm(ss, 0, 22), np.clip(ss * .05, 0, 2.2)), np.clip(ss * .05, -6, 0))
# horizon toward the evening sun
az = np.radians(AZ); ux, uy = np.sin(az), -np.cos(az); hz = np.zeros(h.shape, 'f4'); d = 15.; hp = np.maximum(h, 0).astype('f4')
while d < 6000:
    M = np.float32([[1, 0, ux * d / px], [0, 1, uy * d / px]]); sh = cv2.warpAffine(hp, M, (h.shape[1], h.shape[0]), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderValue=0)
    hz = np.maximum(hz, (sh - hp) / d); d = d * 1.09 + 5
hz = np.degrees(np.arctan(hz))
ndvi = np.clip((nir - red) / (nir + red + 1), 0, 1) * land
def grade(a):
    r = a[:3] / 1e4; L = np.clip((r - np.array([.006, .012, .010])[:, None, None]) / .27, 0, 1.4) ** .60; g = L.mean(0); L = g + (L - g) * 1.12; L *= np.array([1.02, .99, .90])[:, None, None]
    V = np.clip((r - np.array([.004, .008, .012])[:, None, None]) / np.array([.21, .20, .22])[:, None, None], 0, 1.2) ** .72; br = np.clip(V[1] * 1.6, 0, 1); deep = np.array([.012, .07, .17])[:, None, None]
    return np.clip(L, 0, 1), np.clip(deep * (1 - br) + V * np.array([.8, 1., 1.05])[:, None, None] * (.35 + .65 * br) + deep * .25 * br, 0, 1)
good = land & (ndi.distance_transform_edt(land) > 1.5); ig = ndi.distance_transform_edt(~good, return_distances=False, return_indices=True)
far = ndi.binary_erosion(~land); iw = ndi.distance_transform_edt(~far, return_distances=False, return_indices=True)
L, V = grade(a[:, ig[0], ig[1]])[0], grade(np.where(~land & (red > 1000), a, a[:, iw[0], iw[1]]))[1]
w = 4096; hh = round(h.shape[0] * w / h.shape[1]); up = lambda q: cv2.resize(q.astype('f4'), (w, hh), interpolation=cv2.INTER_CUBIC)
mk = up(ss); rs = np.random.RandomState(4); nz = cv2.GaussianBlur(rs.randn(hh, w).astype('f4'), (0, 0), 1.6) ; nz /= nz.std(); mk = sm(mk + nz * 1.8, -3, 3)[:, :, None]
c = np.dstack([up(q) for q in L]) * mk + np.dstack([up(q) for q in V]) * (1 - mk); c = np.clip(c, 0, 1); c = np.clip(c + (c - cv2.GaussianBlur(c, (0, 0), 1.8)) * .55, 0, 1)
Image.fromarray((c * 255).astype('u1')).save(O + 'island-color.jpg', quality=86)
Image.fromarray(np.dstack([np.clip(hz * 4, 0, 255), np.clip(128 + sd * .5, 0, 255), ndvi * 255]).astype('u1')).save(O + 'island-aux.png')
np.save(S + '../island_h.npy', h.astype('f4'))
b = rasterio.windows.bounds(W, R.transform); json.dump(dict(x0=(b[0] - OX) / 1000, z0=-(b[3] - OY) / 1000, w=(b[2] - b[0]) / 1000, d=(b[3] - b[1]) / 1000, shape=h.shape), open(S + '../area.json', 'w')); print(h.shape, 'land km2', land.sum() / 1e4, 'max', h.max(), os.path.getsize(O + 'island-color.jpg') >> 10, 'KB')
