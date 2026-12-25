import json,re,numpy as np,datetime,os
import bake as BK
from pyproj import Transformer,CRS
D2='/home/claude/flightdata/out/races2/'
for k,(a,b,la,lo) in {'quebec':(46.5,47.1,46.807,-71.222),'montreal':(45.2,45.8,45.508,-73.595)}.items():
    c=CRS.from_proj4(f'+proj=lcc +lat_1={a} +lat_2={b} +lat_0={la} +lon_0={lo} +datum=WGS84 +units=km');BK.F[k]=Transformer.from_crs(4326,c,always_xy=True);BK.B[k]=Transformer.from_crs(c,4326,always_xy=True)
J=json.load(open(D2+'meta.json'));META=J['meta'];PROF=J['prof'];RT=json.load(open(D2+'routes.json'));LAB=json.load(open(D2+'labels.json'))
if os.path.exists(D2+'meta_base.json'):META.update(json.load(open(D2+'meta_base.json')))
import data as D1
F=BK.F;MON='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()
stampof=lambda d:(lambda t:f'{t:%a}'.upper()+f'  {t:%d}  '+MON[t.month-1])(datetime.date.fromisoformat(d))
def day(n,key,date,start,end,stats,zone,typ,head,story,high=(),src='PUBLISHED ROUTE',km=None,bar=None,loose=False,**kw):
    k=n if n in('quebec','montreal') else 'classics';m=META[n];v=[round(q,3) for q in m['view']]
    o=dict(key=key,title=kw.pop('title','Stage '+key.zfill(2)),date=date,stamp=stampof(date),stage=key,start=start,end=end,km=km,gain=0,type=typ,zone=zone,src=src,view=v,headline=head,story=story,stats=stats,bar=bar or 0,labels=[],high=[],**kw)
    r=RT['routes'].get(n)
    if n=='ta1':r=[[10.2230,43.9020],[10.2430,43.8620]]
    if r:
        c=np.array(r)[:,:2];ln,s=D1.line(k,c[:,0],c[:,1],900);o['guide']=np.round(ln,3).tolist()
        e=np.array(PROF[n]['e']);e=np.maximum(np.convolve(np.pad(e,2,'edge'),np.ones(5)/5,'valid'),0);h=np.interp(np.linspace(0,1,170),np.linspace(0,1,len(e)),e)
        if n=='ta1':h=np.full(170,3.0)
        rng=max(h.max()-h.min(),1);o.update(profile=np.round((h-h.min())/rng*100).astype(int).tolist(),top=int(h.max()),amp=round(float(np.clip(rng/900,.1 if n=='ta1' else .3,1)),2))
        if loose:o['loose']=1
        for q in high:
            nm,la,lo=q if len(q)==3 else (q[0],*next((p[1],p[0]) for p in RT['keys'][n] if p[2]==q[0]))
            x,y=F[k].transform(lo,la);y=-y;dd=np.hypot(ln[:,0]-x,ln[:,1]-y);j=int(dd.argmin())
            if dd.min()>4:print(n,nm,'off by',round(float(dd.min()),1))
            o['high'].append([nm,*(ln[j].round(3).tolist() if dd.min()<6 else [round(float(x),3),round(float(y),3)])])
    else:
        P=RT['keys'][n];o['guide']=[[round(float(a),3),round(float(-b),3)] for a,b in (F[k].transform(p[0],p[1]) for p in P)]
        o['nopro']=1
        if len(P)>1:o['dash']=1
    sk={start,end}|{q[0] for q in high}|{p[2] for p in RT['keys'][n][:1]+RT['keys'][n][-1:]}
    if n in LAB:o['labels']=[t[:3] for t in LAB[n] if t[0] not in sk and not re.search(r' \d+$|^Paris \d|^Marseille \d',t[0]) and t[0] not in('Pasteur','Carabacel')][:46]
    if k!='classics':o['far']=1
    return o
def over(b,start,end,stamp,stats,zone,head,story,title='The route',unit='km'):
    return dict(stage=0,key='all',title=title,date='',start=start,end=end,stamp=stamp,type='',km=0,gain=0,view=META['base_'+b]['view'],guide=[],labels=[],high=[],zone=zone,headline=head,story=story,stats=stats,unit=unit)
