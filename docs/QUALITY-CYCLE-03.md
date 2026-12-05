# Quality cycle 03 — The cinematic cut

Baseline: b873264cf0a96c56527dcd6448e4d6f18e5a23f0.

## Creative increment
An optional, full-screen cinematic cut of all seven existing voyage chapters, connected from the main voyage. Genuine publisher films play behind the narration in the three supported chapters; still images use deliberately slow digital camera crops. The black-hole chapter uses an explicitly illustrative still. The cut offers play/pause/resume, previous/next, exit, replay, visible scene progress and original source links. Reduced-motion users get manual navigation without video autoplay or animated camera crops. It pauses when the page is hidden and releases the film resource on exit.

## Evidence
- Desktop and mobile screenshots reviewed; removed redundant reduced-motion transport, corrected focus indicators, and centralized the cinematic shade colours.
- Impeccable: zero source findings on the main HTML and new stylesheet; zero rendered homepage findings.
- Hallmark: 3 hard findings on the initial new cinema stylesheet, 0 after repair; 3 reflex advisories remain.
- Playwright + axe: 28 cinematic chapter/viewport states at 1440, 768, 390 and 320 px; no detected WCAG A/AA violations, title/transport overlap, horizontal overflow or recorded runtime errors.
- Play/pause/resume, chapter navigation, Escape, focus restoration and video resource cleanup passed.
- All three locally cached original films (weic2205b, potm2208a, weic2209b) played and were visible. A deliberately blocked video request retained the still-image fallback. This was a local staged-media test, not public production verification.
- Existing 33-state voyage and 20-state distance-atlas regressions passed.
- CI extended with the cinema audit and evidence output. Deployment includes the new script and stylesheet.

## Remaining gates
The previous commit's quality workflow passed, but deployment failed at actions/configure-pages@v5 with a Pages site not found error. The public URL still returns 404. Enable GitHub Pages using GitHub Actions in repository settings; the integration cannot enable this itself.
No new Lighthouse or SquirrelScan run was performed in this cycle. No physical GPU or real-device verification was performed. The new cut is a meaningful motion and art-direction improvement, not proof of the requested ultimate aesthetic. It uses authentic observation footage and digital camera crops, not AI-generated cinematic fly-throughs.
