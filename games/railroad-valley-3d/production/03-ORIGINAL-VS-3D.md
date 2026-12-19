# 03 · Original vs 3D: system-by-system comparison

*Original = `games/railroad-valley.html`. 6.1 = Stage 6.1 The Signal (`signal-story.js`). 7.1 = On Foot 7.1 (`field-story.js`). Stage 5 is preserved and not compared line by line. All checks against source, Dec 19, 2026.*

**Legend:** **Same** · **Changed** (deliberate or not, needs a decision) · **Missing** · **New**

| System | Original (canon) | 6.1 / 7.1 | Status |
|---|---|---|---|
| Dice resolution | die + mod ≥ DC, odds on every button | same formula and odds text ("83% chance") | **Same** |
| **Dice on screen** | animated polyhedral die, "d10 +5 vs DC 8", SUCCESS/FAILURE banner | **no die is ever shown.** Only a % on the button and a result sentence | **Missing.** The biggest identity gap |
| Skills and dice | MECH d10, FIELD d12, END d20, IMPR d8, base +1 | same | **Same** |
| Travellers' modifiers | ±4 / ±2 / +2 +1 | same | **Same** |
| **Starting water** | mechanic 8 L, country 9 L, over-preparer **15 L** (but the primer, l.861, says everyone starts with nine) | **9 L for everyone** (start() never applies a traveller's water and the buttons all say 9 L. The test "All trips begin at exactly 9 L" checks the shared state, not each traveller) | **Changed.** Removes "the forgiving one" and "hardest start" |
| Canteen / sips | one pool | 1 L canteen + reserve, deliberate 250 mL sips, a hydration buffer up to 0.5 L | **New** |
| Clarity formula | water, core, dry, bite | adds **+12 × hydration** | **Changed** (small) |
| Thirst damage | dry hours never heal | drinking **reduces** dry hours (`recovery`) | **Changed.** Softens the death spiral |
| Death | core ≥ 100 or dry ≥ 9 | same | **Same** |
| **Who knows** | **player chooses:** soon / eventually / nobody (`whoKnows`, l.804) | **randomly drawn**, one in three each (`Engine.pick`), and announced at the start. Same texts and rates | **Changed.** The game's central decision is taken away from the player |
| Rescue model | Jeep, roads, open country, note × 3.2 | same code, plus zero underground | **Same code, but see the network row** |
| **Network** | **37 nodes** with explicit edges | **14 of 37** original places reachable, plus a new "lid" site. Has the **south two-track** but not the north two-track, graded road, US-6 or Nyala junction. Also missing **the adit**, the playa lobes, west bajada, mudflat, washes, range fronts and saddle, knobs, the downed balloon, the calibration site, corral, pipeline scar, range boundary and the west seep (defined but never placed) | **Missing.** The "walk out to US-6" strategy (34%/h) can't be played. Only the two-track's 1%/h road rescue is reachable |
| Travel | network edges, terrain pace + climb | free walking plus timed legs to unlocked places | **New** (walking) / **Changed** (legs) |
| **Encounter table** | weighted pool: snake, truck, horses, raven, dust devil, sonic boom, aircraft, bees, storm, lights, bones | **none** | **Missing.** Takes 5 of the 15 dice checks (snake ×2, bees, flash the aircraft, signal the truck) and the lights with it. Read the country, read the air and work the mirror are missing for other reasons (no such action, no adit) |
| Dice checks present | 15 | 7 (diagnose, repair, strain, dig, cans, stash, shaft) | **Missing:** read the country, read the air, bees, snake ×2, mirror, flash aircraft, signal truck |
| Mirror | over-preparer's tool, used in signalling checks | the flag is set, but nothing uses it | **Missing** (dead item) |
| **Radio cost** | 30 min and 4% battery per listen | **5 min and 1%** | **Changed.** The clue chain is 6× cheaper in time, 4× in battery |
| **Radio by day** | the band is dead by day (skywave), 1530 included | **1530 can be heard at any hour** (`night \|\| b.odd`) | **Changed.** Breaks the night-time skywave logic, a real-world fact the game teaches |
| 1530 content | carrier, gap, structure, then **once a woman's voice reading twelve digits** in the gap | same lines (ported) plus a short audio sample | **Same** (text) / **New** (audio) |
| Stashes | 5–6 of 11 sites (ridges, ruins, mine, roadside, calibration site), 4–9 L, logbook −3 DC | 5–6 of 10 sites, mostly water sources and ruins. Only the cairn and headframe overlap. Same amounts and DCs | **Changed** (site list) |
| Ray's Ford, cans | 16 L clean or 7 L foul | same | **Same** |
| Underground | described rooms with plain/thin/gone readings | walkable corridor, standpipe, about 60 m of bottle bases, jacket, notebook | **New** (spatial). Text readings preserved |
| Endings | 6, with a mystery-aware closing note | 4 outcomes (drove, found, heat, thirst), no rescue location, no mystery coda | **Changed** (reduced) |
| Leave a note | yes, triples open-country rescue | yes | **Same** |
| Reproducible runs | no | no (tests seed their own trials) | Both lacking |

## Brooks's decisions (December 19, 2026): now canon, built into 6.1 and 7.1

| # | Question | Decision | Built |
|---|---|---|---|
| 1 | Starting water | **Different for each traveller: 8 / 9 / 15 L** | Yes. Buttons show the amounts |
| 2 | Thirst recovery | **Drinking can heal thirst damage** (the 3D rule becomes canon. The original never allowed it) | Already the 3D behaviour. The original text game is unchanged |
| 3 | Radio | **Night only**, 1530 included (skywave). Cost stays at 5 min / 1% per listen | Yes |
| 4 | Guaranteed stash find | **Keep it.** A deliberate reward for reading Ray's logbook | No change |
| 5 | Dice in 3D | **Show them** | Yes. Every roll shows the die, "d10 +5 vs DC 8", the sum and SUCCESS/FAILURE |
| 6 | Who knows | **The player chooses**, each option different | Yes. A "Before you left" choice after the traveller |

Tests: both suites pass (17 + 3 and 22 + 3 decision checks). The seeded survival trials are unchanged, because they don't depend on any of these.

## The original six questions (kept for the record)

1. **Starting water.** The original disagrees with itself (the travellers carry 8/9/15 L; the primer says everyone starts with nine). The 3D builds settled on 9 L for all. Which is canon? *Recommendation:* restore 8/9/15 and fix the primer to say "you start with what you packed". The title can stay "Nine Litres": it's the middle traveller and the story's number, and the trade-off between travellers is one of the best decisions in the game.
2. **Thirst recovery.** Should drinking heal dry hours? *Recommendation:* no, or only partly and slowly. The original's rule ("you have stopped sweating, which is the sign everyone misreads as improvement") is the scientific and dramatic heart of it.
3. **Radio by day and cost.** *Recommendation:* restore night-only reception and 30 min / 4%. Keep the audio sample.
4. **The know-this-country automatic success.** Intended reward or bug? *Recommendation:* make it DC 7 (92%). That keeps the reward but leaves the dice meaningful.
5. **Dice on screen in 3D.** *Recommendation:* yes, it's non-negotiable for the stated identity. See 04, item 2.
6. **Who knows: choice or roll?** The original makes it the player's decision, made "before any of it looks like it matters". The 3D builds roll it. *Recommendation:* restore the choice. It's the thesis of the game.

## What the 3D test numbers do and don't say

The 3D trials (500 per cell) give: nobody/stay 0%, nobody/cairn-route 37%, eventually/stay 69%, eventually/route 37%, soon/stay 98%, soon/route 34%. They run on the 14-node map with 9 L for all, cheap radio, thirst recovery and a forced who-knows draw, so they **can't be compared** with the original. And the original has no harness to compare against. Until both run in the same harness, nobody can say whether 3D is easier or harder than canon.
