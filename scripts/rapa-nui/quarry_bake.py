"""Slim the Rano Raraku model (Lipo, Hunt and Pingel 2025, doi 10.5281/zenodo.17095895, CC BY-NC 4.0) for the web.
base = the whole crater at a middle level of detail; near = the finest level around the standing statues.
Writes site/quarry.bin, quarry-0.jpg, quarry-1.jpg, quarry-h.png and the settings for data.json."""
import json, os, zipfile, glob, io, numpy as np, cv2, sys, collections
import fast_simplification as fs
from scipy import ndimage as ndi
D = '/home/claude/flightdata/out/'; N = {str(n[5]): n for n in json.load(open(D + 'nodes.json')) if n[5]}; OX, OY = 668000., 6998000.
def load(kind):
    o = {}
    for f in sorted(glob.glob(D + 'quarry/%s_*.zip' % kind)):
        z = zipfile.ZipFile(f)
        for n in z.namelist():
            if not n.endswith('.bin'): continue
            i = n[:-4]; b = z.read(n); nv = int(np.frombuffer(b[:4], 'u4')[0]); off = 8
            p = np.frombuffer(b, 'f4', nv * 3, off).reshape(-1, 3); uv = np.frombuffer(b, 'f4', nv * 2, off + nv * 12).reshape(-1, 2)
            o[i] = (p.astype('f8') + np.array(N[i][2]), uv, cv2.imdecode(np.frombuffer(z.read(i + '.jpg'), 'u1'), 1))
    return o

def slim(p, uv, frac):
    """fewer triangles, keeping the photo lined up"""
    import pymeshlab as ml
    key = np.round(np.c_[p * 500, uv * 8192]).astype('i8'); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    pk, pinv = np.unique(np.round(p * 500).astype('i8'), axis=0, return_inverse=True); pinv = pinv.ravel(); V = np.zeros((len(pk), 3)); V[pinv] = p
    F = pinv.reshape(-1, 3); good = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F = F[good]; W = uv.reshape(-1, 3, 2)[good].reshape(-1, 2)
    O_ = V.mean(0); d = '/tmp/slim/'; os.makedirs(d, exist_ok=True)       # through a file, so each face knows it has a picture
    cv2.imwrite(d + 'x.png', np.zeros((8, 8, 3), 'u1')); open(d + 'm.mtl', 'w').write('newmtl a\nmap_Kd x.png\n')
    with open(d + 'm.obj', 'w') as h:
        h.write('mtllib m.mtl\nusemtl a\n'); np.savetxt(h, V - O_, 'v %.4f %.4f %.4f'); np.savetxt(h, W, 'vt %.6f %.6f'); n = np.arange(len(F)) * 3 + 1; np.savetxt(h, np.stack([F[:, 0] + 1, n, F[:, 1] + 1, n + 1, F[:, 2] + 1, n + 2], 1), 'f %d/%d %d/%d %d/%d')
    m = ml.MeshSet(verbose=False); m.load_new_mesh(d + 'm.obj')
    m.apply_filter('meshing_decimation_quadric_edge_collapse_with_texture', targetfacenum=int(len(F) * frac), qualitythr=.3, extratcoordw=1., preserveboundary=True, boundaryweight=2., optimalplacement=True, preservenormal=True)
    c = m.current_mesh(); return c.vertex_matrix() + O_, c.face_matrix(), c.wedge_tex_coord_matrix().reshape(-1, 3, 2)
def atlas(T, size, f):
    """pack every photo into one square"""
    from rectpack import newPacker
    pad = 2; s = 1.
    while True:
        R = {k: (max(8, int(t.shape[1] * s)), max(8, int(t.shape[0] * s))) for k, t in T.items()}; P = newPacker(rotation=False); [P.add_rect(w + 2 * pad, h + 2 * pad, k) for k, (w, h) in R.items()]; P.add_bin(size, size); P.pack()
        if len(P[0]) == len(T): break
        s *= .97
    A = np.full((size, size, 3), 110, 'u1'); U = {}
    for r in P[0]:
        w, h = R[r.rid]; t = cv2.resize(T[r.rid], (w, h), interpolation=cv2.INTER_AREA); A[r.y:r.y + h + 2 * pad, r.x:r.x + w + 2 * pad] = cv2.copyMakeBorder(t, pad, pad, pad, pad, cv2.BORDER_REPLICATE); U[r.rid] = ((r.x + pad) / size, (r.y + pad) / size, w / size, h / size)
    a = cv2.GaussianBlur(A, (0, 0), 1.); A = cv2.addWeighted(A, 1.45, a, -.45, 0); cv2.imwrite(f, A, [cv2.IMWRITE_JPEG_QUALITY, 80]); print(f, 'scale', round(s, 3)); return U
