Railroad Valley • Stage 5 • Nine Litres
Extract this folder and publish its contents together in a GitHub Pages directory.
Open that directory's HTTPS address. There is no build, API key, or runtime GIS service.
Opening index.html from Files with file:// will block browser module and raster requests.

Walk with WASD or arrows. Drag to look or capture the mouse and press Escape to release.
Shift speeds up inspection. R resets the view. H hides the interface.
On touchscreens walk with the left stick and drag elsewhere to look.
In free walk, local time controls the lighting. The scene starts at 14:30 PDT on August 30, 2026.
Add ?gl to the URL to select WebGL 2 explicitly.

The Jeep origin is 38.3180 N, 115.7450 W. World units are metres, east is +X,
north is -Z in WGS84 UTM zone 11N. Ground heights are relative to 1452.8 m.
The walkable square is nearly 30 km wide, with an 8 km central high-detail area. More distant terrain is for the skyline.
DEM grids are sampled at 7.8125, 31.25 and 62.5 m, quantized to 5 cm, gzipped
as little-endian uint16. Grid spacing does not imply source survey accuracy.
The renderer varies mesh density. Regional meshes simplify the horizon.
NAIP coverage spans 1.6, 8 and 72 km. Area exports were resampled for size.
Ground detail uses illustrative material masks. Tire marks and the original
vehicle model are artistic additions and do not establish a surveyed route.
The Milky Way and stars are illustrative. F toggles the flashlight.
Quality adjusts render resolution and local mesh density. Device performance varies.

Data and code
USGS 3DEP Bare Earth DEM Dynamic ImageServer
https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer
USDA NAIP via USGS The National Map
https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer
Poly Haven CC0 surface textures and normals, adjusted for colour and occlusion
https://polyhaven.com/a/dry_ground_01
https://polyhaven.com/a/dry_ground_rocks
https://polyhaven.com/a/brown_mud_dry
https://polyhaven.com/a/rocks_ground_01
Three.js r187 and addons, MIT, see vendor/THREE-LICENSE.txt
Double tap or double click the landscape to restore hidden controls.

Sound enables synthesized wind and footsteps. The sun slider controls an afternoon dust devil. Brush types, stones and weathering are procedural artistic interpretations.

Free walk
Use the location selector at top left to jump to the original story coordinates.
Reset returns to the Jeep. There are no survival costs in this walk-through.
Ground around the outer sites uses the regional 31.25 m elevation data.
Positions are fictional narrative placements, not verified structures or water sources.
The south mill falls on steep ground and the cairn falls on the flat in this DEM.
The two windmills turn at different speeds. Enable sound to hear them nearby.
The headframe, fences and vegetation are scenery. Collisions are approximate.

Story mode
Select Play story, choose a traveller and read who expects you back.
Open Jeep actions and select AM radio. Wait until 20:00 for all six stations.
The radio uses text plus synthesized static and carrier tones. Sound adds
environmental audio, including insects at dusk. Notes stores recent discoveries.
Actions > Travel advances the simulation by a full leg. Local exploration is
free within 45 metres. Each timed choice previews its cost and checks death
before awarding anything. Time left assumes repeated half-hour resting turns
in available shade or the open, without rescue. Re-evaluate it after each move.
The story autosaves locally when browser storage is available. Trip options
lets you resume, start over or return to free walk.

This is a partial adaptation with direct routes. Some discoveries, including
the vehicle and buried box, use written scenes over terrain. The original's
full route network, underground chapter and random encounters are not included.

Stage 5 visual update
The Jeep has translucent glazing, seats, roll cage, suspension, panel wear and
extra hardware. Plant cards use a generated four-species atlas in scrub.webp.
Terrain now layers gravel variation, tire impressions and detailed normal maps.
Free walk starts at 14:30. Set the clock to about 18:10 for long shadows.
Select High with the quality button for a still, then hide the interface.
Auto quality starts high and adjusts during movement. High may run slowly
on older tablets. No change to the story rules or the saved trip format.
