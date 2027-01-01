# HANDOFF: brooksgroves.com and the story sites

Read this at the start of a new chat. Last updated Dec 28, 2026. (This file is served publicly with the site, so it holds no passwords or private links.)
For the longer story of the redesign, see REDESIGN.md. For how the pages are built, see ARCHITECTURE.md.

---

## Start here (Dec 28, 2026, afternoon)

Everything asked for in the holiday-week chats is live. This section is the short version; the rest of the file is the detail. **If a date below has passed, check the files instead of trusting this list.**

**Went live Dec 26 to 28**

| What | Page | Story |
|---|---|---|
| The Ruby Crest | /ruby-flyover/ | /blog/ruby-crest-record-post.html |
| The Night the Sky Moved | /northern-lights/ | /blog/night-the-sky-moved-post.html |
| Down the Lower Salmon | /salmon-river/ | /blog/lower-salmon-post.html |
| Guadeloupe anoles, rebuilt in 3D | /Anole-watch/ | /blog/six-islands-six-lizards.html |
| 2026, in Review (post number 100) | | /blog/2026-in-review.html |
| The Lake They Lost and the River They Saved (Tasmania story map) | | /blog/tasmania-wilderness-post.html |
| Big Creek, in 3D (Dec 29) | /big-creek/ | /blog/big-creek-post.html |
| Range Finder: map any species (Dec 31) | /range-finder/ | |

**Range Finder (Dec 31, 2026).** `/range-finder/` is a copy. The app, its tests and the ten print-size maps live in `bdgroves/natgeo-style-species-maps`. Change it there, run `npm test`, then `python3 scripts/range_finder.py PATH_TO_THAT_REPO` here, then the generators. It asks iNaturalist, GBIF, Wikipedia and the AWS terrain tiles for everything while the visitor waits, with no keys. If one of them is down, the page says so. Species found all over the world get a globe you can turn (`js/spin.js`); it redraws the map on the side it stops on. The script puts a version on every file's address, so a browser never mixes old and new code. Official IUCN range files must never go into either repo.

**Year-end clean-up (Dec 29, 2026).** Every page was opened at phone and desktop size, and every link was tried from GitHub with a real browser. What changed, so it stays that way:
- **No text under 10px.** About 2,300 labels were 7 to 9.6px. Keep new ones at `.625rem` or more (the one exception is the timeline labels on `races-2027.html` on phones).
- **`/live/` lists what updates itself first.** `"live": true` in `data/topics.json` puts a page there; the rest goes under "Also here."
- **Say "a few times a day", not "hourly".** GitHub runs the timers about three times a day, whatever the schedule asks for.
- **`/404.html` is built by `hub_pages.py`** (`lost_page()`), with the menu, a search box and six ways back.
- **Posts:** the back link reads "← Back to Blog", the title carries the same emoji as its card, and the header has a read time.
- **Tags:** it's "Lidar", not "LiDAR". A pill must match a tag in `tags.html` or it opens an empty list.
- **Dead outside links** point to the Wayback Machine copy of the page.
- Unused WebP copies in `img-opt/` were removed (15 MB). Safe to do again: `web_images.py` makes what it needs.
- **Homepage:** on phones The Work is a compact list (picture on the left), about 18 screens instead of 30. Its first row, **Fly It Live**, is built by `hub_pages.py` from `RIDES`: add a new 3D ride there.
- **Learning:** the three unfinished cards are inside an HTML comment in `learning/index.html`. Move one above the comment when it's ready.
- **Recipes:** "+ Add recipe" and "Admin" are hidden from visitors. Opening `/recipes.html#admin` once shows them on that device for good; `/recipes.html#visitor` hides them again. The password check in the Worker is still what protects the recipes.
- **Em dashes are gone from the site's pages, titles and link previews** (about 3,300). Left on purpose: other people's quotes and paper titles, the published review in `writing/draught-south-land.html`, printouts, and the story text inside the games (some of that code splits on the dash). A lone dash in a table still means "no value".
- **The 2027 race films moved to `bdgroves/reel-2`** (65 files, about 160 MB): `/reel-2/dakar/`, `/reel-2/giro/`, `/reel-2/tdf/`. Posters stay here in `dakar/film/posters/`, `giro/clips/posters/` and `tdf/clips/posters/`, and `make_share_pages.py` reads the names from those. The site is now about 740 MB of 1,000.

**The post robot (X, then Bluesky)** lives in `bdgroves/30DayMapChallenge`, folder `social/x-run`. The calendar is `queue.yml`, what went out is `state.json`, and `python3 social/x-run/robot.py plan` prints it all.
- Anoles went out Dec 28.
- Approved and loaded: northern lights Dec 29 at 10:20 am, Three Sisters Dec 30 at 1:25 pm, Ruby Crest Jan 4 at 1:25 pm, La Soufrière Jan 5, Mono Lake Jan 6, then the Dakar Jan 7 to 22.
- Approved Dec 28 and loaded: Lower Salmon, Jan 25.
- The scheduled task "X robot: start it on time" starts it at 9:08 am Pacific, Monday to Thursday, plus every day Jan 8 to 23. **A post on a Friday, Saturday or Sunday outside those dates needs that schedule changed.** GitHub's own timer is only a backup, and a post more than 90 minutes late is skipped.
- On Jan 26 the same task writes a report on how the clips did. The cycling plan for spring (`PLAN.md`) waits for that.

**By hand, by Brooks**
- Jan 8, about 10:20 am: the Mustique clip, for Bowie's 80th birthday.
- Jan 26: the moon suit Article, after he reads it through.
- Words, clips and pictures for both are in his X release kit (an artifact; find it by that name).

**Ready when he says go**
- Delete the leftover branches `iceland-work` and `iceland-data` in `bdgroves/ruby-flyover`. Checked Dec 29 and he said yes: the scripts match `bdgroves/northern-lights`, and `iceland-data` is a trimmed copy of public Van Allen Probe recordings. Claude can't delete branches from a session (GitHub access answers 403), so he does it on github.com/bdgroves/ruby-flyover/branches. If the recordings are ever needed again, NASA's folder in `work/jobs/space.py` was empty on Dec 29; the University of Iowa has them at space.physics.uiowa.edu/emfisis/Flight/ (RBSP-A and RBSP-B, L2, 2017/03/01 and 02).
- The Strade Bianche clip: a reminder is set for Feb 23.
- The Luminora review: a reminder is set for Jan 3.

**Reminders belong to the chat that made them.** Mustique (Jan 8), the moon suit (Jan 26) and Strade Bianche (Feb 23) come back in the long holiday-week chat, not in a new one. The robot's scheduled tasks don't depend on any chat.

