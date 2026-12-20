#!/usr/bin/env python3
"""Sound for the Railroad Valley trailer, synthesized so every cue sits on its shot (06-SOUND-DESIGN.md).

Reads the EDL (RV_EDL, default ../edl-trailer-v2.csv) and finds each shot by what it is, so any cut gets matching sound.
No source audio. The only voice is the optional 1530 digits read (RV_VOICE or argv[2]); canon: read once, never cut short.
    python3 trailer_v2_audio.py out.wav [voice.wav]
"""
import csv, os, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(1530)

# ---- shots from the EDL, found by what they are, so any cut of the trailer (full, 30 s, 15 s) gets matching sound.
#      START[x] = when shot x begins; T0[x] = where its source time 0 would fall (lets a trimmed clip keep its cues).
EDL = os.environ.get('RV_EDL') or os.path.join(HERE, '..', 'edl-trailer-v2.csv')
rows = [r for r in csv.reader(l for l in open(EDL) if not l.startswith('#'))]
rows = [r for r in rows[1:] if r and r[0] in ('clip', 'card')]
def key(r):
    f, a, txt = r[1], float(r[2]), r[5].upper()
    if r[0] == 'card':
        for k, p in (('card1', 'THE DESERT'), ('title', 'RAILROAD VALLEY'), ('card3', 'EVERY CHOICE'), ('endcard', 'A TABLETOP')):
            if txt.startswith(p): return k
        return 'card?'
    for k, p in (('coast', 'breakdown-coast'), ('black', 'black.mp4'), ('dice', 'dice-prospector'), ('gameplay', 'gameplay-diagnose'),
                 ('walk', 'walk-punch'), ('notebook', 'notebook-caption'), ('lights', 'lights-two')):
        if p in f: return k
    if 'breakdown-original' in f: return 'drive' if a < 4 else 'shift'
    if 'discovery-and-return' in f: return 'walk' if a < 9 else 'door'
    if 'compilation' in f: return 'aerial' if a < 4 else ('radio' if a < 10 else 'jeep')
    return '?'
START, T0, t = {}, {}, 0.0
for r in rows:
    k = key(r); START.setdefault(k, t); T0.setdefault(k, t - float(r[2])); t += float(r[3]) - float(r[2])
TOTAL = t
S = START
has = lambda *k: all(x in S for x in k)
nxt = lambda k: min([v for v in S.values() if v > S[k]] + [TOTAL])       # when the shot after k begins
out = np.zeros(int(SR * (TOTAL + 0.1)))
def at(sec): return int(sec * SR)
def add(sig, sec, gain=1.0):
    i = at(sec)
    if i < 0: sig, i = sig[-i:], 0                                           # a cue that starts before a trimmed clip: keep its tail
    n = min(len(sig), len(out) - i)
    if n > 0: out[i:i + n] += sig[:n] * gain
def band(x, lo, hi, order=3):
    b, a = butter(order, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)
def low(x, f, order=3):
    b, a = butter(order, f / (SR / 2)); return lfilter(b, a, x)
def env(n, att=0.02, rel=0.2):
    e = np.ones(n); a, r = int(att * SR), int(rel * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if r: e[-r:] *= np.linspace(1, 0, r)
    return e

# ---- wind: exterior bed with slow gusts; off during the tabletop moment (dice and gameplay)
def wind(dur, level):
    n = at(dur); x = low(rng.standard_normal(n), 420) * 3
    g = 0.6 + 0.4 * np.sin(np.linspace(0, dur * 0.9, n) + rng.random() * 6) * np.sin(np.linspace(0, dur * 0.37, n))
    return x * g * env(n, 0.8, 0.8) * level
w_end = S.get('dice', S.get('radio', TOTAL)) - 0.4
if w_end > 0.5: add(wind(w_end, 0.045), 0.0)
if has('walk'): add(wind(S.get('radio', S.get('lights', TOTAL)) - S['walk'], 0.04), S['walk'])

# ---- engine: inline-six cruise rumble, sputters, dies on the held frame of the coast
if has('coast'):
  C0 = T0['coast']                                                           # the coast's own clock (its source t=0)
  eng_start, eng_end = S.get('drive', S['coast']), C0 + 2.45
  n = at(eng_end - eng_start); tt = np.arange(n) / SR
  f0 = 62 - 10 * np.clip((tt - (C0 - eng_start)) / 2.4, 0, 1)          # revs fall as it coasts
  ph = 2 * np.pi * np.cumsum(f0) / SR
  eng = sum(a * np.sin(k * ph) for k, a in [(1, 1), (2, .55), (3, .3), (4.5, .12)]) + low(rng.standard_normal(n), 900) * 0.25
  cut = np.ones(n)
  for s0 in (C0 + 0.9, C0 + 1.45, C0 + 1.85):          # misfires: the engine catching its breath
      if s0 < eng_start: continue
      i = at(s0 - eng_start); cut[i:i + at(0.14)] = 0.08
  cut[at(C0 + 2.25 - eng_start):] = 0                                   # it dies
  cut = np.convolve(cut, np.ones(400) / 400, 'same')
  add(eng * cut * env(n, 0.4, 0.01), eng_start, 0.05)

  # ---- cooling metal ticks after it dies, into the black
  tick_t = C0 + 2.6
  while tick_t < nxt('coast') + (0.8 if has('black') else 0) - 0.1 and tick_t < TOTAL:
      m = at(0.03); add(band(rng.standard_normal(m), 2500, 7000) * np.exp(-np.arange(m) / SR * 160), tick_t, 0.45)
      tick_t += 0.35 + rng.random() * 0.55

# ---- starter: two cranks that don't catch, then one dead click (under the gear-shift hand)
if has('shift'):
    for s0, d in ((S['shift'] + 0.25, 0.75), (S['shift'] + 1.25, 0.55)):
        m = at(d); tt = np.arange(m) / SR
        whirr = (np.sin(2 * np.pi * 180 * tt) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 11 * tt)))) + band(rng.standard_normal(m), 200, 2500) * 0.6
        add(whirr * env(m, 0.01, 0.08), s0, 0.12)
    m = at(0.06); add(band(rng.standard_normal(m), 800, 5000) * np.exp(-np.arange(m) / SR * 90), S['shift'] + 2.0, 0.35)

