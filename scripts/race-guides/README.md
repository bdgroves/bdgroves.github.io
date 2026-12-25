# Race guides: Tour Down Under and the Classics

Makes `TDU-2027-Stage-Guide.html`, `Classics-2027-Race-Guide.html`, `tdu-2027.html`, `classics-2027.html`,
`data/tdu-2027.json` and the pictures in `races/maps/`. Built Dec 24, 2026.

1. `fetch.py` downloads routes, terrain and town names. It runs as a GitHub Actions job (private repo
   `bdgroves/blotter`, branch `flight-data`), because the cloud shell cannot reach those sites.
   Output: `out/races/`. Tour Down Under lines come from the organiser's GPX files. Classics lines join
   towns named in the script with the FOSSGIS cycling router (OpenStreetMap data, ODbL: keep the credit).
2. `bake.py` draws the relief pictures. Needs Natural Earth `ne_10m_land`, `ne_10m_lakes` and
   `ne_10m_lakes_europe` GeoJSON beside it.
3. `data.py` writes `tdu.json` and `classics.json`: routes, climbs, profiles, notes, dates.
4. `build.py` turns `Giro-2027-Stage-Guide.html` into the two guides.
5. `pages.py` writes the two tracker pages.

Then the usual site build steps. Paths at the top of each script point at the cloud workspace.

**When a new Classics course is announced:** change the town list in `fetch.py`, then the course year
(`crs`), distance and stats in `data.py`, and the note in `pages.py`. Announcements usually come:
Strade Bianche January, Milan-San Remo February, Flanders and Roubaix February, Liege April, Il Lombardia summer.
**Adding a race:** add it to all three, plus `SEASONS` in `js/outside-season.js` and `data-dates` on the
Classics card in `outside.html`.
