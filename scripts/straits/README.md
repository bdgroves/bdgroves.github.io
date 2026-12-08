# To Have and Have Not: the Florida Straits

A forge3d film of Harry Morgan's sea in Hemingway's *To Have and Have Not* (1937): Havana harbour,
the coast east to Bacuranao, the drained channel of the Florida Straits with the Gulf Stream glowing
through it, the reef at Sand Key, Key West, and the flats out to the Marquesas.

| step | script | makes |
|---|---|---|
| 1 | `fetch_data.py` | NOAA ETOPO 2022 (land and sea floor), NASA JPL MUR sea-surface temperature, Sentinel-2 at 100 m and 10 m |
| 2 | `prep.py` | the drained, x5 exaggerated terrain; colour: imagery on land and shallows, blue floor with 200 m contours, the warmest water in amber |
| 3 | `flight.py` | the camera path and `out/flight_map.png` |
| 4 | `render.py` | stills, film frames in chunks, the MP4 (painted sky, place names, captions, title) |

Runs on GitHub Actions: **Straits data** (`straits-data.yml`) pushes `data/` to the `straits-data`
branch; **Straits render** (`straits-render.yml`) pushes stills to `straits-stills` or the film to
`straits-video`.

Data: ETOPO 2022 (NOAA NCEI); MUR SST v4.1 (NASA JPL, via NOAA CoastWatch ERDDAP); Sentinel-2 L2A
(Copernicus Sentinel data, via Earth Search on AWS). Renderer: [forge3d](https://github.com/milos-agathon/forge3d).
Fonts: Playfair Display, DM Mono, Libre Baskerville (SIL OFL).
