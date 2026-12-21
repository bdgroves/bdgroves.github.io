import os,json,numpy as np,ctypes,gzip
from pyproj import Transformer
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import map_coordinates,gaussian_filter,zoom
os.makedirs('out',exist_ok=True)
LAT,LON=37.8007605,-120.1001862; CRS=f"+proj=aeqd +lat_0={LAT} +lon_0={LON} +datum=WGS84 +units=m"
T=Transformer.from_crs("EPSG:4326",CRS,always_xy=True); FT=.3048
pts=[(37.8008,-120.1002,3855),(37.9688,-120.1196,5823),(37.9027,-119.898,5725),(37.838,-120.233,2950),(37.813,-120.064,3015),(37.823,-120.258,2840),(37.81,-120.29,1300),(37.75,-120.40,900),(37.711,-120.198,1700),(37.747,-120.13,3100),(37.76,-119.97,5600),(37.963,-120.24,2650),(37.984,-120.382,1825),(38.04,-120.233,3640),(38.09,-120.135,5060),(38.19,-119.99,5620),(37.98,-119.95,5000),(37.895,-120.02,4300),(37.925,-120.03,4700),(37.90,-120.15,3600),(37.93,-120.17,3900),(37.81,-119.945,3900),(37.485,-119.966,2100),(37.60,-120.05,2900),(37.65,-120.1,2800),(37.66,-120.30,1500),(37.9,-120.45,1300),(38.1,-120.45,2300),(37.8,-120.65,500),(37.5,-120.5,400),(38.2,-120.6,1200),(38.3,-120.2,6200),(37.4,-119.75,3600),(37.6,-119.75,5200),(38.35,-119.8,9200),(38.5,-120.0,8000),(37.6,-121.0,90),(38.1,-121.1,80),(37.3,-120.5,170),(37.2,-120.1,350),(38.6,-120.6,3800),(37.2,-119.5,6000),(37.784,-120.08,3300),(37.79,-120.13,3250)]
riv=[[(37.948,-119.788,3500),(37.90,-119.86,2900),(37.885,-119.93,2300),(37.888,-119.97,2150),(37.86,-120.0,1800),(37.842,-120.045,1450),(37.855,-120.085,1300),(37.864,-120.116,1200),(37.868,-120.16,1100),(37.89,-120.21,950),(37.897,-120.253,850),(37.86,-120.32,810),(37.80,-120.35,800),(37.72,-120.40,790)],
[(38.09,-120.03,4200),(38.0,-120.06,3200),(37.94,-120.07,2400),(37.90,-120.09,1800),(37.864,-120.116,1200)],[(37.80,-119.90,3700),(37.82,-119.96,3000),(37.825,-120.01,2500),(37.842,-120.045,1450)],
[(37.97,-119.915,4400),(37.92,-119.95,2800),(37.888,-119.97,2150)],[(38.05,-120.17,3000),(37.97,-120.2,1900),(37.897,-120.253,850)],[(37.66,-119.8,1800),(37.60,-119.97,1300),(37.6,-120.13,1000),(37.6,-120.27,870),(37.55,-120.4,500)]]
KF=90.0
P=np.array([(*T.transform(o,a),e*FT) for a,o,e in pts]); rbf=RBFInterpolator(P[:,:2]/1e4,P[:,2],kernel='linear',smoothing=.0)
Y=json.load(open('../../california-by-decibel/data/yosemite.json')); D=np.array(Y['dem']['v'],'f4').reshape(Y['dem']['h'],Y['dem']['w']); bb=Y['bbox']; A=Transformer.from_crs(CRS,"ESRI:102039",always_xy=True)
rng=np.random.default_rng(4)
def fbm(n,cell,wav,octs,ridged=False,seed=0):
    r=np.random.default_rng(seed); out=np.zeros((n,n),'f4'); amp=1; ext=n*cell
    for o in range(octs):
        k=max(2,int(ext/wav*2**o)+3)
        if k>n: break
        g=r.standard_normal((k,k)).astype('f4'); z=np.linspace(0,k-3,n)+1; gy,gx=np.meshgrid(z,z,indexing='ij'); v=map_coordinates(g,[gy,gx],order=3)
        out+=amp*((1-2*np.abs(v)*.7) if ridged else v); amp*=.52
    return out
