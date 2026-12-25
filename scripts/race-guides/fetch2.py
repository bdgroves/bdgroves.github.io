"""The rest of the 2027 calendar: week-long tours and the other one-day races."""
from racelib import *
P['quebec']=CRS.from_proj4('+proj=lcc +lat_1=46.5 +lat_2=47.1 +lat_0=46.807 +lon_0=-71.222 +datum=WGS84 +units=km')
P['montreal']=CRS.from_proj4('+proj=lcc +lat_1=45.2 +lat_2=45.8 +lat_0=45.508 +lon_0=-73.595 +datum=WGS84 +units=km')
for k in ('quebec','montreal'):F[k]=Transformer.from_crs(4326,P[k],always_xy=True);B[k]=Transformer.from_crs(P[k],4326,always_xy=True)
# a stop is "Name lat lon": the town nearest that spot with that name; "!" keeps the spot itself
R={
'pn1':'FR|Verneuil-sur-Seine 48.98 1.975|Orgeval 48.92 1.98|Maule 48.91 1.85|Thoiry 48.865 1.795|Montfort-l\'Amaury 48.778 1.808|Rambouillet 48.644 1.83|Cernay-la-Ville 48.67 1.97|Chevreuse 48.707 2.04|Voisins-le-Bretonneux 48.758 2.05|Magny-les-Hameaux 48.73 2.06|Chevreuse 48.707 2.04|Voisins-le-Bretonneux 48.758 2.05',
'pn2':'FR|Le Tremblay-sur-Mauldre 48.85 1.87|Les Mesnuls 48.75 1.835|Rambouillet 48.644 1.83|Ablis 48.517 1.836|Voves 48.27 1.625|Orgères-en-Beauce 48.145 1.685|Marchenoir 47.82 1.40|Mer 47.70 1.505|Bracieux 47.55 1.54|Romorantin-Lanthenay 47.36 1.745',
'pn3':'FR|Aigurande 46.433 1.83|Dun-le-Palestel 46.30 1.67|Bénévent-l\'Abbaye 46.118 1.63|Saint-Léonard-de-Noblat 45.838 1.49|Châteauneuf-la-Forêt 45.714 1.607|Eymoutiers 45.739 1.741|Sussac 45.66 1.65|Saint-Gilles-les-Forêts 45.617 1.66|!Mont Gargan 45.6235 1.6545',
'pn4':'FR|Saint-Léonard-de-Noblat 45.838 1.49|Bourganeuf 45.952 1.755|Ahun 46.086 2.045|Gouzon 46.19 2.24|Évaux-les-Bains 46.17 2.486|Montaigut 46.18 2.81|Ébreuil 46.116 3.087|Bègues 46.14 3.13|Gannat 46.10 3.20',
'pn5':'FR|Saint-Étienne 45.434 4.39|Planfoy 45.38 4.45|Bourg-Argental 45.298 4.557|Annonay 45.24 4.67|Saint-Jeure-d\'Ay 45.14 4.72|Saint-Romain-de-Lerps 44.98 4.79|Saint-Péray 44.947 4.845|Saint-Romain-de-Lerps 44.98 4.79|Alboussière 44.943 4.727',
'pn6':'FR|Salon-de-Provence 43.64 5.097|Lambesc 43.65 5.26|Rians 43.608 5.755|Barjols 43.557 6.008|Carcès 43.475 6.183|Le Luc 43.39 6.31|La Garde-Freinet 43.317 6.469|Cogolin 43.25 6.53|La Croix-Valmer 43.207 6.569|Ramatuelle 43.215 6.61|Saint-Tropez 43.27 6.64',
'pn7':'FR|!Nice 43.6965 7.2855|!Col des Quatre Chemins 43.7306 7.3225|!Col d\'Èze 43.7372 7.3547',
'pn8':'FR|!Nice 43.6945 7.2620|Aspremont 43.783 7.243|Levens 43.86 7.225|Contes 43.812 7.314|L\'Escarène 43.835 7.355|Peille 43.80 7.40|La Turbie 43.745 7.40|!Col d\'Èze 43.7372 7.3547|!Quatre Chemins 43.7306 7.3225|!Nice 43.6945 7.2620',
'ta1':'IT|!Lido di Camaiore 43.9020 10.2230|!Viareggio 43.8600 10.2415|!Lido di Camaiore 43.9020 10.2230',
'ta2':'IT|Camaiore 43.94 10.30|Pisa 43.71 10.40|Ponsacco 43.62 10.63|Peccioli 43.55 10.72|Saline di Volterra 43.36 10.81|Volterra 43.40 10.86|Castel San Gimignano 43.40 10.97|San Gimignano 43.468 11.04|Colle di Val d\'Elsa 43.42 11.125|Castel San Gimignano 43.40 10.97|San Gimignano 43.468 11.04',
'ta3':'IT|Indicatore 43.49 11.80|Castiglion Fiorentino 43.34 11.92|Camucia 43.255 11.98|Castiglione del Lago 43.13 12.05|Marsciano 42.91 12.34|Todi 42.78 12.41|Acquasparta 42.69 12.545|San Gemini 42.61 12.545|Narni Scalo 42.53 12.52',
'ta4':'IT|Costacciaro 43.36 12.71|Gubbio 43.35 12.58|Umbertide 43.305 12.33|Città di Castello 43.457 12.24|Sansepolcro 43.57 12.14|!Passo di Viamaggio 43.6667 12.1833|Pennabilli 43.818 12.265|San Leo 43.896 12.343|!San Marino 43.9360 12.4470|!Faetano 43.9270 12.4970|!Fiorentino 43.9100 12.4580|!Chiesanuova 43.9050 12.4210|!San Marino 43.9360 12.4470',
'ta5':'IT|Riccione 44.0 12.655|Mondaino 43.858 12.67|Urbino 43.726 12.637|Macerata Feltria 43.80 12.44|Carpegna 43.78 12.336|!Cippo di Carpegna 43.7990 12.3230|Pennabilli 43.818 12.265|Piandimeleto 43.724 12.415',
'ta6':'IT|Cagli 43.547 12.65|Pergola 43.562 12.836|Ostra Vetere 43.604 13.057|Montecarotto 43.527 13.064|Cingoli 43.375 13.216|Elcito 43.32 13.08|Matelica 43.257 13.01|Castelraimondo 43.21 13.05|San Severino Marche 43.23 13.18|Elcito 43.32 13.08|Matelica 43.257 13.01',
'ta7':'IT|Tolentino 43.208 13.284|Sarnano 43.034 13.30|Amandola 42.98 13.357|Comunanza 42.957 13.415|Rotella 42.955 13.56|Cossignano 42.983 13.688|Ripatransone 43.0 13.76|Grottammare 42.99 13.865|San Benedetto del Tronto 42.95 13.88',
'omloop':'BE|Gent 51.05 3.72|Merelbeke 50.99 3.75|Zottegem 50.87 3.81|Sint-Maria-Horebeke 50.84 3.69|Zegelsem 50.82 3.72|Maarke-Kerkem 50.82 3.66|Oudenaarde 50.845 3.60|Volkegem 50.836 3.64|Sint-Denijs-Boekel 50.87 3.69|Zegelsem 50.82 3.72|Michelbeke 50.837 3.765|Brakel 50.80 3.76|Parike 50.785 3.80|Geraardsbergen 50.77 3.88|Atembeke 50.77 3.92|Ninove 50.835 4.02',
'e3':'BE|Harelbeke 50.853 3.31|Deerlijk 50.853 3.355|Oudenaarde 50.845 3.60|Brakel 50.80 3.76|Flobecq 50.737 3.74|Ronse 50.745 3.60|Etikhove 50.81 3.625|Maarke-Kerkem 50.82 3.66|Nukerke 50.79 3.595|Paterberg 50.783 3.549|Kwaremont 50.777 3.524|Berchem 50.787 3.51|Tiegem 50.808 3.47|Harelbeke 50.853 3.31',
'fields':'BE|Middelkerke 51.185 2.82|Nieuwpoort 51.13 2.75|Veurne 51.07 2.66|Roesbrugge 50.915 2.63|Poperinge 50.855 2.727|Loker 50.782 2.77|Kemmel 50.783 2.826|Nieuwkerke 50.746 2.826|Ploegsteert 50.727 2.88|Kemmel 50.783 2.826|Ieper 50.85 2.885|Menen 50.795 3.12|Wevelgem 50.81 3.18',
'dwars':'BE|Roeselare 50.946 3.123|Izegem 50.914 3.213|Waregem 50.888 3.43|Oudenaarde 50.845 3.60|Kwaremont 50.777 3.524|Ronse 50.745 3.60|Ellezelles 50.735 3.68|Schorisse 50.80 3.68|Ronse 50.745 3.60|Maarke-Kerkem 50.82 3.66|Nokere 50.885 3.51|Waregem 50.888 3.43|Nokere 50.885 3.51|Waregem 50.888 3.43',
'amstel':'NL|Maastricht 50.85 5.69|Meerssen 50.887 5.75|Valkenburg 50.865 5.83|Gulpen 50.815 5.89|Slenaken 50.768 5.86|Epen 50.773 5.92|Vaals 50.77 6.018|Vijlen 50.785 5.965|Eys 50.825 5.93|Simpelveld 50.834 5.98|Wijlre 50.836 5.90|Valkenburg 50.865 5.83|Berg en Terblijt 50.858 5.78|Bemelen 50.848 5.765|Valkenburg 50.865 5.83|Berg en Terblijt 50.858 5.78',
'fleche':'BE|Herstal 50.665 5.63|Chaudfontaine 50.585 5.64|Aywaille 50.474 5.677|Sprimont 50.51 5.66|Hamoir 50.427 5.533|Modave 50.446 5.30|Huy 50.52 5.24|Ben-Ahin 50.505 5.20|Marchin 50.47 5.24|Huy 50.52 5.24|!Mur de Huy 50.5095 5.2480',
'eschborn':'DE|Eschborn 50.143 8.57|Kronberg 50.18 8.51|Oberursel 50.20 8.576|Schmitten 50.27 8.445|Niederreifenberg 50.25 8.44|!Feldberg 50.2325 8.4575|Königstein im Taunus 50.18 8.465|Ruppertshain 50.173 8.395|Glashütten 50.217 8.395|Schmitten 50.27 8.445|!Feldberg 50.2325 8.4575|Königstein im Taunus 50.18 8.465|Mammolshain 50.167 8.485|Schwalbach am Taunus 50.15 8.535|Kronberg 50.18 8.51|Mammolshain 50.167 8.485|Eschborn 50.143 8.57|!Frankfurt 50.1157 8.6716',
'cyclassics':'DE|Buxtehude 53.476 9.70|Apensen 53.435 9.615|Hollenstedt 53.365 9.71|Buchholz in der Nordheide 53.326 9.87|Jesteburg 53.31 9.96|Hittfeld 53.385 9.98|!Harburg 53.4600 9.9830|!Neue Elbbrücke 53.5350 10.0240|!Hamburg 53.5510 10.0050|!Altona 53.5490 9.9350|!Waseberg 53.5560 9.7950|Wedel 53.583 9.70|!Waseberg 53.5560 9.7950|!Altona 53.5490 9.9350|!Hamburg 53.5510 10.0050',
'quebec':'x|!Plaines d\'Abraham 46.8030 -71.2140|!Côte Gilmour 46.7935 -71.2300|!Boulevard Champlain 46.8010 -71.2110|!Rue Dalhousie 46.8160 -71.2010|!Côte de la Montagne 46.8146 -71.2040|!Rue Saint-Louis 46.8110 -71.2090|!Grande Allée 46.8050 -71.2190|!Plaines d\'Abraham 46.8030 -71.2140',
'montreal':'x|!Avenue du Parc 45.5145 -73.5835|!Camillien-Houde 45.5120 -73.5890|!Mont Royal 45.5030 -73.5975|!Côte-des-Neiges 45.4965 -73.6075|!Polytechnique 45.5040 -73.6140|!Édouard-Montpetit 45.5095 -73.6120|!Côte-Sainte-Catherine 45.5180 -73.6000|!Avenue du Parc 45.5145 -73.5835',
}
PT={'vc1':('ES','Sant Feliu de Guíxols',41.78,3.03),'vc7':('ES','!Barcelona',41.3680,2.1540),
'tr0':('CH','Yverdon-les-Bains',46.78,6.64),'tr1':('CH','Romont',46.695,6.915),'tr2':('CH','La Chaux-de-Fonds',47.10,6.83),'tr3':('CH','!Vully-les-Lacs',46.9170,6.9750),'tr4':('CH','Sierre',46.29,7.535),
'it1':('ES','Zumarraga',43.088,-2.316),'it3':('ES','Elciego',42.515,-2.618),'it4':('ES','Vitoria-Gasteiz',42.85,-2.67),'it6':('ES','Eibar',43.185,-2.47),
'ts1':('CH','Le Locle',47.057,6.75),'ts4':('CH','Andermatt',46.636,8.594),'ts5':('LI','Vaduz',47.14,9.52)}
DS={'vc2':('ES','Terrassa',41.565,2.01,'!La Molina',42.3360,1.9460),'vc3':('ES','Sant Vicenç de Castellet',41.666,1.86,'Espot',42.577,1.088),'vc4':('ES','Les Borges Blanques',41.522,0.869,'Granollers',41.608,2.288),'vc5':('ES','Tortosa',40.812,0.521,'Paüls',40.92,0.40),'vc6':('ES','Viladecans',41.316,2.02,'!Queralt',42.1120,1.8260),
'tr5':('CH','Moutier',47.278,7.37,'Bassecourt',47.34,7.245)}
def stop(cc,name,la,lo):
    if name[0]=='!':return (lo,la,name[1:])
    c=[t for t in towns[cc] if t[5][0]=='P' and math.hypot(t[2]-la,(t[3]-lo)*.7)<.09 and (nz(name) in (nz(t[0]),nz(t[1])) or nz(name) in [nz(q) for q in t[6].split(',')] or nz(t[0]).startswith(nz(name)[:9]))]
    if not c:print('   fallback',name);return (lo,la,name)
    t=min(c,key=lambda t:(nz(t[0])!=nz(name),math.hypot(t[2]-la,(t[3]-lo)*.7)));return (t[3],t[2],name)
