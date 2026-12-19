# Railroad Valley — Nine Litres
## Development checkpoint: Stage 6.1 — The Signal

**19 December 2026 · Brooks Groves · Status: playable vertical slice / ready for playtesting**

- [Play The Signal](https://brooksgroves.com/games/railroad-valley-3d/signal.html?v=6.1)
- [Previous Stage 5 landscape and story build](https://brooksgroves.com/games/railroad-valley-3d/)
- [Original text RPG](https://brooksgroves.com/games/railroad-valley.html)
- [The development story](THE-SIGNAL.md)
- [Stage 6 instructions and technical notes](SIGNAL-README.txt)
- [Regression and simulation results](signal-test-results.txt)

This is our stopping point, not our final release. We now have a playable adaptation of the original story with a navigable 3D landscape, a survival ruleset, and an explorable underground chapter. The next job is to make that game coherent, convincing and dependable before expanding its scope.

## 1. What we set out to build

The premise is deliberately simple: a Jeep breaks down in Railroad Valley, Nevada, twelve kilometres from a cairn maintained by the daughter of a missing lineman. The player has nine litres of water. They must decide whether to stay with the vehicle, travel, seek shade, spend battery power, or pursue evidence left by Raymond Hollis (R.H.). The mystery is an incentive to explore, but the physical problem never goes away.

The project's distinctive ingredients are:

- A real geographic setting, using elevation and aerial imagery rather than a randomly generated desert.
- The judgment and consequences of a survival RPG, with meaningful knowledge, time, heat, shade, effort, water and rescue states.
- An original story about ordinary people, a mysterious signal and places that do not readily explain themselves.
- The gradual movement from a plausible desert survival situation into strange, art-filled and ambiguous spaces.
- An immersive first-person experience that should eventually feel closer to visiting a real place than playing a landscape demo.

## 2. What is actually in the current build

| Area | Completed at this checkpoint |
|---|---|
| Geographic setting | The Stage 5 terrain pipeline is retained: USGS 3DEP elevation, USDA NAIP imagery, UTM Zone 11N coordinates, multiple terrain resolutions and local surface detail. |
| Landscape | Nearly 30 km of walkable terrain, an 8 km central higher-detail area, mountains, vegetation, rocks, windmills, a homestead, stock water, a headframe, daylight/night and a flashlight. |
| Vehicle | A detailed procedural Jeep with modeled glazing, interior, suspension, hardware, tires and weathering. It remains a broken-down vehicle, not a drivable simulation. |
| Walking | First-person keyboard movement and touch joystick/drag controls. Story mode is no longer restricted to a 45 m local inspection radius; walking consumes game time and water. Long journeys can still use timed Travel actions. |
| Survival | The three randomized knowledge states, heat, shade, effort, water use, dehydration, battery, Clarity and rescue logic. Ended trips stop advancing. |
| Inventory | Every new Stage 6 trip begins with 9 L: 1 L in the canteen and 8 L in spare containers. The total carrying capacity is 22 L. Drinking, automatic consumption, finite hydration buffer/debt, retained source remainders, and a brief canteen animation are implemented. These are simulation rules, not real-world hydration guidance. |
| Radio | AM tuning from 530 to 1710 kHz in 10 kHz increments, static and a time-compressed 1530 carrier sample. Listening costs five simulated minutes and 1% of the starter battery; the original clue progression remains important. |
| Clarity | Three visual conditions and changes in synthesized radio audio, tied to the survival state. Numerical readings remain dependable. |
| Ray's story | The cairn can be reached, the three logbook sections read, Dana's card discovered, the batteries inspected and the signal, sensor, truck and notebook clue chain followed. Randomized stashes can reward attention to Ray's habits. |
| Below the playa | A gated shaft descent, a walkable corridor, cable trays, maintenance bay, working standpipe, desk, clipboard, inactive maintenance cart, approximately 60 m of bottle artwork, folded jacket and last notebook. The northern corridor remains unexplained. |
| Persistence | A separate Stage 6 local save key stores trip state and player position. The previous Stage 5 entry point and its saves were left intact. |
| Stage 6.1 performance | Starts at a modest rendering resolution, freezes the costly graphics loop behind story dialogs, reduces stationary redraw frequency and improves the water can geometry. |

The underground corridor and its artwork are original procedural interpretations, not scans of real infrastructure. The real terrain does **not** imply that the game's story locations, water resources, structures or routes are real.

### Geographic and technical provenance

The Stage 5 README records the source and licensing particulars. The Jeep origin is 38.3180 N, 115.7450 W; the 3D coordinate system is metres in WGS84 / UTM Zone 11N, east +X and north -Z. Elevation grids have nominal sampling spaces of 7.8125, 31.25 and 62.5 m; those values describe game data sampling, not verified survey accuracy. NAIP imagery covers near, core and far scales. Poly Haven CC0 surface textures and Three.js MIT-licensed code are attributed in [README.txt](README.txt).

Stage 6 reuses these assets rather than fetching new terrain at runtime. The game remains a static browser application, written in JavaScript with Three.js, with no required API key or runtime GIS service. WebGPU is attempted on supported browsers, and WebGL 2 is the fallback. An HTTP server is needed for local testing; do not open the HTML through file://.

## 3. What went well

- **We preserved a working version.** New Stage 6 files sit beside (rather than replace) Stage 5. The unchanged original entry file was verified against its prior Git blob. We can compare the builds and return to the old one.
- **The GIS pipeline pays off.** We have a consistent geographic framework, real elevation, photographic context and metric units on which to place fictional scenes. This gives us a better starting point than an artificially generated world.
- **Water is becoming an actual game system.** It is not simply a HUD number. It has finite containers, resource transfer, consumption, a visible drink and a relationship to the player's ability to interpret what they see.
- **The radio gives the mystery a physical presence.** The frequency, recurring carrier and silence are observable, and listening has a cost. It also creates reasons to remain at the Jeep.
- **The original story can be explored, not just read.** We recovered the existing narrative and put spatial scenes beneath the playa rather than inventing a new conspiracy or changing the ending.
- **We tested the underlying rules.** The same survival logic supports regression checks and seeded experiments. This exposed meaningful differences among decisions, rather than relying on impressions from a single playthrough.
- **We found a genuine performance problem.** During a live WebGL browser smoke test, the terrain and Jeep appeared and the story opening was displayed, but the next dialog interaction timed out. Rendering was continuing behind the modal. Stage 6.1 addresses that specific problem; it is a good example of why testing on a real rendered build matters.

## 4. What the tests say — and what they do not say

Run the committed regression and simulation suite locally from this directory:

```sh
node signal-tests.mjs
```

The current checkpoint records **17/17 regression checks passed** and **3,000 seeded exploratory runs** (500 per cell). Checks cover water conservation and capacity, drinking and Clarity, time, death, rescue, stash uniqueness, radio clue progression, walking beyond the old limit, the cairn, entry below the playa and the gallery/last notebook. Story interaction checks use a lightweight DOM fixture invoking the actual story callbacks. A separate local smoke check constructed the actual Three.js scene geometry and checked the corridor/bay collision boundaries.

| Who knows where you went? | Stay with Jeep | Tested cairn-and-water route |
|---|---:|---:|
| Nobody | 0/500 (0.0%) | 186/500 (37.2%) |
| Eventually / somebody might know | 347/500 (69.4%) | 185/500 (37.0%) |
| Soon / somebody will search | 490/500 (98.0%) | 171/500 (34.2%) |

These results suggest that the randomized knowledge state actually changes the tradeoff: waiting at the Jeep pays off when a search is likely but cannot work through the search mechanic when nobody knows. Following a route can make sense in the latter case. The table describes these specific scripted strategies, not optimal survival odds.

**Do not confuse this with the original full 37-node benchmark.** The 3D adaptation uses fewer locations and direct/approximate travel legs. The original design goal for a nobody-knows player following the logbook was roughly 4/7 survival (57%); ignoring Ray's stashes was intended to be far more dangerous. The tested Stage 6 cairn-route rate of 37.2% is not that benchmark and does not demonstrate that the target has been met. We need a like-for-like benchmark with a complete route model, clearly specified policies, repeatable seeds and independent measurements before tuning probabilities to hit a number.

**Deployment vs. verification:** GitHub Pages served Stage 6 and the live WebGL smoke test showed the desert/Jeep and opening narrative. Stage 6.1's HTML entry was subsequently verified on the public site, referencing the updated script. The 17 checks were rerun after the patch, but a complete rendered Stage 6.1 playthrough, WebGPU parity, audio on iOS and physical iPad testing are still outstanding. The geometry test is not a visual-quality or frame-rate test.

## 5. What needs work — in order

The priority for the next session is **quality and playtesting, not another large feature addition**.

### P0 — establish that the game works as a game

- [ ] On iPad Safari (portrait and landscape), play a fresh trip through the introduction, walk away from the Jeep, turn, open and close each dialog, drink, listen to 1530, save, reload and resume.
- [ ] Repeat on desktop WebGL 2 and, where available, WebGPU; test keyboard/mouse, touch, focus loss, orientation changes, fullscreen/hide UI, audio start and mute.
- [ ] Walk to or take a timed travel leg to the cairn, read all three sections, follow the evidence below the playa, refill at the standpipe, read the notebook and return to the surface. Verify that the route is discoverable without reading source code.
- [ ] Verify all three knowledge states, a rescue, a death, a failed endurance check, a dry water source, partial refill and save/load in the middle of the underground chapter. Confirm no time advances while menus are open or when the player isn't making a time-advancing action.
- [ ] Resolve rough movement, terrain seams, inaccurate collisions and interaction ranges. Check that hidden discoveries cannot be reached or identified by abusing free walk or save state.
- [ ] Collect actual frame times, memory, initial loading time, touch latency, audio behavior and thermal observations. Confirm the 6.1 modal-rendering fix under real conditions before claiming it solved iPad performance.

Acceptance: the full story loop is playable in both target browsers; there are no blocking UI errors, no accidental negative supplies, and no unearned clues or rescues. Log device/browser, mode, seed or saved state, reproduction steps and severity for each issue.

### P1 — restore the full survival design

- [ ] Recover the original 37-node geographic network, edge audit and survival harness. Review each leg against actual coordinates, terrain, distance, elevation and accessible approaches rather than treating straight-line links as roads.
- [ ] Make free walking and timed travel share one consistent route, movement-cost and encounter model. Review shade, heat, terrain pace and climb penalties, death checks, search timing and rescue chances.
- [ ] Preserve finite, persistent stashes and water sources, container capacity and consistent conditions on reload. Audit all resource transfers with conservation tests and explicit save versions.
- [ ] Define the original strategies (stay, ignore stashes, follow the logbook) precisely and run equal-size seeded trials for each knowledge state. Compare with the original targets only after restoring equivalent route coverage.
- [ ] Improve feedback: enough information to make informed decisions, no fabricated numeric readings when Clarity is low, and no convenient supply or rescue that undermines the game's premise.

### P2 — make the world feel like a photograph you can enter

- [ ] Improve the broken Jeep, water containers, wheels, dust, trail details and desert vegetation with licensed or original high-quality assets; maintain the weathered Great Basin aesthetic.
- [ ] Improve material realism: physical scale, UV mapping, surface normals, roughness, shadow transitions, realistic atmosphere, long golden-hour shadows, nighttime visibility and heat shimmer.
- [ ] Refine terrain fidelity near the player with appropriate level of detail and asset streaming. Audit the distant skyline and use the actual source metadata, with a reproducible map/data processing notebook or script.
- [ ] Design the underground as a place somebody built and maintained, not a generic science-fiction dungeon. Upgrade concrete, fluorescent spill, ducts, metalwork, fittings, sediment, cable trays and handmade bottle bases. Give individual discoveries enough space and light to be readable.
- [ ] Prioritize low-cost visual gains and measure performance after each change. A realistic-looking game that cannot run on the intended device is not a successful build.

### P3 — deepen story, interactions and sound

- [ ] Make the radio a diegetic object: believable dial/knob, battery drain, intermittent reception, positional or directional sound and an accessible text transcript. Verify the original 1530 cycle and progression before adding new transmissions.
- [ ] Design sound layers for wind, footfalls on different ground, vehicle rattles, darkness, ventilation and underground acoustics. Distortion should follow Clarity, not arbitrary horror cues. Keep a mute option and don't require audio to solve the game.
- [ ] Turn written inspections into physical scenes with interaction prompts, readable notes, objects that can be turned over, water transfer and a more convincing drinking animation. Avoid giant menus when a small environmental action would do.
- [ ] Give the cairn, Ray's truck, sensor, lid, notebook and bottle work distinct visual identities. Make their ordering meaningful without putting a glowing waypoint on every secret.
- [ ] Consider an autonomous maintenance robot only after the core route works. If added, it should have a plausible function, restrained movement/mechanical audio and a narrative role. The existing cart is scenery, not an AI character or enemy.

## 6. What we would like to build eventually

This is the wishlist, not a commitment for the next build.

| Goal | Direction |
|---|---|
| A genuinely immersive valley | High-detail, streamed terrain, realistic local materials, weather and day/night atmosphere; preserve real geography as the foundation. |
| More physical interaction | Jeep interior, radio controls, water containers, gear, tent/shade and readable artifacts; vehicle repair only if consistent with the survival premise. |
| A larger RPG | Complete original node/edge network, replayable knowledge and route choices, encounters, outcomes and an understandable journal. |
| A compelling underground adventure | More believable, original environmental art, physical evidence and acoustic storytelling, with the sense of an unseen purpose. |
| A distinct cinematic identity | Reference photography and our own original art direction, not copies of another game's characters, levels or assets. |
| Broader platforms | Browser/iPad remains important; optional native desktop build if the realism and simulation benefits justify a separate engineering effort. |

## 7. More power — technical direction and resource decisions

The original lightweight browser architecture has let us move quickly. But increasingly photorealistic rendering, more geometry, higher-resolution textures, larger terrain, audio and more extensive simulations demand more computing resources **and** more development/testing time.

Before buying hardware, choosing C++, or moving the whole project to a new engine, establish a profile of the current build:

1. **Baseline:** record actual target device GPU/browser behavior and pin a reproducible Stage 6.1 baseline.
2. **Budget:** set a frame-time target (for example, a stable 30 fps is a reasonable initial goal on supported tablets), memory/texture limits and a loading-time target. These are proposed targets, not measured results.
3. **Optimize:** LOD, instancing, material batching, limited active lights/shadows, culling, asset compression/streaming, lazy scene initialization, resolution scaling and bounded simulation updates. Profile each change rather than guessing.
4. **Build in layers:** keep the simulation and story rules separable from rendering. A headless rules engine and auditable geographic data should survive a renderer change.
5. **Evaluate rather than rewrite:** compare the browser path with a narrowly scoped desktop-native rendering experiment (e.g. a performant native engine or C++/WebAssembly where appropriate). Use the same one-square-kilometre terrain, Jeep, water prop and corridor scene to compare fidelity, performance, deployment complexity and tooling.
6. **Ship thoughtfully:** the existing website is a large multi-project repository. Stage 6 and the 6.1 fix required full Pages rebuilds; avoid unnecessary deployments, test locally or in a preview branch, and consider a dedicated game asset/release pipeline if the project expands.

There may be a good case for a more powerful local development machine, a GPU-enabled build/render environment, or more project development capacity. We have not measured a specific hardware requirement yet, and we have not committed to replacing the browser renderer. More power is useful only if we spend it on identifiable bottlenecks and a better player experience.

## 8. Story guardrails — do not lose the game while improving the graphics

- **Nine litres** is the starting condition. Water, time, temperature and rescue probabilities matter. It is possible to make reasonable choices and still die.
- The three knowledge states are meaningfully different; nobody knowing you are out there must not secretly behave as if a search is underway.
- Dehydration and Clarity can make observation unreliable, but never falsify the authoritative water/time numbers.
- Ray is a real person within the fiction: a lineman, collector, maker and father. His stashes are practical and his bottle work is beautiful. The artwork is **not a cipher**.
- The signal and physical discoveries invite interpretation. Do not confirm a supernatural explanation or explain every anomaly.
- Do not reveal where the corridor ultimately goes. Dana and Ray's human story is more important than a tidy answer to the infrastructure mystery.
- Make the fictional in-game location of water, danger and infrastructure explicit. This is not a guide to finding water, visiting a real facility or surviving an actual desert emergency.
- Maintain original art, writing and gameplay; inspiration from immersive survival and art environments is not permission to copy their assets or layouts.

## 9. Repository and release handoff

| File | Purpose |
|---|---|
| [signal.html](signal.html) | Stage 6.1 live entry point, leaving [index.html](index.html) as the prior build. |
| [src/signal-main.js](src/signal-main.js) | 3D boot, movement, rendering, input, quality and story integration. |
| [src/signal-story.js](src/signal-story.js) | Rules, state, save/load, travel, water, AM radio and narrative. |
| [src/signal-props.js](src/signal-props.js) | Physical props, underground geometry, collision boundaries and drink animation. |
| [src/signal.css](src/signal.css) | HUD, inventory, radio and perception styles. |
| [signal-tests.mjs](signal-tests.mjs) | Regression checks and seeded exploratory simulations. |
| [signal-test-results.txt](signal-test-results.txt) | Recorded checkpoint results. |
| [README.txt](README.txt) | Stage 5 terrain, provenance, controls and data attribution. |
| [SIGNAL-README.txt](SIGNAL-README.txt) | Stage 6/6.1 controls, feature notes and limitations. |

The release commits are [Stage 6](https://github.com/bdgroves/bdgroves.github.io/commit/e6c628becef4c9ef89758ae77193c28d12844140) and [Stage 6.1](https://github.com/bdgroves/bdgroves.github.io/commit/5b5d0cd74df2efa02459891015f41734c4747f5f). New development should begin from the current repository, not an old downloaded prototype; preserve these playable checkpoints.

**When we pick this back up:** run the regression suite, perform the P0 iPad/desktop playtest, capture a short list of actual defects, and choose the next vertical slice based on those results. Do not start with a new engine or a bigger world simply because we can.
