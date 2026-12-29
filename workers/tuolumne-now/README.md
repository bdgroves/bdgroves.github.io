# tuolumne-now

A small Cloudflare Worker for [brooksgroves.com/tuolumne](https://brooksgroves.com/tuolumne/). When someone opens the page, it asks
Caltrans for the highway conditions and myMotherLode.com for its local headlines, and keeps each answer for 10 minutes. It runs on
Cloudflare's free plan and needs no keys. It stores nothing and knows nothing about visitors.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bdgroves/bdgroves.github.io/tree/main/workers/tuolumne-now)

Keep the name `tuolumne-now`: the page looks for it at `https://tuolumne-now.bdgroves1970.workers.dev/`. Until it is there, or if it ever
stops answering, the page uses the copy that GitHub saves.

The button copies this folder into its own repo (`tuolumne-now`), and Cloudflare puts every later change to that repo online by itself.
The rules match `scripts/fetch_tuolumne.py` in `bdgroves/bdgroves.github.io`, and the *Test the Tuolumne helper* workflow there checks that they still agree.
