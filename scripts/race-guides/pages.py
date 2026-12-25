"""Builds tdu-2027.html, classics-2027.html and data/tdu-2027.json. The page frame comes from giro-2027.html."""
import json,re,html,os,datetime
R='/home/claude/bdgroves.github.io/';e=lambda s:html.escape(str(s),quote=True)
g=open(R+'giro-2027.html',encoding='utf-8').read()
i=g.index('<div class="hero">');foot=g[g.index('<footer>'):g.index('<script>\nconst DATA_URL') if '<script>\nconst DATA_URL' in g else 0]
j=g.index('const DATA_URL');k=g.rindex('<script>',0,j);foot=g[g.index('<footer>'):k];tail=g[g.index('</script>',j)+9:]
T=json.load(open('tdu.json'));C=json.load(open('classics.json'))
def head(url,title,desc,img,acc,light,muted):
    h=g[:i]
    h=re.sub(r'<title>.*?</title>',f'<title>{e(title)}</title>',h,count=1)
    for a in ('name="description"','property="og:description"'):h=re.sub(rf'<meta {a} content="[^"]*">',lambda m:f'<meta {a} content="{e(desc)}">',h,count=1)
    h=re.sub(r'(<meta property="og:image" content=")[^"]*',rf'\g<1>https://brooksgroves.com/images/features/{img}',h,count=1)
    h=h.replace('https://brooksgroves.com/giro-2027.html','https://brooksgroves.com'+url)
    h=re.sub(r'--pink:#e40046; --pink-light:#ff6b95; --pink-muted:#fce8ee;',f'--pink:{acc}; --pink-light:{light}; --pink-muted:{muted};',h,count=1)
    h=h.replace("url('/images/features/giro-2026.jpg') center bottom/cover",f"url('/races/maps/{'base_tdu' if 'tdu' in img else 'base_classics'}.webp') center/cover").replace('rgba(14,13,11,.74),rgba(14,13,11,.86)','rgba(14,13,11,.62),rgba(14,13,11,.84)')
    h=re.sub(r'\n /\* The picture has its title baked.*?\n @media \(max-width:700px\) \{ \.hero[^\n]*','',h,flags=re.S)
    h=h.replace('</head>','''<style>
.hero-title span{color:var(--pink-light)} .hero-sub{color:#b9b3a8} .hero-stat-label{color:#9b958b}
html[data-theme="dark"]{--pink:%s}
.stage-item{grid-template-columns:40px 80px minmax(0,1fr) auto;cursor:default} .stage-item:hover{background:transparent;margin:0;padding:1rem 0}
.stage-item .map-jump{white-space:nowrap} .stage-kit{font-size:.86rem;line-height:1.65;margin:.25rem 0 .35rem}
.stage-more{font-family:'DM Mono',monospace;font-size:.6rem;color:var(--stone);line-height:1.7;margin:.2rem 0 .45rem}
.maps-note{max-width:1000px;margin:0 auto;padding:1rem clamp(1.5rem,5vw,4rem) 0;font-size:.86rem;line-height:1.7;color:var(--stone)}
.side-p{font-size:.84rem;line-height:1.7;color:var(--stone)} .side-p+.side-p{margin-top:.7rem} .side-p a{color:var(--pink)}
@media(max-width:560px){.stage-item{grid-template-columns:34px minmax(0,1fr) auto}.stage-date{grid-column:1/3;grid-row:1;padding-left:42px;padding-top:.2rem}.stage-num{grid-column:1;grid-row:1}.stage-body{grid-column:1/-1}.stage-right{grid-column:3;grid-row:1}}
</style>
</head>'''%light)
    return h
