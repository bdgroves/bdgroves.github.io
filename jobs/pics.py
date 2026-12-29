# Fetch openly licensed Commons pictures chosen for the project, at 1280 px, with their credit lines.
import requests, json, re, time, os
S=requests.Session(); S.headers['User-Agent']='brooksgroves.com map project (contact@brooksgroves.com)'
P={p['title'][5:]:p for p in json.load(open('out/photos.json'))}
A='https://commons.wikimedia.org/w/api.php'
want=[f'Lake Pedder & Environs - {i:02d}.jpg' for i in range(1,21)]+'''Oldpedder vs newpedder map v4.png|Lake Pedder engraved by Geo. Collingridge, from original sketch by W.C. Piguenit.jpg|Lake Pedder Tomsett 1954.jpg|Lake Pedder with light planes.jpg|Lake Pedder - Scotts Peak Dam - 1975.jpg|Lake Pedder 1975.jpg|Lake Pedder Reservoir 1975 with mist.jpg|Lake Pedder From Mt Eliza.jpg|Lake Pedder view from Red Knoll Lookout - February 2022.jpg|Edgar Pond in Southwest National Park.jpg|Gordon Dam, Tasmania.jpg|Gordon Dam.jpg|2016 Tasmanian bushfire MG 0136.jpg|2016 Tasmanian bushfire MG 0160.jpg|2016 Tasmanian bushfire MG 0188.jpg|2016 Tasmanian bushfire MG 0201.jpg|2016 Tasmanian bushfire MG 5904.jpg|2016 Tasmanian bushfire MG 6020.jpg|2016 Tasmanian bushfire MG 6798.jpg|Protester climbing to treeSit in upper florentine valley.jpg|Upper Florentine Protest Camp 2.jpg|Upper Florentine Protest Camp 3.jpg|Styx giants, Tasmania.jpg|Tasmania logging 06 Big Stump.jpg|Tasmania logging 10 Styx Devastation.jpg|Tasmania logging 17 Styx landscape with clearing and plantation.jpg|Clearfell Wet Eucalypt forest in Maydena South-west Tasmania.JPG|Pro-logging protest group Give it Back.jpg|HEC2 sml.jpg|Gordon River, Franklin-Gordon Wild Rivers National Park -- user aliceae.jpg|Franklin River 20171121-024.jpg|Franklin River 20171121-025.jpg|Franklin River Tasmania.jpg|Frenchmans Cap from Clytemnestra.jpg|Frenchmans Cap, March 2016.jpg|Pencilpine2.jpg|Athrotaxis cupressoides copse alpine tarn.JPG|A.cupressoides at the Tarn Shelf, Tasmania.JPG|BobBrown3.png|Galaxias pedderensis.png|Burnie-woodchip-stockpile-20131216-006 (cropped).jpg|Natural Tasmanian landscape seen near Gordon River Rd in Southwest National Park.jpg|Franklin Gordon Wild Rivers National Park-Tasmania.jpg'''.split('|')
found=[]
for q in ['Franklin River Tasmania','Franklin River rafting','"No Dams"','No Dams Franklin','Franklin Dam blockade','Gordon-below-Franklin','Gordon River Tasmania','Gordon River cruise Strahan','Huon pine Gordon River','Wilderness Society rally Tasmania','Strahan Tasmania 1982','Frenchmans Cap Franklin','Kutikina','Tasmania anti-dam','Save the Franklin']:
    time.sleep(4)
    try: j=S.get(A,params=dict(action='query',format='json',generator='search',gsrsearch=q,gsrnamespace=6,gsrlimit=40,prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=1280),timeout=60).json()
    except Exception as e: print(q,repr(e)[:100]); continue
    pg=j.get('query',{}).get('pages',{}); print('\n?',q,len(pg))
    for p in pg.values():
        ii=p['imageinfo'][0]; m=ii['extmetadata']; g=lambda k: re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',m.get(k,{}).get('value',''))).strip()
        print('  ',p['title'][5:110],'|',ii['width'],'x',ii['height'],'|',g('LicenseShortName'),'|',g('Artist')[:40],'|',g('DateTimeOriginal')[:20],'|',g('ImageDescription')[:110])
os.makedirs('out/pics',exist_ok=True); cred={}
for n in want:
    p=P.get(n)
    if not p: print('missing',n); continue
    time.sleep(1.5); s='p%02d'%want.index(n)
    try:
        j=S.get(A,params=dict(action='query',format='json',titles='File:'+n,prop='imageinfo',iiprop='url|size',iiurlwidth=1280),timeout=60).json(); ii=list(j['query']['pages'].values())[0]['imageinfo'][0]
        u=ii['thumburl'] if ii['width']>1280 else ii['url']
        for k in range(4):
            r=S.get(u,timeout=90)
            if r.ok: break
            time.sleep(15)
        ext='.png' if u.lower().endswith('.png') else '.jpg'; open(f'out/pics/{s}{ext}','wb').write(r.content); print(s,r.status_code,len(r.content)//1024,'KB',n)
        cred[s]=dict(file=n,page=p['page'],lic=p['lic'],licurl=p['licurl'],artist=p['artist'],date=p['date'],desc=p['desc'])
    except Exception as e: print('ERR',n,repr(e)[:160])
json.dump(cred,open('out/pics/credits.json','w'),indent=1,ensure_ascii=False)
