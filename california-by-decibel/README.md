# California by Decibel

A 3D map of the National Park Service sound model for California's nine national parks (eight maps:
Sequoia and Kings Canyon share one), plus Great Basin (NV), Crater Lake (OR), and Olympic, Mount Rainier and
North Cascades (WA): 14 parks, 13 maps. Live at https://brooksgroves.com/california-by-decibel/, with the
write-up at /blog/california-by-decibel-post.html.

**This version runs on the real NPS model.** The first draft (uploaded as `california-by-decibel.zip`)
used synthetic stand-in numbers; its `model.js` is gone.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Layout, styles, controls (California park palette) |
| `app.js` | three.js scene: terrain mesh, basemap + sound overlay, 1 dB meters, picking, keyboard, audio sketch, locator, rankings |
| `ca-map.js` | Simplified state outlines for the locator (US Census via us-atlas); `tools/build-ca-map.js` rebuilds it |
| `data/<park>.json` | Display grid (existing, natural, rise, inside), DEM, boundary, stats, loudest spot |
| `data/summary.json` | One row per park for the rankings and locator |
| `tex/<park>-imagery/relief/topo.jpg` | Basemaps, already on the sound grid |
| `vendor/` | three.js r128 and OrbitControls (MIT), so the page needs no CDN |

## Rebuilding the data

Run the **Park sound data** workflow (`.github/workflows/park-sound-data.yml`, input `build`). It runs
`scripts/park-sound/build.py`, which:

1. Downloads the CONUS existing, natural and impact L50 rasters from the NPS DataStore
   (reference 2217356) through the API route `irmaservices.nps.gov/datastore/v7/rest/DownloadFile/<id>`;
   the irma.nps.gov web route was returning 502.
2. Clips each park with its NPS Land Resources Division boundary. Statistics use every native 270 m cell
   whose centre is inside. Rise = existing − natural (the NPS impact layer matches it to < 0.01 dB).
3. For display, keeps the loudest cell of each k × k block (k = 1 at Pinnacles to 8 at Death Valley).
4. Exports USGS 3DEP terrain, Sentinel-2 cloudless 2016 imagery (EOX, CC BY 4.0, warped from Web Mercator),
   USGS shaded relief tinted by elevation, and the USGS topo, all on the same grid (ESRI:102039).

Output goes to the `park-sound-data` branch; copy `*.json` into `data/` and `tex/` here.

## Credits

Sound: NPS Natural Sounds and Night Skies Division, geospatial sound model (Mennitt). Boundaries: NPS Land
Resources Division. Terrain and topo: USGS 3DEP and The National Map. Imagery: Sentinel-2 cloudless -
https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017).
Inspired by Brian Busch's "The sound of silence" (https://buschbrian.github.io/projects/park-sound/).