def maps(src,ttl,pat):
    return f'''<section id="stage-maps" aria-label="{ttl}" style="margin:0 auto;max-width:1160px;scroll-margin-top:18px;background:#0a1115">
  <iframe id="bg-cycle" title="{ttl}" src="{src}?embed=1" width="100%" height="820" allowfullscreen style="display:block;width:100%;border:0"></iframe>
</section>
<script>
(function(){{
  const frame=document.getElementById('bg-cycle'), here=new URL('{src}?embed=1',document.baseURI), ok=/^(?:{pat}|all)$/i;
  const q=new URLSearchParams(location.search).get('stage');
  if(q && ok.test(q)) frame.src=here+'#'+q.toLowerCase();
  window.addEventListener('message',ev=>{{ if(ev.source===frame.contentWindow && ev.origin===location.origin && ev.data?.kind==='bg-cycle-height' && Number.isFinite(ev.data.height)) frame.height=Math.max(380,Math.min(5400,Math.ceil(ev.data.height)+1)); }});
  document.addEventListener('click',ev=>{{
    const a=ev.target.closest('.map-jump'); if(!a || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault(); frame.src=here+'#'+a.dataset.day;
    frame.style.scrollMarginTop=((document.querySelector('header')?.offsetHeight||0)+8)+'px';
    frame.scrollIntoView({{behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'}});
  }});
}})()
</script>'''
def hero(eye,t,sub,st):
    return f'''<div class="hero">
 <div class="hero-inner">
 <div class="hero-eyebrow">{eye}</div>
 <h1 class="hero-title">{t} <span>2027</span></h1>
 <p class="hero-sub">{sub}<span id="race-status"></span></p>
 <div class="hero-stats">'''+''.join(f'<div class="hero-stat"><div class="hero-stat-val">{a}</div><div class="hero-stat-label">{b}</div></div>' for a,b in st)+'</div>\n </div>\n</div>\n'
STATUS='''const nowIn=tz=>new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const gap=(a,b)=>Math.round((Date.UTC(...b.split('-').map((v,i)=>i===1?v-1:+v))-Date.UTC(...a.split('-').map((v,i)=>i===1?v-1:+v)))/864e5);
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
'''
KEY={1:['Checker Hill × 3'],2:['Menglers Hill × 3'],3:['Mount Lofty × 2','Corkscrew Road × 2'],4:['Cherry Gardens Hill','Heatherdale Hill','Nosworthy Hill','Nettle Hill'],5:['Coxs Hill','Willunga Hill × 2'],6:['Ashton','Checker Hill','Stirling']}
FIN={1:'14:36',2:'14:02',3:'14:41',4:'14:14',5:'13:32',6:'14:00'}
W={4:('12:10','16:26'),5:('12:10','15:36'),6:('12:10','16:09')}
def pac(d,t):  # Adelaide daylight time (UTC+10:30) to Pacific standard time (UTC-8)
    x=datetime.datetime.fromisoformat(f'{d}T{t}')-datetime.timedelta(hours=18,minutes=30);return x
