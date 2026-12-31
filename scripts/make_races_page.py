"""The Big Races 2027 page (races-2027.html): the year on one timeline, a card per
race, calendar downloads, and the Giro and Tour compared stage by stage.

Data comes from the same files the trackers use (dakar/gis/Dakar-2027-Days.csv,
giro/stages.json, tdf/stages.json, data/*-2027.json), so the numbers can't drift.
The page frame (head, nav, footer) is borrowed from tdf-2027.html.

Run:  python3 scripts/make_races_page.py   (then the usual generator chain)
"""
import csv, html, json, re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
e = html.escape

# Chart colours (checked with the dataviz palette validator: lightness, chroma,
# colour-blind separation, contrast; gold is under 3:1 on light, so the chart
# carries direct labels, a legend and a table view).
GIRO_L, TOUR_L = '#d6246e', '#d99a00'
GIRO_D, TOUR_D = '#ec4f8c', '#c48a0e'


def load():
    dk = list(csv.DictReader(open(ROOT / 'dakar/gis/Dakar-2027-Days.csv', encoding='utf-8-sig')))
    g = json.load(open(ROOT / 'giro/stages.json', encoding='utf-8'))['days']
    t = json.load(open(ROOT / 'tdf/stages.json', encoding='utf-8'))['days']
    gd = {str(s['num']): s for s in json.load(open(ROOT / 'data/giro-2027.json', encoding='utf-8'))['stages']}
    td = {str(s['num']): s for s in json.load(open(ROOT / 'data/tdf-2027.json', encoding='utf-8'))['stages']}
    return dk, g, t, gd, td


def climb_chart(g, t, gd, td):
    W, H, L, R, T, B = 760, 300, 48, 12, 34, 34
    stages = [str(i) for i in range(1, 22)]
    vals = [(g[k]['ascent_m'], t[k]['ascent_m']) for k in stages]
    top = 6000
    pw = (W - L - R) / 21
    bw = pw * 0.36
    gap = 2

    def y(v): return T + (H - T - B) * (1 - v / top)
    out = [f'<svg viewBox="0 0 {W} {H}" class="climb-svg" role="img" aria-labelledby="climb-title climb-desc">',
           '<title id="climb-title">Metres of climbing per stage, Giro d\'Italia 2027 against Tour de France 2027</title>',
           '<desc id="climb-desc">Grouped bars for stages 1 to 21. The Giro\'s biggest day is stage 16 with 5,700 m; the Tour\'s is stage 18 with 5,400 m. A full table follows the chart.</desc>']
    for v in range(0, top + 1, 1000):
        yy = y(v)
        out.append(f'<line x1="{L}" x2="{W - R}" y1="{yy:.1f}" y2="{yy:.1f}" class="grid"/>')
        out.append(f'<text x="{L - 6}" y="{yy + 3.5:.1f}" class="ax" text-anchor="end">{v // 1000}k</text>' if v else
                   f'<text x="{L - 6}" y="{yy + 3.5:.1f}" class="ax" text-anchor="end">0</text>')
    for i, k in enumerate(stages):
        cx = L + pw * i + pw / 2
        gv, tv = vals[i]
        for v, cls, x0, nm in [(gv, 'b-giro', cx - bw - gap / 2, "Giro"), (tv, 'b-tour', cx + gap / 2, "Tour")]:
            s = gd[k] if nm == 'Giro' else td[k]
            tip = f"{nm} stage {k}: {s['from']} → {s['to']} · {v:,} m"
            yy = y(v)
            h = (H - B) - yy
            r = min(4, bw / 2, h)
            # 4px rounded data-end, square at the baseline
            out.append(f'<path class="bar {cls}" d="M{x0:.1f},{H - B} V{yy + r:.1f} Q{x0:.1f},{yy:.1f} {x0 + r:.1f},{yy:.1f} '
                       f'H{x0 + bw - r:.1f} Q{x0 + bw:.1f},{yy:.1f} {x0 + bw:.1f},{yy + r:.1f} V{H - B} Z" data-tip="{e(tip)}"><title>{e(tip)}</title></path>')
        out.append(f'<text x="{cx:.1f}" y="{H - B + 14}" class="ax" text-anchor="middle">{k}</text>')
    out.append(f'<text x="{L + (W - L - R) / 2:.1f}" y="{H - 4}" class="ax" text-anchor="middle">Stage</text>')
    # direct labels on the two biggest days
    gi = max(range(21), key=lambda i: vals[i][0]); ti = max(range(21), key=lambda i: vals[i][1])
    gx = L + pw * gi + pw / 2 - bw / 2; tx = L + pw * ti + pw / 2 + bw / 2
    out.append(f'<text x="{gx:.1f}" y="{y(vals[gi][0]) - 7:.1f}" class="lab lab-giro" text-anchor="middle">Mortirolo ×2 · {vals[gi][0]:,} m</text>')
    out.append(f'<text x="{tx:.1f}" y="{y(vals[ti][1]) - 7:.1f}" class="lab lab-tour" text-anchor="middle">Portet · {vals[ti][1]:,} m</text>')
    out.append('</svg>')
    rows = ''.join(f'<tr><td>{k}</td><td>{e(gd[k]["from"])} → {e(gd[k]["to"])}</td><td class="n">{vals[i][0]:,}</td>'
                   f'<td>{e(td[k]["from"])} → {e(td[k]["to"])}</td><td class="n">{vals[i][1]:,}</td></tr>' for i, k in enumerate(stages))
    table = (f'<details class="climb-table"><summary>Show the numbers</summary><table><thead><tr><th>Stage</th><th>Giro</th><th>m</th>'
             f'<th>Tour</th><th>m</th></tr></thead><tbody>{rows}</tbody></table></details>')
    return '\n'.join(out), table, vals


