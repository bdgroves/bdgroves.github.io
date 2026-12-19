# 06 · Sound design plan

*For the trailer first, and for the game (roadmap item 7). The principle: **the desert is quiet, and the quiet is the threat.** Sound carries the mystery that the picture must never confirm.*

## Palette

| Layer | What | Source idea | Rule |
|---|---|---|---|
| Wind | Low, broadband, gusting, with grit on gusts | field recording or CC0 library | Never constant. It drops out before every important beat |
| Engine | Cherokee-type inline-six running, then cutting | library | A real cut, not a fade. Then the **ticking of cooling metal** (canon: "The metal is still ticking.") |
| Starter | One crank that doesn't catch, a click | library | Once. A second try only if the picture needs it |
| Gravel and playa | Boots on gravel, crunch on salt crust, a softer step on silt | Foley | Pace slows as the film goes on (fatigue), matching the dusk beats |
| Water | Slosh in a jerry can, canteen cap thread, one swallow | Foley | The single most intimate sound in the film. Close, dry, no reverb |
| Door and hood | XJ door clunk, hood prop rod | library | Same perspective every time (continuity) |
| Ammo can | A latch, a metal lid, paper | Foley | |
| AM radio | Tuning sweep, distant stations fading in and out (night skywave), **the 1530 carrier: a steady tone with no modulation** | synthesized | See below |
| Fragmented speech | **Real-station chatter while tuning:** a traffic report, a forecast, a talk-radio caller about lights. **On 1530, only the digits voice** (below) | voice actors or CC0 | Never a warning, never aimed at the player |
| Drone | A sub-bass bed, restrained, almost felt rather than heard | synth | Enters only after the logbook. Never swells into a "scare" |
| Crickets and night | Sparse insects after dusk, a single distant coyote at most | library | Tells time of day without a cut |
| Game UI | The original game's die roll and success/failure stings (`engine.js` Web Audio) | captured from the game | Only under real gameplay shots |

## The 1530 carrier (the signature sound)

- A steady sine-like carrier with faint AM-band hiss, **no music, no ID, no programme.**
- **Four minutes on, eleven seconds off** in the game. In the trailer, compress the on-time, but keep the gap at a full **eleven seconds of true silence.** That's the scare: everything (wind, drone, hiss) drops to zero, then comes back.
- Under it, after the gap, a few hundred milliseconds of a fast, regular, modem-like tone pattern.
- **The one voice:** in a single gap, a calm woman reads digits, "six of them, then six more" (canon, `carrierLine`). Flat, unhurried, slightly band-limited (300–3000 Hz) with AM hiss. She never says anything else. In the trailer, three or four digits are enough. Use a voice actor or a clearly licensed voice, never a cloned real person.
- Make it reproducibly in ffmpeg (no paid tools):
  - carrier: `ffmpeg -f lavfi -i "sine=f=1000:d=8" -f lavfi -i "anoisesrc=c=pink:a=0.03:d=8" -filter_complex "[0][1]amix=2,lowpass=f=3000,highpass=f=200,volume=0.6" carrier.wav`
  - data burst: `ffmpeg -f lavfi -i "aevalsrc='0.4*sin(2*PI*(1200+1000*gt(mod(t*30,1),0.5))*t)':d=0.6" burst.wav` (frequency-shift-keyed tones)

## Strategic silence: where the sound goes to zero

1. The instant the engine dies, before the ticking starts (half a second).
2. When the ammo can lid lifts.
3. **The eleven-second gap** (it can be shortened to about 3 s in the 15 and 30 s cuts, but it must still be total).
4. Between the lights holding and one going out.
5. Before the title.

## Audio bridges (sound leading picture)

- Ticking metal carries over the cut to the water inventory.
- Footsteps start under the cairn's wide shot, before we see the walk.
- The carrier starts **under the logbook text** (Ray wrote about it) before we see the radio. It's the link between his 2003 and our tonight.
- The carrier returns under the title.

## Mix and delivery

- Dialogue-free mix. Web: −16 LUFS integrated, −1 dBTP. Social: −14 LUFS. (`assemble.sh` uses ffmpeg `loudnorm`.)
- Captions describe sound for viewers with autoplay muted: [engine cuts out] · [metal ticking] · [radio static] · [a steady tone on 1530] · [silence].

## In the game

The same palette, spatial (Web Audio `PannerNode`): wind direction from the weather, the Jeep ticking for the first in-game hour after the breakdown, footsteps by surface type, and the radio from the fender with distance falloff. The eleven-second gap should be **audible in real time** when the player sits with the receiver at night. It costs nothing, and it's the best moment in the game.
