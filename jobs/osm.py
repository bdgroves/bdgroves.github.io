import requests, json, time
B='(-43.8,144.5,-40.5,148.5)'; SW='(-43.6,145,-41.2,147.3)'
P='"name"~"World Heritage|Wild Rivers|Southwest|Cradle|Walls of Jerusalem|Hartz|Mount Field|Central Plateau|Mole Creek"'
Q={
'pedder':f'(nwr["name"~"Pedder|Lake Gordon|Lake Edgar"]{SW};);out geom;',
'rivers':f'(way["waterway"~"river|canal"]["name"]{B};);out geom;',
'bounds':f'(rel["boundary"~"protected_area|national_park"][{P}]{B};way["boundary"~"protected_area|national_park"][{P}]{B};);out geom;',
'dams':f'(nwr["waterway"="dam"]["name"]{SW};);out center tags;',
'places':f'(node["place"~"city|town|village|hamlet"]{B};node["natural"="peak"]["name"]{SW};node["name"~"Kutikina|Rock Island|Warners|Farmhouse Creek|Butler Island|Heritage Landing|Newland|Irenabyss|Great Ravine"]{SW};);out;',
'roads':f'(way["highway"~"trunk|primary|secondary"]{B};way["highway"]["name"~"Gordon River Road|Scotts Peak|McCall|Lyell Highway"]{SW};);out geom;',
'lakes':f'(way["natural"="water"]["name"]{SW};rel["natural"="water"]["name"]{SW};);out geom;',
'coast':'(way["natural"="coastline"](-43.9,144.4,-40.5,148.6););out geom;'}
for k,q in Q.items():
    for ep in ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter']*2:
        try:
            r=requests.post(ep,data={'data':'[out:json][timeout:170];'+q},timeout=200,headers={'User-Agent':'brooksgroves.com map project'})
            if r.ok:
                j=r.json(); json.dump(j,open(f'out/osm_{k}.json','w')); print(k,len(j['elements']),len(r.content))
                for e in j['elements'][:80]:
                    t=e.get('tags',{})
                    if k in('pedder','bounds','dams') : print('  ',e['type'],e['id'],t.get('name'),t.get('natural'),t.get('boundary'),t.get('ele'),t.get('start_date'),e.get('center') or (e.get('lat'),e.get('lon')))
                break
            print(k,ep,r.status_code)
        except Exception as e: print(k,ep,repr(e)[:120])
        time.sleep(8)
    time.sleep(4)
