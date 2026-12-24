import json, numpy as np
from PIL import Image
from pyproj import Transformer
T = Transformer.from_crs(4326, 32712, always_xy=True); OX, OY = 668000., 6998000.
h = np.load('/home/claude/flightdata/island_h.npy') if False else np.load(__import__('glob').glob('/home/claude/flightdata/out/../island_h.npy')[0]); A = json.load(open('/home/claude/flightdata/area.json'))
def png(h, f): v = np.clip(np.round((h + 10) * 10), 0, 65535).astype('u4'); Image.fromarray(np.dstack([v >> 8, v & 255, v * 0]).astype('u1')).save(f, optimize=True)
from scipy import ndimage as ndi
import os
out = dict(az=250., areas={}, buildings=[], places={})
if os.path.exists('quarry_h.npz'):       # sink the coarse ground under the detailed model, and blend its edge
    q = np.load('quarry_h.npz'); H, step, x0, z0 = q['h'], float(q['step']), float(q['x0']), float(q['z0']); ok = np.isfinite(H)
    jj, ii = np.indices(h.shape); x = A['x0'] + (ii + .5) * .01; z = A['z0'] + (jj + .5) * .01
    u, v = (x - x0) / step, (z - z0) / step; s = lambda a, o=1: ndi.map_coordinates(a, [v, u], order=o, cval=0)
    M = s(ndi.binary_erosion(ok, iterations=3).astype('f4')); F = np.where(ok, H, 0); low = ndi.minimum_filter(np.where(ok, H, 1e3), int(.032 / step)); low = np.where(low > 900, 0, low)
    inside = M > .5; edge = ndi.distance_transform_edt(inside); L = s(low.astype('f4')); near = ndi.distance_transform_edt(~inside)
    ix = ndi.distance_transform_edt(~inside, return_distances=False, return_indices=True); top = s(F.astype('f4'))
    off = ndi.gaussian_filter((top - h)[ix[0], ix[1]], 1.5); k = np.clip(1 - near / 8, 0, 1); k = k * k * (3 - 2 * k)
    h = np.where(inside, np.where(edge > 1.5, L - 3, top - .8), h + off * k); print('quarry blended', inside.sum(), 'edge offset m', np.percentile(off[(near > 0) & (near < 2)], [5, 50, 95]).round(1))
    # carry the photo color of the quarry a little way into the satellite picture
    import cv2
    C = np.asarray(Image.open('site/island-color.jpg')).astype('f4') if not os.path.exists('island-clean.png') else np.asarray(Image.open('island-clean.png')).astype('f4')
    if not os.path.exists('island-clean.png'): Image.fromarray(C.astype('u1')).save('island-clean.png')
    HH, WW = C.shape[:2]; col = q['col'][..., ::-1]; good = (col.sum(-1) > 0) & ok; ii2 = ndi.distance_transform_edt(~good, return_distances=False, return_indices=True); big = np.pad(np.where(good[..., None], col, 0), ((250, 250), (250, 250), (0, 0))); w = np.pad(good.astype('f4'), 250)
    bl = lambda a, s_: cv2.GaussianBlur(a.astype('f4'), (0, 0), s_); far = bl(big, 60) / (bl(w, 60)[..., None] + 1e-3); mid = bl(big, 6) / (bl(w, 6)[..., None] + 1e-3); k0 = np.clip(bl(w, 3), 0, 1)[..., None]; pc = mid * k0 + far * (1 - k0)
    dist = ndi.distance_transform_edt(w < .5) * 3.; al = np.clip(1 - dist / 420, 0, 1); al = al * al * (3 - 2 * al)
    xs = (A['x0'] + (np.arange(WW) + .5) / WW * A['w'] - x0) / step + 250; zs = (A['z0'] + (np.arange(HH) + .5) / HH * A['d'] - z0) / step + 250; MX, MY = np.meshgrid(xs.astype('f4'), zs.astype('f4'))
    P = cv2.remap(pc.astype('f4'), MX, MY, cv2.INTER_LINEAR, borderValue=0); K = cv2.remap(al.astype('f4'), MX, MY, cv2.INTER_LINEAR, borderValue=0)[..., None]
    g = C.mean(-1, keepdims=True); rel = g / (cv2.GaussianBlur(g, (0, 0), 25)[..., None] + 1); Image.fromarray(np.clip(C * (1 - K) + P * .62 * np.clip(rel, .6, 1.5) * K, 0, 255).astype('u1')).save('site/island-color.jpg', quality=86)
    png(np.where(ok, H, -10), 'site/quarry-h.png'); out['quarry'] = dict(x0=x0, z0=z0, step=step, nx=H.shape[1], nz=H.shape[0])
m = ndi.gaussian_filter(h, .5)[::2, ::2]; png(m, 'site/island-h.png'); out['areas']['island'] = dict(x0=round(A['x0'], 4), z0=round(A['z0'], 4), w=A['w'], d=A['d'], nx=m.shape[1], nz=m.shape[0], step=.02)
B = []; SA = json.load(open('sites.json'))['ah']
for e in json.load(open('/home/claude/flightdata/out/osm_rapanui.json'))['elements']:
    if e['type'] != 'way' or 'building' not in e.get('tags', {}): continue
    p = np.array([T.transform(q['lon'], q['lat']) for q in e['geometry']]); p = p[:-1] if len(p) > 3 and np.allclose(p[0], p[-1]) else p
    if len(p) < 3: continue
    cen = (p.max(0) + p.min(0)) / 2; best = None
    for i in range(len(p)):
        v = p[(i + 1) % len(p)] - p[i]
        if np.hypot(*v) < .5: continue
        t = np.arctan2(v[1], v[0]); q = (p - cen) @ np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]); s = q.max(0) - q.min(0)
        if best is None or s[0] * s[1] < best[0]: best = (s[0] * s[1], cen + np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]]) @ ((q.max(0) + q.min(0)) / 2), s, t)
    if any(np.hypot((best[1][0] - OX) / 1000 - q[0], -(best[1][1] - OY) / 1000 - q[1]) < .16 for q in SA if q[6] in ('kote', 'tahai', 'vaiuri')) if best else False: continue
    if best and best[0] > 14: B += [round((best[1][0] - OX) / 1000, 4), round(-(best[1][1] - OY) / 1000, 4), round(float(best[2][0]), 1), round(float(best[2][1]), 1), round(float(best[3]), 3)]
out['buildings'] = B; S = json.load(open('sites.json')); out.update(st=S['st'], ah=S['ah'], dots=S['dots']); json.dump(out, open('site/data.json', 'w'), separators=(',', ':'), default=float); print('buildings', len(B) // 5, m.shape, len(open('site/data.json').read()) >> 10, 'KB')
