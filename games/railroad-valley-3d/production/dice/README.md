# Railroad Valley dice

The four dice the game really uses, one per skill (see `../02-MECHANICS-AND-NARRATIVE-BIBLE.md`):

| Die | Skill | Design name | Material idea |
|---|---|---|---|
| d10 | Mechanical | **The Prospector** | weathered copper, verdigris at the worn edges |
| d12 | Fieldcraft | **The Basin** | sandstone, dusty mineral tones |
| d20 | Endurance | **The Obsidian** | volcanic glass, brass numerals |
| d8 | Improvise | **The Signal** | smoky translucent, amber glow (three of its four checks are signalling) |

## The Prospector d10 (prototype, Dec 19 2026)

`d10-roll.html` is a Three.js scene using the game's own `vendor/three.module.js`. A copper pentagonal trapezohedron (faces 1–10, opposite faces sum to 11, 6 and 9 underlined) tumbles across `topo-railroad-valley.jpg`, a contour map drawn from the game's USGS 3DEP elevation (`assets/dem-far`), and lands on the face you choose:

- `d10-roll.html?face=2`: the default, matching the real failed Diagnose roll (2 +5 = 7 vs DC 8)
- `?w=1080&h=1920`: render size · `?t=0.5`: a single frame · `?yaw=…`: final turn
- `render-frames.cjs` writes the frames for the trailer. Sound (impacts, then AM static) was synthesized separately.

Because the die is modelled, not generated, the numbers are always correct and the landing face is a choice. The same model can feed the in-game dice panel, loading screens, the website and merchandise renders.

## All four dice (Dec 19 2026)

![The four dice, landed](dice-collection.jpg)

`dice-roll.html?die=d10|d12|d20|d8` renders any of the four in the same scene, with the same roll and camera:

| Die | Default face | Look |
|---|---|---|
| d10 The Prospector | 2 | copper with verdigris at the worn rims (wider framing than `d10-roll.html`, which stays as the trailer shot) |
| d12 The Basin | 11 | cross-bedded sandstone, grit and pits, carved numerals filled with dark umber |
| d20 The Obsidian | 17 | black volcanic glass with conchoidal ripples, inlaid brass numerals |
| d8 The Signal | 8 | smoky translucent amber, numerals lit from inside; rolled at night, its glow lights the map and flickers like a carrier |

- Opposite faces sum to sides + 1 on every die (checked by `__dbg()`); 6 and 9 are underlined. The landing face is always a choice (`?face=`), and the numeral that lands faces the camera upright.
- `node render-frames.cjs 1080 1920 frames d12 [face]` writes the frames (no die argument = the original d10 page).
- `reel_audio.py` makes the sound for the four-dice reel: a different impact for each material (copper ring, sandstone thud and grit, high glassy clink, muted resin click), wind under the daylight dice and AM static with a faint carrier under The Signal.

**Next:** bevelled edges and a proper engraved-numeral normal map; the same models can drive the in-game dice panel.
