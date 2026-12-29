import requests, json, re
S=requests.Session(); S.headers['User-Agent']='Mozilla/5.0 (brooksgroves.com map project; contact@brooksgroves.com)'
def get(u,**k):
    try:
        r=S.get(u,timeout=60,**k); print('\n##',r.status_code,len(r.content),u); return r
    except Exception as e: print('\n## ERR',u,repr(e)[:200])
r=get('https://listdata.thelist.tas.gov.au/opendata/')
if r is not None and r.ok:
    L=sorted(set(re.findall(r'href="([^"]+)"',r.text))); print(len(L),'links')
    for l in L:
        if re.search(r'WORLD|HERIT|FIRE|RESERVE|DEM|HYDRO|TASVEG|NATIONAL|LAKE|WATER|CONTOUR|FOREST',l,re.I) and 'STATEWIDE' in l.upper(): print(l)
r=get('https://services.thelist.tas.gov.au/arcgis/rest/services/Public?f=json')
names=[]
if r is not None and r.ok:
    names=[s['name'] for s in r.json().get('services',[]) if s['type']=='MapServer']; print(names)
for n in names:
    r=get(f'https://services.thelist.tas.gov.au/arcgis/rest/services/{n}/MapServer?f=json')
    if r is not None and r.ok:
        for l in r.json().get('layers',[]):
            if re.search(r'world|herit|fire hist|reserve|dem\b|lake|water ?bod|forest|relief|elev|national park|imagery|1972|1946|photo',l['name'],re.I): print('  ',n,l['id'],l['name'])
r=S.post('https://planetarycomputer.microsoft.com/api/stac/v1/search',json=dict(collections=['landsat-c2-l1'],bbox=[146.05,-43.0,146.3,-42.85],datetime='1972-07-01T00:00:00Z/1984-12-31T00:00:00Z',limit=250),timeout=60)
print('\n## early Landsat',r.status_code); F=r.json().get('features',[]); F.sort(key=lambda f:f['properties']['datetime'])
for f in F: print(f['properties']['datetime'][:10],f['id'],'cloud',f['properties'].get('eo:cloud_cover'))
if F: print(list(F[0]['assets'])); print(F[0]['assets'].get('red'))
json.dump(F,open('out/mss.json','w'))
