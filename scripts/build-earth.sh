#!/usr/bin/env bash
set -euo pipefail
out="${1:-earth}"
mkdir -p "$out"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fLsS --retry 2 --max-time 90 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x5400x2700.jpg' -o "$tmp/day.jpg"
curl -fLsS --retry 2 --max-time 90 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/BlackMarble_2016_01deg.jpg' -o "$tmp/night.jpg"
for n in day night; do ffmpeg -hide_banner -loglevel error -y -i "$tmp/$n.jpg" -vf scale=2048:1024 -quality 86 "$out/$n.webp"; done
