# 05 · Cinematic review: continuity audit, shot assessment, edit plan and trailer cuts

*Covers brief deliverables 5, 6, 7 and 12.*

## Status: the footage has not been reviewed, because none was available

On Dec 19 none of the MP4s in the asset manifest (`CLAUDE_REVIEW.md`) were in the repository, in Brooks's Google Drive (searched by title and video type), or attached to recent email. **This document contains no observations about any frame of the generated footage.** The timestamped continuity audit and the KEEP/TRIM/REPLACE/REJECT verdicts are written as a procedure and a set of fields, ready to fill the moment the files arrive. Section A *is* complete: it checks the proposed story against game canon, which doesn't need the footage.

| Manifest asset | Inspected? | What's known only from the manifest |
|---|---|---|
| Isolation (Runway `1a300e03…`) | No, file not supplied | "Generated" |
| Survival (`90da2c2e…`) | No | "Generated" |
| Signal (`5d3d3b4d…`) | No | "Generated" |
| Original compilation `runway-274aa6bc.mp4` | No | 45 s |
| Director's cut V1 `Railroad_Valley_Directors_Cut.mp4` | No | 38.6 s |
| Breakdown original `runway-untitled.mp4` | No | flagged "seating continuity flaw" |
| Breakdown clean `Railroad_Valley_Breakdown_Clean.mp4` | No | 8 s, trimmed |
| Discovery and return (`f256cddc…`) | No | "last checked 98%": **may never have finished rendering** |
| Transmission (`61309622…`) | No | completed, 15 s, **has audio**: check what the audio says (A1 below) |

**To unblock:** put the files in `production/footage/` (see 09 for the repo-size options), then run `scripts/ingest.sh`. It writes probe data, scene cuts, a contact sheet per clip and loudness numbers to `production/footage/_ingest/`. Then the audit below can be filled in with real timestamps.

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

## B. Continuity audit procedure (fill in once footage arrives)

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
