import sys; sys.path.insert(0,'.')
from relief import *
from shapely import wkt
import pickle
lvl,st,Fw,Gw,pt,n=pickle.load(open('franklin.pkl','rb')); land,LK=pickle.load(open('geom.pkl','rb'))
fr=Frame((384000,5251000,420000,5304000),25); D,tr=dem('franklin2_25'); z=fr.crop(D,tr); print(z.shape)
sea=fr.mask(land)<.5; lk=fr.mask(unary_union(LK))>.4
im=render(z,25,sea if sea.any() else None,lk,zf=1.6,smooth=1.1)
R=osm('rivers'); wat=unary_union(LK).union(Polygon([(0,0),(1,0),(1,1)]))
nm=lambda *k:[way(e) for e in R if e['tags'].get('name') in k and len(e.get('geometry') or [])>1]
im=fr.lines(im,nm('Olga River','Denison River','Maxwell River','Jane River','Andrew River','Smith River','Sprent River','Hardwood River','Orange River','Albert River','Wanderer River'),(84,126,140),1.7,2,.8)
im=fr.lines(im,nm('Franklin River','Gordon River'),(245,240,226),5.4,2,.55); im=fr.lines(im,nm('Franklin River','Gordon River'),(36,92,116),3.0,2,1)
Image.fromarray(im).save('maps/franklin.png')
r=25; L=lvl[round((5330000-fr.y1)/r):,round((fr.x0-378000)/r):][:fr.H,:fr.W].copy(); L[L>71]=0
Image.fromarray(L).save('maps/franklin_level.png',optimize=True); import os; print(os.path.getsize('maps/franklin_level.png')//1024,'KB')
json.dump([s for s in st if s[0]<=70],open('maps/franklin_stats.json','w'))
c=im.astype('f4'); m=((L>0)&(L<=70)); e=nd.gaussian_filter(m.astype('f4'),.8)[...,None]; c=c*(1-e*.95)+np.array([62,112,138.])*e*.95
S=Image.new('RGB',(fr.W*2+20,fr.H),'white'); S.paste(Image.fromarray(im),(0,0)); S.paste(Image.fromarray(c.astype('u1')),(fr.W+20,0)); S.resize((1450,int(1450*fr.H/(fr.W*2+20)))).save('/tmp/fr.png')
from pyproj import Transformer
for nme,lo,la in (('Warners',145.69,-42.56861),('dam',145.7319,-42.58389)): x,y=T.transform(lo,la); print(nme,fr.px([(x,y)])/[fr.W,fr.H])
