#!/usr/bin/env bash
set -euo pipefail
out="${1:?output directory required}"
npm ci --prefix build-universe --ignore-scripts --no-audit --no-fund
mkdir -p "$out/universe" "$out/data" "$out/vendor"
cp universe/{index.html,universe.css,universe.js,engine.js} "$out/universe/"
cp data/{planets,stars,landmarks}.json "$out/data/"
cp build-universe/node_modules/three/build/{three.module.js,three.core.js} "$out/vendor/"
cp build-universe/node_modules/three/LICENSE "$out/vendor/THREE-LICENSE.txt"
cp build-universe/node_modules/astronomy-engine/astronomy.browser.min.js "$out/vendor/astronomy-engine.min.js"

bash scripts/build-planet-maps.sh "$out"
