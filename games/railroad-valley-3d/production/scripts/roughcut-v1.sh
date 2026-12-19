#!/usr/bin/env bash
# Rough cut v1: assemble edl-roughcut-v1.csv (vertical), then lay the 1530 carrier and the hard silence (06-SOUND-DESIGN).
# Needs the footage in production/footage/ under the names in the EDL. Originals are only read.
#   bash games/railroad-valley-3d/production/scripts/roughcut-v1.sh [out.mp4]
set -euo pipefail
PROD="$(cd "$(dirname "$0")/.." && pwd)"; OUT="${1:-$PROD/exports/roughcut-v1-916.mp4}"; mkdir -p "$(dirname "$OUT")"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
bash "$PROD/scripts/assemble.sh" "$PROD/edl-roughcut-v1.csv" "$TMP/cut.mp4" 9x16 social
# Shot start times follow from the EDL durations: radio shot 26.0–28.6 s, lights 28.6–32.5 s, title 32.5–36.5 s.
ffmpeg -v error -y -f lavfi -i "sine=f=1000:d=3.0" -f lavfi -i "anoisesrc=c=pink:a=0.03:d=3.0" \
  -filter_complex "[0][1]amix=2,lowpass=f=3000,highpass=f=200,volume=0.5,afade=in:d=0.3" "$TMP/carrier1.wav"
ffmpeg -v error -y -f lavfi -i "sine=f=1000:d=4.0" -f lavfi -i "anoisesrc=c=pink:a=0.03:d=4.0" \
  -filter_complex "[0][1]amix=2,lowpass=f=3000,highpass=f=200,volume=0.25,afade=in:d=1.0,afade=out:st=3.0:d=1.0" "$TMP/carrier2.wav"
# The gameplay shot (9.1–13.6 s) has no sound of its own: a quiet wind bed keeps the real gap (29.3 s) the only silence.
ffmpeg -v error -y -f lavfi -i "anoisesrc=c=brown:a=0.4:d=4.5" -af "lowpass=f=500,volume=0.12,afade=in:d=0.4,afade=out:st=4.0:d=0.5" "$TMP/wind.wav"
# Carrier from 26.3 s; at 29.3 s EVERYTHING cuts to zero (the gap) until 32.5 s; the carrier returns low under the title.
ffmpeg -v error -y -i "$TMP/cut.mp4" -i "$TMP/carrier1.wav" -i "$TMP/carrier2.wav" -i "$TMP/wind.wav" -filter_complex \
  "[0:a]volume='if(between(t,26.0,32.5),0.35,1)':eval=frame,volume='if(between(t,29.3,32.5),0,1)':eval=frame[bed];\
   [1:a]adelay=26300|26300[c1];[2:a]adelay=32500|32500[c2];[3:a]adelay=9100|9100[w];\
   [bed][c1][c2][w]amix=4:normalize=0,volume='if(between(t,29.3,32.5),0,1)':eval=frame,loudnorm=I=-14:TP=-1:LRA=11[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$OUT"
echo "Wrote $OUT"
