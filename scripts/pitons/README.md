# Saint Lucia: a Pitons flyover

A 111-second forge3d film over Saint Lucia. It comes in from the Caribbean at golden hour, flies between
Gros Piton and Petit Piton over Sugar Beach, slips behind Petit Piton, climbs over Soufrière and the Sulphur Springs, heads north
past Marigot Bay, Castries and Rodney Bay to Pigeon Island, then pulls up high to see the whole island.

| step | script | makes |
|---|---|---|
| 1 | `fetch_data.py` | Copernicus GLO-30 DEM at 12 m (UTM 20N) and a sea mask; a dry-season Sentinel-2 median at 10 m |
| 2 | `prep.py` | surveyed summit heights restored on Gros Piton, Petit Piton and Mount Gimie (a 30 m model blunts the spires: Petit Piton comes out near 450 m against 743 m); graded imagery: steep faces toned to forest-on-rock, real shallows that blend into a painted sea |
| 3 | `flight.py` | the camera path (keyframes, terrain clearance) and `out/flight_map.png` |
| 4 | `render.py` | stills, film frames in chunks, and the MP4 (painted sky, place names, title) |

Everything runs on GitHub Actions:

- **Pitons data** (`pitons-data.yml`) runs steps 1–3 and pushes `data/` to the `pitons-data` branch.
- **Pitons render** (`pitons-render.yml`) has two modes. `stills` pushes to `pitons-stills`. `film` renders in 40 parallel pieces and pushes 1080p and 720p MP4s plus a poster to `pitons-video`.

Data: Copernicus DEM GLO-30 (© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA); Sentinel-2 L2A (Copernicus Sentinel data, via Earth Search on AWS). Renderer: [forge3d](https://github.com/milos-agathon/forge3d).
Fonts: Playfair Display, DM Mono, Libre Baskerville (SIL OFL).