f12=lambda x:x.strftime('%-I:%M %p')
MORE={1:'Checker Hill is only 600 metres long, with a steepest pitch of 18.4%.',2:'Menglers Hill is 2.1 km at 3.9%. The sprint points are in Tanunda.',3:'Corkscrew Road averages 9.7% and touches 16.2%.',4:'The race also crosses the Myponga Reservoir wall. The women start 90 minutes after the men, on the same roads.',5:'Willunga Hill is 3 km at 7.4%. Coxs Hill, 10 km at 3%, is new to the race.',6:'Ashton is almost 10 km at 4%. Then Birdwood, Lobethal, Hahndorf and Mylor on the way home.'}
days=[d for d in T['days'] if d['stage']]
json.dump(dict(race='Tour Down Under',year=2027,edition=27,stages=[dict(num=d['stage'],date=d['date'],**{'from':d['start'],'to':d['end']},km=d['km'],elevation=d['gain'],type={5:'summit',2:'sprint',3:'mountain'}.get(d['stage'],'hilly'),desc=d['story'],key_climbs=KEY[d['stage']],winner=None,winner_team=None,day=datetime.date.fromisoformat(d['date']).strftime('%A')) for d in days],gc=[],points_leader=None,kom_leader=None,young_rider=None,last_updated=None,data_source='Santos Tour Down Under; results from Wikipedia'),open(R+'data/tdu-2027.json','w'),ensure_ascii=False,indent=2)
rows=''
for d in days:
    n=d['stage'];a=pac(d['date'],'10:40');b=pac(d['date'],FIN[n]);about='' if n in(4,6) else 'about '
    dt=datetime.date.fromisoformat(d['date'])
    rows+=f'''<div class="stage-item" data-date="{d['date']}" id="stage-{n}">
 <div class="stage-num">S{n}</div><div class="stage-date">{dt:%-d %b}<br><span style="color:var(--stone);font-size:.5rem">{dt:%a}</span></div>
 <div class="stage-body"><div class="stage-route">{e(d['start'])} → {e(d['end'])}</div>
 <p class="stage-kit"><b>{e(d['headline'])}.</b> {e(d['story'])}</p>
 <div class="stage-more">{e(MORE[n])}</div>
 <div class="stage-climbs">{''.join(f'<span class="climb-tag">{e(c)}</span>' for c in KEY[n])}</div>
 <div class="stage-more">On the West Coast: {a:%a %b %-d}, {f12(a)} to about {f12(b)}</div>
 <div class="stage-winner" data-win="{n}" hidden></div>
 <a class="map-jump stage-maplink" href="TDU-2027-Stage-Guide.html#{n}" data-day="{n}">See it on the map ↑</a></div>
 <div class="stage-right"><div class="stage-km">{d['km']:g} km</div><div class="stage-elev">↑ {about}{d['gain']:,} m</div></div></div>'''
