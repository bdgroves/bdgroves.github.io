"""Statue positions. Platforms and angles from OpenStreetMap; which statues stand, and which wear a topknot, from published descriptions.
Exact spacing and heights within a row are approximate."""
import json, numpy as np
from pyproj import Transformer
T = Transformer.from_crs(4326, 32712, always_xy=True); OX, OY = 668000., 6998000.
j = json.load(open('/home/claude/flightdata/out/osm_rapanui.json'))['elements']
xy = lambda la, lo: np.array(T.transform(lo, la))
rs = np.random.RandomState(3); ST = []; AH = []
def row(name, c, along, face, hs, gap, puk=(), eyes=(), broken=(), plat=None, ph=2.2):
    """c centre, along = unit vector along the row, face = unit vector the statues look toward"""
    c, along, face = map(np.asarray, (c, along, face)); n = len(hs); g = np.array([gap] * (n - 1)); pos = np.r_[0, np.cumsum(g)]; pos -= pos[-1] / 2
    ang = float(np.arctan2(face[0], -face[1]))       # rotation about y that turns +z (south) toward the facing direction
    for i in range(n):
        p = c + along * (pos[i] + rs.uniform(-.15, .15)); ST.append([round((p[0] - OX) / 1000, 5), round(-(p[1] - OY) / 1000, 5), round(ang + rs.uniform(-.03, .03), 3), hs[i], (1 if i in puk else 0) | (2 if i in eyes else 0) | (4 if i in broken else 0), ph])
    L, W = plat or (n * gap + 6, 5.5); AH.append([round((c[0] - OX) / 1000, 5), round(-(c[1] - OY) / 1000, 5), round(ang, 3), L, W, ph, name])
unit = lambda v: np.array(v) / np.hypot(*v)
# Tongariki: the raised middle of the mapped platform
a, b = xy(-27.125357, -109.276569), xy(-27.126124, -109.277085); a2, b2 = xy(-27.125328, -109.276625), xy(-27.126096, -109.277137)
u = unit(b - a); f = np.array([-u[1], u[0]]); f = f if f[0] < 0 else -f
row('tongariki', (a + b + a2 + b2) / 4, u, f, [6.2, 5.6, 6.6, 6.0, 7.0, 6.4, 7.4, 6.8, 5.7, 8.7, 7.2, 6.3, 7.6, 6.7, 6.1], 5.7, puk=(13,), plat=(98, 7.5), ph=3.6)
# Akivi: looks west
a, b = xy(-27.115405, -109.395048), xy(-27.114664, -109.395111); u = unit(b - a); f = np.array([-u[1], u[0]]); f = f if f[0] < 0 else -f
row('akivi', (a + b) / 2, u, f, [4.5, 4.7, 4.4, 4.6, 4.8, 4.5, 4.6], 5.2, plat=(38, 4.5), ph=1.4)
# Nau Nau at Anakena, from the mapped statue points; looks inland, south
a, b = xy(-27.074399, -109.322367), xy(-27.074445, -109.322518); u = unit(b - a); f = np.array([-u[1], u[0]]); f = f if f[1] < 0 else -f
row('naunau', (a + b) / 2, u, f, [4.3, 4.4, 4.7, 4.5, 4.8, 4.9, 4.6], 3.3, puk=(3, 4, 5, 6), broken=(0, 1), plat=(28, 5), ph=3.0)
row('ature', xy(-27.073682, -109.322106), u, f, [4.2], 1, plat=(9, 4.5), ph=1.6)
# Tahai: three platforms on the west shore; all look inland, east
for nm, P, hs, g, kw in (('kote', [(-27.139107, -109.427204), (-27.138955, -109.427059), (-27.138984, -109.427021), (-27.139136, -109.427166)], [5.1], 1, dict(puk=(0,), eyes=(0,), ph=2.4)),
                         ('tahai', [(-27.139584, -109.42699), (-27.139395, -109.426917), (-27.139415, -109.426867), (-27.139595, -109.426951)], [4.6], 1, dict(ph=2.2)),
                         ('vaiuri', [(-27.14017, -109.427392), (-27.139672, -109.427328), (-27.139679, -109.427258), (-27.140178, -109.427323)], [4.8, 4.0, 5.0, 4.6, 3.4], 4.6, dict(ph=1.8))):
    Q = np.array([xy(*q) for q in P]); u = unit(Q[1] - Q[0]); f = np.array([-u[1], u[0]]); f = f if f[0] > 0 else -f; row(nm, Q.mean(0), u, f, hs, g, plat=(np.hypot(*(Q[1] - Q[0])) * .8, np.hypot(*(Q[2] - Q[1]))), **kw)
row('urenga', xy(-27.154725, -109.401269), [0, 1], unit([-.9, .42]), [3.4], 1, plat=(12, 4), ph=1.3)
# every statue the volunteers and the quarry team have mapped
D = {}
for e in j:
    t = e.get('tags', {}); n = (t.get('name') or '').lower()
    if e['type'] == 'node' and (t.get('artwork_type') == 'statue' and 'moai' in n or n.startswith(('moai', 'cabeza de moai', 'the biggest moai', 'portuguese moai')) and t.get('historic')):
        p = xy(e['lat'], e['lon']); k = tuple(np.round(p / 1.0)); D[k] = p
q = json.load(open('/home/claude/work/moai_quarry.json')); osm = np.array(list(D.values())); Q = np.array(q['xy']); far = np.array([np.hypot(*(Q - p).T).min() > 12 for p in osm])
dots = np.r_[osm[far], Q]; print('mapped by volunteers outside the quarry', far.sum(), 'quarry team', len(Q), 'standing here', len(ST))
json.dump(dict(st=ST, ah=AH, dots=np.round(np.c_[(dots[:, 0] - OX) / 1000, -(dots[:, 1] - OY) / 1000], 4).ravel().tolist(), nosm=int(far.sum())), open('sites.json', 'w'), separators=(',', ':'))
for a in AH: print(a)
