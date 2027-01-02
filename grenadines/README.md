# Flight over the Grenadines

A live 3D flight from La Soufrière to Mustique, in the browser. No build step.

## Run it

Serve this folder and open it:

    python -m http.server 8000

three.js r128 is in `vendor/`. `og.jpg` is the hero picture (made with ChatGPT) for link previews and the homepage.
Live at https://brooksgroves.com/grenadines/.

## Files

The pictures, heights and other big files below live in `bdgroves/reel-1`, folder `grenadines/` (moved Jan 2, 2027, to keep the site under
1 GB). `SHELF` in `app.js` points there. To run it on your own computer, serve that folder at `/reel-1/grenadines/`.

| File | What it is |
| --- | --- |
| `index.html` | Page, styles, About box |
| `app.js` | Everything 3D: sea, sky, clouds, terrain, villas, trees, boats, camera |
| `<area>-color.jpg` | Graded satellite picture |
| `<area>-h.png` | Height. Meters = (R × 256 + G) / 10 − 10 |
| `<area>-aux.png` | R: hill shadow angle × 4. G: 128 + meters from shore ÷ 2. B: greenness |
| `data.json` | Area positions, building boxes, named places |
| `/scripts/grenadines/fetch.py` | Downloads terrain and satellite scenes. Run with QGIS Python |
| `/scripts/grenadines/osm.py` | Downloads buildings and names |
| `/scripts/grenadines/bake.py` | Turns the downloads into the files above: `python scripts/grenadines/bake.py <source> <site>` |

## Change the flight

In `app.js`:

- `K` is the camera path: seconds, camera lon, lat, meters, then look-at lon, lat, meters.
- `CH` holds the captions: start second, title, text.
- `PL` holds the Mustique places in Explore mode.
- `sunAt` sets how high the sun is at each second.

## Real and invented

Real: coastlines, reefs, land colors, terrain, building positions and sizes. Terrain is stretched 1.25 times and predates the 2021 eruption. Cloudy patches over Saint Vincent's mountains and crater were filled from the ground beside them.

Invented: clouds, light, waves, trees, boats, building heights and roofs. Also the fine grain in rock, sand and reef close to the camera (`HQ` in the shaders). It is on for tablets and computers and off for phones.

The map does not mark where any living person's home is. Please keep it that way.

## Credits

Contains modified Copernicus Sentinel data 2022–2026. Copernicus DEM GLO-30, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA. Buildings and names © OpenStreetMap contributors, ODbL.