**Working rules that came out of these chats**
- New posts and new public pages need his clear yes. Show a private draft first, and have a separate agent fact-check it.
- Write only the memories he has actually told us. Don't invent feelings, favorites or jokes in his voice, and list anything you guessed so he can cut it.
- No em dashes, and no "it wasn't X, it was Y."
- Robot posts: no @mentions, at most two hashtags, no trending or race hashtags. X only through the official API, never by script in a browser.
- "Go deeper" sections use emoji headings: 🎧 Listen, 🎬 Watch, 📖 Books, then the sources. Open every link before listing it.
- Several chats commit to this repo in a day. Pull right before editing and again before pushing.
- Heavy downloads and terrain baking run on GitHub Actions, on a side branch of the project's repo.
- For a live 3D page: Chrome slows a covered window to about one frame a second, so a quality governor must ignore gaps over 0.6 s. Test on a real phone when you can.
- After a deploy, WebFetch may show an old copy. Add `?fresh=<commit>` to the address.

---

## Where things stand

The redesign (direction A, "Refined almanac") is **done and live**. Every card, page and post has a picture in one house style.

- **Homepage**, in order:
  1. Featured carousel
  2. Start here
  3. Latest writing (4 picture cards)
  4. Six topic cards
  5. Live right now (Kīlauea, biggest quake, Rainier snowpack, Lake Tahoe level)
  6. The Work: 6 sections, 28 cards, every row full (Weather & Water, Volcanoes & Earth, Deep Time, Geospatial, Ecology, More)
  7. Publications
  8. Stories & Journeys
  9. Quote
- **New pages and features:**
  - /topics/ and six topic pages
  - /work/ and /live/ hubs
  - /search/ (Pagefind)
  - The six-door menu on every page, story sites included
  - Keep reading cards, link previews and WebP images
