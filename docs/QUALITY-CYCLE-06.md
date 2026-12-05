# Cycle 06A — Visual fidelity and destination discoverability

Baseline: 40a23bae51d537448f638b61dc5238e67e41c128. The baseline quality and Pages workflows passed and the live site included the nebula exhibit.

## User feedback
The Tarantula chapter was not recognisable in the navigation; the film looked like a low-resolution GIF. Prioritised these issues before further spatial integration.

## Repair
- Renamed chapter 03 Tarantula Nebula, made its live exhibit a primary action, added the original publisher film to the chapter, fixed same-document hash navigation, and connected the nebula directly to the Phantom Galaxy.
- Replaced all three prior aggressively compressed 720p editions with native 1920x1080, 25 fps publisher H.264 video. Added the fourth Tarantula film. The build remuxes the original video bitstream with stream copy, removes audio and enables fast start; no upscaling or video recompression. All four sources are credited. Cinema preserves the full aspect ratio of the film and allocates the full 30-second source duration.
- Sources: https://esawebb.org/videos/weic2205b/, https://esawebb.org/videos/weic2212d/, https://esawebb.org/videos/potm2208a/, https://esawebb.org/videos/weic2209b/.
- Actual production media script executed successfully: four 30-second 1920x1080 silent files at about 9.5–17.5 Mbps; total assets approximately 232 MB. This intentionally increases on-demand transfer sizes, not initial page video preload. The actual media bytes are created by the deployment workflow, not stored in Git.
- Local range-capable HTTP browser verified decoding, playback and 15-second seeks for all four files. Tested deep linking, onward navigation, visible CTA at four viewport widths, and 91 original interaction/renderer states (33 voyage, 20 atlas, 28 cinema, 5 Earth, 5 nebula); no reported axe violations or runtime errors in the suites. Source and rendered homepage Impeccable scans exit 0. Updated nebula suite now tests direct links and onward navigation including fallback.
- Initial navigation test exposed a hashchange bug, fixed. A local test server failed on directory routes; reran those suites with the standard static server and passed.

## Limits
This is a quality repair and first integration step, not a completed unified spatial universe. Native Full HD is not a guarantee of artistic excellence; these are publisher observation pans, not original photorealistic flight sequences. A fresh Lighthouse/security/cross-browser/physical GPU audit was not completed; the new deployment needs confirmation. 4K originals exist but were not adopted by default because of file size and decoding costs. No paid generation.
