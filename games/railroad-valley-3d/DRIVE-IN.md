# The Drive In (test build)

Ely, the two-track, the breakdown, then the walking game. Not linked from anywhere and marked noindex until Brooks says it is good.

- `drive.html`: the corkboard in Ely, what you packed, who knows, then about three minutes of driving.
- `stopped.html`: `walk.html` with four modules swapped by its import map. Opens on the exact shot `drive.html` ends on, so the cut does not show. Always WebGL, for the same reason.
- `src/drive-*.js`, `src/drive.css`: all new. **No file the live game loads was changed.**

| File | What it holds |
| --- | --- |
| `drive-words.js` | Every line of text on the road |
| `drive-line.js` | Where the track runs, how the Jeep handles, the clock, the coast to a stop |
| `drive-main.js` | Loop, cameras, touch and keyboard, breakdowns |
| `drive-road.js` | Scrub, stones, poles, fence, cattle guard, horses, the slab |
| `drive-jeep.js` | Takes `field-jeep.js` apart so wheels turn and the hood shuts |
| `drive-terrain.js` | Carries the two-track on north past where `terrain.js` fades it |
| `drive-dust.js`, `drive-sound.js` | Dust, steam, the dust devil; all sound is made in the page |
| `drive-story.js`, `drive-route.js`, `drive-trail.js` | Start the story from the drive, add the slab |

What happens on the road is real to the game after it: the fault you hear is the fault you find (`?fault=belt|fuel|hose|spark|tyre` picks one), the flyer and the slab are the `flyer` and `trace` threads, and the packing and who-knows choices press the story's own buttons. Trips save under `railroad.valley.drivein.1`; saves from the walking game are not touched.

The clock runs from 06:52 to 14:30 over the drive, so it opens in gold light and still stops when the story says it does.

Checks: `node drive-tests.mjs`.

To make it live: link `drive.html` from the games page, drop the two noindex tags, and give both pages a proper description and picture.
