# La Soufrière, before and after: the film

These made `/reel-1/soufriere-crater.mp4` (repo bdgroves/reel-1) (Dec 24, 2026). They are kept as a record; the paths point at a
scratch folder (`/home/claude/souf`), so change those before running anything.

1. `prep_vol.py`: the 2014 surface model (branch `soufriere-dem`) onto a 2 m grid.
2. `prep2.py`: the before and after mountains. The USGS lidar (branch `soufriere-data`) is the summit after 2021; each survey
   fills the other's holes; the lower slopes stay 2014. Heights, slope pictures, shadows.
3. `color2.py`: one color picture per period from Sentinel-2, clouds filled from the nearest clear years.
4. `patch2.py`: adds the volcano to a copy of the Grenadines flight (`grenadines/app.js`), with the shape and color change.
5. `vis3.js`, `render3.js`: find which ground is ever seen, then film it frame by frame. `k3.txt` is the camera, `tl.js` the timing.
6. `ovv3.js`, `audio3.js`, `build3.py`: captions, sound, and the finished film.

Licenses: the 2014 model is CC BY-NC 4.0 (Grandin and Delorme 2021, doi 10.5281/zenodo.4668734), so nothing made with it may
be sold or carry ads. The lidar is public domain (Diefenbach 2024, doi 10.5066/P13ZHRG3); USGS asks for credit.
