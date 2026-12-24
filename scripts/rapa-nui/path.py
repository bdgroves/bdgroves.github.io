"""Re-aim the statue stops: camera positions given in each platform's own frame (front, along, metres above its ground)."""
import json, numpy as np, re
from pyproj import Transformer
T = Transformer.from_crs(32712, 4326, always_xy=True); S = {a[6]: a for a in json.load(open('sites.json'))['ah']}; h = np.load('../../flightdata/island_h.npy'); A = json.load(open('../../flightdata/area.json'))
def P(n, f, a, z, look=False):
    s = S[n]; x = s[0] * 1000 + f * np.sin(s[2]) + a * np.cos(s[2]); y = s[1] * 1000 + f * np.cos(s[2]) - a * np.sin(s[2]); g = h[int((s[1] - A['z0']) / .01), int((s[0] - A['x0']) / .01)]
    lo, la = T.transform(668000 + x, 6998000 - y); return '%.6f, %.6f, %.1f' % (lo, la, max(g, 1) + z)
def k(t, n, c, l): return '[%g, %s, %s]' % (t, P(n, *c), P(n, *l))
R = lambda *r: ', '.join(r)
new = {
 'tong': (42, 68.5, R(k(42, 'tongariki', (230, 150, 70), (0, 0, 5)), k(49, 'tongariki', (92, 62, 20), (0, 8, 7)), k(56, 'tongariki', (46, 34, 8), (0, 10, 8)), k(63, 'tongariki', (30, 2, 5.5), (0, -14, 8.5)), k(68, 'tongariki', (30, -26, 7), (4, -46, 9)))),
 'anak': (204, 222.5, R(k(203, 'naunau', (170, -40, 60), (0, 0, 5)), k(212, 'naunau', (52, -14, 12), (0, 0, 5.5)), k(221, 'naunau', (24, 7, 5), (0, -1, 6)), )),
 'akiv': (269, 278.5, R(k(268, 'akivi', (120, 90, 34), (0, 0, 3)), k(276, 'akivi', (38, 26, 7), (0, 2, 3.5)), k(283, 'akivi', (24, -12, 4.5), (0, -1, 4)))),
 'kau': (301, 336.5, '[300, -109.4210, -27.1690, 520, -109.4340, -27.1870, 60], [311, -109.4295, -27.1788, 470, -109.4352, -27.1872, 10], [321, -109.4345, -27.1850, 430, -109.4410, -27.1925, 120], [330, -109.4425, -27.1905, 330, -109.4525, -27.2000, 0], [339, -109.4560, -27.1960, 260, -109.4400, -27.1880, 240]'),
 'tahai': (371, 396.5, R(k(371, 'vaiuri', (95, 120, 34), (0, 10, 4)), k(379, 'vaiuri', (44, 36, 8), (0, 4, 4.5)), k(387, 'vaiuri', (24, 8, 4), (0, 1, 4.6)), k(396, 'vaiuri', (33, -2, 4.6), (0, 0, 5)))),
}
s = open('app_part.js').read(); i = s.index('var K = ['); j = s.index('], END'); rows = re.findall(r'\[([^\[\]]+)\]', s[i + 8:j]); rows = ['[' + r + ']' for r in rows]
for a, b, r in new.values(): rows = [q for q in rows if not a - 1.5 <= float(q[1:].split(',')[0]) <= b] + re.findall(r'\[[^\[\]]+\]', r)
rows.sort(key=lambda q: float(q[1:].split(',')[0])); s = s[:i] + 'var K = [\n  ' + ',\n  '.join(', '.join(rows[n:n + 3]) for n in range(0, len(rows), 3)) + '\n' + s[j:]
open('app_part.js', 'w').write(s); print([float(q[1:].split(',')[0]) for q in rows])