routes={};keys={};meta_pts={}
for n,v in R.items():
    cc,*st=v.split('|');pts=[]
    for q in st:
        a=q.rsplit(' ',2);pts.append(stop(cc,a[0],float(a[1]),float(a[2])))
    keys[n]=pts;co=';'.join(f'{a:.5f},{b:.5f}' for a,b,_ in pts)
    car=n in('pn7','ta1','quebec','montreal','cyclassics','eschborn')
    u=f'https://routing.openstreetmap.de/routed-{"car" if n in("pn7",) else "bike"}/route/v1/driving/{co}?overview=full&geometries=geojson&continue_straight={"false" if n=="ta1" else "true"}'
    r=get(u)
    if r is None:print('no route',n);continue
    d=r.json()['routes'][0];routes[n]=d['geometry']['coordinates'];print(n,round(d['distance']/1000,1),'km',[(q,round(l['distance']/1000,1)) for (_,_,q),l in zip(pts[1:],d['legs'])]);time.sleep(1.2)
for n,(cc,nm,la,lo) in PT.items():keys[n]=[stop(cc,nm,la,lo)]
for n,(cc,a,la,lo,b,lb,mb) in DS.items():keys[n]=[stop(cc,a,la,lo),stop(cc,b,lb,mb)]
json.dump({'routes':routes,'keys':keys},open(O+'/routes.json','w'),ensure_ascii=False)
def proj(n):return n if n in('quebec','montreal') else 'classics'
prof={}
def frame(x,y,mn):return max((x.max()-x.min())*1.42,(y.max()-y.min())*32/27*1.5,mn)
for n in list(keys):
    k=proj(n);c=np.array(routes.get(n) or [[p[0],p[1]] for p in keys[n]])[:,:2];x,y=xy(k,c[:,0],c[:,1])
    w=frame(x,y,48 if n in PT else 8);bake(n,k,float((x.max()+x.min())/2),float((y.max()+y.min())/2),float(w))
    if n in routes:
        s=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(y)))];q=np.linspace(0,s[-1],900)
        e=dem(np.interp(q,s,c[:,0]),np.interp(q,s,c[:,1]),12);cache.clear();prof[n]=dict(km=float(s[-1]),e=np.round(e,1).tolist())
