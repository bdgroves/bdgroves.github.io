# Blender sources for the 3D views

These scripts build every model in `games/3d/assets/`. There are no .blend files: the scripts are the source.

```
pip install bpy opencv-python-headless numpy
python cab.py          # Jawbone Ridge: the cab, the Osborne, its sights (day and lamplight)
python tower.py        # Jawbone Ridge: the tower and summit
python moon.py         # Kellath's Drift: skiffs, mast, three animals, scrub, rock, cable
python station.py      # Offline Protocol and Adjuster's Report: rigs, rooms, people
```

```
python v_jeep.py       # Railroad Valley: Brooks's Jeep, hood up
python v_truck.py      # Ray's truck
python v_out.py mill   # also: ruin, tree, mine, calib
python v_small.py cairn   # also: dig, bits, signs, life, plane
python v_jun.py        # the two junipers
python v_below.py hall    # also: stope. The hall bake takes about eight minutes
python v_pack.py       # out/rv-* into games/3d/assets, as small .mesh.gz files
python v_land.py       # the valley floor and mountains, from railroad-valley-3d/assets
```

Add `p` to any of them for quick preview renders instead of the full bake. Output goes to `out/`; copy the
.glb and .webp files to `games/3d/assets/` and raise `VER` in `games/3d/stage.js`.

Each model is one mesh with Cycles lighting baked into one texture, so the browser computes no lights or shadows.
Railroad Valley's outdoor models are the exception. The sun moves there, so their textures hold only colour and
sky light, and `games/3d/valley-land.js` adds the sun and its shadows live. Bake a model and its texture in the
same run and pack them together: the texture layout changes from run to run.

## The two landscapes

`v_land.py` packs the real one: Railroad Valley, from the USGS 3DEP elevation and USDA NAIP photo already in
`games/railroad-valley-3d/assets/`. It takes the photo's own sunlight back out, so the game can light the ground
at any hour, and it **paints out real irrigated fields**, about 6 km south of the Jeep and at the south-west edge,
because the story needs an empty valley. The game's opening tells players that.

`land.py` builds the country around Smith Peak:

```
gcc -O3 -shared -fPIC sp.c -o sp.so -lm
pip install pyproj scipy pillow && python land.py
```

East of about 12 km from the tower it uses the elevation grid already in `california-by-decibel/data/yosemite.json`.
West of that it is modelled from the positions and heights of real towers, towns, ridges and rivers, with
drainage worn into it by a stream-power model. **It is a portrait of the place, not a survey.** To replace it
with real elevation, write `land-mid` and `land-far` in the same format from USGS 3DEP.
