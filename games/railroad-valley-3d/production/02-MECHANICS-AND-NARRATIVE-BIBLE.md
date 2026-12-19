# 02 · Verified mechanics and narrative bible

*Source of truth: `games/railroad-valley.html` (the original, "Nine Litres") and `games/engine.js`. Line numbers refer to those files at commit `22a0f8fe`. Every number below was read from code or computed from it. Nothing is from memory or design notes unless it says so.*

> **Canon rule.** When the original and a newer edition disagree, the original is canon until Brooks decides otherwise. Record the decision in section 03.
>
> **Decided Dec 19, 2026 (03):** travellers carry 8/9/15 L · **drinking can heal thirst damage** (overrides §3 below for the 3D game) · the radio works **at night only** · the know-this-country guaranteed stash find is intended · dice are shown in 3D · who-knows is the player's choice.

## 1. The dice (tabletop core)

- **Resolution:** roll one die, add the skill modifier, and succeed on **die + mod ≥ DC** (`engine.js` `check`, `odds` ~l.292/408). Ties succeed.
- **Every choice shows its odds before you commit,** e.g. "d12 vs DC 8 · 83%". The roll is animated as a polyhedral die with the formula and a SUCCESS/FAILURE banner. That's the tabletop layer, visible and honest.
- **Four skills, four dice** (`SUB_DICE`, l.454): MECHANICAL **d10**, FIELDCRAFT **d12**, ENDURANCE **d20**, IMPROVISE **d8**. Each starts at +1.
- **Three travellers** (`KITS`, l.437). They change both modifiers and water. *(Note: the original's own primer, l.861, tells every player "You start with nine litres", which contradicts the 8 L and 15 L travellers. The game already disagrees with itself here.)*

| Traveller | Modifiers (on top of +1 base) | Starting water | Extra |
|---|---|---|---|
| You work on your own vehicles | MECH +4, FIELD −2 | **8.0 L**, "hardest start" | |
| You know this country | FIELD +4, MECH −2 | **9.0 L** | |
| You over-prepare | IMPROVISE +2, ENDURANCE +1 | **15.0 L**, "the forgiving one" | signal mirror |

### All 15 checks and their real odds

| Check (where) | Die · skill | DC | Mechanic | Country | Over-prepared |
|---|---|---|---|---|---|
| Diagnose the fault (Jeep) | d10 MECH | 8 | 80% | 20% | 40% |
| Repair: belt | d10 MECH | 8 | 80% | 20% | 40% |
| Repair: hose or two flats | d10 MECH | 9 | 70% | 10% | 30% |
| Search for a stash: knows Ray's habits, likely spot | d12 FIELD | 6 | 50% | **100%** | 67% |
| Stash: knows habits, unlikely spot | d12 FIELD | 8 | 33% | 83% | 50% |
| Stash: blind, likely spot | d12 FIELD | 9 | 25% | 75% | 42% |
| Stash: blind, unlikely spot | d12 FIELD | 11 | 8% | 58% | 25% |
| Read the country | d12 FIELD | 8 | 33% | 83% | 50% |
| Assess the cans (Ray's Ford) | d12 FIELD | 7 | 42% | 92% | 58% |
| Read the air (mine, with light / blind) | d12 FIELD | 9 / 11 | 25% / 8% | 75% / 58% | 42% / 25% |
| Work around the bees | d12 FIELD | 8 | 33% | 83% | 50% |
| Snake: back off / freeze | d12 FIELD / d20 END | 7 / 9 | 42% / 65% | 92% / 65% | 58% / 70% |
| Dig at the coordinates | d20 END | 10 | 60% | 60% | 65% |
| The shaft, 60 rungs (with light / without) | d20 END | 9 / 14 | 65% / 40% | 65% / 40% | 70% / 45% |
| Strain the water | d8 IMPR | 7 | 38% | 38% | 62% |
| Work the mirror / signal the truck | d8 IMPR | 7 | 38% | 38% | 62% |
| Flash the aircraft | d8 IMPR | 8 | 25% | 25% | 50% |

**Findings**
- *Know this country + knows Ray's habits + likely spot* is an **automatic success** (d12+5 vs 6). The dice audit doesn't flag it because the DC is computed at run time. It may be a deliberate reward for reading the logbook. If so, write that down. If not, make the DC 7.
- The skill spreads are wide on purpose. The mechanic diagnoses 80% of the time, the country reader 20%. That keeps "who you are" a real strategic choice. Keep it.
- **Five faults** (`FAULTS`, l.458), drawn each trip: serpentine belt (DC 8), upper radiator hose (DC 9) and two flats (DC 9) can be fixed. The fuel pump and crank sensor **cannot**. Two times in five, the Jeep is not going to start no matter what you roll.

## 2. Who knows you came out here (the central variable)

**The player chooses it** before the trip (`whoKnows`, l.804), framed as a decision made "before any of it looks like it matters". It is *not* randomly rolled, despite older notes saying so.

| Choice | Card label | Search rate (`EXPECTED`, l.415) |
|---|---|---|
| You called your sister | The safe one | 1.0 |
| You mentioned it to the motel guy | The gamble | 0.35 |
| You told nobody | The hard one | 0.0 |

The search builds a "search heat" only from **day 2** (0.7 per hour times the rate), and from day 3 (1.6 per hour times the rate). On "nobody", it never starts (`advance`, l.291).

## 3. Water, heat, the body

- **Temperature** (`tempAt`, l.253): a summer cycle from about 14 °C at 04:00 to about 38 °C at 16:00.
- **Drinking per hour** (`drinkRate`, l.277), with *over* = degrees above 20 °C:
  - walking 0.40 + 0.055 × over (about 1.39 L/h at 38 °C)
  - shade 0.10 + 0.016 × over
  - resting in the open 0.14 + 0.034 × over
- **Core heat** (0–100, `heatGain`, l.284) rises walking above 30 °C and falls in shade. Snakebite adds 1.1 per hour.
- **Dry hours**: once water hits 0, `dry` climbs by hours × effort (walking 1.7, open 1.0, shade 0.75) × heat (1 + (T−24)/22). **Drinking later does not reduce it.**
- **Feet** wear while walking, faster when you're low on water, and recover at rest.
- **Death** (`checkDead`, l.752): **core ≥ 100 → heatstroke; dry ≥ 9 → thirst.** Every clock-advancing action calls it (a hard-won design rule).
- **Travel time** (`hours`, l.230): distance ÷ average terrain pace + climb ÷ 600 m per hour, over a **37-node network** of real coordinates with explicit edges (`EDGES`, l.191).
- **Water in the ground** (`rollWater`, l.478): windmills, troughs, tanks and a well, each with a per-trip chance and volume, foul or clean. Foul water needs **Strain the water** (d8 IMPR DC 7) or you risk illness.

## 4. Rescue (`rescueChancePerHour`, l.705)

| Where you are | Chance per hour |
|---|---|
| At the Jeep | min(20%, search heat × 0.45%): **zero on "nobody"** |
| US-6 | 34% |
| Graded county road | 5.5% |
| Two-tracks | 1% |
| Open country | 0.08% + up to 0.6% with search heat, × 3.2 if you **left a note** with your direction |

That is the thesis in numbers: **staying with the vehicle is a plan only if somebody knows you're out here.** Walking out works where traffic is. US-6 is 43.5 km from the Jeep in a straight line (about 44 km by the road network): about 11 hours at road pace. That costs about 5–6 L if you set off between 20:00 and midnight, 7–9 L from dusk or before dawn, and 11–13 L by day, when the heat would likely kill you first (computed from the formulas above).

## 5. Ray Hollis: the stashes, the logbook, the anomaly

- **Ray Hollis ("R.H.")**: in the game he is only "R.H.", aged 51. His name and his job as a lineman from Ely come from the companion story `forty-one-entries.md`. In the game he came for old bottles, found a trench nobody had permitted, and followed it from 2001 to 2004. He went back out in September 2004 and never came back to his vehicle. His daughter Dana (companion story) keeps the cache.
- **The logbook** belongs to a **geocache under a cairn** someone else placed. Ray signed it for four years. Reading it (`knowsHisHabits`, l.1397) lowers every stash DC by 3.
- **Stashes** (`rollCaches`, l.1379): **5 or 6 of 11** sites (`CACHE_SITES`, l.1376) hold 4–9 L (the code comment says "three or four of the seven", which is wrong on both counts), 70% intact, 45% with one of Ray's cards.
- **Ray's Ford**: assess the cans (d12 FIELD DC 7) for **16 L clean, or 7 L foul.**
- **The mystery chain:** 1530 kHz carrier → the 11-second gap every four minutes → structure under the carrier → twelve digits → a position → the dig (d20 END DC 10) → the sensor → "there is a lid" → the shaft (d20 END DC 9 with light, 14 without) → the lit, swept gallery and his bottle art. The corridor runs on north. **It is never explained, and never should be.**
- The mystery is a survival strategy. Ray's water is the reward for paying attention.

## 6. The radio (`radioScene` l.2021, `BANDS` l.1923, `carrierLine` l.1953)

- **The band opens at night only.** By day it's "nothing but local static". Each listen costs **30 minutes and 4% battery**, and the starter needs charge.
- Night stations are real call signs: KFI 640 and KNX 1070 (Los Angeles), KSL 1160 (Salt Lake City), KDWN 720 (Las Vegas), a 1200 kHz talk station, and **1530 with no station listed.**
- **1530 is a carrier: no modulation, no ID, no fade.** Repeated listening times it (four minutes on, eleven seconds off), then reveals machine-like structure. Then, **once**, in the eleven-second gap, *a woman's voice reads a string of digits, "six of them, then six more"* (`carrierLine`, l.1994–2002). The digits are a position about 13 km west, under the Pancakes. **That is the only voice 1530 ever carries.** It never addresses the listener, warns or mentions lights. Afterwards: "No voice tonight."
- A talk station takes **calls about lights over Nye County**. That is the canon way to mention lights on the radio.

## 7. Clarity (unreliable perception)

- `lucidity()` (l.1081) starts at 100. It falls when water is under 4 L (−9 per litre short) and when water is out (−25), with core heat (−0.35 × core) and dry hours (up to −20), and drops 10 if bitten.
- `seen(plain, thin, gone)` (l.1093) picks one of **three written versions** of every strange description: above 70 *plain*, above 40 *thin*, otherwise *gone*.
- **Numbers never lie.** The status bar stays exact while the prose degrades. Nothing supernatural is ever confirmed. The supernatural mechanic is made of dehydration.

## 8. Encounters (the wandering-monster table, l.~2430–2460)

Each move rolls up to a 42% chance of an encounter, drawn from a pool weighted by terrain, temperature, time of day and **anomaly depth**: snake, white truck, wild horses, raven, dust devil, sonic boom, aircraft, bees, storm, **lights** (night only, after 2+ anomaly finds), bones. Several carry dice checks (snake, bees, mirror/aircraft, truck).

## 9. The narrator

Second person, flat and specific, with a *thought* voice for doubt. It is the game master: it never lies about numbers and is never certain about meaning. Ray's voice is declarative and never speculative (the line that his only two non-factual entries are both about being seen is from the companion story and design notes, not checked against code).

## 10. Endings (6, `rescued` l.2852, `ending` l.2899)

drove-out · rescued-vehicle · rescued-road · rescued-other · lost-heat · lost-thirst. The rescue coda changes with how much of the mystery you found ("You have all of the explanations and you are going to be thinking about it for years").

## 11. Geography (real vs invented)

- **Real:** Railroad Valley and its playa in Nye County, the Pancake Range to the west and the Grant Range to the east, US-6 across the north end, Nyala at the south, the valley's calibration site, the AM stations and their night-time skywave reach. All 37 nodes sit on real coordinates and elevations.
- **Invented:** the breakdown point, the two-track, the cache, Ray and Dana, the trench, the 1530 carrier, the sensor, the lid and everything below it. *The game must never present a real water source or route as reliable;* both 3D editions say so.
