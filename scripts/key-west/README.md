# The long way to Key West

The card in My Season on the Outside page: this year's run and ride miles along one real road route
from Seattle to Key West, 3,649 miles, with 57 stops. `js/key-west.js` draws it, `css/key-west.css`
styles it, `data/key-west.json` holds the map, the route and the stops, `images/key-west/` the pictures.
Try any distance: `/outside.html?miles=1300`.

- **Words:** `stops.py`, one line per stop. Every fact comes from the Wikipedia article named on that
  line, read January 1, 2027. The sentences are ours, not Wikipedia's.
- **Route:** `route.py` asks OSRM for the scenic way (I-90, Devils Tower, Sioux Falls, Kansas City,
  St. Louis, Nashville, Atlanta, Cape Canaveral, US 1). The quickest way is 3,484. Each stop's mile is
  measured along that line; "a side trip" means it's more than about five miles off it.
- **Pictures:** Wikimedia Commons, free licenses only, cropped to 16:10. Each card credits and links
  the photographer and the license (`pictures.py` reads them).
- **Map:** `map.js` (npm: us-atlas, topojson-client, topojson-simplify, d3-geo).
- **Rebuild:** Wikipedia and OSRM can't be reached from Claude's shell, so the gathering ran on GitHub,
  side branch `keywest-data` (raw results in `out/`). Then `python3 scripts/key-west/build.py SOURCE`.
- **Last year's flag:** `scripts/fetch_garmin.py` keeps `last_year_miles` in `data/training.json` when
  the year turns. The count itself starts over each January 1, Pacific time.
