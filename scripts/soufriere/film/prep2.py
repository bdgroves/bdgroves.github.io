import numpy as np, cv2, rasterio, json
from PIL import Image
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_origin
Image.MAX_IMAGE_PIXELS=None
O='v2/site/vol/'; OX,OY=690000.,1430000.; X0,X1,Y0,Y1=690500,703500,1470400,1481400; AZ=228.
h=np.load('h2.npy'); H,W=h.shape; ss=lambda q,a,b:(lambda t:t*t*(3-2*t))(np.clip((q-a)/(b-a),0,1))
soft=cv2.resize(np.asarray(Image.open('site/vol/cone-x.png'))[...,2],(W,H),interpolation=cv2.INTER_LINEAR).astype('f4')/255
def get(f,T,w,hh,res):
    d=rasterio.open(f); a=d.read(1); a[a==d.nodata]=np.nan; o=np.full((hh,w),np.nan,'f4')
    reproject(a,o,src_transform=d.transform,src_crs=d.crs,dst_transform=T,dst_crs=d.crs,src_nodata=np.nan,dst_nodata=np.nan,resampling=Resampling.average if d.res[0]<res else Resampling.cubic); return o
T2=from_origin(X0,Y1,2,2); L=get('sat/cone_StVincent_1m_DEM.tif',T2,W,H,2); C=get('sat/crater_StVincent_1m_DEM.tif',T2,W,H,2); L=np.where(np.isfinite(C),C,L)+1.3
ok=np.isfinite(L)&(L>-5); 
def fillD(D,ok):     # smooth fill of a difference surface across holes
    out=np.where(ok,D,0).astype('f4'); m=ok.astype('f4'); res=np.zeros_like(out); left=np.ones_like(out)
    for s in(4,12,36,110):
        k=max(1,s//4); sz=(W//k,H//k); a=cv2.GaussianBlur(cv2.resize(out,sz,interpolation=cv2.INTER_AREA),(0,0),s/k); b=cv2.GaussianBlur(cv2.resize(m,sz,interpolation=cv2.INTER_AREA),(0,0),s/k)
        v=cv2.resize(a/np.maximum(b,1e-4),(W,H),interpolation=cv2.INTER_LINEAR); w=ss(cv2.resize(b,(W,H),interpolation=cv2.INTER_LINEAR),.02,.35)*left; res+=v*w; left-=w
    return np.where(ok,D,res)
E,N=np.meshgrid(X0+1+2*np.arange(W,dtype='f4'),Y1-1-2*np.arange(H,dtype='f4'))
D=np.clip(L-h,-260,260); Lf=h+fillD(D,ok); print('scan holes filled, share of land',float((~ok)[h>5].mean()))
old=np.hypot(E-697000,N-1474800)                      # old summit crater, radius ~850 m
wb=ss(cv2.GaussianBlur(soft,(0,0),8),.25,.7)*ss(old,900,1030)*ss(h,3,20)*ok; wb=cv2.GaussianBlur(wb.astype('f4'),(0,0),4); before=h*(1-wb)+(Lf+.0)*wb; print('2014 gaps patched with the scan: share of land',float((wb>.5)[h>5].mean()))
r=np.hypot(E-696900,N-1474780); wa=1-ss(r,2000,3000); after=before*(1-wa)+Lf*wa; np.save('hb.npy',before); np.save('ha.npy',after)
print('dome top',before[np.hypot(E-696850,N-1474780)<350].max(),'after floor',after[np.hypot(E-696850,N-1474780)<350].min())
def horizon(h5,az,far=4500):
    a_=np.radians(az); ux,uy=np.sin(a_),-np.cos(a_); out=np.zeros_like(h5); d=7.
    while d<far:
        s=cv2.warpAffine(h5,np.array([[1,0,ux*d/5],[0,1,uy*d/5]],'f4'),(h5.shape[1],h5.shape[0]),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderValue=0); out=np.maximum(out,(s-h5)/d); d=d*1.06+2
    return out
CB=(695500,699300,1473000,1476800)
def pack(z,suf,tag,x0,x1,y0,y1,res,step,fineC=None):
    c=z[(Y1-y1)//2:(Y1-y0)//2,(x0-X0)//2:(x1-X0)//2]; w,hh=int((x1-x0)/res),int((y1-y0)/res)
    n=cv2.resize(c,(w,hh),interpolation=cv2.INTER_AREA if res>2 else cv2.INTER_CUBIC)
    if fineC is not None: n=np.where(np.isfinite(fineC),fineC,n); a=np.isfinite(fineC).astype('f4'); a=cv2.GaussianBlur(cv2.erode(a,np.ones((9,9))),(0,0),3); n=n*a+cv2.resize(c,(w,hh),interpolation=cv2.INTER_CUBIC)*(1-a)
    n=cv2.GaussianBlur(n.astype('f4'),(0,0),.7); gy,gx=np.gradient(n,res); k=1/np.sqrt(1+gx*gx+gy*gy); nx,nz=-gx*k,-gy*k
    u,v=(x0-X0)/5.,(Y1-y1)/5.; M=np.array([[res/5,0,u+res/10-.5],[0,res/5,v+res/10-.5]],'f4'); g=lambda q:cv2.warpAffine(q,M,(w,hh),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    fine=np.clip(.5+(n-cv2.GaussianBlur(n,(0,0),5/res*2))*.09+(0 if res>1 else (n-cv2.GaussianBlur(n,(0,0),2.2))*.35),0,1); ao=g(AO)*np.clip(.55+.9*fine,.4,1.05)
    cv2.imwrite(O+f'{tag}{suf}-n.png',np.dstack([np.clip(g(HZ)*4,0,255),nz*127.5+127.5,nx*127.5+127.5]).round().clip(0,255).astype('u1'),[cv2.IMWRITE_PNG_COMPRESSION,1])
    cv2.imwrite(O+f'{tag}{suf}-x.png',np.dstack([fine*0,fine*255,np.clip(ao,0,1)*255]).round().astype('u1'),[cv2.IMWRITE_PNG_COMPRESSION,1])
    m=cv2.resize(c,(int((x1-x0)/step),int((y1-y0)/step)),interpolation=cv2.INTER_AREA).astype('<f4'); m.tofile(O+f'{tag}{suf}-h.f32'); print(tag+suf,n.shape,m.shape)
    return dict(x0=(x0-OX)/1000,z0=(OY-y1)/1000,w=(x1-x0)/1000,d=(y1-y0)/1000,nx=m.shape[1],nz=m.shape[0],step=step/1000)
c1=get('sat/crater_StVincent_1m_DEM.tif',from_origin(CB[0],CB[3],1,1),3800,3800,1)+1.3
P=json.load(open('site/vol/vol.json'))['periods']
for z,suf in((before,''),(after,'2')):
    h5=cv2.resize(z.astype('f4'),(W*2//5,H*2//5),interpolation=cv2.INTER_AREA); HZ=np.degrees(np.arctan(horizon(h5,AZ))); AO=np.mean([1-np.sin(np.arctan(horizon(h5,q,1500))) for q in range(0,360,24)],0).astype('f4')
    cone=pack(z,suf,'cone',X0,X1,Y0,Y1,2.5,8); cr=pack(z,suf,'crater',*CB,2 if suf=='' else 1,2.5,c1 if suf else None)
json.dump(dict(az=AZ,cone=cone,crater=cr,periods=P),open(O+'vol.json','w'))
