# 05 · Cinematic review: continuity audit, shot assessment, edit plan and trailer cuts

*Covers brief deliverables 5, 6, 7 and 12.*

## Status (updated Dec 19, afternoon): three clips received and audited

Brooks sent four files. **Three are distinct; one is a duplicate:**

| File received | md5 (first 12) | Length · format | Identified as | Evidence |
|---|---|---|---|---|
| `runway-274aa6bc.mp4` | `0afc982a14c3` | 45.1 s · 1080×1920 · 24 fps · audio | **A**: *Original compilation* (manifest: 45 s) | filename and length match |
| `runway-untitled.mp4` | `db10f5c19ace` | 15.0 s · 1080×1920 · 24 fps · near-silent audio (−50 LUFS) | **B**: a first-person cairn and notebook clip. *Not* the breakdown | content (below) |
| `runway-untitled.mp4` (second upload) | `7b5ecc682191` | 15.0 s · 1080×1920 · 24 fps · audio | **C**: *Breakdown original*, with the flagged seating flaw | the flaw is visible at 8.3–12.3 s |
| `5C1FF774….mov` | `fcbadb0a5ba2` | 15.0 s · 512×910 · 30 fps · audio | **D: a smaller re-export of C** | SSIM 0.96 against C, identical cut times and loudness. Not used |

**All footage is vertical (9:16).** The edit plan below now treats vertical as the master and 16:9 as the derived version.

**Still not received:** Isolation, Survival, Signal (as separate clips), Director's cut V1, Breakdown clean, Discovery and return, Transmission. (Parts of A may be the Isolation/Survival/Signal generations, but that can't be confirmed from the file.)

**Audio could not be transcribed** (no speech model is reachable from this workspace). Spectrograms (`footage-review/`) show **two short voiced bursts in A at about 35.3–36.4 s and 40.6–41.5 s.** They have gliding harmonics typical of speech, under the radio close-up and the lights shot, followed by a loud steady low tone (about 250–460 Hz) from 42.1 s. **Transcribed by Brooks (Dec 19): "If you can hear this… you are not alone."** That conflicts with canon (A1) twice over. 1530 never addresses the listener (its only voice reads digits once), and the game never confirms that anything is out there. **Keep it out:** A 33.75–37.75 is rejected and A 37.75–42.1 is muted in the rough cut. In the final mix, replace it with the digits voice (06). C's audio is engine and road noise (0–4.2 s), then sharp transients that read as gear, door and handle clicks, plus one harmonic burst at about 11.5–12.2 s, which could be a voice or a squeak.

## B-results. Continuity audit (timestamps from scene detection plus key-frame review)

Evidence: `footage-review/A-keyframes.jpg`, `BC-keyframes.jpg`, contact sheets and `scene-cuts.txt`.

### A · `runway-274aa6bc.mp4` (compilation, 45.1 s)

