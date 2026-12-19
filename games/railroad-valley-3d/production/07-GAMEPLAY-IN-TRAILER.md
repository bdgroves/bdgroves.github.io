# 07 · Putting real dice, choices and gameplay into the trailer

**Rule: never fake gameplay.** Every frame labelled GAMEPLAY must come from a build anyone can play at brooksgroves.com today. Concept footage is labelled as concept.

## What exists to capture today

| Moment | Where it's real | How to capture |
|---|---|---|
| **A visible dice roll** ("d10 +5 vs DC 8 · FAILURE") | the **original** game only. The 3D builds roll but show no die (03) | `scripts/capture-dice.mjs`, already tested: a real Diagnose roll for the mechanic, which failed (`reference/gameplay-diagnose-fail.mp4` and `.jpg`, plus a success) |
| The "who knows you came out here?" choice | original, at the start of every trip | same script. The cards are shown before the roll |
| Odds on a button ("d12 vs DC 8 · 83%") | original | same |
| The walk, the Jeep and the AM dial at 1530 | On Foot 7.1 (`field.html`) | **screen-record on Brooks's PC** (OBS or Xbox Game Bar, 1080p60). Headless capture here runs WebGL in software and is too slow for smooth motion |
| Free walk at sunset, the windmill, the night sky | Stage 6.1 / 7.1 free walk | the same, with the time slider and Hide UI |

## How to cut it in

1. **The choice is the hook.** Open the gameplay section on the three cards and land on YOU TOLD NOBODY. It states the whole game in two seconds.
2. **The roll is the punchline.** Show the die tumble and the FAILURE banner, full frame, for 2–3 s, with the game's own die sound. Failure is better than success: it says "the dice are real and they don't care."
3. **Odds on the button** as a quick insert before the roll: viewers see that the game tells you your chances, which no survival game does.
4. **Corner tag** on every gameplay shot: `GAMEPLAY · ORIGINAL BROWSER GAME` or `GAMEPLAY · 3D BUILD 7.1` (DM Mono, 60% opacity).

## Rerolling honestly

The live game uses `Math.random()`; the script doesn't rig it. To get a SUCCESS (or a particular fault), rerun the script until it happens. That's an honest capture of a real roll. Don't edit the numbers in post.

## When the 3D build shows dice (roadmap item 2)

Replace the original-game captures with 3D captures of the same checks: the die over the Jeep's hood as you diagnose. That becomes the trailer's signature shot: *tabletop resolution inside a real landscape.*
