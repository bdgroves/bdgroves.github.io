"""Give every check-in in data/beer-log.json a strength (ABV), for the beer bank.

Best source first, and each entry says which one it got (abv_from):
  listed   data/beer-abv.json, strengths read off Untappd by hand
  brewery  HopLove, which reads the breweries' own beer pages
  style    the usual strength for its Untappd style, or for the style in its name
  guess    no style known at all: the middle of all 2,100 HopLove beers
The IPA, pale, lager, double and triple figures are the medians of HopLove's
beers (Dec 2026); the rest are ordinary mid-range values for the style.

    python3 scripts/beer_strength.py
"""
import json, re, sys, unicodedata, urllib.request
import yaml

LOG, LISTED = 'data/beer-log.json', 'data/beer-abv.json'
API = 'https://brooksgroves.com/hoplove/api/v1/beers.json'
HISTORY = 'https://raw.githubusercontent.com/bdgroves/hoplove/main/data/untappd/history.yml'

# First match wins, so the strong and the alcohol-free come before the plain.
STYLES = [
    (r'non-alcoholic|alcohol.free', 0.4),
    (r'triple.*(ipa|new england)|ipa - triple|\btipa\b', 10.0),
    (r'(stout|porter).*(imperial|double)|imperial.*(stout|porter)', 11.0),
    (r'(ipa|new england|hazy).*(imperial|double)|(imperial|double).*(ipa|hazy)|\bdipa\b', 8.2),
    (r'belgian strong', 9.0),
    (r'lager|pils|kellerbier|zwickel|helles|blonde', 5.0),
    (r'\bpale\b', 5.5),
    (r'stout|porter', 6.0), (r'red ale', 4.5), (r'winter ale', 7.0),
    (r'gluten', 6.0), (r'session', 4.7), (r'hazy|juicy|new england', 6.8), (r'\bipa\b', 6.7),
]
GUESS = 6.6

def key(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode().lower().replace("'", '')
    s = re.sub(r'[(\[{].*?[)\]}]', ' ', s)
    s = re.sub(r'\b20\d\d\b|\brelease\b', ' ', s)
    s = ' '.join(re.sub(r'[^a-z0-9]+', ' ', s).split())
    return re.sub(r' ipa$', '', s)

def house(s):
    drop = {'brewing', 'brewery', 'beer', 'company', 'co', 'the', 'cidery', 'and'}
    return ' '.join(w for w in key(s).split() if w not in drop)

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'brooksgroves-bot/1.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode('utf-8')

def by_style(text):
    return next((abv for pat, abv in STYLES if re.search(pat, text, re.I)), None)

def main():
    log = json.load(open(LOG, encoding='utf-8'))
    listed = {(key(b['beer']), house(b['brewery'])): b['abv'] for b in json.load(open(LISTED, encoding='utf-8'))}
    try:
        brewery = {(key(b['name']), house(g['brewery']['name'])): b['abv']
                   for g in json.loads(get(API))['breweries'] for b in g['beers'] if b.get('abv')}
        styles = {(key(b['beer']), house(b['brewery'])): b.get('style') for b in yaml.safe_load(get(HISTORY))['beers']}
    except Exception as e:
        # Strengths already on file stay; new beers wait for the next run.
        print(f'HopLove not reachable ({type(e).__name__}); strengths left as they are'); return 0
    tally = {}
    for c in log['checkins']:
        k = (key(c['beer']), house(c['brewery']))
        style = styles.get(k) or c.get('style')
        if style: c['style'] = style
        if k in listed: abv, src = listed[k], 'listed'
        elif k[0] and k in brewery: abv, src = brewery[k], 'brewery'
        elif c.get('abv_from') == 'brewery': abv, src = c['abv'], 'brewery'   # dropped off HopLove since
        else:
            # The name can say Double or Non-Alcoholic when there is no style.
            # Athletic only makes alcohol-free beer, whatever the style says.
            abv = 0.4 if k[1] == 'athletic' else by_style(style or c['beer'])
            src = 'style' if abv is not None else 'guess'
            abv = GUESS if abv is None else abv
        c['abv'], c['abv_from'] = abv, src
        tally[src] = tally.get(src, 0) + 1
    with open(LOG, 'w', encoding='utf-8') as f:
        json.dump(log, f, ensure_ascii=False, indent=0)
    print('beer strengths:', tally)
    return 0

if __name__ == '__main__':
    sys.exit(main())