def build(half,cell,drops,name):
    n=int(2*half/cell)+1; ax=np.linspace(-half,half,n); E,N=np.meshgrid(ax,-ax)     # row 0 = north
    q=np.stack([E.ravel(),N.ravel()],1); c=max(1,n//200); 
    lo=np.linspace(-half,half,n//c+1); le,ln=np.meshgrid(lo,-lo); h=rbf(np.stack([le.ravel(),ln.ravel()],1)/1e4).reshape(le.shape); h=zoom(h,n/h.shape[0],order=1)[:n,:n].astype('f4')
    h=gaussian_filter(h,1200/cell)
    # keep the known summits as local highs
    for e0,n0,z in P[:3]: d2=((E-e0)**2+(N-n0)**2); k=np.exp(-d2/(2*1500**2)); i,j=int(round((half-n0)/cell)),int(round((e0+half)/cell)); h+=k*max(0,z-h[i,j])
    rel=np.clip((h-60)/900,0,1.4); h+=rel*(110*fbm(n,cell,9000,3,True,2))
    lib=ctypes.CDLL('./sp.so'); fp=ctypes.POINTER(ctypes.c_float); up=ctypes.POINTER(ctypes.c_ubyte)
    UF=np.clip(1+.35*fbm(n,cell,2500,4,False,55),.3,1.9).astype('f4'); tgt=h.copy(); cur=None; steps=[s_ for s_ in (8,4,2,1) if (n-1)//s_>=100]
    for step in steps:
        m_=(n-1)//step+1; ec=cell*step; ee,nn=E[::step,::step],N[::step,::step]; t=np.ascontiguousarray(gaussian_filter(tgt,step*.5)[::step,::step],'f4'); f=np.full(t.shape,1e9,'f4'); fd=np.full(t.shape,1e9,'f4')
        for R in riv:
            V=[(*T.transform(o,a),e*FT) for a,o,e in R]; w=260*np.sin(ee/900+nn/1300)+130*np.sin(ee/370-nn/510)
            for (x0,y0,z0),(x1,y1,z1) in zip(V,V[1:]):
                dx,dy=x1-x0,y1-y0; L=dx*dx+dy*dy; tt=np.clip(((ee+w-x0)*dx+(nn+w-y0)*dy)/L,0,1); d=np.hypot(ee+w-x0-tt*dx,nn+w-y0-tt*dy); q=d<fd; f=np.where(q,z0+tt*(z1-z0),f); fd=np.minimum(fd,d)
        fx=(fd<ec*.75).astype('u1'); t=np.minimum(t,f+fd*.40+30).astype('f4'); rn=np.random.default_rng(step)
        cur=fbm(m_,ec,9000,5,False,77)*18+60 if cur is None else map_coordinates(cur,np.meshgrid(np.arange(m_)/2,np.arange(m_)/2,indexing='ij'),order=1,mode='nearest').astype('f4')+fbm(m_,ec,ec*4,2,False,30+step)*2.5
        cur=np.ascontiguousarray(cur,'f4'); sg=2600/ec
        for it in range({8:260,4:90,2:40,1:20}[step]):
            cur=np.where(fx>0,0,cur+2.3*UF[::step,::step]*(.6+.8*rn.random(t.shape))).astype('f4')
            if step>2 or it%2==0: cur=.96*cur+.04*gaussian_filter(cur,.8)
            cur[0]=cur[1];cur[-1]=cur[-2];cur[:,0]=cur[:,1];cur[:,-1]=cur[:,-2]; cur=np.ascontiguousarray(np.where(fx>0,0,cur),'f4')
            lib.step(cur.ctypes.data_as(fp),np.ascontiguousarray(fx).ctypes.data_as(up),m_,ctypes.c_float(ec),ctypes.c_float(.00034*1000**.0*62.5/62.5*30/30*1.0*KF),ctypes.c_float(.60))
        cur=gaussian_filter(cur,.45)
    sgm=2400/cell; det=cur-gaussian_filter(cur,sgm); g0=gaussian_filter(t,900/cell+1); amp=.22+.8*np.clip((g0-200)/650,0,1); print('detail rms',det.std()); h=g0+det*amp
    lim=f+np.maximum(0,fd-40)*.50; h=np.minimum(h,np.where(fd<2600,lim,1e9)); h=np.maximum(h,np.where(fd<4000,f+fd*.05,5)); h=gaussian_filter(h,1.0)
    for e0,n0,z in P[:3]: k=np.exp(-((E-e0)**2+(N-n0)**2)/(2*800**2)); i,j=int(round((half-n0)/cell)),int(round((e0+half)/cell)); h+=k*(z-h[i,j])
    X,Yy=A.transform(E,N); u=(X-bb[0])/(bb[2]-bb[0])*(D.shape[1])-.5; v=(bb[3]-Yy)/(bb[3]-bb[1])*D.shape[0]-.5
    r=map_coordinates(D,[v,u],order=3,mode='nearest'); edge=np.minimum(np.minimum(u,D.shape[1]-1-u),np.minimum(v,D.shape[0]-1-v))*444; g=np.clip(edge/3500,0,1); g=g*g*(3-2*g)
    detail=np.clip((r-900)/1500,0,1)*(34*fbm(n,cell,900,4,True,12)) if cell<200 else 0
    print(name,n,'real cells %.0f%%'%(100*(g>0).mean()),'offset at seam',np.median((r-h)[(g>0)&(g<.4)]))
    h=h*(1-g)+(r+detail)*g; h=np.maximum(h,5); i=n//2; h=h
    RR=np.hypot(E,N); cap=1175-np.minimum(RR*.24,150)-RR*.030; rel_=np.clip((RR-5200)/4200,0,1); over=h-cap; h=np.where(over>0,cap+over*(.05+.95*rel_*rel_*(3-2*rel_)),h); h=gaussian_filter(h,.7); h=h+np.exp(-RR**2/(2*190**2))*(1175-h[i,i])
    i=n//2; print(' at tower',h[i,i],' river 4km N',h[int((half-7000)/cell),i-int(1000/cell)],'Duckwall',h[int((half-18690)/cell),int((half-1720)/cell)]/FT)
    lo=float(h.min()); sc=(float(h.max())-lo)/65000; open(f'out/{name}.u16.gz','wb').write(gzip.compress(np.round((h-lo)/sc).astype('<u2').tobytes(),9)); return h,dict(n=n,half=half,cell=cell,offset=lo,scale=sc)
mid,a=build(32000,62.5,900000,'land-mid'); far,b=build(110000,430,30000,'land-far')
json.dump(dict(mid=a,far=b),open('out/land.json','w'))
from PIL import Image
def hs(h,c): gy,gx=np.gradient(h,c); s=1/np.sqrt(1+gx**2+gy**2); return np.clip((.6*gx-.6*-gy*-1+.55)*s,0,1)
Image.fromarray(np.hstack([(hs(mid,62.5)*255).astype('u1'),np.array(Image.fromarray((hs(far,430)*255).astype('u1')).resize((1025,1025)))])).save('out/preview_land.jpg')
