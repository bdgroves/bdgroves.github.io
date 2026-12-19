Railroad Valley • Stage 3 • Free walk
Extract this folder and publish its contents together in a GitHub Pages directory.
Open that directory's HTTPS address. There is no build, API key, or runtime GIS service.
Opening index.html from Files with file:// will block browser module and raster requests.

Walk with WASD or arrows. Drag to look or capture the mouse and press Escape to release.
Shift speeds up inspection. R resets the view. H hides the interface.
On touchscreens walk with the left stick and drag elsewhere to look.
Local time is a lighting control only. The scene starts at 14:30 PDT on August 30, 2026.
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
This version has no survival simulation, encounters or night sky.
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

Stage 3 location preview
Use the location selector at top left to jump to the original story coordinates.
Reset returns to the Jeep. There are no survival costs in this walk-through.
Ground around the outer sites uses the regional 31.25 m elevation data.
Positions are fictional narrative placements, not verified structures or water sources.
The south mill falls on steep ground and the cairn falls on the flat in this DEM.
The two windmills turn at different speeds. Enable sound to hear them nearby.
The headframe, fences and vegetation are scenery. Collisions are approximate.
