"""Bake the Grenadines flyover layers from Sentinel-2 medians, Copernicus GLO-30 and OpenStreetMap.
usage: bake.py <source folder> <output folder>
For each area writes  <area>-color.jpg  (graded picture), <area>-h.png (height, dm in R*256+G)
and <area>-aux.png (R: horizon angle toward the evening sun, G: distance to shore, B: greenness)."""
import sys, json, os, numpy as np, rasterio
from pyproj import Transformer
from scipy import ndimage as ndi
from PIL import Image
S, O = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
os.makedirs(O, exist_ok=True)
OX, OY = 690000.0, 1430000.0    # world origin, UTM 20N
AZ = 262.0                      # direction of the evening sun
T = Transformer.from_crs(4326, 32620, always_xy=True)
AREAS = {'mustique': (4, 1), 'cays': (2, 2), 'bequia': (2, 2), 'canouan': (2, 2), 'stv': (1, 4), 'all': (1, 3)}  # picture scale, mesh step
meta = {}


def smooth(a, lo, hi):
    t = np.clip((a - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def grade(a):
    r = a[:3] / 10000.0
    # land: gentle film curve, a little haze removed and the greens warmed
    dark = np.array([.006, .012, .010])[:, None, None]
    L = np.clip((r - dark) / .27, 0, 1.4)
    L = L ** .60
    g = L.mean(0)
    L = g + (L - g) * 1.02
    L *= np.array([1.03, .97, .93])[:, None, None]
    L[2] = np.minimum(L[2], np.maximum(L[0], L[1]) * .96)     # skylit slopes read green-gray, not blue
    # water: lift the shallows into turquoise, keep the deep sea a rich blue
    W = np.clip((r - np.array([.006, .010, .016])[:, None, None]) / np.array([.21, .20, .22])[:, None, None], 0, 1.2) ** .72
    br = np.clip(W[1] * 1.6, 0, 1)
    deep = np.array([.012, .085, .175])[:, None, None]
    W = deep * (1 - br) + W * np.array([.90, 1.06, 1.05])[:, None, None] * (.35 + .65 * br) + deep * .25 * br
    return np.clip(L, 0, 1), np.clip(W, 0, 1)


def horizon(h, px):
    a = np.radians(AZ)
    ux, uy = np.sin(a), -np.cos(a)
    out = np.zeros(h.shape, 'f4')
    d = px * 1.5
    top = max(float(h.max()), 50.0)
    while d < top / np.tan(np.radians(5)):
        sh = ndi.shift(h, (-uy * d / px, -ux * d / px), order=1, mode='constant', cval=0)
        out = np.maximum(out, (sh - h) / d)
        d *= 1.09
        d += px * .5
    return np.degrees(np.arctan(out))


for n, (sc, st) in AREAS.items():
    if not os.path.exists(S + 's2_%s.tif' % n):
        print('missing', n)
        continue
    R = rasterio.open(S + 's2_%s.tif' % n)
    a = R.read().astype('f4')
    px = R.transform.a
    dem = rasterio.open(S + 'dem_%s.tif' % n).read(1)
    bad = a[0] == 0
    if bad.any():
        ix = ndi.distance_transform_edt(bad, return_distances=False, return_indices=True)
        a = a[:, ix[0], ix[1]]
        lb, _ = ndi.label(bad)
        gap = np.isin(lb, np.setdiff1d(np.unique(lb[-1]), [0])) & (ndi.distance_transform_edt(bad) > 4)      # beyond the satellite tile: open sea
        a[:, gap] = np.array([25, 160, 330, 60], 'f4')[:, None]
        dem = np.where(gap, 0, dem)
    dem = np.maximum(ndi.shift(dem, (1.2, .5) if px < 20 else (.3, .1), order=1, mode='nearest'), 0)     # the radar terrain sits about 10 m north of the pictures
    if n in ('stv', 'all'):       # scraps of cloud and cloud shadow left on the high ground: mirror in the clear forest next door
        cl = (dem > 230) & (((a[2] > 640) & (a[2] > a[0] * .72)) | (a[3] < 1500))
        vx, vy = T.transform(-61.181, 13.333)      # the crater's bare ash is real: only touch bright cloud there
        q = rasterio.transform.rowcol(R.transform, vx, vy)
        gy, gx = np.indices(cl.shape)
        cone = np.hypot(gy - q[0], gx - q[1]) * px < 2300
        cl = np.where(cone, (a[2] > 1500) & (dem > 230), cl)
        cl |= bad & (dem > 30)                     # never seen clear
        cl = ndi.binary_dilation(ndi.binary_opening(cl, iterations=1) | (cl & (a[2] > 1000)), iterations=5 if px < 20 else 2)
        near_, jx = ndi.distance_transform_edt(cl, return_indices=True)
        yy, xx = np.indices(cl.shape)
        my, mx = np.clip(2 * jx[0] - yy, 0, cl.shape[0] - 1), np.clip(2 * jx[1] - xx, 0, cl.shape[1] - 1)
        use = ~cl[my, mx]
        f = np.where(use, a[:, my, mx], a[:, jx[0], jx[1]])
        sig = 14 if px < 20 else 5
        w = ndi.gaussian_filter((~cl).astype('f4'), sig) + 1e-4
        lowf = np.stack([ndi.gaussian_filter(np.where(cl, 0, b), sig) / w for b in a])
        t = np.clip(near_ / sig, 0, .6)
        f = f * (1 - t) + lowf * t
        k = smooth(ndi.gaussian_filter(cl.astype('f4'), 1.5), .2, .8)
        a = a * (1 - k) + f * k
        print('  filled cloud scraps over', round(float(cl.sum()) * px * px / 1e6, 1), 'km2')
    nir, red, grn = a[3], a[0], a[1]
    near = ndi.maximum_filter(dem, 5 if px < 20 else 3) > .4
    wet = (nir < 620) & (a[2] > red * 1.15)         # looks like water, whatever the terrain says
    land = ((nir > 620) & near) | ((dem > 3) & ~wet) | (dem > 60)
    land = ndi.binary_opening(land, iterations=1) | ((dem > 1.5) & (nir > 700))
    inner = ndi.binary_fill_holes(land)
    strip = np.zeros(land.shape, bool)          # dark asphalt looks like water from space: runways are land
    if os.path.exists(S + 'osm_%s.json' % n):
        from rasterio.features import rasterize
        for e in json.load(open(S + 'osm_%s.json' % n))['elements']:
            if e.get('tags', {}).get('aeroway') in ('runway', 'aerodrome', 'apron', 'taxiway') and e.get('geometry'):
                q = [T.transform(t['lon'], t['lat']) for t in e['geometry']]
                ring = q[0] == q[-1] and len(q) > 3
                strip |= rasterize([{'type': 'Polygon', 'coordinates': [q]} if ring else {'type': 'LineString', 'coordinates': q}], out_shape=land.shape, transform=R.transform, all_touched=True) > 0
        strip = ndi.binary_dilation(strip, iterations=3)
        land |= strip
        print('  runway pixels', int(strip.sum()))
    inner |= strip
    lab, k = ndi.label(inner & ~land)       # ponds stay ponds, slivers do not
    if k:
        big = np.bincount(lab.ravel()) * px * px > 9000
        big[0] = False
        land = inner & ~big[lab]
    sd = (ndi.distance_transform_edt(land) - ndi.distance_transform_edt(~land)) * px    # + inland, - at sea
    sea, _ = ndi.label(ndi.binary_opening(~land, iterations=4 if px < 20 else 1))       # ponds get no surf
    edge = np.unique(np.r_[sea[0], sea[-1], sea[:, 0], sea[:, -1]])
    op = ndi.binary_dilation(np.isin(sea, edge[edge > 0]), iterations=5)
    sd = np.where(~land & ~op, -250, sd)
    ndvi = np.clip((nir - red) / (nir + red + 1), 0, 1) * land
    h = ndi.gaussian_filter(dem, 1.3 if px < 20 else .6)
    ss = ndi.gaussian_filter(np.clip((ndi.distance_transform_edt(land) - ndi.distance_transform_edt(~land)) * px, -120, 120), 1.0) + px * .05     # rounded shoreline
    h = np.where(ss > 0, np.maximum(h * smooth(ss, 0, px * 2.2), np.clip(ss * .05, 0, 2.2)), np.clip(ss * .05, -6, 0))
    hz = horizon(np.maximum(h, 0), px)
    # paint land and water separately so neither bleeds over the coast
    good = strip | land & (nir > 1250) | (land & (dem > (25 if px < 20 else 8)))
    ig = ndi.distance_transform_edt(~good, return_distances=False, return_indices=True)
    far = ndi.binary_erosion(~land, iterations=1)
    iw = ndi.distance_transform_edt(~far, return_distances=False, return_indices=True)
    rim = land & (ndi.distance_transform_edt(land) < 3.2) & ~good
    al = np.where(rim | ~land, a[:, ig[0], ig[1]], a)
    aw = np.where(~land & far, a, a[:, iw[0], iw[1]])
    foam = (~land) & (red > 900)
    aw = np.where(foam, a, aw)
    L, W = grade(al)[0], grade(aw)[1]
    big = lambda q: np.dstack([np.asarray(Image.fromarray(b.astype('f4')).resize((b.shape[1] * sc, b.shape[0] * sc), Image.BICUBIC)) for b in q])
    mk = big([ss])[:, :, 0]
    if sc > 1:     # a little roughness so the enlarged coast is not a smooth curve
        rs = np.random.RandomState(4)
        nz = ndi.gaussian_filter(rs.randn(*mk.shape), 1.6 * sc / 2) + 2 * ndi.gaussian_filter(rs.randn(*mk.shape), 3.4 * sc / 2)
        mk = mk + nz / nz.std() * px * .16
    mk = smooth(mk, -px * .55 / sc, px * .55 / sc)[:, :, None]
    c = np.clip(big(L) * mk + big(W) * (1 - mk), 0, 1)
    from PIL import ImageFilter
    img = Image.fromarray((c * 255).astype('u1')).filter(ImageFilter.UnsharpMask(1.2 * sc, 60, 1))
    img.save(O + n + '-color.jpg', quality=88 if n != 'stv' else 84)
    aux = np.dstack([np.clip(hz * 4, 0, 255), np.clip(128 + sd * .5, 0, 255), ndvi * 255]).astype('u1')
    Image.fromarray(aux).save(O + n + '-aux.png', optimize=True)
    m = (ndi.gaussian_filter(h, .4 * st) if st > 1 else h)[::st, ::st]
    v = np.clip(np.round((m + 10) * 10), 0, 65535).astype('u4')
    Image.fromarray(np.dstack([v >> 8, v & 255, v * 0]).astype('u1')).save(O + n + '-h.png', optimize=True)
    b = R.bounds
    meta[n] = dict(x0=round((b.left - OX) / 1000, 4), z0=round(-(b.top - OY) / 1000, 4), w=round((b.right - b.left) / 1000, 4), d=round((b.top - b.bottom) / 1000, 4), nx=m.shape[1], nz=m.shape[0], step=px * st / 1000)
    print(n, a.shape, 'land km2', round(float(land.sum()) * px * px / 1e6, 2), 'max m', round(float(h.max())), meta[n], os.path.getsize(O + n + '-color.jpg') // 1024, 'KB')

# buildings, runway and names
B = {}
for n in ('mustique', 'bequia', 'canouan', 'cays'):
    f = S + 'osm_%s.json' % n
    if not os.path.exists(f):
        continue
    out = []
    for e in json.load(open(f))['elements']:
        g = e.get('tags', {})
        if e['type'] != 'way' or 'building' not in g or g['building'] == 'ruins':
            continue
        p = np.array([T.transform(q['lon'], q['lat']) for q in e['geometry']])
        p = p[:-1] if len(p) > 3 and np.allclose(p[0], p[-1]) else p
        if len(p) < 3:
            continue
        cen = (p.max(0) + p.min(0)) / 2
        best = None
        for i in range(len(p)):       # smallest box around the footprint
            v = p[(i + 1) % len(p)] - p[i]
            if np.hypot(*v) < .5:
                continue
            t = np.arctan2(v[1], v[0])
            q = (p - cen) @ np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
            s = q.max(0) - q.min(0)
            if best is None or s[0] * s[1] < best[0]:
                m = (q.max(0) + q.min(0)) / 2
                c2 = cen + np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]) @ m
                best = (s[0] * s[1], c2, s, t)
        if best is None or best[0] < 12:
            continue
        _, c2, s, t = best
        out += [round((c2[0] - OX) / 1000, 4), round(-(c2[1] - OY) / 1000, 4), round(float(s[0]), 1), round(float(s[1]), 1), round(float(t), 3)]
    B[n] = out
    print(n, len(out) // 5, 'buildings')
PL = {}
want = {"Basil's Bar": 'basils', 'The Cotton House': 'cotton', 'Les Jolies Eaux': 'jolies', 'Macaroni Beach': 'macaroni', 'Mustique Airport': 'airport'}
for e in json.load(open(S + 'osm_mustique.json'))['elements']:
    nm = e.get('tags', {}).get('name')
    if nm in want:
        g = e.get('geometry') or [e]
        q = np.array([T.transform(t['lon'], t['lat']) for t in g]).mean(0)
        if want[nm] not in PL or e['type'] == 'way':
            PL[want[nm]] = [round((q[0] - OX) / 1000, 4), round(-(q[1] - OY) / 1000, 4)]
            print(nm, [round(float(v), 5) for v in np.mean([[t['lon'], t['lat']] for t in g], 0)])
json.dump(dict(origin=[OX, OY], az=AZ, areas=meta, buildings=B, places=PL), open(O + 'data.json', 'w'), separators=(',', ':'))
