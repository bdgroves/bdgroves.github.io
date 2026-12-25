import re,json,subprocess,os,shutil
R='/home/claude/bdgroves.github.io/'
g=open(R+'Giro-2027-Stage-Guide.html',encoding='utf-8').read()
CFG=dict(
 tdu=dict(file='TDU-2027-Stage-Guide.html',title='Tour Down Under 2027 · Stage guide · Brooks Groves',desc='All six stages of the 2027 Tour Down Under, on animated relief maps drawn from the official route files, with climbing profiles and daily race notes by Brooks Groves.',
  h='Tour Down Under 2027',kind='Stage guide',sub='South Australia',dates='19 – 24 Jan 2027',accent='#ffb347',light='#ffd596',grad=['#d9782d','#fffaf3','#e9b44c'],
  js=dict(name='TOUR DOWN UNDER',gold='#ffbd59',hot='#d2601a',ink='#fffaf3',route='#ff9f2e',edge='#8a3405',g0='#ff9f2ed9',g1='#ffc26a28',flag=['#d9782d','#fffdf4','#e9b44c'],src='TOUR DOWN UNDER',lines='STAGE ROUTES',bars='CLIMBING BY STAGE',unit='METRES',zone='OFFICIAL ROUTE',transfers=True,tz='Australia/Adelaide',doc='Tour Down Under 2027',fname='Tour-Down-Under-2027',conv=0,
   rows=[['Henley Beach','start','l'],['Stirling','end','r'],['Angaston','mid','r'],['Gumeracha','mid','r'],['Victor Harbor','mid','r'],['Willunga Hill','mid','l'],['Glenelg','mid','l'],['Campbelltown','mid','l']]),
  page='/tdu-2027.html',tag='#TourDownUnder',official='https://tourdownunder.com.au/race/stages',
  s_race='<p>Stages, distances, climbs and the route lines come from the <a href="https://tourdownunder.com.au/race/mens/stages" target="_blank" rel="noopener">Santos Tour Down Under</a> and its published route files, checked on 24 December 2026. Climbing totals for stages 4 and 6 are the published figures; the others are measured from the route files and rounded, so read them as “about”. The race may change. This independent preview by Brooks Groves includes no live results.</p>',
  s_prof='<p>Coloured lines follow the organiser’s route files. The profile is drawn from their elevation, and starts where the racing starts, after the neutral roll-out. The figure on the right is the highest point of the day.</p>',
  s_terr='<p>The maps use Lambert conformal conic on WGS 84, with standard parallels at 34.4° and 35.5° S and a central meridian of 138.8° E. Scale bars are approximate.'),
 classics=dict(file='Classics-2027-Race-Guide.html',title='The Classics 2027 · Race guide · Brooks Groves',desc='Strade Bianche and the five Monuments of 2027 on animated relief maps, with climbing profiles and race notes by Brooks Groves.',
  h='The Classics 2027',kind='Race guide',sub='Strade Bianche and the five Monuments',dates='Mar – Oct 2027',accent='#8fd6ff',light='#c9ecff',grad=['#3f8fd6','#fffaf3','#8fd6ff'],
  js=dict(name='THE CLASSICS',gold='#96daff',hot='#1667b7',ink='#fffaf3',route='#86d3ff',edge='#0b3f78',g0='#5fbdf5d9',g1='#8fd6ff28',flag=['#3f8fd6','#fffdf4','#96daff'],src='OSM ROADS',lines='THE RACES',bars='DISTANCE BY RACE',unit='KM',zone='WHERE THEY ARE',transfers=False,tz='Europe/Paris',doc='The Classics 2027',fname='Classics-2027',conv=1,
   rows=[['Strade Bianche','mid','r'],['Milan–San Remo','mid','l'],['Tour of Flanders','mid','u'],['Paris–Roubaix','mid','d'],['Liège–Bastogne–Liège','mid','r'],['Il Lombardia','mid','r']]),
  page='/classics-2027.html',tag='#cycling',official='https://www.uci.org/',
  s_race='<p>The 2027 dates are set, but most of these courses are not published until a few weeks before the race. Each map says which course it shows. Strade Bianche, Milan–San Remo, Paris–Roubaix and Liège show 2026. Flanders shows 2025, the last time it started in Bruges, where it is expected to start again. Il Lombardia shows 2025, Como to Bergamo, because start and finish usually swap each year. Checked on 24 December 2026.</p>',
  s_prof='<p>Coloured lines are close, not exact: each one joins the towns and climbs of the published course along real roads, using <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> data (ODbL) and the FOSSGIS cycling router. Profiles are read from the terrain along that line. Distances and climbing totals are the organisers’ figures. The figure on the right of a profile is the highest point of the day.</p>',
  s_terr='<p>The maps use Lambert conformal conic on WGS 84, with standard parallels at 42° and 53° N and a central meridian of 6° E. Scale bars are approximate.'))
