# Down the Lower Salmon

A live 3D raft ride down Idaho's Lower Salmon and the Snake, in the browser. Five days, August 9 to 13, 2022, Pine Bar to Heller Bar. No build step. Live at https://brooksgroves.com/salmon-river/.

## Where things are

| Place | What |
| --- | --- |
| `index.html` | Page, styles, About box |
| `app.js` | Everything 3D: canyon, water, rafts, people, camera, captions |
| `vendor/` | three.js r128 |
| `og-1.jpg` | Cover: a frame from the ride in made-up evening light, with title and light points added |
| `bdgroves/reel-1`, folder `salmon-river/` | The big files, 250 MB, kept off this repo: `wide-*` and one folder a day (`d1`, `d2`, `d3`, `d4`, `d5a`, `d5b`). `window.SALMON_SRC` in `index.html` points at them |

Each day folder has `data.json` (captions, rapids, flows, boat stops), `river.bin` (the river every 3 m), the ground as picture sheets, and `froth.png` (where the photo shows white water).

`?day=1` to `?day=5` (or `5b`) opens on that day.

## Change the words

Captions are in each day's `data.json` under `caps`: start and end in meters, title, small line, text. The whole set is written by `public.py`.

## Build

The bake scripts, GPS facts and notes are in the private blotter repo, branch `flight-data`, folder `salmon-page/`.

## Real and invented

Real: USGS lidar canyon walls, the GPS line and times, gauge flows, rapid positions. Estimated: June water height. Invented: waves, boulders, boats, people. Hills recolored from a May photo to August. Not for navigation.