km=lambda x:[f'{x:g}','DISTANCE  /  KM'];up=lambda x:[f'{x:,}','CLIMBING  /  M']
def pack(id,ov,ds,g=None):
    pl={}
    for d in ds:
        if d.get('far'):continue
        if d.get('race'):a=np.array(d['guide']);pl[d['race']]=a.mean(0).round(2).tolist()
        else:pl.setdefault(d['start'],d['guide'][0]);pl[d['end']]=d['guide'][-1]
    return dict(id=id,days=[ov]+ds,places=pl,grid=D1.grat('classics',*(g or (-4,14,40,50,1))))
def paris_nice():
    G=[1460,970,3345,2690,2315,2150,500,2690];K=[158,205,199,189,136,192,11.4,111]
    T=[('Val-de-Seine','Voisins-le-Bretonneux','YVELINES','Flat','Chevreuse, twice','It starts at a lake park west of Paris. The short, steep hill to the Château de la Madeleine comes twice, and then the sprinters take over.',[('Château de la Madeleine',48.7085,2.0370)],True),
    ('Le Tremblay-sur-Mauldre','Romorantin-Lanthenay','TO THE LOIRE','Flat','South with the wind','The longest day, and the flattest. One small hill right at the start, then wide open farm country where the wind can break the race up.',[('Côte des Mesnuls',48.7480,1.8370)],False),
    ('Aigurande','Mont Gargan','LIMOUSIN','Uphill finish','The most climbing of the week','The biggest day for climbing, saved up for the end. The last hill goes to 14 percent on the way to the top of Mont Gargan.',[('Bénévent-l\'Abbaye',),('Eymoutiers',)],True),
    ('Saint-Léonard-de-Noblat','Gannat','LIMOUSIN  /  ALLIER','Hilly','Four hills to finish','Six rated climbs, four of them in the last 53 km. The Côte du Viaduc de Neuvial has ramps of 13 percent, 9 km from the line.',[('Évaux-les-Bains',),('Neuvial',46.1300,3.1190)],False),
    ('Saint-Étienne','Alboussière','ARDÈCHE','Hilly','Over the hills to the Rhône','A long climb straight out of Saint-Étienne, then the hill above the Rhône at Saint-Romain-de-Lerps, 6.5 km at 7.5 percent, two times.',[('Saint-Romain-de-Lerps',),('Saint-Jeure-d\'Ay',)],True),
    ('Salon-de-Provence','Saint-Tropez','PROVENCE','Hilly','Down to Saint-Tropez','Across Provence to the sea, with three hills in the last 50 km. It’s the race’s first finish in the Var since 2017.',[('La Garde-Freinet',),('Ramatuelle',)],False),
    ('Nice','Col d’Èze','NICE','Time trial','The old test is back','The Col d’Èze time trial decided this race for years, and now it returns. From the port of Nice straight up: 9.5 km at 5.1 percent.',[('Col des Quatre Chemins',)],False),
    ('Nice','Nice','THE MARITIME ALPS','Mountain','Last loop above Nice','Short and mean: five climbs in 111 km. The last one tops out 15 km from the Promenade des Anglais.',[('Peille',),('Col des Quatre Chemins',43.7306,7.3225)],True)]
    ds=[day(f'pn{i}',str(i),f'2027-03-{6+i:02d}',a,b,[km(K[i-1]),up(G[i-1])],z,t,h,s,hi,km=K[i-1],bar=G[i-1],loose=lo) for i,(a,b,z,t,h,s,hi,lo) in enumerate(T,1)]
    return pack('pn',over('pn','Val-de-Seine','Nice','07 – 14 MAR',[['1,201','DISTANCE  /  KM'],up(16120)],'FRANCE','The Race to the Sun','Eight days from the cold edge of Paris to the beach at Nice. The Col d’Èze time trial is back, one day before the end.'),ds)