def make(id):
    C=CFG[id];J=C['js'];s=g
    def r(a,b,n=1):
        nonlocal s
        assert s.count(a)==n,(id,s.count(a),a[:90]);s=s.replace(a,b)
    def cut(a,b,new):
        nonlocal s
        i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
    r('<title>Giro 2027 · Stage guide · Brooks Groves</title>',f'<title>{C["title"]}</title>');r('https://brooksgroves.com/Giro-2027-Stage-Guide.html','https://brooksgroves.com/'+C['file'])
    s=re.sub(r'(<meta name="description" content=")[^"]*',lambda m:m.group(1)+C['desc'],s,count=1)
    s=s.replace('#ff82ae;--line',C['accent']+';--line').replace('#ffbcd5',C['light']).replace('%23ff82ae','%23'+C['accent'][1:]).replace('3px solid #ff82ae','3px solid '+C['accent'])
    r('#199a69 25%',C['grad'][0]+' 25%');r('#f1485b 74%',C['grad'][2]+' 74%')
    r('</i>Giro 2027 <span class="compact"> &nbsp; / &nbsp; Stage guide</span>',f'</i>{C["h"]} <span class="compact"> &nbsp; / &nbsp; {C["kind"]}</span>');r('110th edition &nbsp; / &nbsp; ',C['sub']+' &nbsp; / &nbsp; ');r('08 – 30 May 2027',C['dates']);r('>Giro 2027 stage map<',f'>{C["h"]} map<')
    cut('<button type="button" class="end" id="shareV"','<button type="button" id="shareX"','');r('<button type="button" id="shareX"','<button type="button" class="end" id="shareX"')
    # words under the map
    if id=='classics':
        r('Choose a stage number or rest day (R). The small number underneath is the date.','Choose a race. The small line underneath is the date.')
        r('The overview connects stages with dashed transfer lines. The inset shows the day’s location within the race. The bars on overview and rest days compare total climbing by stage. The tallest bar and the next stage after a rest are highlighted.','The inset shows where the race sits in Europe. The bars on the overview compare the length of the races.')
    else:
        r('Choose a stage number or rest day (R).','Choose a stage number.');r('The bars on overview and rest days compare total climbing by stage. The tallest bar and the next stage after a rest are highlighted.','The bars on the overview compare total climbing by stage.')
    cut('<p>The shape is sampled from the published stage chart.','<p>Coloured lines are schematic.','<p>The horizontal axis covers the distance in kilometres. Heights are stretched so the climbs can be read, and flatter days are drawn lower.</p>\n')
    cut('<p>Coloured lines are schematic.','<h2>Race information</h2>',C['s_prof']+'\n');cut('<p><a href="https://www.giroditalia.it/en/the-route/" target="_blank" rel="noopener">Giro d’Italia','<h2>Terrain and projection</h2>',C['s_race']+'\n')
    r('<p>The maps use Lambert conformal conic on WGS 84, with standard parallels at 42° and 53° N and a central meridian of 6° E. Scale bars are approximate.',C['s_terr'])
    if id=='tdu':
        r('Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers.','Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017.');r(' Coastline from ',' Lakes from ')
    r('href="https://www.giroditalia.it/en/the-route/" target="_blank" rel="noopener">Official route ↗',f'href="{C["official"]}" target="_blank" rel="noopener">'+('Official route ↗' if id=='tdu' else 'UCI calendar ↗'))
    # pictures come from /races/maps instead of living in the page
    D=json.load(open(id+'.json'));names={d['key']:('tdu'+d['key'] if id=='tdu' else d['key']) for d in D['days'] if d['key']!='all'}
    cut('const tiles={};','const ready=','const CFG='+json.dumps(J,ensure_ascii=False)+';\nconst tiles={},terrain=new Image();\nconst load=(im,n)=>{im.src="/races/maps/"+n+".webp?v=1";return im.decode()};\nconst shots=[load(terrain,"base_'+id+'"),...Object.entries('+json.dumps(names)+').map(([k,n])=>load(tiles[k]=new Image(),n))];\nconst DATA='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
    r('Promise.all([terrain.decode(),...Object.values(tiles).map(t=>t.decode()),','Promise.all([...shots,')
    cut("const {days,places,grid}=DATA,giro=","base=days[0].view;","const {days,places,grid}=DATA,ink='#10171d',white='#fffaf3',muted='#c1cbd0',gold=CFG.gold,hot=CFG.hot,typeInk=CFG.ink,routeCol=CFG.route,")
    r(" if(arr.length<2)return arr\n"," if(arr.length<2||arr.length>120)return arr\n")
    r("(d.stage?'STAGE '+d.key.padStart(2,'0'):d.title.toUpperCase())","(d.tag||(d.stage?'STAGE '+d.key.padStart(2,'0'):d.title.toUpperCase()))")
    r("function header(x,y,s){","function header(x,y,s,d){");r("const cols=giro?['#199a69','#fffdf4','#ed3654']:['#3866d4',white,'#ff5057']","const cols=d.flag||CFG.flag");r("txt(giro?'GIRO D’ITALIA':'TOUR DE FRANCE',67,34,46,'Race',white,'left',.4,312)","txt((d.race||CFG.name).toUpperCase(),67,34,46,'Race',white,'left',.4,318)")
    r("header(49,45,1.126)","header(49,45,1.126,d)");r("header(44,29,.99)","header(44,29,.99,d)");r("header(71,108,1.49)","header(71,108,1.49,d)")
    r("'CLIMBING BY STAGE'","CFG.bars");r("isDay?'RELATIVE':'METRES'","isDay?'TOP '+fmt(d.top)+' M':CFG.unit")
    r("({Flat:.36,Hilly:.65,Mountain:.94,Summit:1,'Time trial':d.gain>500?.94:.32}[d.type]||1)","d.amp")
    r("giro?'#fe4384d9':'#ffd632d3'","CFG.g0");r("giro?'#fa569328':'#ffdb302b'","CFG.g1")
    r("stages.map(a=>a.gain)),step=w/21","stages.map(a=>a.bar)),step=w/stages.length");r("top=s.gain===max,col=top||s.stage===d.done+1?gold:rest(d)&&s.stage<=d.done?'#405058':'#87959c'","top=s.bar===max,col=top?gold:'#87959c'")
    r("(ht-21)*s.gain/max","(ht-21)*s.bar/max");r("fmt(max)+' m',step*(j+.35)","fmt(max)+(CFG.unit==='KM'?' km':' m'),clamp(step*j+(step-5)/2,45,w-45)")
    r("if([1,5,10,15,21].includes(s.stage)||top&&s.stage!==16)txt(s.stage,j*step+step*.38,h-6,19,'Mono',muted,'center')","txt(s.short||s.stage,j*step+(step-5)/2,h-6,s.short?(small?0:14):19,'Mono',muted,'center')")
    r(" if(rest(d))return [[d.done,'STAGES DONE'],[21-d.done,'STAGES LEFT']]\n return [[fmt(d.km),'DISTANCE  /  KM'],[fmt(d.gain),'CLIMBING  /  M']]"," return d.stats")
    r("giro?'#c60048':'#be8114'","CFG.edge")
    r("  if(last)line([last,p[0]]","  if(last&&CFG.transfers)line([last,p[0]]");r("clamp(t*21-i)","clamp(t*stages.length-i)")
    r("45,1030,17,'Mono'","45,1030,overall(d)&&!CFG.transfers?14.5:17,'Mono'")
    r("if(!free([969,751,1250,998],0))loc=[1007,175]","if(d.loc)loc=d.loc;else if(!free([969,751,1250,998],0))loc=[1007,175]");r("isDay?'STAGE PROFILE'","isDay?(d.race?'RACE PROFILE':'STAGE PROFILE')")
    r("-d.view[0]/100*.0114","-d.view[0]/100*.0114*CFG.conv");r("(giro?'RCS SPORT':'A.S.O.')","CFG.src")
    r("'STAGE ROUTES'","CFG.lines");r("rest(d)?'REST DAY':d.type.toUpperCase()","(d.race||d.type).toUpperCase()")
    r("let zone=big?'SCHEMATIC':(rest(d)?'REGION': 'SCHEMATIC')+'  /  '+d.zone","let zone=big?CFG.zone:d.race?d.zone:CFG.zone+'  /  '+d.zone")
    r(" if(big){\n   slant(39,117"," if(big&&CFG.transfers){\n   slant(39,117")
    cut("let rows=giro?","rows.forEach(","let rows=CFG.rows\n  ");r("rows.forEach(([n,dir],i)=>tag(n,map(places[n]),i===0?'start':i===1?'end':'mid',[dir,'u','l','r','d']))","rows.forEach(([n,mode,dir])=>tag(n,map(places[n]),mode,[dir,'u','l','r','d']))")
    r("n=name==='Mortirolo'?'Mortirolo × 2':name","n=name");r("Math.min(big?240:368","Math.min(big?300:368")
    r("'BROOKS GROVES    /    SCHEMATIC ROUTE'","'BROOKS GROVES    /    '+(d.race?d.zone:CFG.zone)")
    cut(" if(giro)return inZone('Europe/Rome')","\n}\nfunction initial"," return inZone(CFG.tz)")
    r("?'Route overview':d.stamp.slice(5)+'  ·  '+d.title","?(CFG.transfers?'Route overview':'All the races'):d.stamp.slice(5)+'  ·  '+d.title")
    r("fmt(d.km)+' km, '+fmt(d.gain)+' metres of climbing. '+d.type+'.'","d.stats.map(a=>a[0]+' '+a[1].toLowerCase().replace(/  \\/  /,', ')).join('. ')+'. '+d.type+'.'")
    r("' · Giro 2027 · Brooks Groves'","' · '+CFG.doc+' · Brooks Groves'");r("(giro?'Giro':'Tour')+'-2027-'","CFG.fname+'-'")
    r("(i===0?'All':d.key.padStart(2,'0'))","(i===0?'All':d.short||d.key.padStart(2,'0'))");r("tag.textContent=i?d.date.slice(-2):'DAY'","tag.textContent=i?(d.when||d.date.slice(-2)):(d.stats&&CFG.transfers?'DAYS':'RACES')")
    r("+d.title+'  ·  '+d.start:'Route overview',i)","+d.title+'  ·  '+d.start:(CFG.transfers?'Route overview':'All the races'),i)")
    if id=='classics':r("nav button{background:#152027;border:0;padding:5px 0 7px;font:22px Heavy","nav button{background:#152027;border:0;padding:5px 0 7px;font:19px Heavy")
    # sharing goes to the tracker page, opened on this race
    r('var RACE="giro", NAME="Giro 2027", TAG="#Giro";',f'var NAME="{J["doc"]}", TAG="{C["tag"]}";')
    r("var url='https://brooksgroves.com/'+RACE+'/s/'+key+'.html';",f"var url='https://brooksgroves.com{C['page']}'+(key==='all'?'':'?stage='+key);")
    r("if(key==='all') label='the whole route, '+(d.start||'')+' to '+(d.end||'');","if(key==='all') label="+("'the whole route'" if id=='tdu' else "'on relief maps'")+";")
    i=s.index("<script>\n/* Share video");j=s.index("</script>",i)+9;s=s[:i].rstrip()+"\n"+s[j:].lstrip()
    for left in ['giro','Giro','21 stages']:
        for m in re.finditer(left,re.sub(r'base64,[A-Za-z0-9+/=]+','',s)):print(id,'LEFT',re.sub(r'base64,[A-Za-z0-9+/=]+','',s)[max(0,m.start()-50):m.end()+40].replace('\n',' '))
    open(R+C['file'],'w',encoding='utf-8').write(s);print(C['file'],len(s)//1024,'KB')
os.makedirs(R+'races/maps',exist_ok=True)
for n in ['base_tdu','base_classics']+['tdu%d'%i for i in range(1,7)]+['strade','sanremo','flanders','roubaix','liege','lombardia']:shutil.copy(n+'.webp',R+'races/maps/')
make('tdu');make('classics')
