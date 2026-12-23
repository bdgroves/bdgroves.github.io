
import urllib.request,urllib.parse,json,time,os
O=os.path.dirname(os.path.abspath(__file__)); H={'User-Agent':'brooksgroves.com flyover/1.0','Accept':'*/*'}
B={'mustique':(12.86,-61.21,12.905,-61.155),'bequia':(12.96,-61.30,13.045,-61.19),'canouan':(12.69,-61.36,12.735,-61.30),'cays':(12.57,-61.47,12.67,-61.335)}
E=["https://overpass-api.de/api/interpreter","https://overpass.private.coffee/api/interpreter","https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
log=open(O+'/osm.log','w',buffering=1)
for n,b in B.items():
    bb="(%s,%s,%s,%s)"%b; q='[out:json][timeout:60];('+''.join('way["%s"]%s;'%(k,bb) for k in('building','highway','natural','aeroway'))+'node["name"]%s;way["name"]%s;);out body geom;'%(bb,bb)
    for k in range(12):
        try:
            d=urllib.request.urlopen(urllib.request.Request(E[k%3]+"?"+urllib.parse.urlencode({'data':q}),headers=H),timeout=70).read(); j=json.loads(d); assert j['elements']
            open(O+'/osm_'+n+'.json','wb').write(d); print(n,len(j['elements']),E[k%3],file=log); break
        except Exception as e: print(n,k,repr(e),file=log); time.sleep(6)
print('DONE',file=log)
