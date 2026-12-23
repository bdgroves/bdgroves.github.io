# Crater Lake, unmade

A 3D map of Crater Lake and the mountain it replaced. Live at https://brooksgroves.com/crater-lake/. Plain JavaScript,
no build step. Preview with `python -m http.server 8000` from the repo root, then open `/crater-lake/`.

| Path | What it is |
| --- | --- |
| `index.html` | Layout, styles and the "About the data" text |
| `app.js` | three.js scene, story timeline, lost summit, ash column, tour |
| `weight.js` | Crust bending. **Same file as `/mono-lake/weight.js`; change both** |
| `data.js` | Level, area and volume table, rim shape, places |
| `height.png` | Ground height, 20 m cells: metres = 1200 + (R*256 + G) / 16. Blue marks the lake |
| `ground.jpg` | USGS aerial photo, shaded, with a painted lake floor |
| `og.jpg` | Hero illustration (made in ChatGPT from the house-style prompt): link preview and homepage picture |
| `map-render.jpg` | Render of the map itself, for a blog post. Not used on the site yet |
| `vendor/` | three.js r128 and OrbitControls (MIT) |

**What is measured and what is not:** terrain, sonar floor and lake volume are surveyed. The old summit's shape is a
reconstruction. The crust movement is a model that leaves out the magma and the ash. "About the data" says so; keep it that way.

**Rebuilding the layers:** `scripts/lake-maps/bake_crater.py <source> <bathyg grid> <out>`. The sources (USGS 3DEP, USGS
DDS-72 sonar, USGS imagery; about 48 MB) are not in the repo. After a rebuild, set Merriam Cone to x 680, y 552 and Phantom Ship to
x 706, y 836 in `data.js`; the script's coordinates for those two are off.
