"""Builds the Stage by Stage section of dakar-2027.html (day cards: film, numbers, place facts, share row)
from dakar/gis/Dakar-2027-Days.csv and dakar/places.json.  Run: python3 scripts/make_dakar_stages.py dakar/places.json"""
import csv, html, json, sys

facts = json.load(open(sys.argv[1], encoding="utf-8"))
rows = list(csv.DictReader(open("dakar/gis/Dakar-2027-Days.csv", encoding="utf-8-sig")))
files = ['01-Prologue', '02-Stage-01', '03-Transfer', '04-Stage-02', '05-Stage-03', '06-Stage-04', '07-Stage-05',
         '08-Stage-06', '09-Rest-day', '10-Stage-07', '11-Stage-08', '12-Stage-09', '13-Stage-10', '14-Stage-11',
         '15-Stage-12']
DOW = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] * 3
WATCH = {'4', '7', '8', '9', '11'}
e = html.escape


def fact_list(key):
    out = []
    for x in facts.get(key, {}).get("facts", []):
        if isinstance(x, dict):
            if x.get("verdict") == "drop":
                continue
            txt, src = x["text"], x.get("source")
        else:
            txt, src = x, None
        li = e(txt)
        if src:
            li += f' <a class="fact-src" href="{e(src)}" target="_blank" rel="noopener" aria-label="Source">&#8599;</a>'
        out.append(f"            <li>{li}</li>")
    return "\n".join(out)


def share_row(key, tag, title, head):
    url = f"https://brooksgroves.com/dakar/s/{key}.html"
    plain = html.unescape(title)
    text = f"Dakar 2027 {tag}, {plain}: {head}. #Dakar2027"
    q = __import__('urllib.parse').parse.quote
    return (f'          <div class="share-row"><span class="share-k">Share this day</span>'
            f'<a class="share-btn" href="https://x.com/intent/post?text={q(text)}&amp;url={q(url)}" target="_blank" rel="noopener">X</a>'
            f'<a class="share-btn" href="https://bsky.app/intent/compose?text={q(text + " " + url)}" target="_blank" rel="noopener">Bluesky</a>'
            f'<button type="button" class="share-btn share-copy" data-url="{url}">Copy link</button></div>')


def card(key, file, tag, when, title, nums, head, preview, date):
    place = facts.get(key, {}).get("place", "")
    watch = ' <span class="watch-flag">Stage to watch</span>' if key in WATCH else ''
    maplink = f'<a href="Dakar-2027-Stage-Guide.html#{key}" class="map-jump day-maplink" data-day="{key}">Map &uarr;</a>'
    return f'''      <article class="day-card" id="day-{key}" data-date="{date}">
        <button type="button" class="film-card day-film" data-src="/dakar/clips/{file}.mp4" aria-label="Play the film for {e(tag)}">
          <img src="/dakar/clips/posters/{file}.jpg" alt="" loading="lazy" width="640" height="360">
        </button>
        <div class="day-body">
          <div class="day-top">
          <div class="film-meta"><span class="film-tag">{e(tag)}</span> {when}{watch} &middot; {maplink}</div>
          <h3 class="day-title">{title}</h3>
          <div class="day-nums">{nums}</div>
          <p class="day-head"><strong>{e(head)}.</strong> {e(preview)}</p>
          </div>
          <div class="day-place">
            <div class="place-label">Where they are &middot; {e(place)}</div>
            <ul>
{fact_list(key)}
            </ul>
          </div>
{share_row(key, tag, title, head)}
          <div class="day-result" hidden></div>
        </div>
      </article>'''


cards = []
for i, (r, f) in enumerate(zip(rows, files)):
    sid = r['stage_id']
    tag = {'P': 'Prologue', 'T': 'Transfer', 'R': 'Rest day'}.get(sid, 'Stage ' + sid)
    when = f"{DOW[i]} {int(r['date'][-2:])} January"
    title = e(r['start']) + (' loop' if r['start'] == r['end'] else ' &rarr; ' + e(r['end']))
    if sid == 'R':
        title = 'Agadir'
    if r['timed_km']:
        t, tot = int(r['timed_km']), int(r['total_km'])
        nums = f'<b>{t:,}</b> km against the clock &middot; {tot:,} km in all &middot; {round(100 * t / tot)}% timed'
    elif sid == 'T':
        nums = 'No timed racing: ferry to Nador and the road to Bou&acirc;rfa'
    else:
        nums = 'No racing: a full day in the service park'
    cards.append(card(sid, f, tag, when, title, nums, r['headline'], r['preview'], r['date']))

intro = facts.get('all', {})
sec = f'''    <!-- STAGE-BY-STAGE:START -->
    <div class="section-head" id="stage-by-stage">Stage by Stage</div>
    <p class="intro">Fifteen days, two continents. Every day has a 12-second map film (tap to play), the numbers, what to watch for, and a few things about where the rally is. During the race, today&rsquo;s day is marked and the stage winners appear on each day once they&rsquo;re in.</p>
    <div class="day-place day-place-intro">
      <div class="place-label">Where the Dakar has been</div>
      <ul>
{fact_list('all')}
      </ul>
    </div>
    <div class="day-list">
{chr(10).join(cards)}
    </div>
    <!-- STAGE-BY-STAGE:END -->'''

p = 'dakar-2027.html'
t = open(p, encoding='utf-8').read()
s = t.index('    <!-- STAGE-BY-STAGE:START -->')
x = t.index('<!-- STAGE-BY-STAGE:END -->') + len('<!-- STAGE-BY-STAGE:END -->')
t = t[:s] + sec + t[x:]
open(p, 'w', encoding='utf-8').write(t)
print(len(cards), 'cards')