# ---- the dice: copper on paper over a table (impacts match the render: hops end at .30 .52 .66 .76 .83 .86 of a 4 s roll)
if has('dice'):
    for frac, e in [(.30, 1.0), (.52, .62), (.66, .38), (.76, .22), (.83, .12), (.86, .06)]:
        m = at(0.45); tau = np.arange(m) / SR
        ring = sum(a * np.sin(2 * np.pi * f * tau) * np.exp(-tau * d) for f, a, d in [(2310, 1, 22), (3570, .6, 30), (5120, .35, 45), (1480, .5, 18)])
        thud = np.convolve(rng.standard_normal(m) * np.exp(-tau * 60), np.ones(40) / 40, 'same') * 3.5
        add((0.35 * ring + thud) * e, T0['dice'] + frac * 4.0, 4.0)
    # static creeps in as it settles and carries into the next shot...
    st0 = T0['dice'] + 3.4; m = at(min(TOTAL, S.get('walk', nxt('dice')) + 0.6) - st0)
    if m > 0:
        stat = band(rng.standard_normal(m), 300, 3000) + (rng.random(m) < 0.0008) * rng.standard_normal(m) * 2
        add(stat * np.clip(np.arange(m) / SR / 1.0, 0, 1) * env(m, 0.01, 0.5), st0, 0.12)
# ...a low knock as FAILURE lands
if has('gameplay'):
    m = at(0.5); tau = np.arange(m) / SR
    add(np.sin(2 * np.pi * 70 * tau) * np.exp(-tau * 9), S['gameplay'] + 0.6, 0.35)

# ---- boots on gravel: the last die impact becomes the first footstep
if has('walk'):
    step = S['walk']
    while step < nxt('walk') - 0.1:
        m = at(0.16); tau = np.arange(m) / SR
        crunch = band(rng.standard_normal(m), 400, 6000) * np.exp(-tau * 28) * (0.6 + 0.4 * rng.random())
        add(crunch, step, 0.33); step += 0.52 + rng.random() * 0.06
if has('notebook'):   # a page riffle
    m = at(0.7); add(band(rng.standard_normal(m), 1500, 9000) * np.abs(np.sin(np.linspace(0, 14, m))) * env(m, 0.05, 0.3), S['notebook'] + 0.4, 0.12)
if has('door'):       # latch clunk
    m = at(0.25); tau = np.arange(m) / SR
    add((np.sin(2 * np.pi * 140 * tau) * np.exp(-tau * 30) + band(rng.standard_normal(m), 600, 4000) * np.exp(-tau * 50)), S['door'] + 1.3, 0.4)
if has('jeep', 'lights'):   # crickets from blue hour on
    cs = S['jeep']; m = at(S['lights'] - cs); tau = np.arange(m) / SR
    chirp = np.sin(2 * np.pi * 4300 * tau) * (np.sin(2 * np.pi * 26 * tau) > 0.3) * (np.sin(2 * np.pi * 0.9 * tau) > 0)
    add(chirp * env(m, 1.0, 0.3), cs, 0.025)