def tirreno():
    K=[9.9,172,162,216,179,197,171]
    T=[('Lido di Camaiore','Lido di Camaiore',['Flat','TIME TRIAL'],'VERSILIA COAST','Time trial','Out and back by the sea','Down the seafront to Viareggio, turn around and come back. Dead flat, and the big engines love it.',[('Viareggio',43.8620,10.2430)],False),
    ('Camaiore','San Gimignano',['5.3','GRAVEL, TWICE  /  KM'],'TUSCANY','Hilly','Gravel under the towers','Up to Volterra, then the same stretch of gravel two times outside San Gimignano. The finish is cobbled and uphill, inside the walls.',[('Volterra',),('Peccioli',)],False),
    ('Indicatore','Narni',['1','RATED CLIMB, TODI'],'UMBRIA','Rolling','One for the fast men','A quick run through Umbria with one real climb, up to Todi. After that it’s mostly a gentle slope down to a straight finish.',[('Todi',)],False),
    ('Costacciaro','San Marino',['4,000','CLIMBING, OVER  /  M'],'THE APENNINES','Mountain','A new country','The biggest day, and the first time the race finishes outside Italy. The last 6.5 km climb to San Marino, with ramps of 15 percent.',[('Passo di Viamaggio',),('San Leo',)],False),
    ('Riccione','Piandimeleto',['14%','STEEPEST, CIPPO'],'LE MARCHE','Hilly','Pantani’s mountain','Marco Pantani trained on the Cippo di Carpegna. It’s 6 km long and goes to 14 percent, and the way down is just as serious.',[('Cippo di Carpegna',),('Urbino',)],True),
    ('Cagli','Matelica',['2','CLIMBS TO CANFAITO'],'LE MARCHE','Hilly','San Vicino, two times','Hills all day, then a loop with Monte San Vicino in it twice. From the top the second time it’s about 12 km down to the line.',[('Cingoli',),('Elcito',)],False),
    ('Tolentino','San Benedetto del Tronto',['5','LAPS TO FINISH'],'THE ADRIATIC','Flat','Coast to coast','The race of the two seas ends on the other one. The last 70 km are flat, with five laps of San Benedetto for the sprinters.',[('Amandola',),('Rotella',)],True)]
    ds=[day(f'ta{i}',str(i),f'2027-03-{7+i:02d}',a,b,[km(K[i-1]),st],z,t,h,s,hi,km=K[i-1],bar=K[i-1],loose=lo) for i,(a,b,st,z,t,h,s,hi,lo) in enumerate(T,1)]
    ds[1]['guide']=ds[1]['guide'];return pack('ta',over('ta','Lido di Camaiore','San Benedetto del Tronto','08 – 14 MAR',[['1,106.9','DISTANCE  /  KM'],up(15250)],'ITALY','The race of the two seas','Seven days across Italy, from the Tyrrhenian Sea to the Adriatic. No giant mountains this time, but the hills hardly stop.'),ds)
TBA=['TBA','DISTANCE']
def catalunya():
    T=[('Sant Feliu de Guíxols','Sant Feliu de Guíxols',['Loop','START AND FINISH'],'COSTA BRAVA','Loop','The usual beginning','The Volta opens in Sant Feliu de Guíxols again, on the Costa Brava, with a stage that comes back to where it started.'),
    ('Terrassa','La Molina',['Uphill','FINISH'],'THE PYRENEES','Uphill finish','Straight to the ski hill','Day two and already up in the Pyrenees. La Molina is a finish this race knows well.'),
    ('Sant Vicenç de Castellet','Espot',['Uphill','FINISH'],'THE PYRENEES','Uphill finish','Back to Espot','Two mountain finishes in a row. Espot hasn’t been one in almost forty years.'),
    ('Les Borges Blanques','Granollers',['Town','FINISH'],'CENTRAL CATALONIA','Road stage','Granollers after 34 years','From the olive country in the west to Granollers, where the race hasn’t finished in 34 years.'),
    ('Tortosa','Paüls',['Village','FINISH'],'TERRES DE L’EBRE','Road stage','Down on the Ebro','A day in the far south of Catalonia, from Tortosa to the hill village of Paüls.'),
    ('Viladecans','Queralt',['Uphill','FINISH'],'BERGUEDÀ','Uphill finish','The last mountain','One more finish at the top, at the sanctuary of Queralt above Berga, the day before Barcelona.'),
    ('Barcelona','Barcelona',['Laps','OF MONTJUÏC'],'BARCELONA','Circuit','Around Montjuïc','It always comes down to this: laps of Montjuïc in the middle of the city, and hardly anywhere to rest.')]
    ds=[day(f'vc{i}',str(i),f'2027-03-{21+i:02d}',a,b,[TBA,st],z,t,h,s,src='TOWNS ONLY' if i in(1,7) else 'START AND FINISH') for i,(a,b,st,z,t,h,s) in enumerate(T,1)]
    return pack('vc',over('vc','Sant Feliu de Guíxols','Barcelona','22 – 28 MAR',[['7','STAGES'],['3','UPHILL FINISHES']],'CATALONIA','A week in Catalonia','Seven days from the Costa Brava to Barcelona, with three finishes at the top of something. The exact roads are still to come.'),ds,(-2,5,40,44,.5))
