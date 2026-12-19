# 04 · Prioritized development roadmap

*Order is by risk to the project's identity, then cost. Each item has a test that proves it's done. This deliberately reorders parts of DEVELOPMENT-NOTES (which put playtesting and the 37-node network first), because the two structural problems below make every later item more expensive.*

## Now: protect the canon

**1. One rules module, and a harness for the original.** *(foundation)*
Extract the survival model, dice, encounters, rescue and Clarity from `railroad-valley.html` into `games/railroad-valley-rules/` (plain JS, no DOM, a seedable RNG). Point a headless harness at it that replays the original's 37-node game with the same scripted policies the 3D tests use (stay / cairn-route / walk-out-to-US-6), for each traveller and each "who knows" choice.
*Done when:* the original's survival table exists and is committed, the 4-in-7 design claim is confirmed or corrected, and the 3D tests import the module instead of a copy.

**2. Put the dice on screen in 3D.** *(First pass done Dec 19: a die panel for every roll in 6.1/7.1. Next: a diegetic die in the 3D scene and the dice sound.)*
A diegetic or overlay die for every roll: the same "d12 +5 vs DC 8", the same banner, the same sound, *after* the player commits. The 3D game should feel like the GM rolled behind the screen and showed you. Keep the % on the button.
*Done when:* every one of the 7 current 3D checks shows a die, and a screen recording of one reads as a tabletop roll without any explanation.

**3. ✓ Done Dec 19:** Brooks decided the six canon questions (03), and they are built into 6.1/7.1. ~~Decide the six open canon questions~~ (03: starting water, thirst recovery, radio by day and cost, the automatic success, dice on screen, who-knows as a choice or a roll) and write the decisions into 02.
*Done when:* 02 and the tests agree with the decisions.

## Next: restore what makes it a game

**4. Restore the full 37-node network, roads first.** Two-tracks → graded road → US-6 → Nyala. That brings back the walk-out strategy and the road rescue. Then the adit, then the rest.
*Done when:* the harness shows the walk-out strategy in 3D within a few points of the original.

**5. Restore the encounter table** with its 8 missing checks (read the country, read the air, bees, snake ×2, mirror, aircraft, truck) and the night **lights**. In 3D, encounters can be spatial: the white truck on a real track, lights on the real southern skyline.
*Done when:* every check in 02's table can be triggered in 3D, and the over-preparer's mirror does something.

**6. Real playtesting on iPad and phone** (the DEVELOPMENT-NOTES priority 1, still essential). ON-FOOT's device checklist is good. Add the restored systems to it.

## Then: make it extraordinary

**7. Sound before pixels.** The radio, wind, footsteps, the Jeep ticking as it cools, the carrier's 11-second gap. Spatial audio is cheap in the browser, and in this game it's half the horror. See 06.
**8. Photoreal rendering pass:** a ground-level detail layer under NAIP (gravel, salt crust, scrub), dusk and night grading, the Jeep's materials. Use performance budgets per device class.
**9. Reproducible runs:** a seed in the URL, needed for bug reports and for capturing a specific trailer run.
**10. Endings parity:** bring back rescue location and the mystery-aware closing note.

## Later, only if 1–9 hold

**11. Evaluate a native engine** (Unity, Godot or Unreal) *only* as another view on the same rules module, never as a rewrite of the rules. The browser game stays the canon and the free version.
**12. The maintenance robot** idea from DEVELOPMENT-NOTES: only if it can be written to *pay the survival system* (design lesson: secondary threads must pay the primary one) and to explain nothing about the corridor.

## Never

- Explain what's up the corridor. Treat the bottle art as a cipher. Give 1530 any voice beyond the one woman reading digits once. Present real water sources or routes as reliable.
