# Flight over the Three Sisters

A live 3D flight over Oregon's Three Sisters, in the browser. No build step.

## Run it

Serve this folder and open it:

    python -m http.server 8000

three.js r128 is in `vendor/`. `og-2.jpg` blends two frames of the flight, with the sky, light points and title added.
Live at https://brooksgroves.com/three-sisters/.

## Files

The pictures, heights and other big files below live in `bdgroves/reel-1`, folder `three-sisters/` (moved Jan 2, 2027, to keep the site under
1 GB). `SHELF` in `app.js` points there. To run it on your own computer, serve that folder at `/reel-1/three-sisters/`.

| File | What it is |
| --- | --- |
| `index.html` | Page, styles, About box |
| `app.js` | Everything 3D: ground, sky, clouds, light, camera |
| `<area>-c.webp` | Aerial photo (USDA NAIP) |
| `<area>-n.webp` | Ground slope east-west, slope north-south, and hill shadow angle |
| `<area>-h.png` | Height |
| `<area>-*-s.webp` | Smaller copies for phones |
| `data.json` | Area positions and summit points |
| `/scripts/three-sisters/bake.py` | Turns the downloads into the files above. It expects the source rasters on disk |

Areas: `wide` (90 x 100 km), `cn` and `cs` (16 km squares), `north` and `south` (the summits, finest).

## Change the flight

In `app.js`:

- `K` is the camera path.
- `CH` holds the captions: start second, title, text.
- `PL` holds the places in Explore mode.
- `sunAt` sets how high the sun is at each second.
- `uBare` fades between the photo and the bare laser ground.

## Real and invented

Real: the ground, at true height, and the photo colors with a yellow cast removed. Highest laser points on the three summits are within 4 feet of the published heights.

Smoothed: the join between the older lidar and the September 2026 survey. A corner in the far northwest is still the older, softer data.

Invented: clouds, sky and light. Bare-ground colors stand for height. Trees are missing because the laser survey removes them.

## Credits

Lidar: USGS 3D Elevation Program, including OR_Western_D23. Imagery: USDA NAIP, served by the USGS. Both public domain.
