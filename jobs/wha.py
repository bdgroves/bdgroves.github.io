import requests, json, re, time
S=requests.Session(); S.headers['User-Agent']='Mozilla/5.0 (brooksgroves.com map project; contact@brooksgroves.com)'
G='https://gis.environment.gov.au/gispubmap/rest/services/ogc_services/'
def q(url,out,**p):
    feats=[]; o=0
    while True:
        d=dict(where='1=1',outFields='*',returnGeometry='true',outSR=28355,f='json',resultOffset=o,resultRecordCount=200,maxAllowableOffset=40); d.update(p)
        j=S.post(url+'/query',data=d,timeout=240).json()
        if 'error' in j: print(out,j['error']); break
        f=j.get('features',[]); feats+=f; o+=len(f)
        if not f or not j.get('exceededTransferLimit'): break
    print(out,len(feats)); 
    if feats: json.dump(feats,open('out/'+out,'w'))
    return feats
u=G+'World_Heritage_Areas/MapServer/0'; m=S.get(u+'?f=json',timeout=60).json(); print([f['name'] for f in m.get('fields',[])],m.get('copyrightText'),(m.get('description') or '')[:500])
box=dict(geometry='220000,5140000,630000,5520000',geometryType='esriGeometryEnvelope',inSR=28355,spatialRel='esriSpatialRelIntersects')
for f in q(u,'wha.json',**box): print({k:v for k,v in f['attributes'].items() if v not in (None,'')})
u=G+'CAPAD/MapServer/0'; m=S.get(u+'?f=json',timeout=60).json(); print([f['name'] for f in m.get('fields',[])],m.get('copyrightText'))
F=q(u,'capad.json',geometry='340000,5160000,530000,5420000',geometryType='esriGeometryEnvelope',inSR=28355,spatialRel='esriSpatialRelIntersects')
for f in sorted(F,key=lambda f:-(f['attributes'].get('GAZ_AREA') or 0))[:60]:
    a=f['attributes']; print(a.get('NAME'),'|',a.get('TYPE'),'|',a.get('GAZ_AREA'),'|',a.get('GAZ_DATE'),'|',a.get('LATEST_GAZ'))
A='https://commons.wikimedia.org/w/api.php'
for s in ['Franklin River Tasmania','No Dams Tasmania','Franklin Dam','Gordon River Tasmania','Huon pine Tasmania','Franklin rafting Tasmania','Warners Landing','Strahan Gordon River cruise']:
    for k in range(5):
        r=S.get(A,params=dict(action='query',format='json',generator='search',gsrsearch=s,gsrnamespace=6,gsrlimit=30,prop='imageinfo',iiprop='url|size|extmetadata'),timeout=60)
        if r.ok and 'query' in r.json(): break
        print(s,r.status_code,r.headers.get('retry-after'),r.text[:120]); time.sleep(int(r.headers.get('retry-after') or 20))
    else: continue
    print('\n?',s)
    for p in r.json()['query']['pages'].values():
        ii=p['imageinfo'][0]; e=ii['extmetadata']; g=lambda k: re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',e.get(k,{}).get('value',''))).strip()
        print('  ',p['title'][5:100],'|',ii['width'],'x',ii['height'],'|',g('LicenseShortName'),'|',g('Artist')[:40],'|',g('DateTimeOriginal')[:20],'|',g('ImageDescription')[:100])
    time.sleep(12)
