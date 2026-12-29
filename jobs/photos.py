# A list of openly licensed pictures on Wikimedia Commons. Saves names, licenses and links, not the pictures.
import requests, json, time, re, html
S=requests.Session(); S.headers['User-Agent']='brooksgroves.com map project (contact@brooksgroves.com)'
A='https://commons.wikimedia.org/w/api.php'
cats='''Lake Pedder|Franklin River|Franklin Dam controversy|Franklin Dam|Gordon River, Tasmania|Gordon River (Tasmania)|Gordon Dam|Lake Gordon (Tasmania)|Franklin-Gordon Wild Rivers National Park|Southwest National Park|Southwest National Park, Tasmania|Tasmanian Wilderness|Tasmanian Wilderness World Heritage Area|Styx Valley|Styx River (Tasmania)|Lagarostrobos franklinii|Athrotaxis cupressoides|Bob Brown|Tarkine|Forestry in Tasmania|Logging in Tasmania|Logging in Australia|Eucalyptus regnans in Tasmania|Frenchmans Cap|Galaxias pedderensis|Serpentine Dam|Scotts Peak Dam|Edgar Dam|Frankland Range|Western Arthur Range|2016 Tasmanian bushfires|2019 Tasmanian bushfires|Hydro Tasmania|Environmental protests in Australia|The Wilderness Society (Australia)|Upper Florentine Valley|Weld River|Walls of Jerusalem National Park|Strathgordon, Tasmania|High Court of Australia|Demonstrations and protests in Tasmania|Mount Anne'''.split('|')
qs=['Lake Pedder','Lake Pedder 1972','"No Dams"','Franklin River Tasmania','Franklin blockade','Gordon below Franklin','Rock Island Bend','Kutikina','Styx Valley Tasmania','Tasmania clearfell','Tasmania logging protest','pencil pine burnt Tasmania','Warners Landing Gordon River','Tasmania Wilderness Society','Olegas Truchanas','United Tasmania Group','Hydro-Electric Commission Tasmania','Hobart rally forests','Farmhouse Creek','Lake Pedder beach','Bob Brown Franklin']
def api(**k):
    k.update(format='json',action='query')
    for i in range(4):
        try:
            r=S.get(A,params=k,timeout=40)
            if r.status_code==429: time.sleep(20); continue
            return r.json()
        except Exception: time.sleep(3)
    return {}
files={}; seen=set()
def addcat(c,depth=1):
    if c in seen: return
    seen.add(c); cont={}; n=0
    while True:
        j=api(list='categorymembers',cmtitle='Category:'+c,cmlimit=200,cmtype='file|subcat',**cont)
        for m in j.get('query',{}).get('categorymembers',[]):
            if m['ns']==6: files.setdefault(m['title'],[]).append('cat:'+c); n+=1
            elif depth>0: addcat(m['title'][9:],depth-1)
        if 'continue' in j and n<400: cont={'cmcontinue':j['continue']['cmcontinue']}
        else: break
    print('cat',c,n)
flat={'Logging in Australia','High Court of Australia','Hydro Tasmania','Bob Brown'}
for c in cats: addcat(c, 0 if c in flat else 1)
for q in qs:
    r=api(list='search',srsearch=q,srnamespace=6,srlimit=50).get('query',{}).get('search',[]); print('q',q,len(r))
    for m in r: files.setdefault(m['title'],[]).append('q:'+q)
T=[t for t in files if re.search(r'\.(jpe?g|png|tiff?|svg)$',t,re.I)]; print('files',len(files),'pictures',len(T))
strip=lambda s: re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>',' ',s or ''))).strip()
out=[]
for i in range(0,len(T),40):
    for p in api(titles='|'.join(T[i:i+40]),prop='imageinfo',iiprop='url|size|extmetadata|mime',iiurlwidth=420).get('query',{}).get('pages',{}).values():
        if 'imageinfo' not in p: continue
        ii=p['imageinfo'][0]; m=ii.get('extmetadata',{}); g=lambda k: strip(m.get(k,{}).get('value',''))
        out.append(dict(title=p['title'],w=ii['width'],h=ii['height'],url=ii['url'],thumb=ii.get('thumburl'),page=ii['descriptionurl'],lic=g('LicenseShortName'),licurl=g('LicenseUrl'),artist=g('Artist')[:160],date=g('DateTimeOriginal')[:60],desc=g('ImageDescription')[:300],why=files[p['title']][:4]))
    time.sleep(.5)
json.dump(out,open('out/photos.json','w'),indent=0,ensure_ascii=False); print('info',len(out))
