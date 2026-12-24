"""Bake the Three Sisters flight. Terrain: USGS 3DEP lidar (with the September 2026 OR_Western_D23 tiles). Pictures: USDA NAIP.
Each area gets  <a>-c.webp picture, <a>-n.webp (surface slope x, slope z, sun horizon), <a>-h.png heights; '-s' copies are for phones."""
import json, numpy as np, cv2, rasterio
from scipy import ndimage as ndi
from PIL import Image
D = '/home/claude/flightdata/out/'; OX, OY = 598000., 4889000.; AZ = 287.
def ht(p): s = rasterio.open(D + p); return s.read(1).astype('f4') / 20, s.transform
meta = {}
def both(n):
    """new lidar over old, eased together along the join"""
    a, t = ht('sisters2/%s_h.tif' % n); o, _ = ht('sisters/%s_h.tif' % n); r = t.a; k = max(1, round(6 / r)); ch = (np.abs(a - o) > .06).astype('f4'); z = rs(ch, a.shape[1] // k, a.shape[0] // k); m = cv2.boxFilter(z, -1, (15, 15)) > .4; m = ndi.binary_opening(ndi.binary_closing(np.pad(m, 20, mode='edge'), iterations=8)[20:-20, 20:-20], iterations=4)
    e = ndi.distance_transform_edt(np.pad(m, 1, mode='edge'))[1:-1, 1:-1] * k * r; w = np.clip(1 - (e - 12) / 130, 0, 1); w = rs((w * w * (3 - 2 * w)).astype('f4'), a.shape[1], a.shape[0], cv2.INTER_LINEAR); d = cv2.GaussianBlur(np.clip(o - a, -25, 25), (0, 0), 10 / r); return a * 1. + np.where(w > .999, o - a, d * w), t
def rs(a, w, h, f=cv2.INTER_AREA): return cv2.resize(a, (w, h), interpolation=f)
core, ct = both('core'); so, st = both('south'); no, nt = both('north'); wi, wt = ht('sisters/wide_h.tif')
def horizon(h, r, top):
    a = np.radians(AZ); ux, uy = np.sin(a), -np.cos(a); out = np.zeros(h.shape, 'f4'); d = r * 1.5; q = h; far = 9000
    while d < far:
        M = np.float32([[1, 0, ux * d / r], [0, 1, uy * d / r]]); sh = cv2.warpAffine(q, M, (h.shape[1], h.shape[0]), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE); np.maximum(out, (sh - h) / d, out=out); d = d * 1.10 + r * .4
        if (top - h.min()) / d < .03: break
    return np.degrees(np.arctan(out))
def heal(h, r):       # survey seams: smooth away one-pixel cliffs in otherwise gentle ground
    m = cv2.medianBlur(h, 5); bad = np.abs(h - m) > 3 * r; bad = cv2.dilate(bad.astype('u1'), np.ones((3, 3), 'u1')) > 0; g = cv2.GaussianBlur(h, (0, 0), 2); return np.where(bad, g, h)
def grade(c):
    c = c.astype('f4') / 255; c = np.clip((c - np.array([.10, .105, .085])) / .84, 0, 1); g = (c @ np.array([.3, .59, .11], 'f4'))[..., None]; sat = 1.02 - .75 * np.clip((c[..., 2:3] - c[..., :1]) * 5, 0, 1) * np.clip(1.4 - g * 1.6, 0, 1); c = g + (c - g) * sat
    y = np.clip((np.minimum(c[..., 0], c[..., 1]) - c[..., 2]) * 5, 0, 1)[..., None]; c = c * (1 - y * .30) + (g * np.array([1.05, 1.0, .88])) * y * .30; return np.clip(c * np.array([.99, .99, 1.02]), 0, 1).astype('f4')
def bake(n, h, tr, pic, pt, box, tex, mesh, soft=0):
    x0, y0, x1, y1 = box; r = tr.a; i0, i1, j0, j1 = [int(round(v)) for v in ((x0 - tr.c) / r, (x1 - tr.c) / r, (tr.f - y1) / r, (tr.f - y0) / r)]; h = heal(h[j0:j1, i0:i1], r); W, H = x1 - x0, y1 - y0; tw = tex; th = int(round(tex * H / W)); p = W / tw
    q = rs(h, tw, th, cv2.INTER_AREA if p > r else cv2.INTER_CUBIC); gx = cv2.Sobel(q, cv2.CV_32F, 1, 0, ksize=3) / (8 * p); gz = cv2.Sobel(q, cv2.CV_32F, 0, 1, ksize=3) / (8 * p); hz = horizon(q, p, float(q.max()))
    e = lambda s: np.clip(127.5 + 127.5 * s / np.sqrt(1 + s * s), 0, 255); N = np.dstack([e(gx), e(gz), np.clip(hz * 4, 0, 255)]).astype('u1')
    c = cv2.imread(D + pic)[..., ::-1]; R = pt; a0, a1, b0, b1 = [int(round(v)) for v in ((x0 - R[0]) / R[2], (x1 - R[0]) / R[2], (R[1] - y1) / R[2], (R[1] - y0) / R[2])]; c = rs(c[b0:b1, a0:a1], tw, th, cv2.INTER_AREA if p > R[2] else cv2.INTER_CUBIC); c = (grade(c) * 255).astype('u1')
    for a, s, f in ((c, 'c', 80), (N, 'n', 82)):
        if s: Image.fromarray(a).save('site/%s-%s.webp' % (n, s), quality=f, method=5); Image.fromarray(rs(a, tw // 2, th // 2)).save('site/%s-%s-s.webp' % (n, s), quality=f, method=5)
    mw, mh = int(round(W / mesh)) + 1, int(round(H / mesh)) + 1; k = max(1, mesh / r); g = cv2.GaussianBlur(h, (0, 0), k * .35); X, Y = np.meshgrid(np.arange(mw) * mesh / r - .5, np.arange(mh) * mesh / r - .5); m = cv2.remap(g, X.astype('f4'), Y.astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    v = np.round(m * 16).astype('u4'); Image.fromarray(np.dstack([v >> 8, v & 255, v * 0]).astype('u1')).save('site/%s-h.png' % n); meta[n] = dict(x0=(x0 - OX) / 1000, z0=-(y1 - OY) / 1000, w=W / 1000, d=H / 1000, nx=mw, nz=mh, step=mesh / 1000); print(n, (tw, th), 'px m', round(p, 2), 'mesh', mw, mh, 'top', round(float(h.max()), 1), flush=True)
P = {'core': (590000, 4904000, 4), 'south': (596000, 4887000, 1.5), 'north': (594500, 4894500, 1.5), 'wide': (555000, 4940000, 30)}
bake('wide', wi, wt, 'sisters/wide_c.jpg', P['wide'], (555000, 4840000, 645000, 4940000), 2700, 120)
bake('cn', core, ct, 'sisters/core_c.jpg', P['core'], (590000, 4888000, 606000, 4904000), 4000, 20)
bake('cs', core, ct, 'sisters/core_c.jpg', P['core'], (590000, 4872000, 606000, 4888000), 4000, 20)
bake('north', no, nt, 'sisters/north_c.jpg', P['north'], (594500, 4888000, 601500, 4894500), 4096, 7)
bake('south', so, st, 'sisters/south_c.jpg', P['south'], (596000, 4881500, 602000, 4887000), 4096, 7)
# summit points from the lidar itself
from pyproj import Transformer
T = Transformer.from_crs(26910, 4326, always_xy=True); pk = {}
for n, h, t, (x, y) in (('north', no, nt, (598150, 4890950)), ('middle', no, nt, (597250, 4888950)), ('south', so, st, (598500, 4884050))):
    i, j = int((x - t.c) / t.a), int((t.f - y) / t.a); w = h[max(0, j - 500):j + 500, max(0, i - 500):i + 500]; a, b = np.unravel_index(w.argmax(), w.shape); X, Y = t.c + (max(0, i - 500) + b) * t.a, t.f - (max(0, j - 500) + a) * t.a; pk[n] = [*np.round(T.transform(X, Y), 6), float(w.max())]; print(n, pk[n], round(float(w.max()) / .3048), 'ft')
json.dump(dict(az=AZ, areas=meta, peaks=pk), open('site/data.json', 'w'))