desc='The 2027 Tour Down Under, January 19 to 24: all six stages on relief maps drawn from the official route files, start times on the West Coast, and results as they come in.'
tdu=head('/tdu-2027.html','Tour Down Under 2027 — Brooks Groves',desc,'tdu-2027.jpg','#b8520f','#ffb45c','#fdeedd')+hero('January 19–24, 2027 · South Australia','Tour Down Under','Henley Beach → Stirling · six stages around Adelaide',[('874','Kilometres'),('6','Stages'),('3','Checker Hills on day one'),('2','Climbs of Willunga')])+maps('TDU-2027-Stage-Guide.html','Tour Down Under 2027 relief maps','[1-6]')+f'''
<div class="main">
 <div>
 <div class="section-head">All six stages</div>
 <div class="stage-counter" id="stage-counter">Starts January 19</div>
 <div class="stage-list">{rows}</div>
 </div>
 <div class="sidebar">
 <div class="sidebar-card"><div class="section-head">General Classification</div><div id="gc-content"><div class="gc-empty">The race starts January 19</div></div></div>
 <div class="sidebar-card"><div class="section-head">Who’s leading what</div><div class="jerseys">
 <div class="jersey-card"><div class="jersey-label">Overall (ochre)</div><div class="jersey-holder empty" id="j-gc">—</div></div>
 <div class="jersey-card"><div class="jersey-label">Sprints</div><div class="jersey-holder empty" id="j-points_leader">—</div></div>
 <div class="jersey-card"><div class="jersey-label">Mountains</div><div class="jersey-holder empty" id="j-kom_leader">—</div></div>
 <div class="jersey-card"><div class="jersey-label">Young rider</div><div class="jersey-holder empty" id="j-young_rider">—</div></div></div></div>
 <div class="sidebar-card"><div class="section-head">Same day, same roads</div>
 <p class="side-p">The women’s race runs January 22 to 24. For the last three stages both races use the same course, the same day and the same distance. The organisers say no other race in the world does that.</p>
 <p class="side-p">The men start at 10:40 in the morning in Adelaide and the women at 12:10 in the afternoon. That’s 4:10 PM and 5:40 PM on the West Coast, the day before.</p></div>
 <div class="sidebar-card"><div class="section-head">Last year</div><p class="side-p">Jay Vine won the 2026 race, with Mauro Schmid second and Harry Sweeny third.</p></div>
 <div class="sidebar-card"><div class="section-head">About these maps</div><p class="side-p">The route lines come from the files the <a href="https://tourdownunder.com.au/race/mens/stages" target="_blank" rel="noopener">organisers publish</a>. Climbing for stages 4 and 6 is the published figure; the rest I measured from the route files and rounded.</p></div>
 <div class="sidebar-card"><div class="section-head">More races</div><p class="side-p"><a href="/classics-2027.html">The Classics →</a> Strade Bianche and the five Monuments.<br><a href="/races-2027.html">The Big Races 2027 →</a> Dakar, the Giro and the Tour.</p></div>
 </div>
</div>
'''+foot+'''<script>
'''+STATUS+'''(async()=>{
 const t=nowIn('Australia/Adelaide'), n=gap('2027-01-19',t), st=document.getElementById('race-status');
 if(n<0) st.textContent=' · starts in '+(-n)+(n===-1?' day':' days'); else if(n<6) st.textContent=' · stage '+(n+1)+' of 6';
 document.querySelector('.stage-item[data-date="'+t+'"]')?.classList.add('today');
 let d; try{ d=await (await fetch('/data/tdu-2027.json?t='+Date.now())).json(); }catch(e){ return; }
 const done=d.stages.filter(s=>s.winner); if(done.length) document.getElementById('stage-counter').textContent=done.length+' of 6 stages complete';
 done.forEach(s=>{ const el=document.querySelector('[data-win="'+s.num+'"]'); el.hidden=false; el.textContent='Winner: '+s.winner+(s.winner_team?' ('+s.winner_team+')':''); });
 if(d.gc && d.gc.length){
  document.getElementById('gc-content').innerHTML='<table class="gc-table"><thead><tr><th>#</th><th>Rider</th><th style="text-align:right">Gap</th></tr></thead><tbody>'+d.gc.map((r,i)=>'<tr><td class="gc-pos">'+(i+1)+'</td><td class="gc-name">'+esc(r.name)+'<span class="gc-team">'+esc(r.team)+'</span></td><td class="gc-time">'+(i?esc(r.gap):'Leader')+'</td></tr>').join('')+'</tbody></table>';
  d.leader=d.gc[0].name; }
 [['j-gc','leader'],['j-points_leader','points_leader'],['j-kom_leader','kom_leader'],['j-young_rider','young_rider']].forEach(([id,k])=>{ if(d[k]){ const el=document.getElementById(id); el.textContent=d[k]; el.classList.remove('empty'); } });
})();
</script>'''+tail
open(R+'tdu-2027.html','w',encoding='utf-8').write(tdu)
NM={'strade':'Strade Bianche','sanremo':'Milan–San Remo','flanders':'Ronde van Vlaanderen','roubaix':'Paris–Roubaix','liege':'Liège–Bastogne–Liège','lombardia':'Il Lombardia'}
X={'strade':('Tadej Pogačar','The map shows the 2026 course: 201 km with 14 gravel sectors. The 2027 route usually comes out in the weeks before the race.'),
'sanremo':('Tadej Pogačar','Pavia is confirmed as the start again. The map shows the 2026 course, all 298 km of it; the finale over the Cipressa and the Poggio isn’t changing.'),
'flanders':('Tadej Pogačar','The start takes turns between Bruges and Antwerp, and 2027 is expected to be Bruges. The map shows the last Bruges course, from 2025.'),
'roubaix':('Wout van Aert','The map shows the 2026 course: 30 cobbled sectors, three of them rated five stars. Those three are marked.'),
'liege':('Tadej Pogačar','The map shows the 2026 course, with 11 climbs. The last one, Roche-aux-Faucons, comes about 13 km from the finish.'),
'lombardia':('Paul Seixas','Start and finish usually swap each year. 2026 finished in Como, so the map shows the last course that went the other way, in 2025.')}
rows=''
for d in C['days'][1:]:
    dt=datetime.date.fromisoformat(d['date']);k=d['key'];w,m=X[k]
    rows+=f'''<div class="stage-item" data-date="{d['date']}" data-race="{e(NM[k])}" id="race-{k}">
 <div class="stage-num">{d['stage']}</div><div class="stage-date">{dt:%-d %b}<br><span style="color:var(--stone);font-size:.5rem">{dt:%a}</span></div>
 <div class="stage-body"><div class="stage-route">{e(d['race'])}</div>
 <p class="stage-kit"><b>{e(d['headline'])}.</b> {e(d['story'].replace(' Tadej Pogačar won it in 2026.',''))}</p>
 <div class="stage-more">{e(m)}</div>
 <div class="stage-climbs">{''.join(f'<span class="climb-tag">{e(h[0])}</span>' for h in d['high'])}</div>
 <div class="stage-more">2026 winner: {e(w)}</div><div class="stage-winner" hidden></div>
 <a class="map-jump stage-maplink" href="Classics-2027-Race-Guide.html#{k}" data-day="{k}">See it on the map ↑</a></div>
 <div class="stage-right"><div class="stage-km">{d['km']:g} km</div><div class="stage-elev">{e(d['stats'][1][0])} {({'strade':'km gravel','roubaix':'km cobbles','flanders':'hills'}).get(k,'m up')}</div><div><span class="stage-type {'type-hilly' if k=='strade' else 'type-summit'}">{e(d['type'])}</span></div></div></div>'''
