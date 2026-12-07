# AFTERLIGHT: A light in the dark

The previous planetary optics commit (160559a5a284f26a6e02f01d27bf618d542e4614) passed both GitHub workflows.

## Production
A 46-second editorial short film: two newly rendered seven-second Earth sequences, four eight-second excerpts from credited Full HD ESA/Webb observation films, and a newly composed stereo additive-synthesis score. The original Earth sequences use perspective sphere sampling, moving surface/cloud coordinates, diffuse illumination, night imagery and an atmosphere illustration. The stars are illustrative. The middle observations are not original footage or simulated spacecraft travel. Their existing on-screen attribution remains visible; source links, editing disclosure and license information are present on the film page. The output uses H.264 at 1920x1080, 25 fps, AAC stereo and fast-start indexing.

Sources: https://esawebb.org/copyright/ (CC BY 4.0, subject to source-specific credits and usage conditions), https://www.solarsystemscope.com/textures/ (CC BY 4.0), and NASA Blue Marble / Black Marble maps. No paid video generation, third-party soundtrack or sampled music.

## Reproducibility
The deployment workflow builds existing media, Earth maps and spatial atlas maps first, then executes scripts/build-original-film.sh against the staged site. It uses Python, NumPy, Pillow, DejaVu fonts and FFmpeg. The local candidate was built and its audio subsequently remuxed with a +9 dB adjustment. The final build script applies the equivalent adjustment before AAC encoding; a clean rebuild of that exact final script has not yet been checked in CI. The binary is generated at deploy time, not checked into Git.

## Evidence
The final local file measured 1920x1080, 25 fps, 46.016 seconds, 28,314,625 bytes and two audio channels. Full-file decode completed successfully. Audio measured -19.7 dB mean / -10.1 dB peak after revision. The film played and sought to all five later chapter boundaries in Chromium at 1440x900, 390x844 and 320x568, with no reported page, HTTP or scoped axe violations. Home-to-film-to-universe-to-film navigation passed at the three widths before final typography-only adjustments. Impeccable source findings were resolved to zero. Actual opening, closing and desktop film page screenshots were inspected. No physical-device or independent listener/creative acceptance test was performed.

The full combined production harness and public deployment remain pending for this commit. This is an authored mixed-media short, not a fully original film-scale photorealistic space journey. Further cinematic production, broader browser/device testing and final artistic acceptance remain open.