# ---- 1530: Ray wrote about it (bridge under the notebook), then the radio, then THE GAP
def carrier(dur, level, fade_in=0.4):
    # A faint, far-off carrier: a low whistle that drifts a few hertz, buried in hiss,
    # swelling and sinking with slow skywave fading. Nothing above ~1.6 kHz, so it never pierces.
    m = at(max(dur, 0.05)); tau = np.arange(m) / SR
    drift = 2 * np.pi * np.cumsum(560 + 4 * np.sin(2 * np.pi * 0.23 * tau)) / SR
    whistle = np.sin(drift) * 0.5 + np.sin(drift * 0.5) * 0.15
    hiss = band(rng.standard_normal(m), 250, 1800) * 0.9
    fade = 0.35 + 0.65 * np.sin(2 * np.pi * 0.16 * tau + rng.random() * 6) ** 2
    return low(band(whistle * fade + hiss * (0.8 + 0.2 * fade), 180, 2000), 1600) * env(m, min(fade_in, dur / 2), 0.05) * level
if has('notebook', 'radio'):
    add(carrier(S['radio'] - S['notebook'] - 0.8, 0.05, 1.5), S['notebook'] + 0.8)            # faint, under Ray's line
if has('radio'):
    r_end = S.get('lights', nxt('radio'))
    m = at(r_end - S['radio']); add(low(band(rng.standard_normal(m), 250, 2200), 1800) * env(m, 0.3, 0.02), S['radio'], 0.07)  # tuning static
    add(carrier(r_end - S['radio'], 0.11, 0.6), S['radio'])
voice_end = 0; gap_start = gap_end = None
if has('lights'):
    gap_start, gap_end = S['lights'], T0['lights'] + 4.05                                      # the right light goes out at 4.0 s (+1 frame after the cut lands)
    # after the gap: a low pulse as the light goes out; then the carrier comes back and, with a voice file, the digits
    m = at(1.2); tau = np.arange(m) / SR
    add(np.sin(2 * np.pi * 45 * tau) * np.exp(-tau * 3.5), gap_end, 0.45)
    VOICE = os.environ.get('RV_VOICE') or (sys.argv[2] if len(sys.argv) > 2 else '')
    voice_at = gap_end + 0.6
    if VOICE and os.path.exists(VOICE):
        # Canon: carrier, the gap, then one woman reading the twelve digits once (3 8 3 7 4 0 · 1 1 5 8 7 6).
        # Made to sound far away on AM: telephone-band, gently driven, slow fading that never drops a digit, hiss on top.
        vsr, v = wavfile.read(VOICE); v = v.astype(float)
        if v.ndim > 1: v = v.mean(1)
        if vsr != SR: v = np.interp(np.arange(int(len(v) * SR / vsr)) / SR, np.arange(len(v)) / vsr, v)
        v /= np.max(np.abs(v)) or 1
        v = band(v, 380, 2600, 4); v = np.tanh(v * 2.2) / np.tanh(2.2)
        tv = np.arange(len(v)) / SR
        v *= 0.78 + 0.22 * np.sin(2 * np.pi * 0.21 * tv + 1.3) ** 2
        v = low(v, 2400) + band(rng.standard_normal(len(v)), 300, 2200) * 0.06
        voice_end = voice_at + len(v) / SR
        if voice_end > TOTAL + 0.05: sys.exit(f'the digits run past the end ({voice_end:.2f} > {TOTAL:.2f} s): a read is never cut short')
        add(v * env(len(v), 0.02, 0.15), voice_at, 0.24)
        print(f'voice {voice_at:.2f}–{voice_end:.2f} s')
        add(carrier(voice_end + 0.6 - (gap_end + 0.25), 0.05, 0.8), gap_end + 0.25)              # the carrier, faint, under her
    else:
        add(carrier(min(TOTAL, gap_end + 3.2) - (gap_end + 0.25), 0.09, 0.3), gap_end + 0.25)
if has('title'):
    add(carrier(nxt('title') - S['title'], 0.04 if voice_end else 0.07, 1.0), S['title'])          # low under the title
if has('endcard'):    # the carrier returns, faint, under the end card and cuts dead on the last frame
    add(carrier(TOTAL - S['endcard'] - 0.05, 0.06, 1.2), S['endcard'])
if has('card3'):      # a single copper clack on "every roll changes the story" (after the last digit if the voice runs long)
    m = at(0.45); tau = np.arange(m) / SR
    add(0.35 * sum(a * np.sin(2 * np.pi * f * tau) * np.exp(-tau * d) for f, a, d in [(2310, 1, 22), (3570, .6, 30), (1480, .5, 18)]), max(S['card3'] + 1.2, voice_end + 0.35), 0.6)

# ---- total silence in the gap: nothing at all, the scare is the absence
if gap_start is not None: out[at(gap_start):at(gap_end)] = 0
peak = np.max(np.abs(out)) or 1
out = out / peak * 0.89
wavfile.write(sys.argv[1] if len(sys.argv) > 1 else 'trailer-v2.wav', SR, (out * 32767).astype(np.int16))
print(f'{TOTAL:.2f} s · shots {",".join(START)}' + (f' · gap {gap_start:.2f}–{gap_end:.2f} s' if gap_start is not None else ''))
