"""Share pages for every race day: <race>/s/<day>.html.

Each page carries that day's map graphic as its social preview (og:image /
twitter:image, from <race>/share/*.jpg) and sends a visitor straight on to the
tracker opened at that day (?stage=<day>). Post these links on X or Bluesky and
the card shows the right stage instead of the race's generic photo.

Run after new clips arrive:  python3 scripts/make_share_pages.py
"""
import csv, html, json, os, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://brooksgroves.com"
MON = {'01': 'January', '05': 'May', '07': 'July'}
DOW = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']


def weekday(iso):
    from datetime import date
    y, m, d = map(int, iso.split('-'))
    return DOW[date(y, m, d).weekday()]


def nice_date(iso):
    y, m, d = iso.split('-')
    return f"{weekday(iso)} {int(d)} {MON[m]} {y}"


def clips(race, folder='clips'):
    out = {}
    # the films live in bdgroves/reel-2 (/reel-2/<race>/); their posters stayed here under the same names
    for f in sorted((ROOT / race / folder / 'posters').glob('[0-9]*.jpg')):
        b = f.stem
        m = re.match(r'\d\d-(?:Stage-(\d+)|Rest-day-(\d)|Rest-day|The-route|Prologue|Transfer)', b)
        if b.endswith('The-route'):
            key = 'all'
        elif b.endswith('Prologue'):
            key = 'P'
        elif b.endswith('Transfer'):
            key = 'T'
        elif m and m.group(1):
            key = str(int(m.group(1)))
        elif m and m.group(2):
            key = 'R' + m.group(2)
        else:
            key = 'R'
        out[key] = b
    return out


def page(race_name, page_url, key, img, title, desc, clip=None):
    video = (f'<meta property="og:video" content="{SITE}{clip}">\n<meta property="og:video:secure_url" content="{SITE}{clip}">\n<meta property="og:video:type" content="video/mp4">\n<meta property="og:video:width" content="1280">\n<meta property="og:video:height" content="720">\n') if clip else ''
    e = html.escape
    target = f"{page_url}?stage={key}" if key != 'all' else page_url
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="{SITE}{page_url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Brooks Groves">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{SITE}{img.rsplit('/', 2)[0]}/s/{key}.html">
<meta property="og:image" content="{SITE}{img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(title)}: the stage on a relief map">
{video}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{SITE}{img}">
<meta http-equiv="refresh" content="0; url={e(target)}">
<script>location.replace({json.dumps(target)});</script>
<style>body{{font:16px/1.6 Georgia,serif;margin:3rem auto;max-width:36rem;padding:0 1rem;color:#1c1a16;background:#f4efe6}}img{{max-width:100%;height:auto}}a{{color:#8b3a2a}}</style>
</head>
<body>
<p><img src="{e(img)}" alt="" width="1200" height="630"></p>
<p><strong>{e(title)}</strong></p>
<p>{e(desc)}</p>
<p><a href="{e(target)}">Open it on the {e(race_name)} tracker &rarr;</a></p>
</body>
</html>
"""


def write(race, key, text):
    d = ROOT / race / 's'
    d.mkdir(exist_ok=True)
    (d / f'{key}.html').write_text(text, encoding='utf-8')


def dakar():
    c = clips('dakar', 'film')
    rows = list(csv.DictReader(open(ROOT / 'dakar/gis/Dakar-2027-Days.csv', encoding='utf-8-sig')))
    n = 0
    for r in rows:
        k = r['stage_id']
        tag = {'P': 'Prologue', 'T': 'Transfer', 'R': 'Rest day'}.get(k, 'Stage ' + k)
        route = r['start'] + (' loop' if r['start'] == r['end'] else ' → ' + r['end'])
        if k == 'R':
            route = 'Agadir'
        title = f"Dakar 2027 · {tag}: {route}"
        km = f" {int(r['timed_km']):,} km against the clock, about {int(r['timed_mi'])} miles." if r['timed_km'] else ''
        desc = f"{nice_date(r['date'])}. {r['headline']}. {r['preview']}{km}"
        write('dakar', k, page('Dakar 2027', '/dakar-2027.html', k, f"/dakar/card/{c[k]}.jpg", title, desc, f"/reel-2/dakar/{c[k]}.mp4"))
        n += 1
    write('dakar', 'all', page('Dakar 2027', '/dakar-2027.html', 'all', f"/dakar/card/{c['all']}.jpg",
                               "Dakar 2027: every stage on a relief map",
                               "Portimão to Marrakech, 9–23 January 2027: a relief map and a 12-second film for every day of the rally.",
                               f"/reel-2/dakar/{c['all']}.mp4"))
    return n + 1


def grand_tour(race, name, page_url, intro):
    c = clips(race)
    extra = json.load(open(ROOT / race / 'stages.json', encoding='utf-8'))['days']
    data = json.load(open(ROOT / 'data' / f'{race}-2027.json', encoding='utf-8'))
    S = {str(s['num']): s for s in data['stages']}
    n = 0
    for k, x in extra.items():
        if k == 'all':
            continue
        if k.startswith('R'):
            title = f"{name} · Rest day {k[1:]}"
            desc = f"{nice_date(x['date'])}. {x['headline']}. {x['note']}"
        else:
            s = S[k]
            title = f"{name} · Stage {k}: {s['from']} → {s['to']}"
            climb = f", {x['ascent_m']:,} m of climbing" if x.get('ascent_m') else ''
            desc = f"{nice_date(s['date'])}. {s['km']} km{climb}. {x['headline']}. {x['note']}"
        write(race, k, page(name, page_url, k, f"/{race}/share/{c[k]}.jpg", title, desc, f"/reel-2/{race}/{c[k]}.mp4"))
        n += 1
    write(race, 'all', page(name, page_url, 'all', f"/{race}/share/{c['all']}.jpg", intro[0], intro[1], f"/reel-2/{race}/{c['all']}.mp4"))
    return n + 1


if __name__ == '__main__':
    print('dakar', dakar())
    print('giro', grand_tour('giro', "Giro d'Italia 2027", '/giro-2027.html',
                             ("Giro d'Italia 2027: every stage on a relief map",
                              "Trieste to Rome, 8–30 May 2027: 3,419 km and 50,250 m of climbing, with a relief map, profile and film for every stage.")))
    print('tdf', grand_tour('tdf', "Tour de France 2027", '/tdf-2027.html',
                            ("Tour de France 2027: every stage on a relief map",
                             "Edinburgh to Paris, 2–25 July 2027: 3,479 km and 53,450 m of climbing, with a relief map, profile and film for every stage.")))
