import json,re,numpy as np
from bake import M,F,D
import datetime
J=json.load(open(D+'meta.json'));L=json.load(open(D+'labels.json'));RT=json.load(open(D+'routes.json'))
def P(k,lat,lon):x,y=F[k].transform(lon,lat);return [round(float(x),3),round(float(-y),3)]
def gpx(i):
    t=open(D+f'tdu{i}.gpx').read()
    p=np.array([(float(a),float(b)) for a,b in re.findall(r'<trkpt[^>]*?lat="([-\d.]+)"[^>]*?lon="([-\d.]+)"',t)]);e=np.array([float(x) for x in re.findall(r'<ele>([-\d.]+)',t)]);return p,e
def line(k,lon,lat,n):
    x,y=F[k].transform(lon,lat);y=-y;s=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))];q=np.linspace(0,s[-1],n)
    return np.c_[np.interp(q,s,x),np.interp(q,s,y)],s
def steep(p,e,s,length,after=0,before=1e9):
    q=np.arange(0,s[-1],.02);h=np.interp(q,s,e);w=int(length/.02);g=h[w:]-h[:-w];ok=(q[w:]>after)&(q[w:]<before);g=np.where(ok,g,-1);i=int(g.argmax());return q[i+w],g[i]/(length*10)
KM=[164.9,145.6,166.2,144.7,116.4,136.2];SG={1:2700,2:1500,3:3700,4:2151,5:1700,6:2607}
def tdu():
    out=[];pl={}
    info=[('Henley Beach','Gumeracha','Tue','ADELAIDE HILLS','Checker Hill, three times','The climbers go to work on day one. Checker Hill averages 14.2 percent, and it comes around three times before the uphill finish.'),
    ('Angaston','Angaston','Wed','BAROSSA VALLEY','Laps through wine country','Three loops of the Barossa with Menglers Hill in each. This is the best chance for the fast finishers, though the last drag tilts uphill.'),
    ('Lobethal','Campbelltown','Thu','ADELAIDE HILLS','Corkscrew Road, twice','Two trips past Mount Lofty, then two climbs of Corkscrew Road in the last 25 km. The finish is five kilometres after the second one.'),
    ('Glenelg','Victor Harbor','Fri','FLEURIEU PENINSULA','Coast to coast','From the tram stop at Glenelg to the seafront at Victor Harbor. New to the race, Nettle Hill waits about 21 km from the line.'),
    ('Christies Beach','Willunga Hill','Sat','McLAREN VALE','Willunga Hill, the other way','The famous finish with a twist: the coast loop runs in reverse. Up Willunga once, around again, and the second time is for the win.'),
    ('Norwood','Stirling','Sun','ADELAIDE HILLS','All the way to Stirling','A last day of climbs, starting with the long pull to Ashton. Nobody in the lead gets to relax before the final lap of Stirling.')]
    CL={1:[('Checker Hill',.6,60,None)],2:[],3:[('Corkscrew Road',2.4,130,None)],4:[('Nettle Hill',2.0,115,140)],5:[('Coxs Hill',None,None,None)],6:[('Checker Hill',.6,38,70)]}
    for i in range(1,7):
        a,b,dow,zone,head,story=info[i-1];p,e=gpx(i);ln,s=line('tdu',p[:,1],p[:,0],700);neut=max(0,s[-1]-KM[i-1])
        at=lambda km:[round(float(np.interp(km+neut,s,F['tdu'].transform(p[:,1],p[:,0])[0])),3),round(float(-np.interp(km+neut,s,F['tdu'].transform(p[:,1],p[:,0])[1])),3)]
        hi=[]
        for n,l,af,be in CL[i]:
            if l:
                k,g=steep(p,e,s,l,af+neut,(be or 1e9)+neut);print(i,n,'km',round(k-neut,1),'grade',round(g,1));hi.append([n,*at(k-neut)])
        if i==2:hi.append(['Menglers Hill',*P('tdu',-34.53752,139.00515)])
        if i==3:hi.append(['Mount Lofty',*at(24)])
        if i==4:hi.append(['Myponga',*P('tdu',-35.392,138.463)])
        if i==5:hi+= [['Coxs Hill',*at(13.7)],['Snapper Point',*at(61)]]
        if i==6:hi.append(['Ashton',*P('tdu',-34.93949,138.73707)])
        up=np.interp(np.linspace(0,s[-1],int(s[-1]/.1)),s,e);d_=np.diff(up);g=d_[d_>0].sum()
        gain=SG.get(i) or int(round(g/50)*50);print('  stage',i,'neutral',round(neut,1),'gain est',round(g),'->',gain,'top',e.max())
        q=np.linspace(neut,s[-1],170);h=np.interp(q,s,e);rng=max(h.max()-h.min(),1)
        nm='tdu%d'%i;v=M[nm]['view'];skip={x[0] for x in hi}|{a,b}
        lab=[x[:3] for x in L[nm] if x[0] not in skip][:46]
        out.append(dict(key=str(i),title='Stage %02d'%i,date='2027-01-%02d'%(18+i),stamp=f'{dow.upper()}  {18+i}  JAN',stage=i,start=a,end=b,km=KM[i-1],gain=gain,type={1:'Hilly',2:'Rolling',3:'Mountain',4:'Hilly',5:'Summit',6:'Hilly'}[i],zone=zone,guide=np.round(ln,3).tolist(),view=[round(x,3) for x in v],high=hi,labels=lab,headline=head,story=story,profile=np.round((h-h.min())/rng*100).astype(int).tolist(),top=int(e.max()),amp=round(float(np.clip(rng/560,.4,1)),2),bar=gain,
          stats=[[f'{KM[i-1]:g}','DISTANCE  /  KM'],[f'{gain:,}','CLIMBING  /  M' if i in (4,6) else 'CLIMBING, ABOUT  /  M']]))
        if i==1:out[-1]['loc']=[45,140]
        pl[a]=ln[0].round(3).tolist();pl[b]=ln[-1].round(3).tolist()
    tot=sum(x['gain'] for x in out)
    ov=dict(stage=0,key='all',title='The route',date='',start='Henley Beach',end='Stirling',stamp='19 – 24 JAN',type='6 stages',km=874,gain=tot,view=M['base_tdu']['view'],guide=[],labels=[],high=[],zone='SOUTH AUSTRALIA',headline='Six days in the sun',story='The season opens in the hills and vineyards around Adelaide. For the last three days the women race the same roads on the same day.',stats=[['874','DISTANCE  /  KM'],[f'{round(tot,-2):,}','CLIMBING, ABOUT  /  M']],unit='m')
    return dict(id='tdu',days=[ov]+out,places=pl,grid=grat('tdu',137,141,-37,-33,.5))
