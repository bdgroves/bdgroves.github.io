# Big Creek near Groveland

A live 3D view of Big Creek at USGS gage 11284400, Brooks's hometown gage. No build step. Live at https://brooksgroves.com/big-creek/.

| Place | What |
| --- | --- |
| `index.html` | Page, styles, the "What's real?" box |
| `creek.js` | Everything 3D, the timeline and the sound. Sections are labeled; the water has its own |
| `still-2.jpg` | A frame from the page, looking upstream: the backup picture for browsers without WebGL 2 |
| `og-2.jpg` | Share and card picture: Brooks's ChatGPT hero, "Big Creek: Dry Rock to Flood" |
| `bdgroves/reel-1`, folder `big-creek/` | three.js r170 and the data: ground, trees, water levels, gage record. `window.CREEK_SRC` in `index.html` points at it. The PNGs are data; never convert or compress them |

- **Today** reads the last seven days from the USGS in the visitor's browser: the new service (`api.waterdata.usgs.gov`) first, then the old one, which USGS switches off on February 22, 2027. If neither answers, it shows a saved record from December 25 to 29, 2026, with its dates, and the button says Latest once that is more than a day and a half old.
- **2026** and the **2023 flood** are saved records in `data.json`. 2026 stops on December 29.
- **Houses stay out.** Roofs were removed from the tree data, and the ground color and the wide photo are smoothed so no lot shows. Keep it that way in any update.
- Browsers without WebGL 2 get `still-2.jpg` with the latest gage reading.
- Bump `?v=` on `creek.js` in `index.html` with each change.
- The floodwater's look (mud, streaks, foam) started in a version ChatGPT made from the same ground.

How it was built, what was checked and the bake scripts: private notes in `brooks-memoir/docs/big-creek/`.
