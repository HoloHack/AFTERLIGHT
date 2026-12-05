# Quality cycle 04 — Our only home

Baseline: 96d44551c6be6c1cc18765356ced2ae437f4949f. The previous GitHub quality workflow passed; Pages deployment failed and the public URL returned 404.

## Creative increment
A full-screen Earth exhibit connected from the voyage's map, Saturn chapter and distance atlas. Spherical surface projection uses NASA Earth Observatory's Blue Marble July 2004 day map and Black Marble 2016 night map. Real texture coordinates, adjustable view longitude and latitude, illustrative equatorial sunlight, a controllable atmospheric rim, night-light emission, magnification, drag, rotation and reset. Independent Canvas software fallback projects the same datasets. The scene is an illustrative model, not real-time satellite imagery, full atmospheric scattering or an ephemeris.

Sources:
- https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/
- https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/

## Evidence
- Both original NASA JPEGs retrieved and decoded (5400 × 2700 and 3600 × 1800). Staged WebP maps were resampled to 2048 × 1024.
- Native WebGL rendering in Chromium using SwiftShader at 1440, 768, 390 and 320 px. Explicit WebGL-disabled fallback passed at 390 px.
- Actual canvas pixel changes verified for longitude, atmospheric rim and night-light controls. Sun longitude readout, reduced-motion rotation step and exact reset verified. Five renderer/viewport states showed no automated axe violations, horizontal overflow or recorded runtime errors.
- Visual inspection caught a mobile title spacing defect and a dark initial composition; both corrected.
- Impeccable: zero source and rendered Earth findings. Hallmark: zero hard failures, five reflex advisories and two warnings remain on the Earth page.
- All 81 previous interaction states passed again (33 voyage, 20 atlas, 28 cinema).
- CI extended with Earth audits and screenshot evidence. Pages build now packages Earth assets from the source publishers.

## Remaining gates
Physical GPU performance, live production hosting, Safari/Firefox, broader motion testing, and independent creative acceptance remain outstanding. Lighthouse and SquirrelScan were not rerun in this cycle. The tested local maps were encoded using Pillow; the production script uses FFmpeg and was syntax-checked, not executed during this audit. A repository checkout uses NASA remote map fallback if no local media files are present; full remote fallback was not browser-tested during this cycle.
