# tuolumne-now

A small Cloudflare Worker for [brooksgroves.com/tuolumne](https://brooksgroves.com/tuolumne/). When someone opens the page, it asks
Caltrans for the highway conditions and myMotherLode.com for its local headlines, and keeps each answer for 10 minutes. It runs on
Cloudflare's free plan and needs no keys. It stores nothing and knows nothing about visitors.

Live since Dec 30, 2026 at `https://tuolumne-now.bdgroves1970.workers.dev/`. Cloudflare builds it from this folder and puts every later
change here online by itself. Its settings: repo `bdgroves/bdgroves.github.io`, branch `main`, root directory `/workers/tuolumne-now`,
build watch path `workers/tuolumne-now/*` (so other site updates don't rebuild it), preview builds off.

Keep the name `tuolumne-now`: the page looks for it at that address. If it ever stops answering, the page uses the copy that GitHub saves.

The rules match `scripts/fetch_tuolumne.py` in `bdgroves/bdgroves.github.io`, and the *Test the Tuolumne helper* workflow there checks that they still agree. Change both together.
