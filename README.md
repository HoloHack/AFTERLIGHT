# AFTERLIGHT / Genesis

A creative reset of AFTERLIGHT II: seven full-screen chapters, five genuine Webb images, three cinematic films, original interactive WebGL gravitational lens, image inspection and a persistent observation journal. The previous museum is preserved at laboratory/index.html.

## Preview
Open index.html. A bare repository checkout uses official publisher media online. To build a local-media edition, run bash scripts/build-media.sh . with curl, FFmpeg and ffprobe installed. Then serve the directory from a static server with byte-range support for film seeking.

## Deploy
Enable GitHub Pages in Settings > Pages > Source > GitHub Actions. The workflow caches credited media and deploys the site.

## Verification
Native Chromium: seven chapters, journal reload/export, all three locally encoded videos seeking to 15 seconds, eight viewport widths (320–1920px), mobile gravity controls and no page errors in tested journeys. WebGL was verified using SwiftShader, not physical hardware. Production deployment, real-device performance, Safari/Firefox and creative acceptance remain outstanding.