def timeline():
    y0 = date(2027, 1, 1)
    span = (date(2027, 10, 1) - y0).days
    races = [('Dakar', 'dakar', date(2027, 1, 9), date(2027, 1, 23), '/dakar-2027.html'),
             ("Giro d'Italia", 'giro', date(2027, 5, 8), date(2027, 5, 30), '/giro-2027.html'),
             ('Tour de France', 'tour', date(2027, 7, 2), date(2027, 7, 25), '/tdf-2027.html'),
             ('Vuelta a España', 'vuelta', date(2027, 9, 4), date(2027, 9, 26), 'https://www.lavuelta.es/en/')]
    months = ''.join(f'<span style="left:{(date(2027, m, 1) - y0).days / span * 100:.2f}%">{date(2027, m, 1):%b}</span>' for m in range(1, 10))
    bars = ''
    for name, cls, a, b, url in races:
        left = (a - y0).days / span * 100
        width = ((b - a).days + 1) / span * 100
        ext = ' target="_blank" rel="noopener"' if url.startswith('http') else ''
        bars += (f'<a class="tl-bar tl-{cls}" href="{url}"{ext} style="left:{left:.2f}%;width:{width:.2f}%" '
                 f'data-start="{a}" data-end="{b}"><span>{e(name)}<br><em>{a:%-d %b}–{b:%-d %b}</em></span></a>')
    return f'<div class="timeline" id="timeline"><div class="tl-months">{months}</div><div class="tl-track">{bars}<i class="tl-today" hidden></i></div></div>'