def romandie():
    T=[('P','tr0','2027-04-27','Yverdon-les-Bains','Yverdon-les-Bains',4.77,19,'VAUD','Prologue','Five minutes, flat out','A short opener by the lake in Yverdon. Not even five kilometres, and every second counts.'),
    ('1','tr1','2027-04-28','Romont','Romont',170.1,2940,'FRIBOURG','Loops','Around the hill town','Loops around Romont, a medieval town on top of its own hill. Nearly 3,000 metres of climbing without a big mountain.'),
    ('2','tr2','2027-04-29','La Chaux-de-Fonds','La Chaux-de-Fonds',176.2,2900,'NEUCHÂTEL','Loops','Watch country','More loops, this time high in the Jura around La Chaux-de-Fonds, the city that watches built.'),
    ('3','tr3','2027-04-30','Vully-les-Lacs','Vully-les-Lacs',14.6,188,'BETWEEN TWO LAKES','Time trial','Vines and lakes','A time trial between Lake Neuchâtel and Lake Murten. Just long enough to put gaps between the leaders.'),
    ('4','tr4','2027-05-01','Sierre','Sierre',141.7,3984,'VALAIS','Mountain','The big day in the Valais','Almost 4,000 metres of climbing in 142 km, out of the Rhône valley at Sierre. This is where the race gets decided.'),
    ('5','tr5','2027-05-02','Moutier','Bassecourt',185.5,3520,'THE JURA','Hilly','No easy ending','The two towns are close together, but the riders take 185 km and 3,520 metres of climbing through the Jura to get there.')]
    ds=[day(n,k,d,a,b,[km(K),up(G)],z,t,h,s,src='START AND FINISH' if k=='5' else 'TOWNS ONLY',km=K,bar=G,**(dict(title='Prologue',tag='PROLOGUE') if k=='P' else {})) for k,n,d,a,b,K,G,z,t,h,s in T]
    return pack('tr',over('tr','Yverdon-les-Bains','Bassecourt','27 APR – 02 MAY',[['692.9','DISTANCE  /  KM'],up(13551)],'WESTERN SWITZERLAND','Six days before the Giro','A last hard week in French-speaking Switzerland before the Giro. The organisers publish the exact roads in April.'),ds,(4,11,45,49,.5))
def itzulia():
    T=[('1','it1','2027-04-05','Zumarraga','Zumarraga',['Loop','START AND FINISH'],'GIPUZKOA','Loop','Out and back from Zumarraga','The opening stage starts and finishes in Zumarraga, in the green hills of Gipuzkoa.'),
    ('3','it3','2027-04-07','Elciego','Elciego',['Alone','TIME TRIAL'],'RIOJA ALAVESA','Time trial','Racing through the vines','A time trial in Rioja wine country, starting and finishing in Elciego. The local paper puts it on Wednesday, day three.'),
    ('4','it4','2027-04-08','Vitoria-Gasteiz','Bizkaia',['North','TOWARD BIZKAIA'],'ÁLAVA','Road stage','Off from Vitoria','The Basque capital gets a stage start again after a year without one, heading for Bizkaia.'),
    ('6','it6','2027-04-10','Eibar','Eibar',['Last','STAGE'],'GIPUZKOA','Hilly','It ends in Eibar','The race is decided in Eibar once more, a town with a climb in every direction.')]
    ds=[day(n,k,d,a,b,[TBA,st],z,t,h,s,src='TOWNS ONLY') for k,n,d,a,b,st,z,t,h,s in T]
    ds[2]['end']='Vitoria-Gasteiz';ds[2]['to']='Bizkaia'
    return pack('it',over('it','Zumarraga','Eibar','05 – 10 APR',[['6','STAGES'],['4','TOWNS ON THE MAP']],'BASQUE COUNTRY','Basque hills, Basque crowds','Six days of short, steep roads and the loudest fans in cycling. Four of the days have a town so far; finishes in Amorebieta and Durango are coming too.'),ds,(-6,1,41,45,.5))
