#!/usr/bin/env bash
# Cut a trailer from an edit decision list. Originals are only read, never written.
#   bash games/railroad-valley-3d/production/scripts/assemble.sh edl.csv out.mp4 [16x9|9x16] [web|social]
# Paths in the EDL are relative to production/. Optional 7th column audio: keep (default) | mute. Fonts: set FONT_TITLE / FONT_MONO to .ttf paths
# (Playfair Display and DM Mono, both OFL, from fonts.google.com); otherwise fontconfig picks a serif/mono.
set -euo pipefail
EDL="$1"; OUT="$2"; ASPECT="${3:-16x9}"; MIX="${4:-web}"
PROD="$(cd "$(dirname "$0")/.." && pwd)"
if [ "$ASPECT" = "9x16" ]; then W=1080; H=1920; else W=1920; H=1080; fi
LUFS=$([ "$MIX" = social ] && echo -14 || echo -16)
FT="${FONT_TITLE:-$(fc-match -f '%{file}' 'Playfair Display:style=Regular' 2>/dev/null || true)}"
FM="${FONT_MONO:-$(fc-match -f '%{file}' 'DM Mono' 2>/dev/null || true)}"
CREAM='0xF2E8D5'; RULE='0xC4552D'
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
esc(){ printf '%s' "$1" | sed -e "s/\\\\/\\\\\\\\/g" -e "s/:/\\\\:/g" -e "s/'/\\\\'/g" -e 's/%/\\%/g'; }
i=0; : > "$TMP/list.txt"
while IFS=, read -r -u 3 kind file tin tout tag text audio; do   # fd 3, so ffmpeg cannot eat the list
  case "$kind" in ''|\#*|kind) continue;; esac
  i=$((i+1)); seg="$TMP/$(printf %03d $i).mp4"; d=$(awk -v a="$tin" -v b="$tout" 'BEGIN{printf "%.3f", b-a}')
  if [ "$kind" = card ]; then
    # Title card: real fonts on black, the thin orange rule from the hero art. No generated lettering.
    IFS='|' read -r l1 l2 l3 <<< "$text"
    # Size each line to fit the frame width (works for 16:9 and 9:16): about 0.55 em per character.
    fit(){ awk -v w="$W" -v n="${#1}" -v cap="$2" 'BEGIN{s=int(w*0.86/(n*0.55)); if(s>cap)s=cap; printf "%d", s}'; }
    S1=$(fit "$l1" $((W/12))); S2=$(fit "${l2:-x}" $((W/34))); S3=$(fit "${l3:-x}" $((W/48)))
    vf="drawtext=fontfile='$FT':text='$(esc "$l1")':fontcolor=$CREAM:fontsize=$S1:x=(w-tw)/2:y=h*0.40"
    [ -n "${l2:-}" ] && vf="$vf,drawbox=x=(iw-iw*0.12)/2:y=ih*0.40+$S1*1.45:w=iw*0.12:h=3:color=$RULE:t=fill,drawtext=fontfile='$FM':text='$(esc "$l2")':fontcolor=$CREAM:fontsize=$S2:x=(w-tw)/2:y=h*0.40+$S1*2.0"
    [ -n "${l3:-}" ] && vf="$vf,drawtext=fontfile='$FM':text='$(esc "$l3")':fontcolor=$CREAM@0.7:fontsize=$S3:x=(w-tw)/2:y=h*0.40+$S1*2.0+$S2*2.2"
    ffmpeg -v error -y -f lavfi -i "color=black:s=${W}x${H}:r=24:d=$d" -f lavfi -i "anullsrc=r=48000:cl=stereo" \
      -vf "$vf,fade=in:0:12,fade=out:st=$(awk -v d="$d" 'BEGIN{x=d-0.5; if(x<0)x=0; printf "%.3f", x}'):d=0.5" -t "$d" -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -c:a aac -ar 48000 -shortest "$seg"
  else
    src="$PROD/$file"; [ -f "$src" ] || { echo "missing: $file" >&2; exit 1; }
    fit="scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:black"
    tagcolor="white@0.6"
    if [ -n "$tag" ]; then
      # Gameplay: sit the capture on the game's own parchment, not a blur of itself.
      fit="scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=0xEAE5D9"; tagcolor="0x2B2620@0.75"
    elif [ "$ASPECT" = "9x16" ]; then
      fit="split[a][b];[a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=20[bg];[b]scale=${W}:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2"
       else
      # 16:9: vertical footage sits on a soft blur of itself instead of black pillars.
      fit="split[a][b];[a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=20,eq=brightness=-0.08[bg];[b]scale=-2:${H}[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2"
    fi
    vf="$fit,fps=24,setsar=1"
    tagy="h*0.30"; [ "$ASPECT" = "16x9" ] && tagy="h*0.92"     # 16:9: below the game's own text, not on it
    [ -n "$tag" ] && vf="$vf,drawtext=fontfile='$FM':text='$(esc "$tag")':fontcolor=$tagcolor:fontsize=$((W/36)):x=w*0.05:y=$tagy"
    if [ "${audio:-keep}" != mute ] && ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$src" | grep -q .; then amap=(-map 0:v -map 0:a); ain=(); else amap=(-map 0:v -map 1:a); ain=(-f lavfi -i "anullsrc=r=48000:cl=stereo"); fi
    ffmpeg -v error -y -ss "$tin" -t "$d" -i "$src" "${ain[@]}" -filter_complex "[0:v]$vf[v]" -map "[v]" "${amap[@]:2}" -t "$d" \
      -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -c:a aac -ar 48000 -ac 2 "$seg"
  fi
  echo "file '$seg'" >> "$TMP/list.txt"; echo "  $i $kind $file $tin-$tout"
done 3< "$EDL"
ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list.txt" -c copy "$TMP/joined.mp4"
ffmpeg -v error -y -i "$TMP/joined.mp4" -c:v copy -af "loudnorm=I=$LUFS:TP=-1:LRA=11" -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$OUT"
echo "Wrote $OUT ($ASPECT, $MIX mix at $LUFS LUFS)"