- **Tuolumne County, right now** (`/tuolumne/`, added Dec 29, 2026): Brooks's home county on one page. `scripts/tuolumne_page.py` builds it (run by `hub_pages.py`); its docstring explains every part. To add a project, add a line to `SECTIONS`; a pin, to `PINS`; a chart, to `CHARTS`.
  - **Weather alerts, Groveland's weather, both river gages, fires and quakes** are asked live by the page (Weather Service, USGS, WFIGS) on opening and every 10 minutes after. `/weather.json` and the Sierra Streamflow dashboard's file are only the fallbacks. The river wording ("About normal for the date") uses that dashboard's `history.json`.
  - **Highways and headlines** can't be asked from a web page. They come from a small Cloudflare helper, `workers/tuolumne-now/` (live since Dec 30, 2026; Cloudflare rebuilds it when that folder changes), or from the copy that `scripts/fetch_tuolumne.py` saves, whichever is newer. Past 6 hours old, the page hides the road report.
  - **That saved copy, and the road cameras**, come from the Fetch Tuolumne County workflow. It is set for every half hour, but GitHub's timer runs late and skips a lot (its other timers here really run every 4 to 14 hours). The result sits on the side branch `tuolumne-live` as one commit that is replaced each run, so the site isn't rebuilt. Never edit or merge that branch.
  - Tapping a road camera opens it big (`openCam` in `tuolumne_page.py`): Caltrans's live video when the robot found the stream up, otherwise the newest still. Safari plays it by itself; other browsers load `js/vendor/hls.light.min.js` (Apache 2.0) only at that moment.
  - Headlines are myMotherLode.com's local feed, headline and link only. Crime, injury and death stories and politicians' opinion pieces are skipped on purpose (`SKIP`, `OPINION`).
  - Weather alerts, wildfires and quakes are read by the visitor's browser straight from the National Weather Service, WFIGS and the USGS.
  - The six charts are copies from `bdgroves/30DayChartChallenge`, `2027/sketches/`. Checked Dec 29: population against the Census Bureau's 1790 to 1990 county book, the 174-day Tioga figure recomputed from the Park Service table, the 1879 gold against two mining histories.
  - The hero is `images/features/tuolumne-county.jpg` (Brooks's ChatGPT picture, credited in its caption), also the link preview and the homepage card.
  - Layout rules that keep it neat: project cards sit three to a row, and when the count doesn't divide by three the first card (or first two) grows to fill the row, so put the best one first; charts are two big ones, the 3D Table Mountain (`PLAY`), then the square ones and the tall 4:5 ones (list those in `TALL`); `rows()` splits each group so every row is full, whatever the number. New charts come from `bdgroves/30DayChartChallenge`, `2027/sketches/`: check the numbers first, save a 1600 px JPG in `images/tuolumne/`, add a line to `CHARTS`.
  - **Table Mountain in 3D** (`/tuolumne/table-mountain/`) is built in that same repo (`experimental-table-mountain-3d`). After a change there, run `python3 scripts/table_mountain_3d.py PATH_TO_THAT_REPO`, which adds the title, link preview, way back and local three.js.
  - The weather tile opens the weather station on Groveland itself: `/weather-station/#@37.8385,-120.2327,Groveland,CA`. That page takes any place that way.
  - `VISIT` holds the "Come see it" links (visitors' guide, state parks, museums, the Me-Wuk history page), checked Dec 29, 2026.
  - The homepage has a wide card for it (`#county`), the Maps & films menu has a line, and "Born in Tuolumne County" in every footer links there.
- **Big Creek, in 3D** (`/big-creek/`, added Dec 29, 2026): Brooks's hometown gage (USGS 11284400) in live 3D, on lidar ground with trees and big rocks where the laser hit. Page and code are here; three.js and the data are in `bdgroves/reel-1`, folder `big-creek/`, because this repo is at the 900 MB alarm in `scripts/site_size.py`. Brooks's hero, `big-creek/og-2.jpg`, is on the cards and link previews; `still-2.jpg` is the picture for browsers that can't run the 3D. `big-creek/README.md` has the rest.
  - Story: `/blog/big-creek-post.html`, "The Laser Came on a Lucky Day", live Dec 29, 2026, fact-checked by a separate agent. Figures in `blog/img/big-creek/`. The same day 27 of the 230 "rocks" came out of the creek's `data.json`: they were brush. 203 are left.
  - **Today** reads the gage live from the new USGS service, `api.waterdata.usgs.gov`. The old `waterservices.usgs.gov` goes off for good on Feb 22, 2027 (outages Jan 27 and Feb 15 to 17). Every page is on the new one now; `outpost/outpost.js` and `big-creek/creek.js` keep the old one only as a backup until it goes.
  - Roofs and lots were removed from the trees, the ground color and the wide photo. Never mark, name or show a home there.
  - It's on the Tuolumne page (card and map pin), the homepage carousel, `/maps`, `/live/`, the weather topic page, and linked from The Creek That Isn't There. No social post has been written.
- **Outside follows the seasons** (rebuilt Dec 23, 2026): `js/outside-season.js` holds one list of seasons (the On now and Coming up cards) and one of team blocks (open in season, one resting line otherwise). Preview any day with `/outside.html?on=2027-07-10`. The three Coming up cards show their whole 16:9 hero, like the big card (Dec 29, 2026). Seahawks, Sonora and PLU have their own (`team-seahawks`, `team-sonora`, `team-plu`). The six topic links at the top each have a small picture, cropped in past its title (`--o` is the crop point); the On now one follows the big card. Bump `?v=` on the script tag in outside.html when that file changes with the page's CSS. Dakar, Giro, Tour, Vuelta and Victoria have fixed 2027 dates there: **update them when each new edition is announced**, or the race drops off the cards after it ends. The cycling news robot keeps only big names, big races and big teams (`BIG`/`GEAR` lists in fetch-cycling-news.yml); the page shows three at most and hides the box on a quiet day.
- **My Season cards:** the beer bank puts calories earned (`data/training.json`, `beers`: Garmin workout calories less a flat 100 an hour for resting) against calories poured (`data/beer-log.json`: every Untappd check-in since Dec 2025, as a 16 oz pint at its own ABV), over a rolling twelve months, shown in average logged beers. The 100 is flat on purpose: Brooks's real resting burn is sealed, and using it would give it away. `scripts/beer_strength.py` fills in ABV after each fetch-untappd run (`abv_from`: listed, brewery, style, guess); real strengths go in `data/beer-abv.json`. His signed-in Untappd beers page shows an ABV for every beer, the way to replace the estimates. **The long way to Key West** (Jan 1, 2027; wide card under the other two): run and ride miles along a real 3,649-mile road route from Seattle, with a map and 57 stops (picture, short fact, Wikipedia link). `js/key-west.js` draws it; words, route, pictures and rebuild steps are in `scripts/key-west/README.md`. Preview any distance with `/outside.html?miles=1300`. The count starts over each January 1; `last_year_miles` in `data/training.json` keeps last year's total for the flag, and `fetch_garmin.py` carries it over by itself.
- **Outside, the rest:** one row of six books that refreshes itself, football scores (built from ESPN's schedule feed, since the /teams/ endpoint is blocked from browsers).
  - **The Teams:** football and baseball on the left; Sonora and college soccer on the right. A football team moves to its own line in the resting list once it's done (Dec 29, 2026): nothing coming up on ESPN, and 3 days since a bowl or playoff game or 12 since the regular season (`over` in `loadFootball`, `OS.restTeam` in outside-season.js). It moves back by itself if a game turns up. Seahawks, Sonora and PLU show their hero picture above the card (`.team-pic`). ESPN's college standings have no `losses` stat, so losses come from the whole record. The hand-kept Sonora league table hides itself when Sonora's line in it doesn't match the results. College soccer is PLU from fall 2027 (Aiden Zawilski, goalkeeper, Brooks's nibling), fed by `.github/workflows/fetch-plu.yml` (golutes.com stats, runs only Aug 1–Dec 15; parser tested on PLU 2026: 12-3-5). Whitman 2026 sits in a "Last season" drawer; `fetch-whitman.yml` is paused.
  - **The Big Races** (`#cycling`): four countdown cards (Dakar Jan 9–23, Giro May 8–30, Tour Jul 2–25, Vuelta Sep 4–26, 2027). Each card links to the organiser until its race starts, then switches to its `data-tracker` page if that page exists (HEAD check). `giro-2027.html` and `tdf-2027.html` are built (stage lists from the published routes; per-stage climbing left empty until the roadbooks, and the page hides it while null), and `fetch-race-results.yml` points Giro and Tour at the 2027 files and Wikipedia articles. **To do:** `vuelta-2027.html` once the Vuelta route is presented (early 2027; Sep 4–26, Santiago de Compostela → Madrid), then switch the Vuelta entry in `fetch-race-results.yml`. `fetch-cycling.yml` still reads the 2026 tracker files for its rider stats; the 2027 rollover should move it. Below the cards: the Dakar card and Pro Cycling news.
  - **Dakar numbers (Dec 26, 2026):** timed distances follow the race's Supplementary Regulations of Dec 5 (4,206 km), not the October route table (4,349 km). No road totals: the organizers publish each itinerary the evening before. The numbers live in `dakar/gis/Dakar-2027-Days.csv` and in `DATA` inside `Dakar-2027-Stage-Guide.html`; change both, then run `scripts/dakar_films.js` (films, posters, link cards into `/reel-2/dakar/` and `dakar/card/`), `make_dakar_stages.py dakar/places.json`, `make_share_pages.py`, `make_race_calendars.py`, `web_images.py`, and fix the table and prose in `dakar-2027.html` and the stages in `dakar.json` by hand. The Plage Blanche label is off Stage 11 because nobody has confirmed the shorter special still uses it. The tall social clips are a separate set in bdgroves/30DayMapChallenge (`social/x-run/`). The Dakar diorama (seattle-diorama repo) still shows the October plan.
  - **Dakar:** `scripts/fetch_dakar.py` + `.github/workflows/fetch-dakar.yml` (every 3 h, Jan 9–25) copy Wikipedia's "Stage winners" table into `dakar.json` (`stage_winners`, `rally_winners`, `edition.stages_done/status`). The Outside card shows the latest stage's winners; `dakar-2027.html` shows a Stage Winners table. Tested on the 2026 article. dakar.com's own rankings pages are server-rendered but per-class filtering is done in their JS; we don't use their private endpoints.
- **Games** (/games.html): six cards with pictures: Kellath's Drift, Offline Protocol, Adjuster's Report, Railroad Valley, Plate Hunter, Flag Atlas.
- **Flag Atlas** (/flags/, added Oct 27): flag game with **Flag of the Day** (type a guess; misses show miles and direction; 6 tries; streaks; share) and rounds of 10 in two modes, **Name it** (four choices) and **Pin it** (click where it flies; up to 1,000 points a flag, scaled by kind of place). The Pin it map is drawn from Natural Earth borders via jsDelivr (world-atlas, us-atlas, topojson-client), not map tiles, so it has no place names; CARTO's no-labels tiles now need an API key and Esri's canvas labels countries. Bump the `?v=` tag on flags.js/flags.css in `flags/index.html` with each change (Pages caches for 10 minutes).
  - **The flag robot** (`.github/workflows/flags-robot.yml`, hourly at :23): `flags/tools/build_packs.py` rebuilds the sets from Wikidata weekly (countries, US states, Canada, Mexico, US cities, territories and home nations, first-level regions one or two class steps deep so Sardinia counts, and cities of 100k+ in three population bands so no query passes Wikidata's 60-second limit, all by continent; licenses from Commons; the opening of Wikipedia's article on each flag as its "story", credited CC BY-SA). Bump `BUILD` in it to force a rebuild. `fetch_flags.py` downloads missing pictures (20 min a run) and reads lettering with tesseract to mark flags that spell their place's name (`named`: they sit out the guessing). `finalize.py` marks ready flags, writes `data/places.json`, and schedules Flag of the Day three weeks ahead (themes: Mon/Thu country, Tue state or province, Wed/Sat world region, Fri city, Sun Pacific Northwest). Played days never change; future days are redone if their flag stops fitting.
  - **Go deeper** (Oct 27): `flags/tools/build_deep.py` adds second-level places (provinces, departments, counties, municipalities; Wikidata class Q12357832, one or two class steps down) as one set per country in `flags/data/deep/` — about 12,200 flags in 50 countries (Brazil 3,749, Switzerland, Japan, Colombia, the Philippines, Norway, Poland, Portugal, US counties…). Their pictures are NOT stored in the repo (it would add ~200 MB): the game shows 330 px Commons thumbnails directly. They become playable once `fetch_flags.py` has read them for a printed name (~800 an hour, so roughly a day for all). Not used for Flag of the Day. Bump `VERSION` in build_deep.py to force a rebuild.
  - **Hand calls:** `flags/data/overrides.json` (`"q1221": true` keeps Idaho out of rounds; `false` puts a flag back). The Pacific Northwest set (`data/pnw.json`) is hand-made with written notes; the robot never rebuilds it.
  - Mexico has only 14 flags (most Mexican states have no official flag in Wikidata). Seattle and Olympia aren't on Commons; tribal nations' flags were left out on purpose (use only with the nation's permission). The games-card picture and link preview are the house-style hero `images/features/game-flag-atlas-2.jpg` (Oct 27; prompt in `docs/hero-prompts-games.md`). Ideas next: a map-pin guess, more hand-written Northwest stories, tribal flags with permission.
- **Six Islands, Six Lizards** (brooksgroves.com/Anole-watch/, rebuilt Dec 25): live three.js flight over Guadeloupe with a sea you can drain. The page, the bake scripts and the README are in `bdgroves/Anole-watch` (`docs/`, `map3d/`); edit `map3d/page/*.js`, then `sh map3d/join.sh`. GBIF records refresh there every Monday (`src/fetch_occurrences.py`, sorted by name, label, then island). The post was rewritten with a "what I got wrong" note, the DNA and the ice-age sea levels. Hero prompt in `docs/hero-prompts-anoles.md`. The `map-*` branches in that repo were for downloads and can be deleted.
- **The Lake They Lost and the River They Saved** (`/blog/tasmania-wilderness-post.html`): published Dec 28, 2026. A scrolling story map of the Tasmanian wilderness battles, all in one page: three sticky SVG maps, a before-and-after slider and a "fill the valley" tool. Pictures and maps are in `blog/img/tasmania/`; the hero is `og-1.jpg`, and the real Lake Pedder photo is in the beach section. The open data and the map scripts are on the side branch `tasmania-data`, which nothing on the live site uses.
  - **Kutikina Cave:** both circles are off-center on purpose, so the exact spot stays off the map. Don't re-center them.
  - `franklin-level.png` is data, not a picture (each pixel is the water level that floods it). Never convert or compress it.
  - The Rock Island Bend photo is linked, not shown. It's probably still in copyright.
  - No social post has been written or approved for it.
- **The Toxin That Brought a Chaperone** (`/blog/crotoxin-post.html`): published Dec 29, 2026, fact-checked by a separate agent. A science story about crotoxin, the South American rattlesnake toxin that Slotta and Fraenkel-Conrat crystallized in Sao Paulo in 1938, the first protein toxin anyone had. The 1.35 A crystal structure (RCSB PDB 3R0L, CC0) is live in the page through 3Dmol.js from jsdelivr, with six views: whole, each half, the catalytic pair, the tryptophan contacts, and the escort superposed on the enzyme.
  - Files are all in `blog/img/crotoxin/`: `og.jpg` (Brooks's ChatGPT hero), `crotoxin.pdb` (the entry with water, salts and ions taken out) and `overlay.pdb` (chains A, B and C superposed on chain D). About 550 KB in all, so they stay in this repo.
  - The measurements in the post are ours, made from the coordinates: the escort superposes on the enzyme over 44 Ca within 2 A at 0.86 A rmsd, about 62 percent identical at those positions, and its catalytic pair is still 2.76 A apart against 2.69 A in the enzyme. The post says plainly that the blade-and-handle reading is ours and not Faure's.
  - The fact-check caught eight things, including a first aid line that said to keep the bite below the heart (CDC says a neutral position, Mayo says about heart level) and the wrong lead author on the Mojave venom paper (Strickland, not Zancolli). All fixed before publishing.
  - **If you rebuild the site listings, use a full clone.** A sparse checkout makes `web_images.py` replace real Keep reading covers with emoji placeholders across every post it cannot see the images for.
  - Clip went out on X and Bluesky Dec 29 at 2:14 pm, with the link reply following at 3:48 pm once this post was live.
- **From the Rock Up** (`/tuolumne/history/`): the county's history in eight chapters, added Dec 30, 2026, fact-checked. `scripts/history_page.py` builds it (run by `hub_pages.py`); its docstring has the rules, above all for chapter 3, which keeps to what the two Me-Wuk Tribes say about themselves and links to them. Chapter 1 is full; the others are short and will grow. Chapters 2 and 4 to 8 open with Brooks's ChatGPT pictures, and the captions say so (Dec 31). Chapter 3 has none on purpose: leave it that way. The stone stairs (`og-1.jpg`) are the link preview and the county card. The county page links to it with a wide card (`STORY` in `scripts/tuolumne_page.py`).
- **Tap a hero to see it big** (Dec 30, 2026): `js/site-menu.js` loads `js/lightbox.js` on every page with a hero picture, so new pages get it for free. What counts as a hero is `HERO` at the top of `js/lightbox.js`. On a phone held upright a wide picture opens as tall as the screen, at the spot that was tapped. Pictures inside links still go to their page.
- **Thirteen more heroes** (Dec 31, 2026): all Brooks's ChatGPT pictures in the house style. Covers and cards: Whitby (`blog/img/whitby/og-1.jpg`; `cover.jpg`, our 3D view, stays as the still for the live map), The Castle in the Lake (`og-2.jpg`), Pikas part 2, Project Kiva, LiDAR Explore and secchi (`images/features/<name>-2.jpg`). Page pictures: Films, Live data, Work, Trips (`page(..., alt=)` in `scripts/hub_pages.py` puts one beside the heading), Big Races 2027 (`scripts/make_races_page.py`), the Math Garden (`og-2.jpg`), and `writing.jpg` on /blog/ and the Blog card on /writing/. The Kiva picture is an imagined place, and its post says so.
- **Field page heroes** (Dec 31, 2026): Archaeology, Geology, Hydrology, Paleontology and the Desert & Montane course have Brooks's own ChatGPT pictures now (`images/features/<name>.jpg`, `desert-montane.jpg`), as cover and link preview. They carry the page's own title, so they use `class="page-cover whole"` (no crop) with a `page-cover-cap` line under them that says the picture is imagined. Keep that line: two of them look like real finds.
- **Race heroes** (Dec 30, 2026): the eight 2027 week-long and one-day race pages have Brooks's ChatGPT pictures, `images/features/hero-<race>.jpg`, with no year in the title so they can be used again. Each shows at the top of its page (`.hero-pic`: beside the title on a computer, above it on a phone), as its link preview, and on the Outside cards (`outside.html` and `img` in `js/outside-season.js`). The route-map cards (`<race>-2027.jpg`) stay on The Big Races page (`scripts/make_races_page.py`). The same batch made pictures for The Attic, OUTPOST, the race calculators and the ice chapter (`tuolumne/history/ice.jpg`).
- **The Valley Under the Water** (`/tuolumne/hetch-hetchy/`): the story of Hetch Hetchy before the dam, during the fight and now, added Dec 30, 2026, fact-checked. `scripts/hetch_page.py` builds it (run by `hub_pages.py`); its docstring has the rules. Chapter 6 of From the Rock Up links to it, and so do a card and the Hetch Hetchy pin on the county page. Its link preview and card are Brooks's ChatGPT picture, `og-1.jpg` (Dec 31). The pictures in the page are real photos, except the film. **The film** ("Let the water out", `#film`, Dec 31) shows the valley with the reservoir drained. It is made in the private repo `bdgroves/sierra-engine`, `projects/hetch-hetchy/film-1080p` (`RAINBOWS.md` there has the details; Brooks renders it on his PC in Ubuntu). The full-quality file is on that repo's release `hetch-hetchy-film-v1`. The web copies are `/reel-2/hetch-hetchy-film-1080.mp4` and `/reel-2/hetch-hetchy-film.mp4` (phones). Poster: `film-poster.jpg`. It's on `/films/` too. Keep the two paragraphs that say what was measured and what is a guess. No social post has been written or approved.
  - It opens with a slider between a 1908 photo and a 2019 one, lined up on the same cliffs. The 2019 photo and the dam photo are CC BY-SA 4.0, and so is anything made from them (`og.jpg` too): keep the credits.
  - Both sides of the restore-the-valley argument get equal room. Keep it that way, and keep the footbridge warning.
  - The Sierra Club lawsuit (October 2026) will move on. Check it before editing that part, and now and then anyway.
  - A 3D version of the valley before the dam is being built separately. Its spot is marked in the page.
- **The River That Turned to Stone** (`/blog/river-to-stone-post.html`): published Dec 29, 2026, fact-checked. A science story about Table Mountain, then a climb through the county using his Tuolumne charts. Its 3D map is `/tuolumne/table-mountain/`; the film and stills are in `blog/img/river-to-stone/`, and the charts are the ones in `images/tuolumne/`.
  - The cover is Brooks's ChatGPT hero, `blog/img/river-to-stone/og-2.jpg` (Dec 29). `og.jpg`, the old view from the 3D map, is no longer used on a page.
  - The clip is set for X and Bluesky on Jan 28, 2027, 10:20 am.
- **The Slowest Climbers in the Sierra** (`/blog/slowest-climbers-post.html`): published Dec 31, 2026, fact-checked by separate agents. Lichens from Donner Summit to Bishop, then and now, plus slime molds. The map (9,342 lichen and 606 slime mold records from GBIF), the patch-age slider, the lichen cross-section and the road trip toy all run from one inline script, with the records packed in `LC_DATA`. **No affiliate links or ads on this page**: many of the records are CC BY-NC. Keep the GBIF and photo credits. Keep the line that says to leave every stone at the old stone footings, and never add their location.
- **The Causeway That Comes and Goes** (`/blog/whitby-causeway-post.html`, with the 3D town at `/whitby/`): published Dec 31, 2026, fact-checked by a separate agent, twice. A straight concrete strip at Whitby, Yorkshire, that the tide hides, and where it leads. Edit the post itself; the 3D page's words are in `STORY` and `SECRETS` in `whitby/whitby.js`, and `whitby/README.md` says what each file is.
  - **Names:** Brooks asked for his partner's name to be left out. It says "my partner."
  - **The strip** is almost certainly the cover of the town's outfall pipe. Who laid it and when is unknown, and the page asks. If somebody writes in, add it.
  - **His own photos** (Dec 31): seven from July 17, 2017, `blog/img/whitby/2017-*.jpg`, scenery only, and the section "We had a picture of it all along". The tide that day is from the raw Whitby gauge record (low about 4:45 pm). The photo shows about 185 m of dry strip where the lidar and gauge alone gave about 150, so the December counts are probably low, and the post says so.
  - **The shop sign** is ours, and the caption says so. The words on the real sign in Calm's Minor Mysteries aren't written down anywhere online. If Brooks sends them, quote a few words at most.
  - **The regional map** has a wide and a phone version in a `<picture>`: change both. It's drawn from OpenStreetMap and Copernicus GLO-30: keep both credits.
  - Safety lines stay: the strip isn't a footpath and the map isn't a tide table.
  - Listed on the blog, tags, homepage (Fly It Live), Weather & Water, and `/maps`. No social post has been written or approved.
- **The Castle in the Lake** (`/blog/lough-currane-castle-post.html`): published Dec 31, 2026, fact-checked by a separate agent. The drowned castle in Lough Currane, Waterville, County Kerry (monument KE098-080). Edit the page itself.
  - **The slider** ("drain the lake") draws 34 stills from the 3D scene on a canvas: `blog/img/lough-currane/drain/00.webp` to `33.webp`, 0 to 13 the lake drops 4.3 feet, 13 to 33 the castle goes back up. The script is at the bottom of the post.
  - **The map** has a phone version (`map-phone.jpg`) in a `<picture>`. Change both. Outlines are OpenStreetMap: keep the credit.
  - **The satellite picture** (`from-space.jpg`, and the last shot of the film) is Esri World Imagery with Vantor's WorldView-2. Keep the credit line under it. Esri allows stills on personal pages with that line; its list doesn't mention video, so check before the film goes on social media.
  - The castle is a guess and the page says so. Only the footprint, wall thickness, wall height and gap are measured. Keep "possible remains of a castle".
  - **The Loch Doon section** ("One more castle in a lake", added Dec 31, 2026) has its own slider: `blog/img/lough-currane/doon/00.webp` to `54.webp`, 0 to 40 the castle goes ashore, 40 to 54 the loch comes up 27 feet. One script at the bottom of the post runs both sliders. The castle's shape is MacGibbon and Ross's 1889 plan. Checked against its sources by the chat that wrote it, not by a separate agent.
  - `doon-2021.jpg` is James T M Towill's photo (Geograph 6832718), CC BY-SA 2.0. Keep his name, the license link and "cropped" under it. `doon-1889.jpg` is from the 1889 book and out of copyright.
  - The cover, `og-2.jpg`, is Brooks's ChatGPT picture (Dec 31). `og-1.jpg`, the view from the 3D scene, is no longer used on a page.
  - Listed on the blog, tags, homepage, Archaeology, `/films/` (In miniature) and `/maps.html`. No social post has been written or approved.
- **2026, in Review** (`/blog/2026-in-review.html`): published Dec 28, 2026, post number 100. Its totals are a snapshot, so leave them alone. Cover: the house-style map-on-a-table hero (`og-3.jpg`, Dec 28); the older ten-picture collage (`og-2.jpg`) closes the post.
- **Watching a Mountain Burn** (`/blog/watching-a-mountain-burn.html`) has its own page layout, so `post_polish.py` skips it. Its cover (`og-1.jpg`) is placed by hand in a `hand-cover` figure under the tags. To change it, edit that figure as well as `IMAGE_OVERRIDES`.
- **Every Flight So Far** (`/blog/every-flight-so-far-post.html`, Dec 24): the roundup of all 27 films, live flights and miniatures, with two locator maps (`scripts/every-flight/map.py`). New film? Add it to `FILMS`, `MINIATURES` or `WEATHER` plus `PREVIEWS` in `scripts/hub_pages.py` (a silent 6 s, 480 px clip in `films/previews/`). The post is a snapshot from Christmas Eve, so leave its count alone.
- **La Soufrière, before and after** (`/blog/la-soufriere-before-and-after-post.html`, Dec 24): a 57 s film with two drag-to-compare pictures. Code in `scripts/soufriere/film/`. The 2014 surface model is CC BY-NC 4.0: keep the credit, and never put ads or affiliate links on the post or sell the film. Its house-style hero (`og-2.jpg`) and the roundup's (`blog/img/every-flight/cover-2.jpg`) went in on Dec 28.
- **The whole cycling season** (Dec 24): relief-map guides for the Tour Down Under, Paris-Nice, Tirreno, Catalunya, Itzulia, Romandie, Suisse and 16 one-day races, same player as the Giro and Tour. How to rebuild, and what to swap when a route comes out: `scripts/race-guides/README.md`. Every race takes a turn in On now (`js/outside-season.js`); only one one-day race shows at a time (`group: 'oneday'`).
  - **The race desk** (`#desk` on Outside, under On now): results, news and what's next in one box. It replaced the Pro Cycling block at the bottom of the page. Code: `drawDesk()` in outside.html.
  - **Who fills it:** `fetch-race-results.yml` reads every stage race from Wikipedia and saves `data/*-2027.json` plus the leader in `cycling.json`; `fetch-cycling.yml` does the one-day winners, the same afternoon. The reader was tested on all six 2026 tours. Any race with an `end_date` in fetch-cycling.yml belongs to the results robot, so the two don't overwrite each other.
  - **Route watch:** last checked Dec 25, 2026, no new routes. Next up: the Vuelta route on Jan 14, 2027, then Catalunya in February. Notes in the race-guides README.
  - **Still to come:** the real roads for Catalunya, Itzulia, Romandie and Suisse, and the 2027 courses of most one-day races.
- **Outside live scores** (`js/outside-live.js`, added Dec 24): when the Seahawks, Huskies, Wolf Pack, Mariners or Rainiers play, a big score tops On now; it asks again every 30 s, keeps the final for 12 hours from the start, then hides. Preview with `/outside.html?live=sample`. The daily quote (`MOTIVATION_QUOTES` in outside.html) now sits under On now.
- **Flight over Rapa Nui** (/rapa-nui/, added Dec 24): live three.js flight, own README, scripts in `scripts/rapa-nui/`. The quarry is a cut-down copy of a CC BY-NC 4.0 model (Lipo, Hunt, Pingel): keep the credit, and never put ads or affiliate links on the flight or its post. Post: `/blog/rapa-nui-flight-post.html`.
- **Flight over the Three Sisters** (/three-sisters/, added Dec 24): live three.js flight on USGS lidar, built from the Grenadines page; own README, bake script in `scripts/three-sisters/`. The west side needed the September 2026 lidar tiles (OR_Western_D23), which the USGS elevation service did not have yet. Source downloads live in the private blotter repo, branch `flight-data`. Post: `/blog/three-sisters-post.html`.
- **Flight over the Grenadines** (/grenadines/, added Dec 23): live three.js flight, own README, bake scripts in `scripts/grenadines/`. It never marks where a living person lives; keep it that way. Post: `/blog/grenadines-flight-post.html`.
- **FuelCast on the homepage:** its card under More is now the Outside card (Dec 29, 2026), because FuelCast is behind a sign-in and led visitors nowhere. The 🔒 link stays in the Outside menu for Brooks. It's also off /topics/sports/, /live/ and the Keep reading cards (`exclude_urls` in `data/topics.json`). The page itself and its entry on /tags.html are still there.
- **FuelCast menu:** the private pages take the site menu too: `python3 scripts/site_nav.py --other-site ../fuelcast/site`, then commit there.
- **Mono Lake, lifted** (/mono-lake/) and **Crater Lake, unmade** (/crater-lake/), added Dec 23: 3D maps with their own READMEs. `weight.js` is the same file in both; change both. The crust movement is a model, not a measurement, and every page that mentions it must say so. New October Mono level goes in `mono-lake/data.js` (`levels`). Post: `/blog/two-lakes-post.html`.
- **Ham radio** (/radio/, added Oct 31): "On the Air" hub for Brooks's path to a General license. Live grey-line map (d3-geo + world-atlas land, canvas) with the ISS from its TLE (satellite.js), its radio footprint and ground track; tap to aim (beam heading, distance, hops, day/night there); ISS passes over Lakewood; a licence logbook (localStorage key `bg_radio_log`); the General HF band chart; ISS/SO-50 frequencies (checked against ARISS Oct 27); phonetic speller. A "2027 plan" section (his New Year's goal: Technician Feb 9 or Mar 9, General by the June 8, 2027 W7DK session, before the General pool retires June 30, 2027) with the books (ARRL Ham Radio License Manual 6th ed., General Class License Manual 10th ed.) and Radio Club of Tacoma clubhouse details (exams 2nd Tuesday by reservation at hamstudy.org/sessions/w7dk; weekend Tech class; 10-week Monday General class). Code in `radio/hub.js`. The TLE comes from `radio/data/iss-tle.txt`, refreshed twice a day by `.github/workflows/fetch-iss-tle.yml` (CelesTrak); the page falls back to CelesTrak and wheretheiss.at from the browser. `/radio/study/` is the Ham License Cheat Sheet (Technician + General, built on the GISP cheat sheet's layout: collapsible sections, e/c keys, exam facts checked Oct 31). `/radio/channels/` is the South Sound Channel Plan (repeaters from the W7DK list on a range scope, exported as a CHIRP CSV; `radio/channels/radio.js`). Linked from Work → Projects. No homepage card yet (needs a hero image). Ideas next: DX cluster spots, PSK Reporter map of who heard him once he has a call sign, more satellites.
- **Race calculators** (/calculators/, added Dec 22, 2026): `swim-test/` (threshold swim pace from two swims, yards and meters) and `race-day/` (70.3 splits and finish time at two weights, plus what would save the most time). All the math is in `calculators/model.js`; run `node calculators/model.test.js` after touching it. The bike model counts half the climbing, a share set by six real rides from Victoria 2018 that are kept as a test (average miss 3.5 min, worst 5.3). Numbers stay in the browser (localStorage `bg_calc_swim`, `bg_calc_race`) or travel after the `#` in a copied link, which the page strips from the address bar before analytics loads. No personal numbers are in the pages. Bump the `?v=` tags in the three HTML files with each change. In the Outside menu, and linked from the Road to Victoria card. Needs a hero image (uses `outside.jpg` for now). Ideas next: a taper planner and a sweat-rate calculator.
- **OUTPOST** (/outpost/, added Oct 31): concept page for Brooks's own sensor station (sensor → ESP32/LoRa node → Raspberry Pi gateway → GitHub CSV → dashboard). Phases: kitchen table, backyard, Chambers Creek beside USGS 12091500, an alpine lake as ALPINE-WATCH ground truth. Live USGS gauge chart (client-side, new USGS Water Data API with the old one as backup; drawn at its real width) and a solar power-budget calculator in `outpost/outpost.js`. Has a per-phase shopping list (tabs, ticks saved in localStorage key `bg_outpost_shop`, copy-as-text; Heltec V4, SenseCAP Solar Node P1/P1 Pro and RockBLOCK 9603N prices checked Oct 31). Nothing built yet.
- **Maps:** dashboard cards are whole links, places-lived zoom fixed, Chiricahua National Park added (made a national park Oct 20, 2026).
- **Analytics:** Cloudflare Web Analytics is on and verified. The token is in `data/analytics.json`, and `scripts/analytics.py` adds the beacon to all pages. Automatic injection never worked, because the site is served by GitHub, not through Cloudflare.
- **Story sites:** all seven memoir collection cards have pictures, and the Westin, Y2K and Journal home pages have covers. The Plate Hunter post has its cover too.
- **Beer note picture:** a watercolor pint with Rainier and the Port of Tacoma (`images/thumbs/beer-note.webp`, full size in `images/features/beer-note.jpg`) sits above the beer note on the homepage, the Writing page and the memoir home page. Clicking it opens Ko-fi. The Games hub and every game (including Flag Atlas and Plate Hunter) have a "Beer money for the game maker" box above the footer, styled once in `css/beer-note.css`. A stronger fade in dark mode hides the paper edge.
- **Branches:** cleaned up. The website repo has `main` plus `link-report` (the link checker's output). secchi's `dotnet-stream` is work in progress, so leave it.

- **Learning courses fact-checked (Dec 25, 2026):** all ten courses read line by line and about 300 corrections made, the shakiest against sources (USGS, NPS, WDFW, Billboard, obituaries), the rest from general knowledge. Found and removed: made-up quotes credited to Abbey and Powell, and an unverifiable book. Rule for new lessons: no quote without a source, no "still alive/current" claims without a date. The ham sheet was checked against the 2026–30 Technician and 2023–27 General pools (6th errata), the GISP sheet against GISCI pages, and the two reading companions against the Yale lecture page and Andrew James's chapter (no changes needed). **Watch:** the FCC license fee goes from $35 to $45 thirty days after Federal Register publication (radio/index.html, radio/hub.js, radio/study); the General pool changes July 1, 2027; NAD 83 and NAVD 88 are replaced in September 2027; new GISCI blueprint June 2027.

## Open items (pick from here)

1. **Keep writing stories.** Published so far: *Hurricane Gilbert* and *The Math Gods of Brenham* (both Blinn). 33 ideas are left.
   - The list is the Google Doc "Story Ideas" in Brooks's Drive, with the same list in `brooks-memoir/STORY-IDEAS.md`.
   - Tick off both when a story is published.
2. **Analytics (reviewed Dec 14, 2026).** Search Console, last 3 months: 345 clicks, 64.3K impressions; HopLove is ~63% of clicks, Rainier Snowpack the top single page. Acted on: homepage "Most visited" row (HopLove, Rainier Snowpack, #30DMC, Flag Atlas); the carousel leads with Rainier Snowpack Nov–Apr and HopLove the rest of the year; HopLove hop-page snippets name a confident swap; retired HopLove beers keep their pages. The Cloudflare beacon is now also on HopLove, rainier-snowpack, dipodomys, solstice, PELE, puget-tides, aftershock, mother-lode, secchi, lahar-watch and the 30DMC 2026 gallery, so the Cloudflare numbers cover them from Dec 14. Look again in March.
3. **QGIS:** stay on 4.2.2. Releases 4.2.3 and 3.44.15 are blocked by Smart App Control (QGIS issues #67751 and #67814, no fix yet). A weekly check was offered but not set up.
4. **Optional:**
   - Alt text for the hero pictures
   - A Lighthouse speed and accessibility pass
   - A HOLDOVER prompt once that game is built
5. **The Ruby Crest** went live Dec 27, 2026 at /ruby-flyover/ (repo bdgroves/ruby-flyover, page on branch `live`). The race story is at blog/ruby-crest-record-post.html (published the same day). The X and Bluesky post is approved for Jan 4, 2027, 1:25 pm.
6. **The Night the Sky Moved** went live Dec 27, 2026 at /northern-lights/ (repo bdgroves/northern-lights, page at the root of `main`, page source and data jobs in `work/`). The hero is Brooks's ChatGPT picture (`blog/img/northern-lights/og-2.jpg`, also `og-2.jpg` in that repo). The science post is at blog/night-the-sky-moved-post.html (published Dec 28, 2026, fact-checked). The X and Bluesky post is approved for Dec 29, 10:20 am. He and his partner stood by the prison at Hólmsheiði "as best we remember"; if he names another spot, bake it as a new stop.
7. **Down the Lower Salmon** went live Dec 28, 2026 at /salmon-river/ (page and code here, README there; the 250 MB of ground and river files are in `bdgroves/reel-1`, folder `salmon-river/`). Post: `/blog/lower-salmon-post.html`, fact-checked. Bake scripts and trip notes: private blotter repo, branch `flight-data`, `salmon-page/`. Captions live in each day's `data.json` in reel-1. `?day=1` to `5` opens a day. On Dec 29 the post got two more sections (the county line boulder, and where the Salmon ends) and the confluence map `blog/img/lower-salmon/three-lines.jpg`; its scripts are `three_lines_*.py` beside the bake scripts. Which hat is the guide's and which is Aimee's was never confirmed. The clip is approved for X and Bluesky on Jan 25, 2027, 10:20 am.
8. **Parked:** the secchi note to the Tahoe Institute and UNR alumni.

## Where the big videos live (since Dec 27, 2026)

GitHub wants a published site under 1 GB, and this one had reached 1.75 GB. The 48 videos over 5 MB now live in two small public repos, `bdgroves/reel-1` and `bdgroves/reel-2` (GitHub Pages from `main`), at `brooksgroves.com/reel-1/<file>` and `/reel-2/<file>`. `data/video-shelves.json` lists each one with its old address.

- **New film:** put anything over 5 MB in the reel repo with more room (keep each under 900 MB, start reel-3 after that), then use the `/reel-N/<file>` address in the post. Posters and hover previews stay here.
- **Check:** `python scripts/site_size.py` prints the size and names any video that should move.
- **Replacing a video:** use a new filename, same as pictures.

## How to add a picture (the routine)

1. Prompts use `docs/hero-image-prompt.md` (the house style). Filled-in sets are in `docs/hero-prompts-*.md`.
2. Save the image to `images/features/<name>.jpg`, or `blog/img/<post>/og.jpg` for a post.
   - **Use a new filename when replacing an image** (for example `-2`), so browsers don't show a cached old one.
3. Where to wire it:
   - **A post:** add it to `IMAGE_OVERRIDES` in `scripts/keep_reading.py`. That covers the cover, cards and link preview.
     - `og_tags.py` lets an override replace a topic stand-in, but keeps a post's own chosen `og:image`. If a post's own og:image is a screenshot, edit its meta tag directly.
   - **A homepage Work card:** make a 640×360 WebP in `images/thumbs/` and change the card's `src` in `index.html`.
   - **A dashboard on the topic or hub pages:** set `img` in `data/topics.json`. Edit only that value; never rewrite the whole file.
   - **A new card type with its own `<img>` class:** add the class to the `CARD` regex in `scripts/web_images.py`.
4. Run the generator chain from `scripts/`, in this order:
   `home_topics keep_reading topic_pages hub_pages site_nav og_tags post_polish analytics seo web_images`
   If you change `IMAGE_OVERRIDES` and run the chain right away, delete `scripts/__pycache__` first (or set `PYTHONDONTWRITEBYTECODE=1`). Two edits in the same second can leave Python reading the old list, and a post keeps its old cover.
5. Push, wait for "Deploy Jekyll…" to succeed (it starts after "pages build and deployment" ends, about six minutes in all), then check the live page.
   - "pages build and deployment: cancelled" is normal.
   - If the deploy fails with "in progress deployment", re-run the failed job.

## Gotchas learned the hard way

- **Pictures are 16:9 with the title top-left.** Any crop that isn't 16:9 cuts the title.
  - Fixed on Outside Dec 28 (HopLove, Dakar and the race cards had 16:7, 2:1 and 21:9 rules). The homepage publication card uses `.pub-item.has-art`.
  - An `<img>` with `width`/`height` attributes also needs `height:auto` in its CSS, or the aspect-ratio is ignored.
  - Post covers trim from the bottom (`object-position: center top`).
- **In the page, calendar dates** ("2025-09-02") go through a formatter, never `new Date(...)`.
- **The sandbox can't reach most sites.** Check live pages with WebFetch or Brooks's built-in browser, when it's connected.
- **This session can't delete GitHub branches.** Brooks does it from PowerShell. Give him `git -C <folder> …` commands, so they work from any folder. A bare `cd` plus a command that fails can run in the wrong repo.
  - His website folder is `C:\Users\brook\Projects\bdgroves.github.io`.
  - He also has a secchi copy in WSL (`\\wsl.localhost\Ubuntu\home\brook\secchi`) besides `C:\Users\brook\Projects\secchi`.
- **Story sites** (memoir, westin, journal, y2k) are private repos behind Cloudflare Access. Don't feature them on the homepage, and never make them public.
- **Brooks's Windows laptop has Smart App Control.** New pixi envs, rasterio and QGIS updates get blocked. Heavy work goes to GitHub Actions or WSL. forge3d renders through the trusted humphreys-orbit env (the `f3d` function).
- **Small © on every map** (Dec 29, Brooks: "make it subtle", then "add that to all the maps"). Where it lives:
  - **His name in every footer goes home** (Dec 31, 2026), like the name at the top: `.footer-name a` and `.footer-home` in `css/site-footer.css`. It must look like a name, not a link: no underline, no color change, no hover effect. Pages with their own small footer (race guides, 3D maps) use `style="color:inherit;text-decoration:none"`. New pages: do the same.
  - Leaflet and MapLibre maps on this site: one rule at the end of `css/site-footer.css` puts "© Brooks Groves ·" in front of the map's own credits. `scripts/build_footer_js.py` sends the same rule to every project site that loads `js/site-footer.js`. It skips `/little-free-pantry/`, which is the Rotary club's.
  - 3D maps and drawn maps: a 10px `.cr` line in a bottom corner (Salmon, Three Sisters, Rapa Nui, Grenadines, Mono Lake, Crater Lake, California by Decibel, the four maps in `blog/four-maps/`, the ham radio map, the Tasmania story). The race guides and Little Reno have it in their footers; new guides copy the Giro one.
  - Other repos: ruby-flyover (`live` branch and `crest/page/`), northern-lights, Anole-watch, seattle-diorama, peavine-watch, 30DayMapChallenge.
  - The words behind it are the "Using my maps" note at the bottom of about.html (`#using-my-maps`). Give new maps the same line. Pictures and films already published were left alone.
- **Blog voice is friendly and warm.** A separate agent fact-checks a post before it's published. Every new post gets a picture.
- **Commits end with:**
  `Co-Authored-By: Claude <model name> <noreply@anthropic.com>`
  `Claude-Session: <the current chat's own session link>`

## Where things live

| What | Where |
|---|---|
| Website | `bdgroves/bdgroves.github.io` (GitHub Pages, Jekyll via Actions) |
| Memoir, Westin, Journal, Y2K | `brooks-memoir`, `westin-stories`, `brooks-journal`, `y2k-journal` (Cloudflare Pages) |
| Redesign running log | The redesign Google Doc in Brooks's Drive (Roboto); search Drive for it |
| Story list | Google Doc "Story Ideas" in Brooks's Drive, and `brooks-memoir/STORY-IDEAS.md` |
| Picture prompts | `docs/hero-image-prompt.md`, `docs/hero-prompts-*.md`, `brooks-memoir/docs/picture-prompts.md` |
| secchi | `bdgroves/secchi`, with its own HANDOFF.md |
