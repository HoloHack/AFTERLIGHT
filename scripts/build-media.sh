#!/usr/bin/env bash
set -euo pipefail
out="${1:-.}"
mkdir -p "$out/assets"
base=https://cdn.esawebb.org/archives
for id in weic2205a saturn1 weic2212a potm2208a weic2209a; do
  curl -fLsS --retry 2 --max-time 90 "$base/images/screen/$id.jpg" -o "$out/assets/$id.jpg"
done
tmp_earth="$(mktemp --suffix=.jpg)"
curl -fLsS --retry 2 --max-time 90 "https://images-assets.nasa.gov/image/as17-148-22727/as17-148-22727~orig.jpg" -o "$tmp_earth"
ffmpeg -hide_banner -loglevel error -y -i "$tmp_earth" -vf scale=1800:-2 -quality 91 "$out/assets/apollo17.webp"
rm -f "$tmp_earth"
for id in weic2205b potm2208a weic2209b weic2212d; do
  tmp="$(mktemp --suffix=.mp4)"
  curl -fLsS --retry 2 --max-time 120 "$base/videos/hd_1080p25_screen/$id.mp4" -o "$tmp"
  ffmpeg -hide_banner -loglevel error -y -i "$tmp" -map 0:v:0 -c:v copy -an -movflags +faststart "$out/assets/$id.mp4"
  rm -f "$tmp"
  test "$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$out/assets/$id.mp4")" = "1920x1080"
  ffprobe -v error -show_entries format=duration,bit_rate -of compact "$out/assets/$id.mp4"
done
printf '%s\n' 'window.AF_MEDIA={weic2205a:"assets/weic2205a.jpg",saturn1:"assets/saturn1.jpg",weic2212a:"assets/weic2212a.jpg",potm2208a:"assets/potm2208a.jpg",weic2209a:"assets/weic2209a.jpg",apollo17:"assets/apollo17.webp"};window.AF_FILMS={weic2205b:"assets/weic2205b.mp4",potm2208a:"assets/potm2208a.mp4",weic2209b:"assets/weic2209b.mp4",weic2212d:"assets/weic2212d.mp4"};' > "$out/media.js"

# Ensure hosted first paint uses the cached image, not a redundant remote download.
python3 - "$out/index.html" <<'PYMEDIA'
from pathlib import Path
import sys
p=Path(sys.argv[1]);p.write_text(p.read_text().replace("https://cdn.esawebb.org/archives/images/screen/weic2205a.jpg","assets/weic2205a.jpg"))
PYMEDIA
