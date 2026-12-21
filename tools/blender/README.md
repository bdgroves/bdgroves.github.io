# Blender sources for the 3D views

These scripts build every model in `games/3d/assets/`. There are no .blend files: the scripts are the source.

```
pip install bpy opencv-python-headless numpy
python cab.py          # Jawbone Ridge: the cab, the Osborne, its sights (day and lamplight)
python tower.py        # Jawbone Ridge: the tower and summit
python moon.py         # Kellath's Drift: skiffs, mast, three animals, scrub, rock, cable
python station.py      # Offline Protocol and Adjuster's Report: rigs, rooms, people
```

Add `p` to any of them for quick preview renders instead of the full bake. Output goes to `out/`; copy the
.glb and .webp files to `games/3d/assets/` and raise `VER` in `games/3d/stage.js`.

Each model is one mesh with Cycles lighting baked into one texture, so the browser computes no lights or shadows.

`land.py` builds the country around Smith Peak:

```
gcc -O3 -shared -fPIC sp.c -o sp.so -lm
pip install pyproj scipy pillow && python land.py
```

East of about 12 km from the tower it uses the elevation grid already in `california-by-decibel/data/yosemite.json`.
West of that it is modelled from the positions and heights of real towers, towns, ridges and rivers, with
drainage worn into it by a stream-power model. **It is a portrait of the place, not a survey.** To replace it
with real elevation, write `land-mid` and `land-far` in the same format from USGS 3DEP.
