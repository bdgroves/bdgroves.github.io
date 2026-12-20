#!/usr/bin/env bash
# Trailer v2: derived shots -> picture cut (assemble.sh, all source audio muted) -> synthesized sound (trailer_v2_audio.py) -> mux.
# Needs in production/: footage/{compilation-274aa6bc,breakdown-original-7b5e,discovery-and-return,lights-two-composite}.mp4,
# reference/gameplay-diagnose-fail-vertical.mp4, and derived/dice-prospector-roll.mp4 (render dice/d10-roll.html with dice/render-frames.cjs).
#   bash games/railroad-valley-3d/production/scripts/trailer-v2.sh [out.mp4] [edl.csv] [9x16|16x9]
#   Cuts: edl-trailer-v2.csv (full, 49.6 s), edl-trailer-30.csv, edl-trailer-15.csv. RV_VOICE=take.wav adds the digits.
set -euo pipefail
PROD="$(cd "$(dirname "$0")/.." && pwd)"; OUT="${1:-$PROD/exports/trailer-v2-916.mp4}"; EDL="${2:-$PROD/edl-trailer-v2.csv}"; ASPECT="${3:-9x16}"; mkdir -p "$PROD/derived" "$(dirname "$OUT")"
FM="${FONT_MONO:-$(fc-match -f '%{file}' 'DM Mono')}"
C="$PROD/footage/breakdown-original-7b5e.mp4"; B="$PROD/footage/discovery-and-return.mp4"
# The breakdown, made in the edit: C's drive slows in three steps and settles on a held frame (both Runway attempts failed continuity).
ffmpeg -v error -y -i "$C" -filter_complex "[0:v]trim=start=2.60:end=3.10,setpts=(PTS-STARTPTS)/0.75[a];[0:v]trim=start=3.10:end=3.45,setpts=(PTS-STARTPTS)/0.45[b];[0:v]trim=start=3.45:end=3.75,setpts=(PTS-STARTPTS)/0.25[c];[a][b][c]concat=n=3:v=1:a=0,fps=24,tpad=stop_mode=clone:stop_duration=0.9,format=yuv420p[v]" -map "[v]" -an -c:v libx264 -preset veryfast -crf 17 "$PROD/derived/breakdown-coast.mp4"
# The walk to the cairn: only B 5.9–8.0, where the cairn keeps one shape (it morphs before that), pushed in 1.5x from the top
# so the knee-height legs that read as a crouch-walk leave the frame; 0.8x speed for weight. The boots stay in the sound.
ffmpeg -v error -y -ss 5.9 -t 2.1 -i "$B" -an -vf "setpts=PTS/0.8,fps=24,crop=iw/1.5:ih/1.5:(iw-ow)/2:0,scale=1080:1920:flags=lanczos,unsharp=5:5:0.4,format=yuv420p" -c:v libx264 -preset veryfast -crf 17 "$PROD/derived/walk-punch.mp4"
# Ray's notebook with one real line from his log, typeset (no generated lettering).
ffmpeg -v error -y -ss 8.4 -t 2.8 -i "$B" -an -vf "fps=24,drawtext=fontfile=$FM:text='04/2003 — 1530 again.':fontcolor=0xF2E8D5:fontsize=44:x=(w-tw)/2:y=h*0.84:shadowcolor=black@0.7:shadowx=2:shadowy=2:alpha='if(lt(t,0.5),0,if(lt(t,1.0),(t-0.5)/0.5,1))',format=yuv420p" -c:v libx264 -preset veryfast -crf 17 "$PROD/derived/notebook-caption.mp4"
ffmpeg -v error -y -f lavfi -i "color=black:s=1080x1920:r=24:d=0.8" -c:v libx264 -pix_fmt yuv420p "$PROD/derived/black.mp4"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
MIX=social; [ "$ASPECT" = 16x9 ] && MIX=web
bash "$PROD/scripts/assemble.sh" "$EDL" "$TMP/picture.mp4" "$ASPECT" "$MIX"
# The digits voice is optional: RV_VOICE=path/to/take.wav (kept out of git, like the footage).
RV_EDL="$EDL" python3 "$PROD/scripts/trailer_v2_audio.py" "$TMP/sound.wav" "${RV_VOICE:-}"
# Loudness to -16 LUFS / -1.5 dBTP, linear (two-pass) so the silent gap and the hits keep their contrast.
M=$(ffmpeg -hide_banner -i "$TMP/sound.wav" -af loudnorm=I=-16:TP=-1.5:LRA=20:print_format=json -f null - 2>&1 | awk '/^\{/,/^\}/')
g(){ echo "$M" | awk -F'"' -v k="$1" '$2==k{print $4}'; }
ffmpeg -v error -y -i "$TMP/sound.wav" -af "loudnorm=I=-16:TP=-1.5:LRA=20:linear=true:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset),aresample=48000" "$TMP/sound-n.wav" && mv "$TMP/sound-n.wav" "$TMP/sound.wav"
ffmpeg -v error -y -i "$TMP/picture.mp4" -i "$TMP/sound.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT"
echo "Wrote $OUT"
