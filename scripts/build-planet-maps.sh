#!/usr/bin/env bash
set -euo pipefail
out="${1:?output required}/universe/maps"
mkdir -p "$out"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
base=https://www.solarsystemscope.com/textures/download
for name in mercury venus_atmosphere mars jupiter saturn uranus neptune sun earth_clouds; do
  (
    curl -fLsS --retry 2 --max-time 45 "$base/2k_${name}.jpg" -o "$tmp/$name.jpg"
    ffmpeg -hide_banner -loglevel error -y -threads 1 -i "$tmp/$name.jpg" -vf scale=2048:1024 -quality 88 "$out/$name.webp"
  ) &
done
pids=$(jobs -pr)
for pid in $pids; do wait "$pid"; done
curl -fLsS --retry 2 --max-time 60 'https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_2k.jpg' -o "$tmp/moon.jpg"
ffmpeg -hide_banner -loglevel error -y -threads 1 -i "$tmp/moon.jpg" -vf scale=2048:1024 -quality 88 "$out/moon.webp"
for name in mercury venus_atmosphere mars jupiter saturn uranus neptune sun earth_clouds moon; do
  test "$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$out/$name.webp")" = 2048x1024
done
