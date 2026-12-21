# out/rv-*.glb  ->  games/3d/assets/rv-*.mesh.gz : 16-bit positions and uvs, 8-bit normals, deltas, byte planes, gzip
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../..')
import json,struct,gzip,sys,os,glob,shutil,numpy as np
O=HERE+'/out/'; D=ROOT+'/games/3d/assets/'
def zz(a): d=np.diff(a.astype('i8'),axis=0,prepend=np.zeros((1,)+a.shape[1:],'i8')); return ((d<<1)^(d>>63)).astype('u8')
def planes(a,n): a=a.reshape(len(a),-1).T.reshape(-1); return b''.join(((a>>(8*k))&255).astype('u1').tobytes() for k in range(n))
def pack(f):
    b=open(f,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+jl]); B=20+jl+8; T={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}; C={'SCALAR':1,'VEC2':2,'VEC3':3}
    def acc(i): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; n=C[a['type']]; return np.frombuffer(b,T[a['componentType']],a['count']*n,B+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
    head=[]; body=b''
    for nd in j['nodes']:
        if 'mesh' not in nd: continue
        assert not any(k in nd for k in ('rotation','scale')),nd
        p=j['meshes'][nd['mesh']]['primitives'][0]; P=acc(p['attributes']['POSITION']).astype('f8')+np.array(nd.get('translation',[0,0,0])); N=acc(p['attributes']['NORMAL']); I=acc(p['indices'])[:,0]; U=acc(p['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in p['attributes'] else np.zeros((len(P),2))
        if nd['name']=='leaves' and 'rv-tree' in f:   # drop leaf sprays that float clear of the wood
            tw=next(x for x in j['nodes'] if x.get('name')=='tree'); W=acc(j['meshes'][tw['mesh']]['primitives'][0]['attributes']['POSITION'])+np.array(tw.get('translation',[0,0,0])); c=P[I.reshape(-1,3)].mean(1); near=np.array([((W-x)**2).sum(1).min()**.5 for x in c])
            crowd=np.array([(((c-x)**2).sum(1)<.8**2).sum() for x in c]); keep=(near<.75)|(crowd>34); print('  leaves dropped',(~keep).sum(),'of',len(keep),np.percentile(near,[50,90,99]).round(2),np.percentile(crowd,[1,5,10,50])); I=I.reshape(-1,3)[keep].reshape(-1)
        lo,hi=P.min(0),P.max(0); s=np.maximum(hi-lo,1e-6)/65535; q=np.round((P-lo)/s).astype('i4'); n=np.clip(np.round(N*127),-127,127).astype('i4'); ul,uh=U.min(0),U.max(0); us=np.maximum(uh-ul,1e-6)/65535; u=np.round((U-ul)/us).astype('i4')
        _,first,inv=np.unique(np.concatenate([q,n,u],1),axis=0,return_index=True,return_inverse=True); I=inv.reshape(-1)[I]; seen,order=np.unique(I,return_index=True); rank=np.empty(len(first),'i8'); o=seen[np.argsort(order)]; rank[o]=np.arange(len(o)); I=rank[I]; src=first[o]
        blobs=planes(zz(q[src]),3)+planes(zz(n[src]),2)+planes(zz(u[src]),3)+planes(zz(I[:,None]),3); head.append(dict(name=nd['name'],v=len(src),i=len(I),lo=[round(float(x),5) for x in lo],s=[float('%.6g'%x) for x in s],ul=[round(float(x),6) for x in ul],us=[float('%.6g'%x) for x in us])); body+=blobs
    h=json.dumps(head,separators=(',',':')).encode(); z=gzip.compress(struct.pack('<I',len(h))+h+body,9,mtime=0); o=D+os.path.basename(f)[:-4]+'.mesh.gz'; open(o,'wb').write(z); print(os.path.basename(f),len(b)//1024,'->',len(z)//1024,'KB',[(x['name'],x['v'],x['i']//3) for x in head])
for f in sorted(glob.glob(O+'rv-*.glb')):
    d=D+os.path.basename(f)[:-4]+'.mesh.gz'
    if not os.path.exists(d) or os.path.getmtime(d)<os.path.getmtime(f): pack(f)
for f in glob.glob(O+'rv_*.webp')+glob.glob(O+'rv-juniper.webp'):
    d=D+os.path.basename(f)
    if not os.path.exists(d) or os.path.getmtime(d)<os.path.getmtime(f): shutil.copy2(f,d)
