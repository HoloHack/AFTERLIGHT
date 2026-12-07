#!/usr/bin/env bash
set -euo pipefail
out="${1:?output required}/universe/maps"
mkdir -p "$out"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
base=https://www.solarsystemscope.com/textures/download
published=https://holohack.github.io/AFTERLIGHT/universe/maps
names=(mercury venus_atmosphere mars jupiter saturn uranus neptune sun earth_clouds moon)
valid() {
  local file="$1" dims
  [[ -s "$file" ]] || return 1
  dims="$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$file")" || return 1
  [[ "$dims" = 2048x1024 ]] || return 1
  ffmpeg -hide_banner -loglevel error -xerror -threads 1 -i "$file" -f null -
}
build_map() {
  local name="$1" url attempt candidate="$tmp/$1.webp"
  if valid "$out/$name.webp"; then
    echo "Validated cached map: $name"; return 0
  fi
  if [[ "$name" = moon ]]; then
    url=https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_2k.jpg
  else
    url="$base/2k_${name}.jpg"
  fi
  for attempt in 1 2 3; do
    rm -f "$tmp/$name.jpg" "$candidate"
    if curl --fail --location --silent --show-error --retry 1 --connect-timeout 15 --max-time 60 "$url" -o "$tmp/$name.jpg" &&
       ffmpeg -hide_banner -loglevel error -xerror -y -threads 1 -i "$tmp/$name.jpg" -vf scale=2048:1024 -quality 88 "$candidate" &&
       valid "$candidate"; then
      mv "$candidate" "$out/$name.webp"; echo "Validated source map: $name"; return 0
    fi
    echo "Source map attempt $attempt failed: $name" >&2
    sleep "$((attempt * 2))"
  done
  # Prior public AFTERLIGHT release used the same maps and attribution.
  # Never accept an error document, partial image, or synthetic fallback here.
  rm -f "$candidate"
  if curl --fail --location --silent --show-error --retry 2 --connect-timeout 15 --max-time 60 "$published/$name.webp" -o "$candidate" && valid "$candidate"; then
    mv "$candidate" "$out/$name.webp"; echo "Validated previously published map: $name"; return 0
  fi
  echo "::error::No valid map available for $name" >&2
  return 1
}
# Limit concurrent upstream requests. Always reap every worker before cleanup.
pids=()
failed=0
reap_batch() {
  local pid
  for pid in "${pids[@]}"; do
    if ! wait "$pid"; then failed=1; fi
  done
  pids=()
}
for name in "${names[@]}"; do
  build_map "$name" &
  pids+=("$!")
  if (( ${#pids[@]} >= 3 )); then reap_batch; fi
done
reap_batch
(( failed == 0 )) || exit 1
for name in "${names[@]}"; do valid "$out/$name.webp"; done