def suisse():
    T=[('1','ts1','2027-06-16','Le Locle',['Start','OF THE RACE'],'NEUCHÂTEL','Loop','Watchmakers’ start','The 90th edition begins in Le Locle, home of Tissot, high in the Jura near the French border.'),
    ('4','ts4','2027-06-19','Andermatt',['1,444','ALTITUDE  /  M'],'THE CENTRAL ALPS','Mountain','The queen stage','Saturday belongs to Andermatt, with the Gotthard, the Furka and the Oberalp passes all around it.'),
    ('5','ts5','2027-06-20','Vaduz',['Finish','OF THE RACE'],'LIECHTENSTEIN','Last stage','Over the border','The race ends in another country: Vaduz, the little capital of Liechtenstein.')]
    ds=[day(n,k,d,a,a,[TBA,st],z,t,h,s,src='TOWNS ONLY') for k,n,d,a,st,z,t,h,s in T]
    return pack('ts',over('ts','Le Locle','Vaduz','16 – 20 JUN',[['5','STAGES'],['3','TOWNS ON THE MAP']],'SWITZERLAND','West to east','Five days across Switzerland, less than two weeks before the Tour de France. Three of the five towns are known so far.'),ds,(5,12,45,49,.5))
BEL=['#4b4b4b','#f9d648','#e0303c'];GER=['#4b4b4b','#e0303c','#f9d648'];NED=['#d8313b','#fffdf4','#3866d4'];CAN=['#e0303c','#fffdf4','#e0303c']
def onedays():
    T=[('omloop','Omloop Nieuwsblad','2027-02-27','Omloop','Gent','Ninove',[km(207.6),['12','HILLS']],207.6,'2026 COURSE','FLANDERS','Opening weekend','The cobbles are back. It has the old finish of the Tour of Flanders: the Muur in Geraardsbergen, then the Bosberg, then 12 km to go.',BEL,[('Muur',50.7700,3.8900),('Bosberg',50.7770,3.9250)],True),
    ('e3','E3 Saxo Classic','2027-03-26','E3','Harelbeke','Harelbeke',[km(207.8),['14','HILLS']],207.8,'2027 COURSE','FLANDERS','The little Tour of Flanders','Same hills, nine days early. Two trips up the Kwaremont, and whoever flies here is the one to beat in April.',BEL,[('Taaienberg',50.8070,3.6180),('Paterberg',50.7827,3.5488),('Tiegemberg',50.8090,3.4760)],True),
    ('fields','In Flanders Fields','2027-03-28','Fields','Middelkerke','Wevelgem',[km(240.8),['3','DIRT ROADS']],240.8,'2026 COURSE','WEST FLANDERS','Through the old front line','You may know it as Gent–Wevelgem. Coast wind, dirt roads near Ploegsteert, the steep cobbles of the Kemmelberg, and the war cemeteries all around.',BEL,[('Kemmelberg',50.7790,2.8160),('Plugstreets',50.7400,2.8800)],True),
    ('dwars','Dwars door Vlaanderen','2027-03-31','Dwars','Roeselare','Waregem',[km(185),['16','HILLS']],185,'2027 COURSE','FLANDERS','The Wednesday race','Four days before the Tour of Flanders, across the same country. The 2027 course goes from 12 hills to 16.',BEL,[('Hotond',50.7630,3.5600),('Nokereberg',50.8800,3.5100)],True),
    ('amstel','Amstel Gold Race','2027-04-18','Amstel','Maastricht','Berg en Terblijt',[km(257.2),['33','HILLS']],257.2,'2026 COURSE','LIMBURG','A maze of little hills','The one corner of the Netherlands that isn’t flat, and the race finds all of it. The Cauberg comes last, just before the finish.',NED,[('Cauberg',50.8620,5.8240),('Keutenberg',50.8460,5.8700)],True),
    ('fleche','La Flèche Wallonne','2027-04-21','Flèche','Herstal','Huy',[km(208.8),['3','MUR DE HUY']],208.8,'2026 COURSE','THE ARDENNES','The Wall','Three times up the Mur de Huy, and the third time is the finish. It’s 1.3 km long and close to 20 percent in the worst corner.',BEL,[('Mur de Huy',50.5095,5.2480),('Cherave',50.5100,5.2050)],True),
    ('eschborn','Eschborn–Frankfurt','2027-05-02','Frankfurt','Eschborn','Frankfurt',[km(211.4),up(3300)],211.4,'2026 COURSE','THE TAUNUS','Into the hills behind the banks','Out of the city, over the Feldberg two times, up the steep street in Mammolshain, and back to the towers of Frankfurt.',GER,[('Feldberg',50.2325,8.4575),('Mammolshain',50.1670,8.4850)],True),
    ('cyclassics','Cyclassics Hamburg','2027-08-15','Hamburg','Buxtehude','Hamburg',[['205','DISTANCE  /  KM'],['5','CLIMBS, WASEBERG']],205,'2026 COURSE','HAMBURG','One hill, five times','A sprinters’ race with one catch: the Waseberg, short and steep above the Elbe, comes around five times.',GER,[('Waseberg',53.5560,9.7950),('Neue Elbbrücke',53.5350,10.0240)],True),
    ('quebec','GP de Québec','2027-09-10','Québec','Québec City','Québec City',[km(206),up(2780)],206,'2026 COURSE, ONE LAP','QUÉBEC','Laps of the old city','Down to the river, up through the old town and out along the Plains of Abraham, again and again until somebody cracks.',CAN,[('Côte de la Montagne',46.8146,-71.2040),('Côte Gilmour',46.7935,-71.2300)],True),
    ('montreal','GP de Montréal','2027-09-12','Montréal','Montréal','Montréal',[km(214.4),up(4304)],214.4,'2026 COURSE, ONE LAP','QUÉBEC','Mount Royal, 16 times','Two days later and much harder. Sixteen laps over Mount Royal, on the roads used for the 2026 world championships.',CAN,[('Camillien-Houde',45.5090,-73.5930),('Polytechnique',45.5040,-73.6140)],True)]
    return [day(i,i,d,a,b,st,src+'  /  '+z,'One-day race',h,s,hi,km=K,bar=K,loose=lo,title=n,race=n,tag='CLASSIC',flag=fl,short=sh,when=stampof(d)[5:].replace('  ',' ')) for i,n,d,sh,a,b,st,K,src,z,h,s,fl,hi,lo in T]
