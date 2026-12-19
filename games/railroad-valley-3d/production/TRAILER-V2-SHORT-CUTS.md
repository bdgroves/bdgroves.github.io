# Railroad Valley · Trailer v2 short cuts

[30-second edit list](edl-trailer-v2-30s.csv) · [15-second edit list](edl-trailer-v2-15s.csv) · [Original v2 list](edl-trailer-v2.csv) · [Handoff 2 audit](05-CINEMATIC-REVIEW.md#handoff-2-audit-and-trailer-v2-dec-19-evening)

## Brooks’s first viewing of v2 · 19 December 2026

**Brooks** found the sound a little harsh and suggested something more like a signal. He didn’t flag a particular shot or pacing issue.

**Listening test for Claude** — Keep the 50.8-second picture locked. At 31.20–33.00, try a quarter-second of soft tuning noise that clears to a single, steady tone. Start with the hiss 6 dB lower and try a rounder 650 Hz tone in place of the current 1 kHz tone. Keep the hard cut to silence at 33.00. At 37.05–38.00, try the return without the bright machine burst. Compare at matched volume on the iPad. Listen for a signal you can pick out just before it vanishes. These are mix suggestions only. [Existing radio cues](scripts/trailer_v2_audio.py#L105-L129)

## 30 seconds · Why the driver leaves the Jeep

The failed roll sends us on foot. Ray’s note gives us a reason to tune to 1530. The black notebook in the door shot connects the walk back to the same Jeep.

| Timeline (s) | Frames | Picture | Sound |
|---|---:|---|---|
| 0.00–1.50 | 36 | Driver’s view, already moving | Gravel and engine immediately. |
| 1.50–5.00 | 84 | Existing slowing coast and held frame | Three stumbles. Engine cuts at 3.75. Let one cooling tick through. |
| 5.00–6.50 | 36 | Hand at the ignition and shifter | One short crank that fails. A dry click. |
| 6.50–9.50 | 72 | Prospector d10 tumbles and settles on 2 | Copper strikes decay into the landing. |
| 9.50–11.25 | 42 | Labelled Diagnose result, FAILURE | A soft knock on the cut. Leave the result readable. |
| 11.25–13.25 | 48 | Boots approach the cairn | First gravel crunch answers the knock. |
| 13.25–15.75 | 60 | Notebook, existing typeset “04/2003 — 1530 again.” | One page turns. Wind falls away. |
| 15.75–17.25 | 36 | Same black notebook in hand at the Jeep | Latch as the handle moves. |
| 17.25–18.50 | 30 | Parked Jeep at blue hour | A single cricket establishes dusk. |
| 18.50–20.00 | 36 | Ground radio, dial resolves to 1530 | Brief soft static clears to the steady tone. |
| 20.00–25.00 | 120 | Both lights hold. Right goes dark at **24.00**. Hold the left for one second. | **Digital silence for all five seconds**, including the switch. |
| 25.00–27.25 | 54 | Existing Railroad Valley title and subtitle | Let the tone return quietly on the title. |
| 27.25–30.00 | 66 | Existing survival RPG, development and URL card | Fade the tone away. End clean. |

## 15 seconds · The failed roll and the silence

Start as the engine is already dying. Jump from the failed check to the radio. Keep the title on screen at the end and put the URL and development status in the social caption.

| Timeline (s) | Frames | Picture | Sound |
|---|---:|---|---|
| 0.00–2.25 | 54 | Tail of the same coast through the stop | Two stumbles, engine out at 1.00, then one tick. |
| 2.25–4.25 | 48 | Last bounces of the same d10, landing on 2 | Only the remaining copper contacts. |
| 4.25–6.00 | 42 | Labelled Diagnose result, FAILURE | One muted knock. Let it die. |
| 6.00–7.50 | 36 | Same 1530 dial | Static clears to the same steady tone. |
| 7.50–12.50 | 120 | Right light goes dark at **11.50**. The left holds alone. | **Digital silence for all five seconds.** |
| 12.50–15.00 | 60 | Existing Railroad Valley title and subtitle | Very low carrier returns, then cuts out. |

## Conform checks

- Vertical 1080 × 1920 at 24 fps. The tables give timeline seconds. The CSVs give source seconds, with an exclusive out point. Use normal speed, hard cuts and the existing coast as rendered. Target 720 and 360 frames.
- Keep the driver’s perspective and faces out of frame. The [copper d10](dice/README.md) is the Mechanical die. Its **2 + 5 = 7 vs DC 8** matches the real capture. Keep **GAMEPLAY · ORIGINAL BROWSER GAME** on that capture throughout. The other three dice represent different checks. Use only v2’s typeset cards and notebook line.
- Mute every source. Use the picture lists with the existing v2 assets. Build sound against the tables above. The [v2 mix script](scripts/trailer_v2_audio.py#L17-L25) follows the full edit’s row order. Do not lay its 50.8-second track under either short. Both cuts are voice-free. The [digits recording](1530-RECORDING-GUIDE.md) is separate.
- Check silence on the mix before encoding. At 48 kHz, zero samples in the ranges `[960000, 1200000)` and `[360000, 600000)` respectively on every channel. No reverb tail, hit or pre-lap over the lights. Verify the right light goes out on timeline frame 576 or 276 respectively, counting from zero.
