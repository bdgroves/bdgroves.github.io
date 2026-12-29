import requests, json, re, time, os
S=requests.Session(); S.headers['User-Agent']='brooksgroves.com map project (contact@brooksgroves.com)'
u='https://services.thelist.tas.gov.au/arcgis/rest/services/Public/EmergencyManagementPublic/MapServer/1'
for v,n in ((20242025,'2024'),(20152016,'2015b'),(20182019,'2018b')):
    F=[];o=0
    while True:
        j=S.post(u+'/query',data=dict(where=f'IGN_SEASON={v} AND FIRE_AR_HA>20',outFields='FIRE_NAME,FIRE_AR_HA,FIRE_TYPE,IGN_DATE,IGN_CAUSE1,B_CAP_TYPE',returnGeometry='true',outSR=28355,f='json',resultOffset=o,resultRecordCount=300,maxAllowableOffset=30),timeout=180).json()
        f=j.get('features',[]); F+=f; o+=len(f)
        if not f or not j.get('exceededTransferLimit'): break
    json.dump(F,open(f'out/fire_{n}.json','w')); print(v,len(F)); 
    for f in sorted(F,key=lambda f:-f['attributes']['FIRE_AR_HA'])[:14]: print('  ',f['attributes'])
A='https://commons.wikimedia.org/w/api.php'
names='''Franklin meets Gordon River Tasmania 1.jpg|Hydro track down to the Franklin in the 1970s.jpg|Small Falls on Franklin River - panoramio.jpg|Flying Fox over Gordon River - panoramio.jpg|Butler Island on Gordon River, Tasmania, 1906 picture Spurling.jpg|Morning Reflections Gordon River - World Heritage Area, West Coast Tasmania.jpg|Lagarostrobos franklinii 61295704.jpg|Gordon River bend.jpg|Gordon River Cruise.jpg|Landslide, Gordon River.jpg|Lake Pedder & Environs - 01.jpg|Lake Pedder & Environs - 13.jpg|Lake Pedder & Environs - 14.jpg|Lake Pedder & Environs - 16.jpg|Lake Pedder & Environs - 18.jpg|Lake Pedder & Environs - 19.jpg|Lake Pedder Tomsett 1954.jpg|Lake Pedder with light planes.jpg|2016 Tasmanian bushfire MG 0160.jpg|2016 Tasmanian bushfire MG 0136.jpg|2016 Tasmanian bushfire MG 6798.jpg|Lake Pedder 1975.jpg|HEC2 sml.jpg|Gordon Dam, Tasmania.jpg|Pencilpine2.jpg|Upper Florentine Protest Camp 3.jpg|Tasmania logging 06 Big Stump.jpg|Tasmania logging 10 Styx Devastation.jpg|Lake Pedder From Mt Eliza.jpg'''.split('|')
os.makedirs('out/pics2',exist_ok=True); C={}
for i,n in enumerate(names):
    for k in range(5):
        r=S.get(A,params=dict(action='query',format='json',titles='File:'+n,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=1920),timeout=60)
        try: ii=list(r.json()['query']['pages'].values())[0]['imageinfo'][0]; break
        except Exception: time.sleep(10)
    else: print('no',n); continue
    m=ii['extmetadata']; g=lambda k: re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',m.get(k,{}).get('value',''))).strip()
    U=ii['thumburl'] if ii['width']>1920 else ii['url']
    for k in range(4):
        r=S.get(U,timeout=120)
        if r.ok: break
        time.sleep(15)
    s='q%02d'%i; open(f'out/pics2/{s}.jpg','wb').write(r.content); print(s,r.status_code,len(r.content)//1024,n,'|',g('LicenseShortName'),'|',g('Artist')[:60],'|',g('ImageDescription')[:160])
    C[s]=dict(file=n,page=ii['descriptionurl'],lic=g('LicenseShortName'),licurl=g('LicenseUrl'),artist=g('Artist'),date=g('DateTimeOriginal'),desc=g('ImageDescription')); time.sleep(1.5)
json.dump(C,open('out/pics2/credits.json','w'),indent=1,ensure_ascii=False)
