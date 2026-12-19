# 09 · Production handoff for ChatGPT, Runway and Brooks

*Read this first if you are picking the project up. GitHub is the single source of truth: if it isn't committed here, it isn't decided.*

## State on December 19, 2026

| Item | Status |
|---|---|
| Game canon | `games/railroad-valley.html` (original). Rules verified in **02** |
| 3D builds | Stage 5 (`index.html`), Stage 6.1 (`signal.html`, linked from the games page), On Foot 7.1 (`field.html`, newest, not yet linked). Live and unchanged by this review |
| Differences from canon | **03.** Six decisions are waiting for Brooks |
| Roadmap | **04** (the rules module and dice on screen come first) |
| Footage | **Three clips received Dec 19 and audited** (05 §B-results): the compilation (A), a cairn and notebook clip (B), and the breakdown original (C, with the seating flaw). A fourth file was a re-export of C. Not committed. Six manifest assets are still outstanding |
| Rough cut | **v1, 40.7 s vertical**, sent to Brooks. Rebuild with `scripts/roughcut-v1.sh` + `edl-roughcut-v1.csv` once the footage is in `footage/` |
| Real gameplay clips | `reference/gameplay-diagnose-fail.mp4` and `-success.mp4` (and `.jpg` stills): real rolls from the original game, captured with `scripts/capture-dice.mjs` |
| Scripts | `scripts/ingest.sh`, `scripts/assemble.sh` + `edl-template.csv`, `scripts/capture-dice.mjs`. All tested Dec 19 on synthetic clips and the real capture |
| Runway credits | 1,693 last verified. **None spent in this review** |

## Getting the footage into GitHub

File sizes weren't available to check. Clips of 8–45 s are usually small enough for either route:
- **Simplest:** upload them to `games/railroad-valley-3d/production/footage/` using the GitHub website's "Add file → Upload files". Each file must be under 100 MB. Use the names in the brief's structure (`01-isolation.mp4` …). Downside: they're served publicly from brooksgroves.com and stay in git history forever.
- **Cleaner:** attach them to a GitHub **Release** (e.g. `rv-footage-v1`) and commit only a `footage/MANIFEST.md` listing the release URLs and checksums. The site repo stays small and the files are still versioned. Recommended.
- Never overwrite an original. Edits go to `exports/` under new names.

## Next steps, in order

1. **Brooks:** upload the footage (above). Then answer the six decisions in 03 (one line each is fine).
2. **Brooks:** listen to A at 35.3–36.4 s and 40.6–41.5 s and write down what the voice says (it could not be transcribed here). Send the remaining clips (Transmission, Discovery and return, Breakdown clean, Director's cut V1).
3. **Claude:** audit the new clips the same way and extend the rough cut toward 60–75 s, plus the 30 s and 15 s cuts.
4. **Only then:** generate the shots the audit proves are missing (08: **P7 the breakdown** and **P5 the two lights** first), with Brooks's approval per shot.
5. **In parallel (game):** roadmap items 1–3. No change to the live game without Brooks's approval.

## Rules every collaborator follows

- **Canon first.** Mechanics come from `railroad-valley.html` unless Brooks has decided otherwise in 03. Never "improve" a rule silently.
- **1530 speaks once, a woman reading digits, and nothing else. No explanation of the corridor. No second person on screen. No generated lettering.**
- **Label concept and gameplay.** Gameplay shots come only from builds anyone can play.
- **Verify, then write.** Every claim about code cites a file and line. Every claim about footage cites a timestamp. If an asset isn't available, say so.
- **No paid generations, no overwriting originals, no live-game changes** without Brooks's explicit go-ahead.

## Quick commands (PowerShell-friendly, run on a machine with ffmpeg and Node)

```
# from the repo root
python -m http.server 8780        # serve the site locally for capture
node games/railroad-valley-3d/production/scripts/capture-dice.mjs wrench "WORK OUT" capture nobody
bash games/railroad-valley-3d/production/scripts/ingest.sh
bash games/railroad-valley-3d/production/scripts/assemble.sh my-edl.csv exports/reveal-v1.mp4 16x9 web
bash games/railroad-valley-3d/production/scripts/assemble.sh my-edl.csv exports/social-v1.mp4 9x16 social
```
(`bash` scripts need Git Bash or WSL on Windows. `ingest.sh` and `assemble.sh` need only ffmpeg. Capture needs Node and Playwright. If installing those on Brooks's PC isn't wanted, Claude can run them in its own workspace once the footage is in GitHub.)

**Vertical gameplay:** capture with `RV_VIEW=540x960` (a phone-shaped window). `assemble.sh` then sits the panel on the game's parchment color instead of a blur. `reference/gameplay-diagnose-fail-vertical.mp4` was made that way.