| In–out (s) | What we see | Issues | Verdict |
|---|---|---|---|
| 0.0–3.5 | Low aerial along a two-track toward a sunlit pass between rock spires | Jagged spires read as canyon country, not Railroad Valley's broad basin-and-range. No Jeep visible | **KEEP** as the opening (best available isolation shot). Replace later with a Great Basin version (08 P6) |
| 3.5–7.3 | The Jeep's side and wheel at dusk; a translucent water jug; from 5.6 s an analog radio on the gravel with its dial reading **1530** | Water is a white plastic jug (B and C use bottles and dark jugs; the game uses green cans). The radio is model 1 of 3 | **TRIM** to 5.4–7.2 for the radio beat (the clean 1530 dial is the best radio shot in the set) |
| 7.3–11.2 | Night, a flashlight on scrub, a small cairn, a distant low light | Spires again. The cairn is design 1 of 3 (small, stacked slabs) | **KEEP** (alternative lights beat) |
| 11.2–15.0 | Wide night, stars, **generated title "RAILROAD VALLEY / NINE LITERS" (garbled)** | Generated lettering (brief: none). Misspelled | **REJECT** |
| 15.0–18.9 | Boots walking toward camera in **daylight**, the Jeep behind | **Night→day jump** after the title. **Khaki trousers and grey boots** (B/C: olive) | **TRIM/REPLACE.** Usable only if placed before the night material |
| 18.9–23.0 | Inside the cab: a hand holds a plastic bottle; it pans to a **digital** dash radio reading "1530 K" | Radio model 2 of 3. A digital readout in a 1990s XJ is plausible but inconsistent | **TRIM.** The hand and bottle insert (18.9–21.0) is usable |
| 23.0–27.4 | Hands at a cairn of pale rocks; an **open notebook lying under the rocks** beside **blue water bottles** | Notebook exposed on the ground (canon: in an ammo can). Cairn design 2 of 3. The bottles fit **Ray's stash** (good) | **KEEP** with a caveat (reads as a stash and logbook) |
| 27.4–30.1 | Blue hour, wide, a tiny figure walking far off | None significant | **KEEP** |
| 30.1–33.75 | The Jeep (accurate orange XJ, roof rack) parked on a track at blue hour, a smooth range behind | The range here is smooth (better). It doesn't match the spires | **KEEP** (the best Jeep shot) |
| 33.75–37.75 | An analog radio close-up, a hand turning a knob, **garbled lettering on the dial ("BRTLUES", "34 l?5")** | Generated typography. Radio model 3 of 3. Possible voice at 35.3–36.4 | **REJECT** (or only a tight 0.5 s on the knob) |
| 37.75–42.1 | Night, a cairn lit by a flashlight, **one** distant low light | Canon is two lights holding station, then one goes out. Possible voice at 40.6–41.5 | **KEEP, muted.** The best lights beat available |
| 42.1–45.1 | Night plate with **generated title "RAILOAD VAILLEY / NINE—THXNEL"** | Generated, misspelled lettering. Loud low tone | **REJECT** |

### B · `runway-untitled.mp4` (md5 db10…, 15.0 s, near-silent)

| In–out (s) | What we see | Issues | Verdict |
|---|---|---|---|
| 0.0–4.0 | First person in the cab: hands take a plastic water bottle; a paper map on the seat | **Black interior** (C: tan). Bottles, not jugs or cans | **TRIM.** Usable as an inventory insert if C's interior isn't intercut |
| 4.0–8.3 | First person walking to a tall cairn at sunset, olive trousers, boots | Cairn design 3 of 3 (rounded river stones). Strong shot | **KEEP** |
| 8.3–12.3 | First person opens a notebook at the cairn (**handwriting illegible**, good), riffles it, closes a black cover | No ammo can (canon). Otherwise excellent | **KEEP** |
| 12.3–15.0 | A hand with the black notebook opens the orange XJ's door | Continuity with the notebook ✓. The cab seen through the window looks light grey (not black) | **KEEP** (the return beat) |

### C · second `runway-untitled.mp4` (md5 7b5e…, 15.0 s), *Breakdown original*

| In–out (s) | What we see | Issues | Verdict |
|---|---|---|---|
| 0.0–4.2 | First person driving a gravel road toward a lone peak at sunset, the hood in frame | Lone conical peak (not Railroad Valley-like, but plausible). Engine audio | **KEEP** |
| 4.2–8.3 | First person: hand on the manual gear shift (olive sleeve, brown boots), **phone in hand at about 6.8 s** | The phone is fine as cinema (see A4) | **TRIM** to 4.4–6.6 (shift only), or keep the phone glance as the "no service" beat |
| 8.3–12.3 | **Third person: a man in a cap, face visible**, in the driver's seat; then a view across the passenger seat (map, jugs) with **an arm reaching in while the camera sits in the driver's seat** | **The manifest's "seating continuity flaw."** Implies a second person. The visible face breaks the first-person convention used in A and B | **REJECT** |
| 12.3–15.0 | Third person: the man walks past the XJ's front (the most accurate Jeep in the set) by a dry-stone ruin | Face visible. The ruin could stand in for the homestead | **REPLACE** (use only if a visible protagonist is adopted throughout) |

### Cross-clip continuity summary