def classics():
    C=D1.classics();ds=C['days'][1:]
    for d in ds:
        if d['key']=='flanders':d['loose']=1
        if d['key']=='sanremo':d['story']=d['story'].replace('decides everything','usually decides it')
    ds=sorted(ds+onedays(),key=lambda d:d['date'])
    next(d for d in ds if d['key']=='fleche')['loc']=[1015,800]
    for i,d in enumerate(ds,1):d['stage']=i
    ov=dict(C['days'][0],view=META['base_classics']['view'],start='Omloop',end='Il Lombardia',stamp='FEB – OCT',stats=[['16','ONE-DAY RACES'],['5','MONUMENTS']],headline='One day, one winner',story='Win or lose, it’s all over by dinner. The five Monuments, the cobbles, the Ardennes, and two in Canada that don’t fit on this map.')
    P=pack('classics',ov,ds,(-2,16,40,56,1));P['places'].update({k:v for k,v in C['places'].items()});return P
ALL=dict(classics=classics,pn=paris_nice,ta=tirreno,vc=catalunya,tr=romandie,it=itzulia,ts=suisse)
if __name__=='__main__':
    for k,f in ALL.items():json.dump(f(),open(k+'.json','w'),ensure_ascii=False);print(k,os.path.getsize(k+'.json')//1024,'KB')
