# Mono Lake, lifted

A 3D map of Mono Lake. Live at https://brooksgroves.com/mono-lake/. Plain JavaScript, no build step.
Preview with `python -m http.server 8000` from the repo root, then open `/mono-lake/`.

| Path | What it is |
| --- | --- |
| `index.html` | Layout, styles and the "About the data" text |
| `app.js` | three.js scene, timeline, tour, picking |
| `weight.js` | Crust bending: elastic plate solver and the glowing sheet. **Same file as `/crater-lake/weight.js`; change both** |
| `data.js` | Lake levels 1850-2026, area and volume table, places, creeks, US 395 |
| `height.png` | Ground height, 40 m cells: feet = 6200 + (R*256 + G) / 8 |
| `join.png` | Extra feet the lake must rise past the ground before a cell connects to it |
| `ground.jpg` | USGS aerial photo, color-matched and shaded, with a painted lake floor |
| `og.jpg` | Hero illustration (made in ChatGPT from the house-style prompt): link preview and homepage picture |
| `map-render.jpg` | Render of the map itself, for a blog post. Not used on the site yet |
| `vendor/` | three.js r128 and OrbitControls (MIT) |

**Yearly update:** add the October 1 level to the end of `levels` in `data.js` (Mono Basin Clearinghouse). The end year
follows on its own, but "2026" and "177" are written out in `index.html` and in the text and stages in `app.js`.

**Rebuilding the layers:** `scripts/lake-maps/bake_mono.py <source> <monobathy10 grid> <out>`. The sources (USGS 3DEP,
USGS MF-2393 lake floor, USGS imagery, TIGER US 395; about 28 MB) are not in the repo. It writes `geo.json`, which was merged into `data.js`.

Views inspired by Brian Busch's Lake Bonneville map (https://buschbrian.github.io/projects/lake-bonneville/).