| Anchor | Status |
|---|---|
| Jeep exterior | **Consistent**: orange XJ-type, square lamps (A 30.1–33.75, B 12.3–15.0 and C 12.3–15.0 are the best references) |
| Jeep interior | **Inconsistent**: black (B) vs tan (C) |
| Wardrobe | **Inconsistent**: khaki trousers and grey boots (A 15–18.9) vs olive trousers and brown boots (B, C) |
| Protagonist | **Inconsistent**: first person (A, B, most of C) vs a visible face (C 8.3–15) |
| Water | **Inconsistent**: white jug (A), plastic bottles (A, B), dark jugs (C). None are the game's canteen and green cans |
| Radio | **Inconsistent**: three different radios (A 5.6, A 22.3, A 35.5) |
| Cairn | **Inconsistent**: three designs (A 7.3–11.2, A 23–27.4, B 4–12) |
| Mountains | **Inconsistent**: rock spires (A 0–15), smooth range (A 30–34), a lone cone (C) |
| Lettering | Generated, garbled lettering in A at 11.2–15.0, 33.75–37.75 and 42.1–45.1. **All rejected** |
| Time of day | A jumps night→day at 15.0. Otherwise sunset→blue hour→night can be cut in order |

**The fix for most of this is editorial:** stay in first person, use one radio (A 5.4–7.2), one cairn family (B), the B interior only, and the smooth-range Jeep shot. What needs new shots: **a breakdown moment (the engine dying) without the seating flaw**, **two lights holding station**, and optionally a canteen with green cans. See 08 (P1, P5, plus a breakdown prompt).

## Rough cut v1 (made from the received footage)

`edl-roughcut-v1.csv` + `scripts/roughcut-v1.sh` give a **40.7 s vertical** cut. It uses no paid generation and no rejected shots, and the originals are untouched:

A aerial (0.2–3.4) → C driving (0.3–4.0) → C gear shift (4.4–6.6) → **real game dice roll, FAILURE** (tagged GAMEPLAY) → B walk to the cairn → B notebook → B back at the door → A Jeep at blue hour → A radio at 1530 (5.4–7.2) → A night cairn and the light (**muted**) → titles.
Sound: the original clip audio, a quiet wind bed under the gameplay, the 1530 carrier from 26.3 s, **total silence 29.1–32.5 s**, then the carrier returns low under the title. The cut was rendered here and sent to Brooks. It isn't committed (it's 26 MB of generated footage). Re-render with the script once the footage is in `footage/`.

**What v1 lacks:** an actual engine-dying beat, the two-lights behaviour, the digits voice, and a cut long enough for 60–75 s. Those need the missing manifest clips or new generations.

## Handoff 2 audit and trailer v2 (Dec 19, evening)

ChatGPT's handoff (`RUNWAY-LOG.md`, 33 credits) brought four files:

| File | What it is | Verdict |
|---|---|---|
| Lights composite (5.0 s) | Night ridge, two low lights holding still. A frame-difference check finds exactly one change: the right light goes out between frames 95 and 96 (**4.0 s**) | **Accepted.** Matches canon: two lights hold station, then one goes out |
| Transmission (15 s) | A dash radio tuned to 1530 with amber glow (0–9.5 s), then headlights coming toward camera (10–15 s) | **Not used.** A fourth radio model, a red interior that matches no other shot, slightly garbled display text; the headlights read as a rescue or a pursuer, which the game never shows |
| Breakdown Clean | C 0–8 s at lower resolution, ending on the phone glance | Not new footage. Not used |
| Director's Cut V1 | Cut from A and B; includes the rejected BRTLUES radio dial and a typeset end card | Not new footage. Not used |

**Both breakdown generations failed continuity** (RUNWAY-LOG), so **the breakdown is made in the edit.** C's own drive (2.60–3.75 s) slows in three speed steps (0.75×, 0.45×, 0.25×), then holds a frame for 0.9 s (3.5 s in all, `derived/breakdown-coast.mp4`). The sound does the rest: the engine misfires three times, dies on the held frame, cooling metal ticks, then two starter cranks under the gear-shift hand don't catch. The picture never shows anything mechanical, so there is nothing to contradict.

**Trailer v2:** `edl-trailer-v2.csv` + `scripts/trailer-v2.sh` (sound: `scripts/trailer_v2_audio.py`), **50.8 s vertical**, all source audio muted, every sound synthesized and timed from the EDL:

A aerial → C drive → **breakdown coast** → C gear shift, no catch → black → **the Prospector d10 rolls a 2** (3D dice, impacts synced to the render) → real game FAILURE (tagged GAMEPLAY) → B walk (the last die impact becomes the first footstep) → B notebook, with Ray's line typeset: *04/2003 — 1530 again.* → B door → A Jeep at blue hour → A radio at 1530 (static, then the carrier) → **lights composite in total silence** (digital zero, 33.0–37.05 s), a low pulse as the light goes out, a machine burst, the carrier → cards.

Checks run on the export: a still from every shot (one Jeep, one radio, one cairn family, first person throughout, no generated lettering beyond the accepted 1530 dial); the light goes out at 37.08 s, one frame after the pulse starts; the gap measures pure silence; loudness −16 LUFS integrated, peak below −0.8 dBFS. The export isn't committed (generated footage); re-render with the script.

**Revision (Dec 19, late):** Brooks found the radio too harsh. The 1530 carrier is now a faint, drifting whistle around 560 Hz buried in hiss, with slow skywave fading and nothing above about 1.6 kHz. It sits roughly 15 dB under the dice. Wind and engine were rebalanced to match.

**The digits:** the game never prints the twelve digits, but they lead to the hidden vehicle at 38.3740, −115.8760, which fits "six and six" exactly: **3 8 3 7 4 0 · 1 1 5 8 7 6**, about 13 km west under the Pancake Range, as the text says.

**The digits voice (in, Dec 19):** ChatGPT sent three takes. Take 01 is used: twelve words, a 1.06 s pause after the sixth, nothing else, median pitch about 180 Hz. It starts 0.6 s after the light goes out, made to sound like distant AM by `trailer_v2_audio.py` (telephone band, gentle drive, slow fading, hiss), with the carrier faint beneath. The take stays out of git: `RV_VOICE=path/to/take.wav scripts/trailer-v2.sh`.

**The walk fixed (Dec 19):** Brooks saw the walk to the cairn as a squat-walk: the camera is at knee height and the legs swing in huge from the corners. Frame by frame, the cairn also changes shape halfway (a tall stack, then a wide pile, with a glowing dust ghost). The cut now uses only B 5.9–8.0, where the cairn holds one shape, pushed in 1.5x from the top and slowed to 0.8x (`derived/walk-punch.mp4`). **Trailer v3 is 49.6 s.** The sound follows the EDL, so the gap, pulse and voice moved with it (checked: light out 35.81 s, pulse 35.82 s, gap pure silence, voice 36.42–45.29 s).

**The cuts (Dec 19):** one sound script now serves every cut, finding shots by what they are (`RV_EDL`).
- `edl-trailer-v2.csv`: full, 49.6 s, vertical and 16:9 (vertical shots sit on a soft blur of themselves; the gameplay label moves below the game text).
- `edl-trailer-30.csv`: 30.9 s. The title and end cards carry the whole digits read; the script refuses to cut a read short.
- `edl-trailer-15.csv`: 15.4 s teaser. The engine dies, the roll, the radio, the gap, the light goes out. No voice, because twelve digits don't fit and canon reads them whole.
- Checked in all four: the light goes out on the pulse's frame, and the gap is pure silence.

**Gameplay shot re-captured with the 3D dice (Dec 19):** the game now rolls the copper d10, so the old flat-die capture would contradict it. `reference/gameplay-diagnose-fail-3d-vertical.mp4` is the real original game (`capture-dice.mjs`, `RV_GL=1`). The one roll was set to land on 2 with `RV_FACE=2`, to match the film die. Everything else is the game: 2 + 5 = 7 against DC 8, FAILURE.

**Canon notes:** the only voice is the digits, read once after the gap; the radio shot sits after blue hour, so 1530 is heard at night, as in the game; the notebook line is Ray's own log; the gameplay shot is labelled.

## A. Canon check of the proposed story (complete)

The proposed sequence: aerial isolation → solo driver breaks down → failed ignition, no service → inventories water, sees a cairn → investigates → finds Ray's logbook → back at the Jeep before dark → the radio crackles with "Don't follow the lights" → distant lights → unresolved.