def main():
    dk, g, t, gd, td = load()
    svg, table, vals = climb_chart(g, t, gd, td)
    g_up, t_up = sum(v[0] for v in vals), sum(v[1] for v in vals)
    g_km = sum(float(s['km']) for s in gd.values()); t_km = sum(float(s['km']) for s in td.values())
    d_timed = sum(int(r['timed_km']) for r in dk if r['timed_km'])
    big_g = sum(1 for v in vals if v[0] >= 4000); big_t = sum(1 for v in vals if v[1] >= 4000)

    frame = open(ROOT / 'tdf-2027.html', encoding='utf-8').read()
    head = frame[:frame.index('<div class="hero">')]
    title = 'The Big Races 2027 · Brooks Groves'
    desc = ("The 2027 season on one page: Dakar, the Giro, the Tour, six week-long tours and sixteen classics, each with "
            "relief maps, plus calendars for every stage of the big ones.")
    head = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', head, count=1)
    head = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{e(desc)}">', head, count=1)
    head = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{e(desc)}">', head, count=1)
    head = re.sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="https://brooksgroves.com/images/features/big-races-2027.jpg">', head, count=1)
    head = head.replace('https://brooksgroves.com/tdf-2027.html', 'https://brooksgroves.com/races-2027.html')
    head = head.replace("url('/images/features/tdf-2026.jpg')", "url('/images/features/pro-cycling.jpg')")
    css = f"""<style>
 .hero-title span {{ color:#f5d800; }}
 .hero-pic {{ display:block; height:auto; aspect-ratio:1672/941; object-fit:cover; width:calc(100% + 2*clamp(1.5rem,5vw,4rem)); max-width:none; margin:-3rem calc(-1*clamp(1.5rem,5vw,4rem)) 1.75rem; }}
 @media (min-width:861px) {{ .hero-inner {{ display:grid; grid-template-columns:minmax(0,1fr) minmax(0,440px); column-gap:2.5rem; align-content:center; }} .hero-inner > * {{ grid-column:1; }} .hero-inner > .hero-pic {{ grid-column:2; grid-row:1 / span 12; align-self:center; width:100%; margin:0; }} }}
 .bg-wrap {{ max-width:1000px; margin:0 auto; padding:2rem clamp(1.5rem,5vw,4rem) 3rem; }}
 .bg-wrap section {{ margin:0 0 3rem; }}
 .bg-wrap h2.sh {{ font-family:'DM Mono',monospace; font-size:0.625rem; letter-spacing:.18em; text-transform:uppercase; color:var(--rust); border-bottom:2px solid var(--rust); padding-bottom:.4rem; margin-bottom:1.1rem; font-weight:500; }}
 .lede {{ font-size:1rem; line-height:1.75; margin:0 0 1.2rem; max-width:44rem; }}
 #next-up {{ color:#f5d800; }}
 .timeline {{ position:relative; padding:1.4rem 0 .4rem; }}
 .tl-months {{ position:relative; height:1.2rem; font-family:'DM Mono',monospace; font-size:0.625rem; color:var(--stone); text-transform:uppercase; letter-spacing:.08em; }}
 .tl-months span {{ position:absolute; transform:translateX(-2px); border-left:1px solid var(--mist); padding-left:4px; height:5.6rem; }}
 .tl-track {{ position:relative; height:4.4rem; background:var(--cream); border:1px solid var(--mist); }}
 .tl-bar {{ position:absolute; top:.6rem; bottom:.6rem; min-width:6px; border-radius:4px; text-decoration:none; }}
 .tl-bar span {{ position:absolute; left:0; top:100%; margin-top:.7rem; white-space:nowrap; font-family:'DM Mono',monospace; font-size:0.625rem; line-height:1.35; color:var(--ink); }}
 .tl-bar span em {{ font-style:normal; color:var(--stone); }}
 .tl-dakar {{ background:#b8722c; }} .tl-giro {{ background:{GIRO_L}; }} .tl-tour {{ background:{TOUR_L}; }} .tl-vuelta {{ background:#c0392b; }}
 .tl-vuelta span {{ left:auto; right:0; text-align:right; }}
 .tl-today {{ position:absolute; top:-.4rem; bottom:-.4rem; width:2px; background:var(--ink); }}
 .tl-today::after {{ content:'today'; position:absolute; top:-1.1rem; left:-1rem; font-family:'DM Mono',monospace; font-size:0.625rem; color:var(--ink); }}
 .tl-pad {{ height:2.6rem; }}
 .race-cards {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(15rem,1fr)); gap:1rem; }}
 .rc {{ background:var(--cream); border:1px solid var(--mist); border-top:4px solid var(--c); display:flex; flex-direction:column; }}
 .rc-img {{ display:block; line-height:0; }} .rc-img:hover img {{ opacity:.9; }} .rc h3 a {{ color:inherit; text-decoration:none; }} .rc h3 a:hover {{ text-decoration:underline; }}
 .rc img {{ display:block; width:100%; height:auto; aspect-ratio:16/9; object-fit:cover; background:#0e1519; }}
 .rc-body {{ padding:.85rem .95rem 1rem; display:flex; flex-direction:column; gap:.45rem; flex:1; }}
 .rc-k {{ font-family:'DM Mono',monospace; font-size:0.625rem; letter-spacing:.12em; text-transform:uppercase; color:var(--stone); }}
 .rc h3 {{ font-family:'Playfair Display',serif; font-size:1.3rem; line-height:1.15; }}
 .rc-stats {{ display:flex; flex-wrap:wrap; gap:.2rem 1rem; font-family:'DM Mono',monospace; font-size:0.625rem; color:var(--stone); }}
 .rc-stats b {{ color:var(--ink); font-size:.8rem; }}
 .rc p {{ font-size:.86rem; line-height:1.6; }}
 .rc-links {{ display:flex; flex-wrap:wrap; gap:.5rem; margin-top:auto; padding-top:.4rem; }}
 .rc-links a {{ font-family:'DM Mono',monospace; font-size:0.625rem; letter-spacing:.08em; text-transform:uppercase; text-decoration:none; padding:.35rem .6rem; border:1px solid var(--ink); color:var(--ink); }}
 .rc-links a.primary {{ background:var(--ink); color:var(--parchment); }}
 .rc-count {{ font-family:'DM Mono',monospace; font-size:0.625rem; color:var(--rust); }}
 .tiles {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(10rem,1fr)); gap:.8rem; margin:0 0 1.3rem; }}
 .tile {{ background:var(--cream); border:1px solid var(--mist); padding:.8rem .9rem; }}
 .tile .v {{ font-family:'Playfair Display',serif; font-size:1.5rem; font-weight:700; line-height:1.1; }}
 .tile .v small {{ font-size:.75rem; font-weight:400; color:var(--stone); }}
 .tile .l {{ font-family:'DM Mono',monospace; font-size:0.625rem; letter-spacing:.1em; text-transform:uppercase; color:var(--stone); margin-top:.3rem; }}
 .tile .who {{ display:inline-block; width:.6rem; height:.6rem; border-radius:2px; margin-right:.35rem; vertical-align:middle; }}
 .chart-card {{ background:var(--white); border:1px solid var(--mist); padding:1rem 1rem .6rem; position:relative; }}
 .legend {{ display:flex; gap:1.2rem; font-family:'DM Mono',monospace; font-size:0.625rem; color:var(--ink); margin:0 0 .4rem; }}
 .legend i {{ display:inline-block; width:.7rem; height:.7rem; border-radius:2px; margin-right:.35rem; vertical-align:-1px; }}
 .climb-svg {{ display:block; width:100%; height:auto; }}
 .climb-svg .grid {{ stroke:var(--mist); stroke-width:1; }}
 .climb-svg .ax {{ font-family:'DM Mono',monospace; font-size:10px; fill:var(--stone); }}
 .climb-svg .lab {{ font-family:'DM Mono',monospace; font-size:10.5px; fill:var(--ink); font-weight:500; }}
 .climb-svg .bar {{ stroke:var(--white); stroke-width:1; cursor:default; }}
 .climb-svg .bar:hover {{ opacity:.8; }}
 .b-giro, .who-giro, .lg-giro {{ fill:{GIRO_L}; background:{GIRO_L}; }}
 .b-tour, .who-tour, .lg-tour {{ fill:{TOUR_L}; background:{TOUR_L}; }}
 html[data-theme="dark"] .b-giro, html[data-theme="dark"] .who-giro, html[data-theme="dark"] .lg-giro, html[data-theme="dark"] .tl-giro {{ fill:{GIRO_D}; background:{GIRO_D}; }}
 html[data-theme="dark"] .b-tour, html[data-theme="dark"] .who-tour, html[data-theme="dark"] .lg-tour, html[data-theme="dark"] .tl-tour {{ fill:{TOUR_D}; background:{TOUR_D}; }}
 .tip {{ position:absolute; pointer-events:none; background:var(--ink); color:var(--parchment); font-family:'DM Mono',monospace; font-size:0.625rem; padding:.3rem .5rem; white-space:nowrap; transform:translate(-50%,-120%); }}
 .chart-note {{ font-family:'DM Mono',monospace; font-size:0.625rem; color:var(--stone); line-height:1.6; margin-top:.5rem; }}
 .climb-table summary {{ font-family:'DM Mono',monospace; font-size:0.625rem; letter-spacing:.08em; text-transform:uppercase; cursor:pointer; color:var(--rust); margin-top:.6rem; }}
 .climb-table table {{ width:100%; border-collapse:collapse; font-family:'DM Mono',monospace; font-size:.64rem; margin-top:.5rem; }}
 .climb-table th, .climb-table td {{ text-align:left; padding:.3rem .4rem; border-bottom:1px solid var(--mist); }}
 .climb-table .n {{ text-align:right; }}
 .cal-links {{ display:flex; flex-wrap:wrap; gap:.6rem; margin:.4rem 0 .6rem; }}
 .cal-links a {{ font-family:'DM Mono',monospace; font-size:.64rem; letter-spacing:.06em; text-decoration:none; padding:.5rem .8rem; background:var(--cream); border:1px solid var(--mist); color:var(--ink); }}
 .cal-links a.all {{ background:var(--ink); color:var(--parchment); border-color:var(--ink); }}
 .small {{ font-family:'DM Mono',monospace; font-size:0.625rem; color:var(--stone); line-height:1.7; }}
 @media(max-width:640px) {{ .tl-bar span {{ font-size:9px; letter-spacing:-.02em; }} .tl-months span:nth-child(even) {{ visibility:hidden; }} .tl-tour span {{ margin-top:2.6rem; }} .tl-tour::after {{ content:''; position:absolute; left:50%; top:100%; height:2.5rem; border-left:1px dotted var(--stone); }} .tl-pad {{ height:5rem; }} }}
</style>"""
    head = head.replace('</head>', css + '\n</head>')

    dk_first = dk[0]
    cards = f"""
<div class="race-cards">
 <article class="rc" style="--c:#b8722c">
  <a class="rc-img" href="/dakar-2027.html" aria-label="Open the tracker"><img src="/dakar/film/posters/00-The-route.jpg" alt="The Dakar 2027 route on a relief map, Portimão to Marrakech" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">49th edition · 9–23 January</div>
   <h3><a href="/dakar-2027.html">Dakar Rally</a></h3>
   <div class="rc-stats"><span><b>{d_timed:,}</b> km timed</span><span><b>12</b> stages</span><span><b>1</b> marathon</span></div>
   <p>Portimão to Marrakech: a ferry to Africa, the Merzouga dunes and a night at the refuge with no mechanics.</p>
   <div class="rc-count" data-start="2027-01-09" data-end="2027-01-23"></div>
   <div class="rc-links"><a class="primary" href="/dakar-2027.html">Tracker</a><a href="/races/dakar-2027.ics" download>Add to calendar</a></div>
  </div>
 </article>
 <article class="rc" style="--c:#d2601a">
  <a class="rc-img" href="/tdu-2027.html" aria-label="Open the maps"><img src="/images/features/tdu-2027.jpg" alt="The Tour Down Under 2027 route on a relief map around Adelaide" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">19–24 January</div>
   <h3><a href="/tdu-2027.html">Tour Down Under</a></h3>
   <div class="rc-stats"><span><b>874</b> km</span><span><b>6</b> stages</span></div>
   <p>Six summer days around Adelaide, with Checker Hill three times on the first one and Willunga Hill twice on the Saturday.</p>
   <div class="rc-count" data-start="2027-01-19" data-end="2027-01-24"></div>
   <div class="rc-links"><a class="primary" href="/tdu-2027.html">Maps</a></div>
  </div>
 </article>
 <article class="rc" style="--c:#1667b7">
  <a class="rc-img" href="/classics-2027.html" aria-label="Open the maps"><img src="/images/features/classics-2027.jpg" alt="The big one-day races on a relief map of Europe" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">27 February to 9 October</div>
   <h3><a href="/classics-2027.html">The Classics</a></h3>
   <div class="rc-stats"><span><b>16</b> races</span><span><b>5</b> Monuments</span></div>
   <p>Every big one-day race, from the first cobbles in Belgium to the falling leaves in Lombardy. One day each, no second chances.</p>
   
   <div class="rc-links"><a class="primary" href="/classics-2027.html">Maps</a></div>
  </div>
 </article>
 <article class="rc" style="--c:{GIRO_L}">
  <a class="rc-img" href="/giro-2027.html" aria-label="Open the tracker"><img src="/giro/clips/posters/00-The-route.jpg" alt="The Giro d'Italia 2027 route on a relief map, Trieste to Rome" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">110th edition · 8–30 May</div>
   <h3><a href="/giro-2027.html">Giro d'Italia</a></h3>
   <div class="rc-stats"><span><b>{g_km:,.0f}</b> km</span><span><b>{g_up:,}</b> m up</span><span><b>21</b> stages</span></div>
   <p>Trieste to Rome, with a day in Slovenia, the Mortirolo twice in one day and the Zoncolan the day before Rome.</p>
   <div class="rc-count" data-start="2027-05-08" data-end="2027-05-30"></div>
   <div class="rc-links"><a class="primary" href="/giro-2027.html">Tracker</a><a href="/races/giro-2027.ics" download>Add to calendar</a></div>
  </div>
 </article>
 <article class="rc" style="--c:{TOUR_L}">
  <a class="rc-img" href="/tdf-2027.html" aria-label="Open the tracker"><img src="/tdf/clips/posters/00-The-route.jpg" alt="The Tour de France 2027 route on a relief map, Edinburgh to Paris" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">114th edition · 2–25 July</div>
   <h3><a href="/tdf-2027.html">Tour de France</a></h3>
   <div class="rc-stats"><span><b>{t_km:,.0f}</b> km</span><span><b>{t_up:,}</b> m up</span><span><b>21</b> stages</span></div>
   <p>Edinburgh to Paris: three days in Britain, two time trials, the Alps, then the Tourmalet and the Col du Portet.</p>
   <div class="rc-count" data-start="2027-07-02" data-end="2027-07-25"></div>
   <div class="rc-links"><a class="primary" href="/tdf-2027.html">Tracker</a><a href="/races/tdf-2027.ics" download>Add to calendar</a></div>
  </div>
 </article>
</div>
<p class="small">The Vuelta a España runs 4–26 September; its route comes out early in 2027, and it gets a tracker of its own then.</p>"""

    body = f"""<div class="hero">
 <div class="hero-inner">
 <img class="hero-pic" src="/images/features/big-races-2027.jpg" width="1672" height="941" alt="One road winding from desert dunes through green hills and snowy mountains to fall trees, with a few riders on the last bend." fetchpriority="high" decoding="async">
 <div class="hero-eyebrow">The 2027 season</div>
 <h1 class="hero-title">The Big Races <span>2027</span></h1>
 <p class="hero-sub">Every race that matters, from Dakar to Il Lombardia<span id="next-up"></span></p>
 </div>
</div>

<main class="bg-wrap">
 <section>
  <h2 class="sh">The year at a glance</h2>
  <p class="lede">The biggest four on a timeline. Tap a bar for its tracker.</p>
  {timeline()}
  <div class="tl-pad"></div>
 </section>

 <section>
  <h2 class="sh">The races</h2>
  {cards}
 </section>

 <section id="week-tours">
  <h2 class="sh">The week-long tours</h2>
  <div class="race-cards">
 <article class="rc" style="--c:#c98a00">
  <a class="rc-img" href="/paris-nice-2027.html" aria-label="Open the maps"><img src="/images/features/paris-nice-2027.jpg" alt="Paris–Nice 2027 on a relief map of France" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">7–14 March</div>
   <h3><a href="/paris-nice-2027.html">Paris–Nice</a></h3>
   <div class="rc-stats"><span><b>1,201</b> km</span><span><b>16,120</b> m up</span><span><b>8</b> stages</span></div>
   <p>The Race to the Sun, with the Col d’Èze time trial back on the last weekend.</p>
   <div class="rc-count" data-start="2027-03-07" data-end="2027-03-14"></div>
   <div class="rc-links"><a class="primary" href="/paris-nice-2027.html">Maps</a></div>
  </div>
 </article>
 <article class="rc" style="--c:#0b7f93">
  <a class="rc-img" href="/tirreno-2027.html" aria-label="Open the maps"><img src="/images/features/tirreno-2027.jpg" alt="Tirreno–Adriatico 2027 on a relief map of Italy" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">8–14 March</div>
   <h3><a href="/tirreno-2027.html">Tirreno–Adriatico</a></h3>
   <div class="rc-stats"><span><b>1,107</b> km</span><span><b>15,250</b> m up</span><span><b>7</b> stages</span></div>
   <p>Sea to sea across Italy, with gravel at San Gimignano and a finish in San Marino.</p>
   <div class="rc-count" data-start="2027-03-08" data-end="2027-03-14"></div>
   <div class="rc-links"><a class="primary" href="/tirreno-2027.html">Maps</a></div>
  </div>
 </article>
 <article class="rc" style="--c:#2f7d32">
  <a class="rc-img" href="/catalunya-2027.html" aria-label="Open the maps"><img src="/images/features/catalunya-2027.jpg" alt="The Volta a Catalunya 2027 towns on a relief map" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">22–28 March</div>
   <h3><a href="/catalunya-2027.html">Volta a Catalunya</a></h3>
   <div class="rc-stats"><span><b>7</b> stages</span><span><b>3</b> uphill finishes</span></div>
   <p>The Costa Brava to Barcelona. The towns are set; the exact roads are still to come.</p>
   <div class="rc-count" data-start="2027-03-22" data-end="2027-03-28"></div>
   <div class="rc-links"><a class="primary" href="/catalunya-2027.html">Maps</a></div>
  </div>
 </article>
 <article class="rc" style="--c:#c2500f">
  <a class="rc-img" href="/itzulia-2027.html" aria-label="Open the maps"><img src="/images/features/itzulia-2027.jpg" alt="The Itzulia 2027 towns on a relief map of the Basque Country" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">5–10 April</div>
   <h3><a href="/itzulia-2027.html">Itzulia Basque Country</a></h3>
   <div class="rc-stats"><span><b>6</b> stages</span></div>
   <p>Six short, steep days. The towns are being announced one at a time.</p>
   <div class="rc-count" data-start="2027-04-05" data-end="2027-04-10"></div>
   <div class="rc-links"><a class="primary" href="/itzulia-2027.html">Maps</a></div>
  </div>
 </article>
 <article class="rc" style="--c:#a08a00">
  <a class="rc-img" href="/romandie-2027.html" aria-label="Open the maps"><img src="/images/features/romandie-2027.jpg" alt="The Tour de Romandie 2027 towns on a relief map of Switzerland" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">27 April – 2 May</div>
   <h3><a href="/romandie-2027.html">Tour de Romandie</a></h3>
   <div class="rc-stats"><span><b>693</b> km</span><span><b>13,551</b> m up</span><span><b>6</b> days</span></div>
   <p>A last hard week in western Switzerland before the Giro.</p>
   <div class="rc-count" data-start="2027-04-27" data-end="2027-05-02"></div>
   <div class="rc-links"><a class="primary" href="/romandie-2027.html">Maps</a></div>
  </div>
 </article>
 <article class="rc" style="--c:#c22a2f">
  <a class="rc-img" href="/suisse-2027.html" aria-label="Open the maps"><img src="/images/features/suisse-2027.jpg" alt="The Tour de Suisse 2027 towns on a relief map of Switzerland" loading="lazy" width="640" height="360"></a>
  <div class="rc-body">
   <div class="rc-k">16–20 June</div>
   <h3><a href="/suisse-2027.html">Tour de Suisse</a></h3>
   <div class="rc-stats"><span><b>5</b> stages</span></div>
   <p>West to east, finishing in Liechtenstein, less than two weeks before the Tour.</p>
   <div class="rc-count" data-start="2027-06-16" data-end="2027-06-20"></div>
   <div class="rc-links"><a class="primary" href="/suisse-2027.html">Maps</a></div>
  </div>
 </article>
  </div>
 </section>

 <section>
  <h2 class="sh">Giro against Tour, climb by climb</h2>
  <p class="lede">Both run 21 stages over a little under 3,500 km. The Tour is about 60 km longer and climbs {t_up - g_up:,} m more. The Giro saves its hardest day for stage 16, with the Mortirolo twice and the Gavia; the Tour's comes two days later in the race, on stage 18 to the Col du Portet.</p>
  <div class="tiles">
   <div class="tile"><div class="v">{g_up:,} <small>m</small></div><div class="l"><i class="who who-giro"></i>Giro climbing</div></div>
   <div class="tile"><div class="v">{t_up:,} <small>m</small></div><div class="l"><i class="who who-tour"></i>Tour climbing</div></div>
   <div class="tile"><div class="v">{g_up / g_km:.1f} <small>m/km</small></div><div class="l"><i class="who who-giro"></i>Giro, per km</div></div>
   <div class="tile"><div class="v">{t_up / t_km:.1f} <small>m/km</small></div><div class="l"><i class="who who-tour"></i>Tour, per km</div></div>
   <div class="tile"><div class="v">{big_g} <small>vs</small> {big_t}</div><div class="l">Days over 4,000 m, Giro vs Tour</div></div>
  </div>
  <div class="chart-card" id="climb-card">
   <div class="legend"><span><i class="lg-giro"></i>Giro d'Italia</span><span><i class="lg-tour"></i>Tour de France</span></div>
   {svg}
   <div class="chart-note">Metres of climbing per stage. Giro figures from BDC Mag, Tour figures from the organiser; both checked December 2026.</div>
  </div>
  {table}
 </section>

 <section>
  <h2 class="sh">Put every stage in your calendar</h2>
  <p class="lede">One all-day event per race day, rest days included, with the distance, the climbing, a line on what to watch and a link straight to that day's map. Download once and open it; your phone or calendar app does the rest.</p>
  <div class="cal-links">
   <a class="all" href="/races/all-2027.ics" download>All three races (62 days)</a>
   <a href="/races/dakar-2027.ics" download>Dakar (15)</a>
   <a href="/races/giro-2027.ics" download>Giro (23)</a>
   <a href="/races/tdf-2027.ics" download>Tour (24)</a>
  </div>
  <p class="small">Start times aren't published yet, so the events are all-day. Routes can change; the trackers follow the official changes.</p>
 </section>
</main>
"""
    tail = frame[frame.index('<footer>'):frame.index('</footer>') + len('</footer>')]
    m = re.search(r'<script>\n// Dark mode toggle\..*?</script>', frame, re.S)
    script = """<script>
(function(){
 // Calendar days compared as strings, never new Date('YYYY-MM-DD') (midnight UTC is the day before out west).
 function ymd(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
 function days(a,b){ var p=a.split('-'),q=b.split('-'); return Math.round((Date.UTC(+q[0],+q[1]-1,+q[2])-Date.UTC(+p[0],+p[1]-1,+p[2]))/864e5); }
 var today=ymd(), next=null;
 document.querySelectorAll('.rc-count').forEach(function(c){
  var s=c.dataset.start, e=c.dataset.end, n=days(today,s);
  if (n>0) c.textContent='Starts in '+n+(n===1?' day':' days');
  else if (today<=e) c.textContent='Racing now: day '+(1-n)+' of '+(days(s,e)+1);
  else c.textContent='Finished';
  if (n>0 && (!next || n<next.n)) next={n:n, name:c.closest('.rc').querySelector('h3').textContent};
  if (n<=0 && today<=e) next={n:0, name:c.closest('.rc').querySelector('h3').textContent};
 });
 var nu=document.getElementById('next-up');
 if (nu && next) nu.textContent = next.n ? ' · next up: '+next.name+' in '+next.n+' days' : ' · racing now: '+next.name;
 var tl=document.querySelector('.tl-today');
 if (tl && today>='2027-01-01' && today<='2027-09-30') { tl.style.left=(days('2027-01-01',today)/273*100)+'%'; tl.hidden=false; }
 // chart hover
 var card=document.getElementById('climb-card'), tip=document.createElement('div'); tip.className='tip'; tip.hidden=true; card.appendChild(tip);
 card.querySelectorAll('.bar').forEach(function(b){
  b.addEventListener('mouseenter',function(){ tip.textContent=b.dataset.tip; tip.hidden=false; });
  b.addEventListener('mousemove',function(ev){ var r=card.getBoundingClientRect(); tip.style.left=(ev.clientX-r.left)+'px'; tip.style.top=(ev.clientY-r.top)+'px'; });
  b.addEventListener('mouseleave',function(){ tip.hidden=true; });
 });
})();
</script>"""
    page = head + body + tail + '\n' + script + '\n' + (m.group(0) if m else '') + '\n</body>\n</html>\n'
    (ROOT / 'races-2027.html').write_text(page, encoding='utf-8')
    print('races-2027.html', len(page), 'climbing', g_up, t_up, 'km', g_km, t_km, 'dakar timed', d_timed)


if __name__ == '__main__':
    main()
