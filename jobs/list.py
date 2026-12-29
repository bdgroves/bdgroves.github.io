import requests, json, re, time
S=requests.Session(); S.headers['User-Agent']='Mozilla/5.0 (brooksgroves.com map project; contact@brooksgroves.com)'
B='https://services.thelist.tas.gov.au/arcgis/rest/services/Public/'
for n in ['CadastreAndAdministrative','CadastreAndAdministrativeV2','PWSPublic','NaturalEnvironment','NaturalEnvironmentV2','Planning','OpenDataWFS','EmergencyManagementPublic']:
    r=S.get(B+n+'/MapServer?f=json',timeout=60).json(); print('\n##',n,r.get('copyrightText','')[:120]); print(' | '.join(f"{l['id']} {l['name']}" for l in r.get('layers',[])))
def layer(url,where,out,geo=None,offset=40,fields='*'):
    feats=[]; o=0
    while True:
        p=dict(where=where,outFields=fields,returnGeometry='true',outSR=28355,f='json',resultOffset=o,resultRecordCount=500,maxAllowableOffset=offset)
        if geo: p.update(geometry=geo,geometryType='esriGeometryEnvelope',inSR=28355,spatialRel='esriSpatialRelIntersects')
        j=S.post(url+'/query',data=p,timeout=180).json()
        if 'error' in j: print(out,j['error']); break
        f=j.get('features',[]); feats+=f; o+=len(f)
        if not f or not j.get('exceededTransferLimit'): break
    if feats: json.dump(feats,open('out/'+out,'w'))
    print(out,len(feats),list(feats[0]['attributes'].items())[:14] if feats else ''); return feats
u=B+'EmergencyManagementPublic/MapServer/1'; m=S.get(u+'?f=json',timeout=60).json(); print('\nfire fields',[f['name'] for f in m['fields']],m.get('copyrightText'),(m.get('description') or '')[:400])
fs=[f['name'] for f in m['fields']]; print(S.get(u+'/query',params=dict(where='1=1',outFields='*',returnGeometry='false',resultRecordCount=3,f='json'),timeout=60).text[:900])
sf=[f for f in fs if re.search('SEASON',f,re.I)]
if sf:
    j=S.get(u+'/query',params=dict(where='1=1',outFields=sf[0],returnDistinctValues='true',returnGeometry='false',f='json'),timeout=90).json(); print('seasons',[x['attributes'][sf[0]] for x in j.get('features',[])][-40:])
    vals=[x['attributes'][sf[0]] for x in j.get('features',[])]
    for y in ('2015','2018'):
        for v in vals:
            if str(v).startswith(y): layer(u,f"{sf[0]}='{v}'" if isinstance(v,str) else f"{sf[0]}={v}",f'fire_{y}.json',geo='220000,5140000,630000,5520000')
# World Heritage boundary, Australian Government
for base in ['https://gis.environment.gov.au/gispubmap/rest/services','https://gis.environment.gov.au/gispubmap/rest/services/ogc_services','https://gis.environment.gov.au/gispubmap/rest/services/heritage']:
    try:
        j=S.get(base+'?f=json',timeout=60).json(); print(base,j.get('folders'),[s['name'] for s in j.get('services',[])][:60])
        for s in j.get('services',[]):
            if re.search('world|herit|capad|protected',s['name'],re.I):
                q=base.split('/services')[0]+'/services/'+s['name']+'/'+s['type']; k=S.get(q+'?f=json',timeout=60).json()
                for l in k.get('layers',[]):
                    print('   ',s['name'],l['id'],l['name'])
                    if re.search('world herit',l['name'],re.I):
                        fl=S.get(f"{q}/{l['id']}?f=json",timeout=60).json(); nm=[f['name'] for f in fl.get('fields',[]) if re.search('name',f['name'],re.I)]; print('    fields',nm,fl.get('copyrightText'))
                        if nm: layer(f"{q}/{l['id']}",f"{nm[0]} LIKE '%asmanian%'",f"wha_{l['id']}.json",offset=30)
    except Exception as e: print(base,repr(e)[:200])
