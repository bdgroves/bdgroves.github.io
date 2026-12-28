"""How big is the site, and is a big video about to go in?

GitHub Pages wants a published site under 1 GB. Videos over 5 MB belong in
bdgroves/reel-1 or bdgroves/reel-2 (see data/video-shelves.json).
Run from the repo root before committing a film.  Exit code 1 means move something.
"""
import os, subprocess, sys
files = [f for f in subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "-z"], capture_output=True, text=True).stdout.split("\0") if f and os.path.isfile(f)]
size = {f: os.path.getsize(f) for f in files}
total = sum(size.values()) / 1e6
big = [f for f in files if f.endswith((".mp4", ".webm", ".mov")) and size[f] > 5e6]
print(f"site size: {total:.0f} MB of 1000, {len(big)} video(s) over 5 MB")
for f in big:
    print(f"  move to a reel repo: {f} ({size[f] / 1e6:.1f} MB)")
sys.exit(1 if big or total > 900 else 0)
