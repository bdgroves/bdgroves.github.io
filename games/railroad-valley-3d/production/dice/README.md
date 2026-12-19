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

**Next:** bevelled edges, a proper engraved-numeral normal map, and the other three dice.
