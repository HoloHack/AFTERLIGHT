#!/usr/bin/env bash
set -euo pipefail
stage="${1:?staged site required}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$stage/film"
python3 scripts/render-earth-film.py "$stage" "$work"
# Four excerpts from publisher Full HD films; their visible credit strips are preserved.
for spec in weic2205b:5 weic2212d:7 potm2208a:5 weic2209b:5; do
  id="${spec%:*}"; start="${spec#*:}"
  ffmpeg -hide_banner -loglevel error -y -ss "$start" -i "$stage/assets/$id.mp4" -t 8 -an -vf 'fps=25,setsar=1,format=yuv420p' -c:v libx264 -preset fast -crf 17 -threads 3 "$work/$id.mp4"
done
for id in opening weic2205b weic2212d potm2208a weic2209b return; do printf "file '%s/%s.mp4'\n" "$work" "$id"; done > "$work/concat.txt"
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i "$work/concat.txt" -i "$work/score.wav" -map 0:v:0 -map 1:a:0 -c:v copy -af volume=9dB -c:a aac -b:a 192k -t 46 -movflags +faststart "$stage/film/afterlight.mp4"
ffmpeg -hide_banner -loglevel error -y -ss 4 -i "$stage/film/afterlight.mp4" -frames:v 1 -vf scale=1440:-2 -quality 90 "$stage/film/poster.webp"
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size,bit_rate -of json "$stage/film/afterlight.mp4"
cp "$work/opening-preview.jpg" "$work/return-preview.jpg" "$stage/film/"