def grat(k,a,b,c,d,st):
    g=[]
    for lo in np.arange(a,b+.01,st):q=np.linspace(c,d,30);x,y=F[k].transform(np.full(30,lo),q);g.append(np.round(np.c_[x,-y],2).tolist())
    for la in np.arange(c,d+.01,st):q=np.linspace(a,b,30);x,y=F[k].transform(q,np.full(30,la));g.append(np.round(np.c_[x,-y],2).tolist())
    return g
def classics():
    K='classics'
    I=[('strade','Strade Bianche','2027-03-06','SAT  06  MAR','CLASSIC','Siena','Siena',201,[['201','DISTANCE  /  KM'],['64','GRAVEL  /  KM']],'TUSCANY','Dust, hills and Siena','White gravel roads through the Tuscan hills, then a brutal ramp into the Piazza del Campo. Tadej Pogačar won it in 2026.',['#199a69','#fffdf4','#ed3654'],[('Monte Sante Marie',43.262,11.561),('Le Tolfe',43.34536,11.34823),('Montalcino',43.0588,11.4893)]),
    ('sanremo','Milan–San Remo','2027-03-20','SAT  20  MAR','MONUMENT','Pavia','Sanremo',298,[['298','DISTANCE  /  KM'],['2,122','CLIMBING  /  M']],'LOMBARDY  /  LIGURIA','Six hours, then the Poggio','The longest one of all. It rolls to the sea, along the coast and over the Cipressa, and then one small hill decides everything.',['#199a69','#fffdf4','#ed3654'],[('Passo del Turchino',44.4833,8.7333),('Cipressa',43.8508,7.9317),('Poggio',43.8267,7.8181)]),
    ('flanders','Tour of Flanders','2027-04-04','SUN  04  APR','MONUMENT','Bruges','Oudenaarde',268.9,[['268.9','DISTANCE  /  KM'],['16','HILLS']],'FLANDERS','Short, steep and cobbled','None of these hills is big. All of them hurt. The Kwaremont and the Paterberg come one last time inside the final 20 km.',['#1c1c1c','#f9d648','#e0303c'],[('Koppenberg',50.80706,3.59789),('Oude Kwaremont',50.7723,3.5215)]),
    ('roubaix','Paris–Roubaix','2027-04-11','SUN  11  APR','MONUMENT','Compiègne','Roubaix',258.3,[['258.3','DISTANCE  /  KM'],['54.8','COBBLES  /  KM']],'NORTHERN FRANCE','The Hell of the North','Nearly flat, and maybe the hardest day of the year. Farm tracks and old cobbles, then one and a half laps of the velodrome.',['#3866d4','#fffdf4','#ff5057'],[("Carrefour de l’Arbre",50.5870,3.2330),('Mons-en-Pévèle',50.4803,3.1025),('Arenberg',50.3858,3.4128)]),
    ('liege','Liège–Bastogne–Liège','2027-04-25','SUN  25  APR','MONUMENT','Liège','Liège',259.5,[['259.5','DISTANCE  /  KM'],['4,395','CLIMBING  /  M']],'THE ARDENNES','The old lady of the hills','They call it La Doyenne, the oldest of the five, first raced in 1892. South to Bastogne, then hill after hill all the way home.',['#1c1c1c','#f9d648','#e0303c'],[('Bastogne',50.0003,5.7153),('La Redoute',50.4880,5.7060),('Roche-aux-Faucons',50.5530,5.5560)]),
    ('lombardia','Il Lombardia','2027-10-09','SAT  09  OCT','MONUMENT','Como','Bergamo',238,[['238','DISTANCE  /  KM'],['4,400','CLIMBING  /  M']],'LOMBARDY','The race of the falling leaves','The last big one of the year, around Lake Como in the autumn colors. Up to the cyclists’ chapel at Ghisallo and into the mountains.',['#199a69','#fffdf4','#ed3654'],[('Madonna del Ghisallo',45.9230,9.2670),('Passo di Ganda',45.7950,9.8290)])]
    crs={'strade':'2026 COURSE','sanremo':'2026 COURSE','flanders':'2025 COURSE','roubaix':'2026 COURSE','liege':'2026 COURSE','lombardia':'2025 COURSE'}
    out=[];pl={}
    for n,(id,name,date,stamp,tag,a,b,km,st,zone,head,story,flag,hi) in enumerate(I,1):
        c=np.array(RT['routes'][id])[:,:2];ln,s=line(K,c[:,0],c[:,1],900)
        e=np.array(J['prof'][id]['e']);e=np.maximum(np.convolve(np.pad(e,2,'edge'),np.ones(5)/5,'valid'),0);h=np.interp(np.linspace(0,1,170),np.linspace(0,1,len(e)),e);rng=max(h.max()-h.min(),1)
        x,y=ln[:,0],ln[:,1];H=[]
        for q in hi:
            z=P(K,q[1],q[2]);dd=np.hypot(x-z[0],y-z[1]);j=int(dd.argmin());print(id,q[0],'off route by',round(float(dd.min()),1),'km');H.append([q[0],*(ln[j].round(3).tolist() if dd.min()<6 else z)])
        v=M[id]['view'];sk={q[0] for q in hi}|{a,b,'Brugge','Poggio'}
        lab=[t[:3] for t in L[id] if t[0] not in sk and t[3]>(2500 if id not in('liege','strade') else 900)][:46]
        out.append(dict(key=id,title=name,race=name,date=date,stamp=stamp,stage=n,start=a,end=b,km=km,gain=0,type=tag.title(),tag=tag,zone=crs[id]+'  /  '+zone,guide=np.round(ln,3).tolist(),view=[round(q,3) for q in v],high=H,labels=lab,headline=head,story=story,profile=np.round((h-h.min())/rng*100).astype(int).tolist(),top=int(h.max()),amp=round(float(np.clip(rng/900,.3,1)),2),bar=km,flag=flag,stats=st,short={'strade':'Strade','sanremo':'San Remo','flanders':'Flanders','roubaix':'Roubaix','liege':'Liège','lombardia':'Lombardia'}[id],when=stamp[5:].replace('  ',' ')))
        pl[name]=[round(float(x.mean()),2),round(float(y.mean()),2)]
    ov=dict(stage=0,key='all',title='The races',date='',start='Strade Bianche',end='Il Lombardia',stamp='MAR – OCT',type='6 races',km=0,gain=0,view=M['base_classics']['view'],guide=[],labels=[],high=[],zone='ITALY  /  BELGIUM  /  FRANCE',headline='The big one-day races',story='Win or lose, it is all over by dinner. These are the five Monuments, plus Strade Bianche, the gravel race everyone wants to win.',stats=[['5','MONUMENTS'],['1','GRAVEL CLASSIC']],unit='km')
    return dict(id='classics',days=[ov]+out,places=pl,grid=grat(K,0,14,42,53,1))
if __name__=='__main__':
    json.dump(tdu(),open('tdu.json','w'),ensure_ascii=False);json.dump(classics(),open('classics.json','w'),ensure_ascii=False)