desc='Strade Bianche and the five Monuments of 2027 on relief maps: Milan–San Remo, Flanders, Roubaix, Liège and Il Lombardia, with dates, climbs and winners as they come in.'
cl=head('/classics-2027.html','The Classics 2027 — Brooks Groves',desc,'classics-2027.jpg','#1667b7','#8fd6ff','#e3f1fc')+hero('March to October 2027 · Italy, Belgium and France','The Classics','Strade Bianche and the five Monuments · one day each, no second chances',[('6','Races'),('5','Monuments'),('298','Longest, km'),('1892','Oldest, first raced')])+maps('Classics-2027-Race-Guide.html','The Classics 2027 relief maps','strade|sanremo|flanders|roubaix|liege|lombardia')+f'''
<div class="main">
 <div>
 <div class="section-head">The six races</div>
 <div class="stage-list">{rows}</div>
 </div>
 <div class="sidebar">
 <div class="sidebar-card"><div class="section-head">What’s a Monument?</div><p class="side-p">Five one-day races that are older, longer and harder to win than the rest. A rider can build a whole career on one of them. Strade Bianche only started in 2007, but riders want it almost as badly.</p></div>
 <div class="sidebar-card"><div class="section-head">About these maps</div><p class="side-p">The 2027 dates are set, but most of these courses aren’t published yet. Each map says which year’s course it shows, and I’ll swap in the new ones as they come out.</p><p class="side-p">The lines are close, not exact: they join the towns and climbs of the published course along real roads. Road data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors.</p></div>
 <div class="sidebar-card"><div class="section-head">More races</div><p class="side-p"><a href="/tdu-2027.html">Tour Down Under →</a> Six days around Adelaide in January.<br><a href="/races-2027.html">The Big Races 2027 →</a> Dakar, the Giro and the Tour.</p></div>
 </div>
</div>
'''+foot+'''<script>
'''+STATUS+'''(async()=>{
 const t=nowIn('Europe/Paris'), rows=[...document.querySelectorAll('.stage-item[data-race]')], next=rows.find(r=>r.dataset.date>=t), st=document.getElementById('race-status');
 if(next){ const n=gap(t,next.dataset.date), nm=next.querySelector('.stage-route').textContent; st.textContent=' · '+(n===0?nm+' is today':nm+' in '+n+(n===1?' day':' days')); if(n===0) next.classList.add('today'); }
 let c; try{ c=await (await fetch('/cycling.json?t='+Date.now())).json(); }catch(e){ return; }
 rows.forEach(r=>{ const x=(c.races||[]).find(q=>q.name===r.dataset.race && String(q.date).startsWith('2027')); if(x && x.winner){ const el=r.querySelector('.stage-winner'); el.hidden=false; el.textContent='2027 winner: '+x.winner+(x.team?' ('+x.team+')':''); } });
})();
</script>'''+tail
open(R+'classics-2027.html','w',encoding='utf-8').write(cl)
