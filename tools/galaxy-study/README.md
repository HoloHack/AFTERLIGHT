# Original galaxy study — research only

Two local iterations rendered on 2026-12-07. V1 rejected: overexposure and clipping. V2: 1280x720, 24 fps, 4 seconds, 692581 bytes. FFmpeg full decode passed. Middle frame visually reviewed. Uses 347000 3D samples plus 2200 distant background stars. The disc and dust are projected particle distributions and approximate screen-space emission/absorption, not a physical radiative-transfer simulation or observation of M74.

Reproduce with Python, NumPy, OpenCV, FFmpeg: `python tools/galaxy-study/render_galaxy.py ./galaxy-v2.mp4 --width 1280 --height 720 --seconds 4 --fps 24`. `ffmpeg -v error -xerror -i galaxy-v2.mp4 -f null -` checks complete decode. No generation credits or external data. Source is retained on a research branch and is not deployed.

Reject for flagship use until artificial outer-ring edge, overly regular arms and approximate dust occlusion are improved. Need a temporally reviewed 1080p shot with deliberate storytelling and a clear label distinguishing illustration from telescope observation. Do not replace credited telescope footage with an unlabeled illustration.