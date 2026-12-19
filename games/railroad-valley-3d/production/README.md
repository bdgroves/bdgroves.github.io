# Railroad Valley — Nine Litres · production folder

*Game, story and cinematic production in one place. Start with **09-HANDOFF**.*

| # | Document | Brief deliverable |
|---|---|---|
| — | [CLAUDE_REVIEW.md](CLAUDE_REVIEW.md) | The brief and asset manifest (from ChatGPT, Dec 19) |
| 01 | [Repository and architecture](01-ARCHITECTURE.md) | 1 |
| 02 | [Verified mechanics and narrative bible](02-MECHANICS-AND-NARRATIVE-BIBLE.md) | 2 |
| 03 | [Original vs 3D, and six decisions for Brooks](03-ORIGINAL-VS-3D.md) | 3 |
| 04 | [Prioritized roadmap](04-ROADMAP.md) | 4 |
| 05 | [Cinematic review: canon check, continuity procedure, edit plan, 15/30/60–75 s cuts](05-CINEMATIC-REVIEW.md) | 5, 6, 7, 12 |
| 06 | [Sound design](06-SOUND-DESIGN.md) | 8 |
| 07 | [Real dice and gameplay in the trailer](07-GAMEPLAY-IN-TRAILER.md) | 9 |
| 08 | [Prompts for genuinely missing shots (don't run until audited)](08-MISSING-SHOT-PROMPTS.md) | 10 |
| 09 | [Handoff for ChatGPT, Runway and Brooks](09-HANDOFF.md) | 13 |
| — | [scripts/](scripts/): `capture-dice.mjs`, `ingest.sh`, `assemble.sh`, `edl-template.csv` | 11 |
| — | [reference/](reference/): real gameplay captures from the original game (16:9 and vertical) | 9 |
| — | [footage-review/](footage-review/): contact sheets, key frames, spectrograms and scene cuts for the received clips | 5, 6 |
| — | [edl-roughcut-v1.csv](edl-roughcut-v1.csv): the rough cut's edit list | 7 |

**Decisions made Dec 19:** see the table at the top of 03. All six are built into the 3D builds.

## The five findings that matter most

1. **The 3D builds roll dice but never show them.** The tabletop identity is invisible in the version people see first.
2. **The 3D map reaches 14 of the original's 37 places.** The only road is the south two-track, so there's no walking out to US-6, and no adit.
3. **The 3D builds quietly changed canon:** "who knows you came out here" is **rolled instead of chosen**, every traveller gets 9 L (the original has 8/9/15), drinking heals thirst damage, and the radio is cheaper and 1530 can be heard by day.
4. **The original has no balance harness,** so nobody can yet show whether 3D is easier or harder than the game it adapts.
5. **The trailer's radio warning, "Don't follow the lights", contradicts canon:** the only voice ever heard on 1530 reads twelve digits once, and lights reach the radio only through the 1200 kHz talk show. The lights themselves are canon, and the canon version is stranger and better (05 §A).

**Trailer v2 (Dec 19, evening):** 50.8 s vertical with the 3D Prospector d10, an editorial breakdown and the accepted lights composite, built by `scripts/trailer-v2.sh` from `edl-trailer-v2.csv` (05, *Handoff 2 audit*).

**Footage status (Dec 19):** three clips audited, with timestamped verdicts in 05 §B-results and evidence in [footage-review/](footage-review/). Rough cut v1 is 40.7 s vertical (`edl-roughcut-v1.csv`, `scripts/roughcut-v1.sh`). Handoff 2 brought the lights composite (accepted), Transmission (not used), Breakdown clean and Director's cut V1 (no new footage); Discovery and return is B. Isolation/Survival/Signal never arrived as separate clips.
