"""Calendar files for the 2027 races: races/<race>-2027.ics and races/all-2027.ics.

One all-day event per race day (rest days included), with distance, climbing
and the preview note, linking to that day's share page (which opens the
tracker on the stage). Subscribe-free: download once, import into any calendar.

Run:  python3 scripts/make_race_calendars.py
"""
import csv, json
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://brooksgroves.com"
STAMP = "20261218T000000Z"


def esc(s):
    return str(s).replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,').replace('\n', '\\n')


def fold(line):
    b = line.encode('utf-8')
    out, cur = [], b''
    for ch in line:
        c = ch.encode('utf-8')
        if len(cur) + len(c) > (75 if not out else 74):
            out.append(cur)
            cur = b''
        cur += c
    out.append(cur)
    return '\r\n '.join(x.decode('utf-8') for x in out)


def event(uid, day, summary, desc, url):
    d = date.fromisoformat(day)
    lines = ["BEGIN:VEVENT", f"UID:{uid}@brooksgroves.com", f"DTSTAMP:{STAMP}",
             f"DTSTART;VALUE=DATE:{d:%Y%m%d}", f"DTEND;VALUE=DATE:{d + timedelta(days=1):%Y%m%d}",
             f"SUMMARY:{esc(summary)}", f"DESCRIPTION:{esc(desc)}", f"URL:{url}", "TRANSP:TRANSPARENT", "END:VEVENT"]
    return [fold(l) for l in lines]


def cal(name, events):
    head = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Brooks Groves//Big Races 2027//EN",
            "CALSCALE:GREGORIAN", "METHOD:PUBLISH", fold(f"X-WR-CALNAME:{esc(name)}")]
    return '\r\n'.join(head + [l for e in events for l in e] + ["END:VCALENDAR"]) + '\r\n'


def dakar():
    ev = []
    for r in csv.DictReader(open(ROOT / 'dakar/gis/Dakar-2027-Days.csv', encoding='utf-8-sig')):
        k = r['stage_id']
        tag = {'P': 'Prologue', 'T': 'Transfer', 'R': 'Rest day'}.get(k, 'Stage ' + k)
        route = 'Agadir' if k == 'R' else r['start'] + (' loop' if r['start'] == r['end'] else ' → ' + r['end'])
        km = f"{int(r['timed_km']):,} km timed, {int(r['total_km']):,} km in all. " if r['timed_km'] else ''
        ev.append(event(f"dakar-2027-{k}", r['date'], f"🏜️ Dakar {tag}: {route}",
                        f"{km}{r['headline']}. {r['preview']}\n\nThe map: {SITE}/dakar/s/{k}.html", f"{SITE}/dakar/s/{k}.html"))
    return ev


def grand_tour(race, emoji, short):
    extra = json.load(open(ROOT / race / 'stages.json', encoding='utf-8'))['days']
    S = {str(s['num']): s for s in json.load(open(ROOT / 'data' / f'{race}-2027.json', encoding='utf-8'))['stages']}
    ev = []
    for k, x in extra.items():
        if k == 'all':
            continue
        if k.startswith('R'):
            summary, nums = f"{emoji} {short} rest day {k[1:]}", ''
        else:
            s = S[k]
            summary = f"{emoji} {short} Stage {k}: {s['from']} → {s['to']}"
            nums = f"{s['km']} km" + (f", {x['ascent_m']:,} m of climbing" if x.get('ascent_m') else '') + '. '
        ev.append(event(f"{race}-2027-{k}", x['date'], summary,
                        f"{nums}{x['headline']}. {x['note']}\n\nThe map: {SITE}/{race}/s/{k}.html", f"{SITE}/{race}/s/{k}.html"))
    return ev


if __name__ == '__main__':
    out = ROOT / 'races'
    out.mkdir(exist_ok=True)
    d, g, t = dakar(), grand_tour('giro', '🩷', 'Giro'), grand_tour('tdf', '💛', 'Tour')
    for name, title, ev in [('dakar-2027', 'Dakar 2027', d), ('giro-2027', "Giro d'Italia 2027", g),
                            ('tdf-2027', 'Tour de France 2027', t), ('all-2027', 'Big Races 2027', d + g + t)]:
        (out / f'{name}.ics').write_bytes(cal(title, ev).encode('utf-8'))
        print(name, len(ev), 'events')
