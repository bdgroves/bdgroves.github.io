"""What the private Road to Victoria page needs from Garmin.

fetch_garmin.py puts these rows inside the encrypted athlete state, so they
only ever leave this repo sealed with FUELCAST_KEY. FuelCast unseals them,
keeps the history and draws the page.

Pure functions, no login and no files, so they can be checked with made-up
activities. Every field is optional on Garmin's side: a missing one becomes
None (or leaves the night out) instead of a zero.
"""

from datetime import date, datetime, timedelta

WEEKS = 12          # weeks sent each time; FuelCast keeps the older ones
NIGHTS = 5          # last few mornings, so a late watch sync is picked up
SPORTS = ('swim', 'bike', 'run', 'strength', 'other')
ENDURANCE = ('swim', 'bike', 'run')


def _type(a):
    return ((a.get('activityType') or {}).get('typeKey') or '').lower()


def sport_of(a):
    """One of SPORTS. Yoga, walks, hikes and indoor cardio are 'other'."""
    t = _type(a)
    if 'running' in t:
        return 'run'
    if 'cycling' in t or 'biking' in t or t == 'virtual_ride':
        return 'bike'
    if 'swimming' in t:
        # Snorkeling gets saved as a swim. Same cut-off as the Outside page:
        # slower than 2:30 per 100 yards is a float, not training.
        yards = (a.get('distance') or 0) * 1.09361
        if yards > 0 and (a.get('duration') or 0) / (yards / 100) > 150:
            return 'other'
        return 'swim'
    if 'strength' in t:
        return 'strength'
    return 'other'


def _day(a):
    try:
        return datetime.strptime((a.get('startTimeLocal') or '')[:10], '%Y-%m-%d').date()
    except ValueError:
        return None


def weeks(raw, today, n=WEEKS):
    """Hours by sport per Monday week, plus the easy / moderate / hard split.

    The split is time in heart-rate zones on swims, rides and runs: zones 1
    and 2 easy, 3 moderate, 4 and 5 hard. A session with no zone data is left
    out of it, and a week with none has no split at all.
    """
    this_monday = today - timedelta(days=today.weekday())
    first = this_monday - timedelta(weeks=n - 1)
    out = {}
    for i in range(n):
        monday = first + timedelta(weeks=i)
        out[monday] = {'secs': dict.fromkeys(SPORTS, 0.0), 'zones': [0.0, 0.0, 0.0]}
    for a in raw:
        d = _day(a)
        wk = out.get(d - timedelta(days=d.weekday())) if d else None
        if wk is None or d > today:
            continue
        sport = sport_of(a)
        wk['secs'][sport] += a.get('duration') or 0
        if sport in ENDURANCE:
            z = [a.get(f'hrTimeInZone_{i}') or 0 for i in range(1, 6)]
            wk['zones'][0] += z[0] + z[1]
            wk['zones'][1] += z[2]
            wk['zones'][2] += z[3] + z[4]
    rows = []
    for monday, wk in out.items():
        row = {'week': monday.isoformat(), 'partial': monday == this_monday,
               'hours': round(sum(wk['secs'].values()) / 3600, 1)}
        row.update({s: round(v / 3600, 1) for s, v in wk['secs'].items()})
        total = sum(wk['zones'])
        if total > 0:
            row['moderate'] = round(100 * wk['zones'][1] / total)
            row['hard'] = round(100 * wk['zones'][2] / total)
            row['easy'] = 100 - row['moderate'] - row['hard']
            row['zone_hours'] = round(total / 3600, 1)
        rows.append(row)
    return rows


def workout(a):
    """The few numbers the page shows for one activity."""
    begin = a.get('beginTimestamp')
    return {
        'id':      str(a.get('activityId') or ''),
        'date':    (a.get('startTimeLocal') or '')[:10],
        'start':   int(begin / 1000) if begin else None,
        'seconds': round(a.get('duration') or 0),
        'type':    _type(a),
        'hr':      a.get('averageHR'),
        'steps':   a.get('averageRunningCadenceInStepsPerMinute'),
        'rpm':     a.get('averageBikingCadenceInRevPerMinute'),
        'watts':   a.get('avgPower'),
    }


def night(day, doc):
    """One night, keyed by the morning it ended. None if no sleep was recorded."""
    dto = (doc or {}).get('dailySleepDTO') or {}
    secs = dto.get('sleepTimeSeconds')
    if not secs:
        return None
    return {
        'date':       day.isoformat() if isinstance(day, date) else str(day),
        'asleep_min': round(secs / 60),
        'score':      ((dto.get('sleepScores') or {}).get('overall') or {}).get('value'),
        'hrv_ms':     doc.get('avgOvernightHrv'),
        'resting_hr': doc.get('restingHeartRate'),
    }


def nights(get_sleep, today, n=NIGHTS):
    """Last n mornings. Each is its own call and its own failure."""
    rows, failed = [], 0
    for back in range(n):
        d = today - timedelta(days=back)
        try:
            row = night(d, get_sleep(d.isoformat()))
        except Exception as e:  # one bad night never costs the others
            failed += 1
            print(f"  Sleep {d}: {type(e).__name__}")
            continue
        if row:
            rows.append(row)
    return sorted(rows, key=lambda r: r['date']), failed


def weighins(rows):
    """Last scale reading of each day, in kg, from dateWeightList rows."""
    by_day = {}
    for r in sorted(rows, key=lambda r: r.get('timestampGMT') or r.get('date') or 0):
        day, grams = r.get('calendarDate'), r.get('weight')
        if day and grams:
            by_day[str(day)[:10]] = round(float(grams) / 1000, 2)
    return [{'date': d, 'kg': kg} for d, kg in sorted(by_day.items())]
