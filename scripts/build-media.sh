#!/usr/bin/env bash
set -euo pipefail
out="${1:-.}"
mkdir -p "$out/assets"
base=https://cdn.esawebb.org/archives
for id in weic2205a saturn1 weic2212a potm2208a weic2209a; do
  curl -fLsS --retry 2 --max-time 90 "$base/images/screen/$id.jpg" -o "$out/assets/$id.jpg"
done
for id in weic2205b potm2208a weic2209b; do
  tmp="$(mktemp --suffix=.m4v)"
  curl -fLsS --retry 2 --max-time 120 "$base/videos/hd_and_apple/$id.m4v" -o "$tmp"
  ffmpeg -hide_banner -loglevel error -y -i "$tmp" -an -vf scale=1280:-2:flags=lanczos -c:v libx264 -preset fast -crf 25 -pix_fmt yuv420p -movflags +faststart "$out/assets/$id.mp4"
  rm -f "$tmp"
  ffprobe -v error -show_entries format=duration -of csv=p=0 "$out/assets/$id.mp4"
done
printf '%s\n' 'window.AF_MEDIA={weic2205a:"assets/weic2205a.jpg",saturn1:"assets/saturn1.jpg",weic2212a:"assets/weic2212a.jpg",potm2208a:"assets/potm2208a.jpg",weic2209a:"assets/weic2209a.jpg"};window.AF_FILMS={weic2205b:"assets/weic2205b.mp4",potm2208a:"assets/potm2208a.mp4",weic2209b:"assets/weic2209b.mp4"};' > "$out/media.js"

# Ensure hosted first paint uses the cached image, not a redundant remote download.
python3 - "$out/index.html" <<'PYMEDIA'
from pathlib import Path
import sys
p=Path(sys.argv[1]);p.write_text(p.read_text().replace("https://cdn.esawebb.org/archives/images/screen/weic2205a.jpg","assets/weic2205a.jpg"))
PYMEDIA
