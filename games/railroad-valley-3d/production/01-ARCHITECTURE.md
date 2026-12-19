# 01 · Repository and architecture assessment

*Railroad Valley — Nine Litres · production review · December 19, 2026 · reviewed at commit `22a0f8fe` (plus this review's own commit)*

Everything here was read from the repository or measured by running it. Where something could not be checked, it says so.

## What exists: four playable versions

| Version | Entry point | Code | Save key | Status |
|---|---|---|---|---|
| **Original text game**, "Nine Litres" | `games/railroad-valley.html` | One 178 KB file on the shared engine (`games/engine.js`, 20 KB). Leaflet map with USGS topo tiles | `bg_save_stay-with-the-vehicle` (engine) | Finished. Canon for mechanics and story |
| **Stage 5**, 3D landscape | `games/railroad-valley-3d/index.html` | `src/main.js`, `story.js` (43 KB), `terrain.js`, `jeep.js`, `desert.js`, `landmarks.js`, `night.js` | its own | Preserved as is |
| **Stage 6.1**, The Signal | `.../signal.html` | `signal-main.js`, `signal-story.js` (55 KB), `signal-props.js` | `railroad.valley.signal.1` | Linked from the games page as "Play in 3D" |
| **On Foot 7.1** | `.../field.html` | `field-main.js` (18 KB), `field-story.js` (57 KB), `field-jeep.js`, `field-props.js`, `field-route.js`, `field-trail.js` | `railroad.valley.signal.field.1` | Newest. Not yet linked from the games page |

Shared assets in `railroad-valley-3d/`: `assets/` (9.3 MB): DEM tiles (`dem-*.u16.gz`), NAIP imagery (`naip-*.webp`), Poly Haven surface textures, `terrain.json`. `vendor/` (4.6 MB): Three.js and addons. Tests: `signal-tests.mjs` (17 checks) and `field-tests.mjs` (22 checks), each with 3,000 scripted survival trials. Both pass as of this review (rerun Dec 19).

## How it is built

- **No build step.** Plain ES modules served by GitHub Pages. That's a strength for a hobby studio: anyone can open the files, and nothing rots in a toolchain. It also means no minifying, no asset pipeline and no code splitting, and the folder carries about 14 MB of terrain, imagery and libraries that the 3D pages draw on.
- **Story logic is forked, not shared.** `story.js`, `signal-story.js` and `field-story.js` are three copies of the same survival engine, 635 to 800 lines each. Each was itself ported by hand from `railroad-valley.html`. The water, heat, rescue and Clarity formulas are duplicated four times. Section 03 shows they have already drifted apart (starting water, radio cost, a new hydration buffer).
- **Rendering and rules are mixed.** The 3D story files build DOM menus directly and call the survival model inline. There is no single module that just *is* the rules and could be tested or run headless on its own.
- **Tests exist and are good,** but they test the 3D copies. The original game has a standing dice audit (`tools/audit-dice.js`, which reports no impossible or auto-passing checks across the five dice games) but no survival-trial harness. So the original's balance claim (a nobody-knows player who follows Ray's logbook survives about 4 in 7) **cannot be reproduced from the repository today.**
- **Randomness** is `Math.random()` throughout. The test harness seeds its own trials. The live games can't replay a given trip, which matters for the trailer (you can't reproduce a good run on demand) and for bug reports.

## What works

- The original is a complete, coherent game: real coordinates, a clear survival model, a mystery that pays the survival system (Ray's water), honest odds on every button, and six endings.
- The 3D work proves the place: real 3DEP terrain and NAIP imagery at true scale, a believable sun and sky cycle, walkable distances, and a Jeep that reads as a Jeep.
- The developers wrote down their limits. DEVELOPMENT-NOTES and ON-FOOT both say plainly what isn't done.

## What is weak, in order of risk

1. **Three diverging copies of the rules.** Every new edition forks the story file again. That's how the 9 L change and the cheaper radio crept in. Without one shared rules module, the "Do not silently replace original mechanics" instruction can't be enforced.
2. **The tabletop layer is invisible in 3D.** The 3D builds roll real dice under the hood but never show a die. See 03.
3. **Heavy first load.** Terrain, imagery and Three.js come to about 14 MB in the folder, with no loading strategy beyond a progress bar. It's fine on desktop Wi-Fi and painful on a phone in the field.
4. **The original has no balance harness,** so nobody can say whether a 3D change makes the game easier or harder than the canon.
5. **No reproducible runs** (no seed in the URL), which blocks trailer capture of a specific trip and makes playtest bugs hard to replay.

## Recommendation in one line

Extract one `rules/` module from `railroad-valley.html`, with no DOM, seedable and covered by the existing tests. Make every edition, including a future native one, a view on top of it. Do that before adding any more content.
