#!/usr/bin/env bash
# Inspect every clip in production/footage/ without touching the originals.
# Writes to production/footage/_ingest/: <clip>.probe.json, <clip>.scenes.txt (cut times),
# <clip>.sheet.jpg (one frame per second), <clip>.loudness.txt, <clip>.black.txt.
#   bash games/railroad-valley-3d/production/scripts/ingest.sh [footage_dir]
set -euo pipefail
DIR="${1:-$(dirname "$0")/../footage}"
OUT="$DIR/_ingest"; mkdir -p "$OUT"
shopt -s nullglob nocaseglob
for f in "$DIR"/*.mp4 "$DIR"/*.mov "$DIR"/*.webm; do
  n=$(basename "${f%.*}")
  echo "== $n"
  ffprobe -v error -show_format -show_streams -of json "$f" > "$OUT/$n.probe.json"
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  # Scene cuts (threshold 0.3): one timestamp per line, for the continuity audit rows.
  ffmpeg -hide_banner -v info -i "$f" -vf "select='gt(scene,0.3)',showinfo" -an -f null - 2>&1 \
    | grep -o 'pts_time:[0-9.]*' | cut -d: -f2 > "$OUT/$n.scenes.txt" || true
  # Contact sheet: one frame per second, 6 across, with burned-in timecode (a reading aid, not for the edit).
  cols=6; rows=$(( ( ${dur%.*} + cols ) / cols )); [ "$rows" -lt 1 ] && rows=1
  ffmpeg -v error -y -i "$f" -vf "fps=1,scale=320:-2,drawtext=text='%{pts\:hms}':x=6:y=6:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.6,tile=${cols}x${rows}" \
    -frames:v 1 "$OUT/$n.sheet.jpg"
  # Loudness and black frames (if the clip has audio).
  if ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$f" | grep -q .; then
    ffmpeg -v info -i "$f" -af ebur128=framelog=quiet -f null - 2>&1 | sed -n '/Summary/,$p' > "$OUT/$n.loudness.txt"
  else echo "no audio stream" > "$OUT/$n.loudness.txt"; fi
  ffmpeg -v info -i "$f" -vf blackdetect=d=0.2:pix_th=0.10 -an -f null - 2>&1 | grep blackdetect > "$OUT/$n.black.txt" || true
  printf '   %.1fs · %s cuts · sheet %s\n' "$dur" "$(wc -l < "$OUT/$n.scenes.txt")" "$OUT/$n.sheet.jpg"
done