| # | Story beat | Canon (see 02) | Verdict |
|---|---|---|---|
| A1 | **Radio voice: "Don't follow the lights"** | 1530 is a carrier. **Its only voice, heard once, is a woman reading twelve digits in the eleven-second gap** ("six of them, then six more"). It never speaks *to* the listener, never warns and never mentions lights. Lights reach the radio only as a *caller on the 1200 kHz talk station* | **Conflicts with canon. Replace.** The canon version is *better*: the carrier → the gap → a calm woman's voice reading digits ("…four, one, seven… six, zero, two…"), then the carrier again. A warning explains too much; a string of numbers explains nothing and is far stranger. Words about lights belong to a faint talk-radio caller *while tuning past 1200*. If the Transmission clip's audio has the warning, mute it and lay new radio audio over it |
| A2 | Breakdown time | The Jeep stops at **14:30** | Afternoon light at the breakdown. The progression from afternoon to night is correct |
| A3 | Failed ignition | Five possible faults, two unfixable. The battery also runs the radio and the starter needs charge | Keep. One shot of the key turning and nothing catching is enough. Don't show a specific part failing |
| A4 | "No service" phone | **Not in the game as an item or mechanic.** The original mentions a phone once, in passing (at the Grant Range saddle: "High enough that a phone might find something"). The 3D builds never do | Allowed as cinema, and the saddle line even supports it, but it adds a device the game never uses. Keep it to one glance, or cut it. The radio is the device that matters |
| A5 | Inventories water | Middle traveller: 9 L. In 3D: a 1 L canteen plus reserve in green cans | Show **nine litres you can count**: canteen plus cans. That's the title |
| A6 | The cairn and the logbook | The logbook belongs to a **geocache, an ammo can under the cairn** that someone else placed. Ray signed it 2001–2004 | Show the **ammo can** under the rocks, and the logbook inside it. Your hero art already gets this right. Ray didn't build the cairn |
| A7 | Logbook pages | No generated typography (brief) | Pages are shown **illegible or out of focus**. Any readable line is added in the edit, set in a real font, from the game's own text (e.g. *"04/2003 — 1530 again."*) |
| A8 | Back before dark | Sensible survival play (walk in the cool, shade in the heat) | Keep. It also teaches the game's logic |
| A9 | Distant lights | Canon: **two lights, low, over the south end, holding station; no strobes, no closing; after about four minutes one goes out.** Night only, and only after the player is into the mystery | Use exactly this behaviour. **No beams, no movement toward the camera, no craft.** "There is always a working explanation." |
| A10 | Ending | The corridor is never explained | End on the lights *or* a light under the lid. Never on anything that explains either |
| A11 | Protagonist | The player character is unnamed and alone. **Ray is never seen alive** | Correct. No second person on screen, ever. No back-seat shots (brief) |

## B. Continuity audit procedure (for the clips still to come)

For each clip, one row per shot, with timestamps from `_ingest/<clip>.scenes.txt`:

| Clip | In | Out | Shot (what we see) | Jeep: color, lamps, grille, damage, door side | Wardrobe: boots, olive trousers, hands | Props: canteen, cans, ammo can, logbook, radio | Light: sun direction, time | Screen direction | Issues | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|

**Continuity anchors to check every shot against:**
- **Jeep:** burnt orange, a 1990s Cherokee XJ type, square lamps, hood up after the breakdown, parked heading the same way all film. The 3D game's Jeep is the reference for color and shape.
- **Wardrobe:** the same boots, olive trousers and hands. No visible face, or the same face every time.
- **Props:** the canteen and green cans stay where they were put. The ammo can is under the cairn. The radio is the same model and the dial reads **1530**.
- **Geography:** the playa, with the Grant Range to the east and the Pancake Range to the west. Keep the mountains on the same side of frame for the same direction of look.
- **Light:** 14:30 high sun, then late gold, dusk, night. Shadows must not jump direction between shots meant to be minutes apart.
- **Generated-video tells:** morphing hands, changing tyre or grille counts, text artefacts, the camera passing through solid objects, a second person appearing.

