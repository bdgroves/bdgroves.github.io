# Race guides: the whole 2027 season

Relief-map guides in the style of the Giro and Tour ones. Built Dec 24, 2026.

| Guide id | Page | Results file |
|---|---|---|
| tdu | /tdu-2027.html | data/tdu-2027.json |
| classics (16 one-day races) | /classics-2027.html | cycling.json |
| pn | /paris-nice-2027.html | data/paris-nice-2027.json |
| ta | /tirreno-2027.html | data/tirreno-2027.json |
| vc | /catalunya-2027.html | data/catalunya-2027.json |
| it | /itzulia-2027.html | data/itzulia-2027.json |
| tr | /romandie-2027.html | data/romandie-2027.json |
| ts | /suisse-2027.html | data/suisse-2027.json |

## Rebuild
Work in a scratch folder outside the site repo (the scripts expect /home/claude/work/races), with these scripts and
Natural Earth `ne_10m_land`, `ne_10m_lakes`, `ne_10m_lakes_europe` GeoJSON (nvkelso/natural-earth-vector on GitHub).

1. `fetch.py` (tdu, Strade and the Monuments) and `fetch2.py` + `racelib.py` (the rest) download routes, terrain and
   towns. The cloud shell cannot reach those sites, so they run as a GitHub Actions job: private repo `bdgroves/blotter`,
   branch `flight-data`. The job is parked there as `data-job.yml.txt`: copy it to `.github/workflows/data-job.yml`, set
   `part:` to the script's name (races, races2), push, wait, pull, and park it again. Output: `out/races`, `out/races2`.
2. `bake.py`, `bake2.py [names]` draw the relief pictures.
3. `data.py` (tdu), `data2.py` (everything else) write the stages, notes, stats and dates.
4. `build.py [ids]` makes the guides from `Giro-2027-Stage-Guide.html` and copies pictures to `races/maps/`.
   Bump `?v=` in build.py when a picture changes.
   Then run `scripts/guide_pages.py` in the site repo: it puts the site header, footer and link preview on all eleven guides.
5. `pages.py` writes the pages. It never overwrites a results file that already has standings.
6. Card pictures `images/features/<page>.jpg` and `race-<id>.jpg` are the finished maps, saved from the player at
   1920x1080 with Playwright. Then the usual site build steps.

## When a real route comes out
- **Towns only today:** Catalunya, Itzulia (stages 2 and 5 unknown), Romandie (roads in April), Suisse (2 and 3 unknown).
  Move the stage from `PT`/`DS` to `R` in `fetch2.py` with the towns and climbs in order, then set km, climbing and
  notes in `data2.py`. Drop the "still to come" rows in `pages.py`.
- **One-day races:** the course year is in `data.py` (`crs`) and `data2.py` (`onedays`), and the note in `pages.py`.
  Omloop, Strade and Milan-San Remo usually publish in January and February; Roubaix and Flanders in February; Amstel,
  Fleche and Liege by April; Il Lombardia in summer. E3 and Dwars already show 2027.
- `loose=True` marks a race whose laps are drawn once, so the profile has no km scale.
- Say what is approximate, and use the organiser's figures.

## Route watch
Checked Dec 25, 2026: nothing new to draw. What to expect:
- **Vuelta:** route presentation January 14, 2027, in Lugo. Stage towns in the press before then are not official.
- **Catalunya:** full stages, with distances and climbs, at the official presentation in February (ciclo21, Dec 22).
- **Itzulia:** no distances, and no days yet for Durango or Amorebieta. EITB says Durango has two finishes.
- **Suisse:** towns for stages 2 and 3 to be announced later, no date given.
- **Romandie:** the organiser's towns, distances and climbing match the page; exact roads still to come.
- **Omloop, Strade Bianche:** no 2027 course found yet.

Road lines come from OpenStreetMap data through the FOSSGIS cycling router: keep the credit.
