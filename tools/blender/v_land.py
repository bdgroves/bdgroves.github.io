import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../..')
import json,gzip,zlib,numpy as np,cv2
A=ROOT+'/games/railroad-valley-3d/assets/'; O=ROOT+'/games/3d/assets/'; g=json.load(open(A+'terrain.json'))
def H(k): v=g['heights'][k]; return np.frombuffer(gzip.decompress(open(A+v['file'],'rb').read()),'<u2').reshape(v['width'],-1).astype('f8')*.05+1400, v['size']/v['width'], v['size']
info={}
for k,step in (('mid',.1),('far',.25)):
    h,c,s=H(k); q=np.round((h-1430)/step).astype('i4'); r=q.copy()                    # planar predictor, then low and high bytes apart: gzip likes that
    r[1:,1:]=q[1:,1:]-q[1:,:-1]-q[:-1,1:]+q[:-1,:-1]; r[0,1:]=q[0,1:]-q[0,:-1]; r[1:,0]=q[1:,0]-q[:-1,0]
    z=((r<<1)^(r>>31)).astype('<u2'); b=z.tobytes(); lo,hi=b[0::2],b[1::2]; f=gzip.compress(lo+hi,9,mtime=0); open(O+f'rv-{k}.dem.gz','wb').write(f); info[k]={'n':h.shape[0],'size':s,'step':step}; print(k,len(f)//1024,'KB',q.min(),q.max(),z.max())
json.dump({'off':1430,**info},open(O+'rv-land.json','w'))
# the aerial photo: take its own sunlight back out, paint out the farm, and even the seams
im=cv2.imread(A+'naip-far.webp').astype('f4')/255; W=im.shape[0]; h,c,s=H('far'); hh=cv2.resize(h.astype('f4'),(W,W),interpolation=cv2.INTER_CUBIC); px=s/W
lin=im**2.2; L=lin.mean(2)
gy,gx=np.gradient(cv2.GaussianBlur(hh,(0,0),1.0),px); n=1/np.sqrt(gx*gx+gy*gy+1); steep=(1/n-1)>.02
base=cv2.GaussianBlur(L,(0,0),25)+1e-3; rel=L/base; best=None
for az in range(90,271,10):
    for el in (35,45,55):
        a,e=np.radians(az),np.radians(el); v=(np.sin(a)*np.cos(e),-np.cos(a)*np.cos(e),np.sin(e)); d=np.clip((-gx*v[0]-gy*v[1]+v[2])*n,0,1); cc=np.corrcoef(d[steep],rel[steep])[0,1]
        if best is None or cc>best[0]: best=(cc,az,el,d)
print('photo sun',best[:3]); d=best[3]; k=np.polyfit(d[steep],rel[steep],1); print('fit',k)
fit=np.clip((k[0]*d+k[1])/(k[0]*np.sin(np.radians(best[2]))+k[1]),.45,1.3); lin=lin/fit[:,:,None]
xy=lambda x,z:(int((x/s+.5)*W),int((z/s+.5)*W))
u8=(np.clip(lin,0,1)**(1/2.2)*255).astype('u1'); q=W/1100
mask=np.zeros((W,W),'u1')
for x0,y0,x1,y1 in ((444,652,480,687),(468,627,550,687),(560,650,582,682),(131,1018,206,1072)): mask[int(y0*q):int(y1*q),int(x0*q):int(x1*q)]=255
for (cx,cy),(dx,dy) in (((512,657),(18,-92)),((168,1045),(30,-150))):
    mm=np.zeros_like(mask); r=(75,45); x0,y0,x1,y1=[int(v*q) for v in (cx-r[0],cy-r[1],cx+r[0],cy+r[1])]; mm[y0:y1,x0:x1]=mask[y0:y1,x0:x1]
    src=np.roll(u8,(int(-dy*q),int(-dx*q)),(0,1)); ys,xs=np.where(mm); c0=(int((xs.min()+xs.max())//2),int((ys.min()+ys.max())//2)); u8=cv2.seamlessClone(src,u8,cv2.dilate(mm,np.ones((5,5))),c0,cv2.NORMAL_CLONE)
f=u8.astype('f4'); col=int(np.argmax(np.abs(np.diff(f.mean(2),axis=1)).mean(0)[int(195*q):int(225*q)])+195*q); print('seam',col/q)
d_=cv2.GaussianBlur((f[:,col+3:col+40].mean(1)-f[:,col-38:col-1].mean(1))[:,None,:],(1,0),40) if False else np.stack([cv2.GaussianBlur((f[:,col+3:col+30].mean(1)-f[:,col-28:col-1].mean(1))[:,i:i+1],(1,161),50)[:,0] for i in range(3)],1)
w_=np.clip(1-(col-np.arange(W))/(150*q),0,1)*(np.arange(W)<=col); w_=w_*w_*(3-2*w_); f+=d_[:,None,:]*w_[None,:,None]; u8=np.clip(f,0,255).astype('u1')
cv2.imwrite(O+'rv-land.webp',u8,[cv2.IMWRITE_WEBP_QUALITY,82]); import os; print(os.path.getsize(O+'rv-land.webp')//1024,'KB')
for f,q in (('playa',78),('gravel',78),('sand',78),('rock',78)):
    a=cv2.imread(A+f+'-detail.webp'); b=cv2.imread(A+f+'-normal.webp'); cv2.imwrite(O+f'rv-{f}.webp',cv2.resize(a,(640,640),interpolation=3),[cv2.IMWRITE_WEBP_QUALITY,q]); cv2.imwrite(O+f'rv-{f}-n.webp',cv2.resize(b,(640,640),interpolation=3),[cv2.IMWRITE_WEBP_QUALITY,80]); print(f,os.path.getsize(O+f'rv-{f}.webp')//1024,os.path.getsize(O+f'rv-{f}-n.webp')//1024)
from PIL import Image
Image.open(A+'scrub.webp').resize((1200,800),3).save(O+'rv-scrub.webp',quality=78,alpha_quality=80); print(os.path.getsize(O+'rv-scrub.webp')//1024)