**Verdicts:**
- **KEEP:** works as cut.
- **TRIM:** usable once the flaw is cut out (state the in and out points).
- **REPLACE:** the beat is needed, but this clip can't serve it, so cover it with an insert, a gameplay capture or a new generation (08).
- **REJECT:** can't be used, and the beat is covered elsewhere.

**Provisional calls from the manifest alone** (to confirm on viewing):
- *Breakdown original* → **REJECT** in favour of *Breakdown clean*, given the flagged seating flaw.
- *Discovery and return* → **verify it finished rendering** before planning around it.
- *Transmission* → **TRIM or mute** if its audio has the A1 voice line.

## C. Master edit plan, 60–75 s reveal (slots, not timestamps yet)

Slot timings are targets. Sources marked *cine* are generated concept footage; *game* is real gameplay. Fill the in and out points from section B into `scripts/edl-template.csv`, which `scripts/assemble.sh` cuts from.

| # | Time | Beat | Source (candidate) | Audio |
|---|---|---|---|---|
| 1 | 0:00–0:06 | Aerial: one orange Jeep on a two-track across a huge valley | cine: Isolation | wind, no music |
| 2 | 0:06–0:12 | The engine dies. The key turns. Nothing | cine: Breakdown clean | engine cut, ticking metal, silence |
| 3 | 0:12–0:16 | **Game:** "Who knows you came out here?" Three cards, one chosen: YOU TOLD NOBODY | game: original, captured | a card click |
| 4 | 0:16–0:22 | Water counted: a canteen and green cans. "9 L" | cine: Survival, or an insert | water slosh |
| 5 | 0:22–0:27 | **Game:** a dice roll, "DIAGNOSE (MECHANICAL) — d10 +5 vs DC 8 · FAILURE" | game: `reference/gameplay-diagnose-fail.mp4` (real) | the game's die sound |
| 6 | 0:27–0:36 | A cairn in the distance, the walk, the ammo can under the rocks | cine: Discovery | gravel footsteps, wind |
| 7 | 0:36–0:42 | The logbook opens. Edit text: *"Carrier on 1530. No modulation, no ID."* | cine insert + typeset text | page, wind drops |
| 8 | 0:42–0:48 | Back at the Jeep, dusk, hood up | cine: Discovery and return | footsteps slow, first cricket |
| 9 | 0:48–0:56 | The radio dial to 1530. The carrier. **The gap** | cine: Transmission (muted or relaid) or the 3D dial | carrier tone, a **hard cut to silence**, then in the silence a woman's voice reading a few digits, then the carrier |
| 10 | 0:56–1:03 | Two low lights over the south end, holding. One goes out | cine: Signal | silence, a low drone |
| 11 | 1:03–1:08 | Title: RAILROAD VALLEY / NINE LITRES — THE SIGNAL | typeset in ffmpeg | the carrier returns, low |
| 12 | 1:08–1:12 | Tagline and card: *Nine litres. One signal. Every roll matters.* / CONCEPT TRAILER · IN DEVELOPMENT / BROOKSGROVES.COM | typeset | silence |

**Labelling** (brief: distinguish concept from gameplay): game shots carry a small corner tag **GAMEPLAY · ORIGINAL BROWSER GAME**. The end card says **"Concept footage. Not representative of final gameplay."**

## D. The 30-second social cut (vertical 9:16 and 16:9)

1 (0–3) · 2 (3–6) · 3 (6–9) · 5 (9–13, the dice roll is the hook) · 6/7 (13–19) · 9 (19–25, with the gap) · 10 (25–28) · title and URL (28–30).
Burned-in captions for the silent autoplay: "Your Jeep won't start." / "Nobody knows you're here." / "Nine litres." / "Something is transmitting on 1530."

## E. The 15-second teaser

Black, then the carrier tone (0–2) → the aerial (2–5) → the dice roll FAILURE (5–8) → the dial at 1530 and **the gap: hard silence** (8–12) → title and "Every roll matters." (12–15).

## F. Title typography (no generated lettering)

Set in the edit with real fonts, both open-licensed and already used on the site: **Playfair Display** (titles, spaced caps) and **DM Mono** (labels). Cream `#F2E8D5` on black, with the thin orange rule from the hero art (`#C4552D`). `assemble.sh` renders all cards with `drawtext`, so nothing is generated.