for g in ('pn','ta','vc','tr','it','ts'):
    c=np.concatenate([np.array(routes.get(n) or [[p[0],p[1]] for p in keys[n]])[:,:2] for n in keys if n[:-1]==g]);x,y=xy('classics',c[:,0],c[:,1])
    bake('base_'+g,'classics',float((x.max()+x.min())/2),float((y.max()+y.min())/2),float(frame(x,y,60)*1.02),2048)
json.dump(dict(meta=meta,prof=prof),open(O+'/meta.json','w'))
out={}
for n,m in meta.items():
    if n.startswith('base') or m['k'] in('quebec','montreal'):continue
    cx,cy,w=m['view'];L=[]
    for cc in NEED:
        t=[t for t in towns[cc] if t[5][0]=='P' and not t[5].endswith(('PPLX','PPLH','PPLQ')) and t[4]>400];x,y=xy('classics',[a[3] for a in t],[a[2] for a in t])
        L+=[[a[0],round(float(p),3),round(float(q),3),a[4]] for a,p,q in zip(t,x,y) if abs(p-cx)<w/2 and abs(q-cy)<w*.42]
    L.sort(key=lambda a:-a[3]);out[n]=L[:220]
json.dump(out,open(O+'/labels.json','w'),ensure_ascii=False)