if __name__ == '__main__':
    import rasterio, os
    B, M = load('base'), {**load('near'), **load('more')}
    inbox = lambda x, y: (669499 < x < 669781 and 6998346 < y < 6998446) or (669590 < x < 669765 and 6998430 < y < 6998468); M = {k: v for k, v in M.items() if inbox(*N[k][2][:2])}
    ks = sorted(M, key=lambda k: N[k][2][0]); M1 = {k: M[k] for k in ks[:len(ks) // 2]}; M2 = {k: M[k] for k in ks[len(ks) // 2:]}
    # height difference between the drone survey and the satellite terrain
    dem = rasterio.open(D + 'dem_rapanui.tif'); g = dem.read(1); allp = np.concatenate([v[0][::7] for v in B.values()]); r, c = rasterio.transform.rowcol(dem.transform, allp[:, 0], allp[:, 1]); dz = allp[:, 2] - g[np.array(r, int), np.array(c, int)]; off = float(np.median(dz)); print('height offset', round(off, 2), 'spread', np.percentile(dz, [10, 90]).round(1))
    # where the fine pieces cover the ground, drop the coarse ones
    x0, y1 = 669150., 6999150.; res = .5; W = H = 2400; cov = np.zeros((H, W), 'u1')
    for p, uv, t in M.values():
        q = np.round(np.stack([(p[:, 0] - x0) / res, (y1 - p[:, 1]) / res], 1)).astype('i4').reshape(-1, 3, 2)
        for f in q: cv2.fillConvexPoly(cov, f, 1)
    cov = cv2.erode(cv2.morphologyEx(cov, cv2.MORPH_CLOSE, np.ones((5, 5), 'u1')), np.ones((3, 3), 'u1')); print('fine area m2', cov.sum() * res * res)
    out = []; tris = 0; tops = np.full((400, 400), np.nan, 'f4'); gs = 3.
    for idx, (S, frac) in enumerate(((B, float(sys.argv[1])), (M1, float(sys.argv[2])), (M2, float(sys.argv[2])))):
        U = atlas({k: v[2] for k, v in S.items()}, 4096, 'site/quarry-%d.jpg' % idx); VV, FF, TT = [], [], []; n = 0
        for k, (p, uv, t) in S.items():
            if idx == 0:
                a = np.clip(((y1 - p[:, 1]) / res).astype(int), 0, H - 1); b = np.clip(((p[:, 0] - x0) / res).astype(int), 0, W - 1); keep = np.repeat((cov[a, b] == 0).reshape(-1, 3).any(1), 3)       # keep any triangle that reaches past the edge
                if keep.sum() < 9: continue
                p, uv = p[keep], uv[keep]
            v, f, w = slim(p, uv, frac); u = U[k]; VV.append(v); FF.append(f + n); TT.append(np.stack([u[0] + np.clip(w[..., 0], 0, 1) * u[2], u[1] + np.clip(w[..., 1], 0, 1) * u[3]], -1)); n += len(v)
        V, F, T = np.concatenate(VV), np.concatenate(FF), np.concatenate(TT); V[:, 2] -= off; tris += len(F)
        # smooth normals across pieces
        _, inv = np.unique(np.round(V * 20).astype('i8'), axis=0, return_inverse=True); inv = inv.ravel(); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); nn = np.zeros((inv.max() + 1, 3)); [np.add.at(nn, inv[F[:, j]], fn) for j in range(3)]; nn = nn[inv]; nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-9; print('facing up', (nn[:, 2] > 0).mean().round(3))
        key = np.c_[F.ravel(), (np.round(T.reshape(-1, 2) * 8191) * 8).astype('i8')]; uq, ix = np.unique(key, axis=0, return_inverse=True); ix = ix.ravel(); vi = uq[:, 0]; P = V[vi]; Q = nn[vi]
        # order for the graphics cache: triangles sorted along rows
        O = np.array([(P[:, 0].min() + P[:, 0].max()) / 2, (P[:, 1].min() + P[:, 1].max()) / 2, P[:, 2].mean()]); sc = float(np.abs(P - O).max() / 32000)
        w3 = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); I = ix.reshape(-1, 3)
        pos = np.c_[np.round(w3(P - O) / sc), np.zeros(len(P))].astype('i2'); out.append((len(P), I.size, idx, ((O[0] - OX) / 1000, O[2] / 1000, -(O[1] - OY) / 1000), sc / 1000, pos, uq[:, 1:].astype('u2'), np.c_[np.round(w3(Q) * 127), np.zeros(len(P))].astype('i1'), I.astype('u4')))
        tri = V[F]; zt = tri[:, :, 2].mean(1); o_ = np.argsort(zt); lay = np.full((400, 400), np.nan, 'f4'); px = np.round(np.stack([(tri[:, :, 0] - x0) / gs, (y1 - tri[:, :, 1]) / gs], -1) - .5).astype('i4')
        for t_ in o_: cv2.fillConvexPoly(lay, px[t_], float(zt[t_]))
        tops = np.fmax(tops, lay)
        if idx == 0:       # mean photo color on the same grid, so the satellite picture can be blended toward it
            A = cv2.imread('site/quarry-0.jpg'); tc = T.mean(1); cc = cv2.blur(A, (9, 9))[np.clip((tc[:, 1] * 4096).astype(int), 0, 4095), np.clip((tc[:, 0] * 4096).astype(int), 0, 4095)]; col = np.zeros((400, 400, 3), 'f4')
            for t_ in o_: cv2.fillConvexPoly(col, px[t_], [float(q) for q in cc[t_]])
        print(idx, 'vertices', len(P), 'triangles', len(F))
    b = np.array([len(out)], 'u4').tobytes()
    for nv, ni, tx, O, sc, p, u, n, I in out: b += np.array([nv, ni, tx], 'u4').tobytes() + np.array([*O, sc], 'f4').tobytes() + p.tobytes() + u.tobytes() + n.tobytes() + I.tobytes()
    open('site/quarry.bin', 'wb').write(b); print('quarry.bin MB', len(b) / 1e6, 'triangles', tris)
    ok = np.isfinite(tops); fill = ndi.binary_closing(ok, iterations=3); ii = ndi.distance_transform_edt(~ok, return_distances=False, return_indices=True); t = np.where(fill, tops[ii[0], ii[1]], np.nan); np.savez('quarry_h.npz', col=col, h=t, step=gs / 1000, x0=(x0 - OX) / 1000, z0=-(y1 - OY) / 1000)
