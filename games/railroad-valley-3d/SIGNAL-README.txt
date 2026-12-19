RAILROAD VALLEY — NINE LITRES
Stage 6: The Signal | 19 December 2026

Open signal.html in the same hosted directory as the existing Stage 5 index.html.
All surveyed terrain, NAIP photography, Three.js vendor files, procedural plants,
original Jeep and daylight/night renderer are shared without any changes.
There is no new external runtime dependency. Local use requires an HTTP server,
not file://. Add ?gl to explicitly select WebGL 2.

Controls
Play story > choose a traveller (every kit starts with nine litres).
WASD / arrows or the touchscreen left stick to walk; drag to look; E opens
local actions; I opens water; F toggles the flashlight. Use the Travel action
for simulated long walking legs. Free walk retains the location selector.
Story mode now charges distance/time/heat/water for actual walking, including
between locations. Position and trip state are saved in a new localStorage key;
the Stage 5 save and entry page remain untouched.

Water: One litre canteen, eight litres in spare containers at the beginning,
22 L total carrying capacity. Routine sips are accounted for automatically.
The water inventory allows a deliberate sip of up to 0.25 L, reducing supplies,
paying a finite hydration debt and/or storing a finite hydration buffer. A
short first-person canteen animation plays. Collected water is capped; a source
or stash retains its uncollected remainder. All physiology numbers are game rules.

Radio: The AM slider accepts 530–1710 kHz in 10 kHz steps. Listening costs five
simulated minutes and 1% starter battery. Synthesized static and a short
time-compressed 1530 carrier sample represent the four-minute/eleven-second
cycle. Clarity affects both the visual field and the radio sound; readings
remain numeric. The original logbook and carrier prose drive the clue chain.

Below: Read R.H.'s notes, investigate the buried sensor, discover his truck and
his last notebook, then find the lid two kilometres north of the dig site.
The shaft has the original endurance checks and time costs. The walkable
corridor includes cable trays, maintenance bay, working standpipe, desk,
maintenance clipboard, a passive equipment cart, a sixty-metre bottle artwork,
folded jacket and the notebook. The corridor continues north but the game does
not reveal where it leads. The bottle artwork is not a code. The cart is not
an active robot; no origin or supernatural explanation is confirmed.

Testing: node signal-tests.mjs
17 regression checks including actual story dialog callbacks in a lightweight
DOM fixture, deterministic seeded 3,000-run survival exploration. The trial
routes exercise the reduced Stage 6 network and are NOT the original 37-node
survival benchmark. They are not evidence of matching the legacy 4/7 target.
The graphics and real touch/audio/performance require browser/device testing.
No photorealistic new model download was added. Underground art and geometry
are original procedural interpretations. Ground locations remain fictional
story placements, not verified real facilities or water sources.

Existing Stage 5 source and GIS attribution: README.txt.

Stage 6.1: Starts at modest resolution, freezes rendering behind dialogs,
reduces stationary repaint frequency and improves the physical water can models.

Development checkpoint (19 December 2026)
See DEVELOPMENT-NOTES.md for the feature inventory, verification status,
prioritized roadmap, playtest checklist and technical resource decisions.
See THE-SIGNAL.md for the narrative development retrospective.
