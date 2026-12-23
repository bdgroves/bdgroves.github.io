# Railroad Valley · The Signal · On Foot

[Drive in from Ely first](https://brooksgroves.com/games/railroad-valley-3d/drive.html) · [Open On Foot with the new models](https://brooksgroves.com/games/railroad-valley-3d/walk.html) · [Same build without them](https://brooksgroves.com/games/railroad-valley-3d/field.html) · [Previous Signal build](signal.html) · [Development story](THE-SIGNAL.md)

The first thing to try is a lap around the broken Jeep. Stand close enough to see the ribs in the headlamp glass. Crouch by the passenger fender. At dusk, the dial throws amber light across the metal. From there, find the pole with the blue glass on top. It takes a couple of minutes to walk the loop at a normal pace. You can always turn around and see where you came from.

## Take a walk

1. Open **How to play → Face the line pole**. That turns you toward the pole without moving you.
2. Use your left thumb on the stick and drag the landscape with your right thumb. On desktop use WASD or arrows and drag the mouse. **Auto-walk** frees your thumb to steer. **Fast** and **Crouch** change your pace.
3. Inspect the pole, then face the gate. Inspect the wire, find the test box and walk back to the Jeep. You can also tap the compass for **Bearings**. It shows straight-line distance and direction. Steer around things yourself.
4. **Settings** lets you change the light, sound, quality and head motion. In free walk you can change the time and jump to distant sites. Try the south windmill around sunset.

| Key | Action |
|---|---|
| Q / Shift / C | Toggle auto-walk / hold fast pace / toggle crouch |
| E / Space | Story or actions / nearby prompt |
| Z | Zoom in on the receiver or a distant landmark, then return to wide view |
| B / I / N | Bearings / water / field notes |
| F / H / ? | Flashlight / controls / help |
| R | Return to the Jeep in free walk |

## Play for keeps

Choose **Play story**, pick a traveller and read the opening carefully. Who knows where you went? Stay by the Jeep if you think someone will come, diagnose the fault, or risk a walk across the valley. Use **Inspect / actions → Travel** for long legs. Check the cost before committing. The cairn holds Raymond Hollis’s logbook. The contents matter.

Routine drinking is automatic. Each traveller packs different water: 8 L (works on vehicles), 9 L (knows the country) or 15 L (over-prepares), with 1 L of it in the canteen. You also choose who knew you were coming out here. Every roll is now shown as a die, with the formula and the result. The cans beside the Jeep represent the reserve and pack away when you leave. A deliberate sip uses up to 250 mL. It costs a minute. The receiver on the fender runs from the starter battery. Try 1530 kHz after dark (by day the band is dead, as in the original). Each listen costs five minutes and one percent of charge. The starter needs twenty percent. The numbers stay reliable as Clarity falls.

This is a fictional game. Do not use its water sources, paths or survival simulation for real travel.

## walk.html: the new models

`walk.html` is `field.html` with `window.RV_MODELS` set. That loads `src/field-models.js`, which swaps in the Blender models made for the text game: windmills, homestead and tree, tank, cattle, cairn, headframe, Ray's truck, and the corridor, bay and bottle wall. Rules, story, saves and the existing Jeep are the same. If a model fails to load, the original shape stays. Models come from `../3d/assets/` and are built by [`tools/blender`](../../tools/blender/).

## What changed in this edition

- A weathered orange Jeep with square lamps, ribbed lenses, grille recesses, arch hardware, tailgate details, wipers, wiring, battery leads and a physical AM receiver. The dial follows the selected frequency. The vehicle remains broken down until a successful story repair.
- Three new close-range observations on an approximately 150 m loop. They add atmosphere without unlocking distant clues. The Jeep’s interaction radius is now 8 m. The other story locations retain their existing proximity rules.
- A live compass, selectable bearings, proximity actions, two-thumb controls, crouching, auto-walk, a fast pace and optional movement of the camera with each step. Auto-walk stops at a selected destination, an obstruction, a menu or a loss of focus. Long journeys still use the original time and water accounting.
- Separate field.html entry point and railroad.valley.signal.field.1 browser storage. Choosing another traveller replaces only this edition’s save. The older pages, saves, terrain and imagery are unchanged. [Terrain and art credits](README.txt).

## How to help

Play the first lap on your phone or tablet. Tell Brooks the first moment you got lost, if a button was hard to reach, and which clue made you want to keep going. Include the device, browser, orientation and a short reproduction if something breaks. Contributions are especially useful for mobile graphics, vehicle materials, Nevada field sound and playtesting the survival balance. Please include rights and credit information with proposed assets.

Run a local server from this folder with `python3 -m http.server 8000`. Open `http://localhost:8000/field.html` in a current browser. Add `?gl` to force WebGL 2. Run `node field-tests.mjs` with a recent Node version. The [results](field-test-results.txt) cover 22 checks plus 3,000 scripted trials on the reduced network. The trials use the same seeded policies as the earlier build. They do not measure the complete 37-node game or device performance.

For a device check, test a simultaneous walk and turn, a cancelled touch, a background and return, rotation, a sip, radio playback, the first three observations, a reload and a resumed trip. Confirm the previous build still opens its own save.

## Rendering follow-up

When frame rates fall, auto quality reduces the number of pixels drawn while moving and reuses nearby shadow maps between updates. The scene returns to its stationary resolution when you stop. Manual quality selection overrides that behavior. The original terrain and survival routes are unchanged.
