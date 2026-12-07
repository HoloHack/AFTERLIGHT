# AFTERLIGHT — Continuous cinematic navigation

This candidate extends the film-to-atlas bridge in PR 1. It adds a reciprocal scene link in the atlas, allowlisted film chapter entry without autoplay, and an opt-in native optical dissolve shared by the voyage, film and atlas. Normal navigation is preserved on unsupported browsers; reduced-motion preferences disable the effect.

## Rejection gates
- Direct film entry must select the right chapter without starting playback.
- Playback must start at the requested cue after user activation.
- Film and atlas links must round-trip the six named destinations, including the final Earth scene.
- Invalid chapter parameters must preserve default behaviour.
- The existing assembled-site harness, media decode, responsive and accessibility checks must remain green.
- Inspect actual navigation recordings with motion enabled and disabled; a crossfade is not a claim of seamless 3D flight.

## Tool decisions
Keep the existing static architecture, Three.js, authored shaders, FFmpeg, NumPy/Pillow, Playwright, axe, Impeccable and existing pinned dependencies. Native same-origin view transitions require no additional library. See https://developer.chrome.com/docs/web-platform/view-transitions/cross-document and https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using.
KTX2/Basis is a future measured GPU-memory candidate (https://threejs.org/docs/pages/KTX2Loader.html); no new asset dependency until a visual and performance comparison passes.
No paid generation or new services. Full build, visual motion review, production deployment and creative acceptance are pending.