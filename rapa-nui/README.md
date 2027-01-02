# Flight over Rapa Nui

A live 3D flight over Rapa Nui (Easter Island), in the browser. No build step.

## Run it

Serve this folder and open it:

    python -m http.server 8000

three.js r128 is in `vendor/`. `og-2.jpg` is a frame of the flight with a new sky, flight line and title.
Live at https://brooksgroves.com/rapa-nui/.

## Files

The pictures, heights and other big files below live in `bdgroves/reel-1`, folder `rapa-nui/` (moved Jan 2, 2027, to keep the site under
1 GB). `SHELF` in `app.js` points there. To run it on your own computer, serve that folder at `/reel-1/rapa-nui/`.

| File | What it is |
| --- | --- |
| `index.html` | Page, styles, About box |
| `app.js` | Everything 3D: sea, sky, clouds, ground, statues, town, camera |
| `quarry.gz.bin`, `quarry-0/1/2.jpg`, `quarry-h.png` | The Rano Raraku quarry, cut down from the published 3D model. **CC BY-NC 4.0, see below** |
| `island-color.jpg`, `island-h.png`, `island-aux.png` | Satellite picture, height, and shadow, shore and surf masks |
| `moai-near.bin` | The platform statues, made for this page |
| `data.json` | Mapped statues, platforms and buildings |
| `/scripts/rapa-nui/` | The scripts that baked the files. They expect the downloads on disk |

In `app.js`, `K` is the camera path, `CH` the captions and `PL` the places in Explore mode.

## Real and invented

Real: the quarry, the island's shape and colors, the mapped statue positions and the building positions.

Invented: the statues standing on platforms (right places and numbers, not portraits), stones, palms, roofs, clouds, light and sea.

The moai are ancestors and the sites are sacred. Please keep the tone that way.

## Credits and licenses

Quarry: Carl P. Lipo, Terry L. Hunt and Thomas J. Pingel, https://doi.org/10.5281/zenodo.17095895, **CC BY-NC 4.0**, simplified and relit. Non-commercial use only: no ads or affiliate links on this page or its post. Paper: https://doi.org/10.1371/journal.pone.0336251.

Contains modified Copernicus Sentinel data 2022–2026. Copernicus DEM GLO-30, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA. Statue sites, buildings and names © OpenStreetMap contributors, ODbL.
