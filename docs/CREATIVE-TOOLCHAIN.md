# AFTERLIGHT — Creative toolchain qualification (2026-12-05)

Baseline: 4370c2718faaa930374196099a1a0c848de818b8. Both the production Pages deployment and quality workflows passed; public home returned HTTP 200. This is tooling qualification, not Cycle 05 or a final creative acceptance.

## Qualified tools and evidence

- AgentVision, MIT, source revision be5ad3e1a9d521ee2e147c7d97d868d54692c7e3, version 0.15.0. Installed with render extras in a separate venv; Python Playwright 1.63.0 matched the existing browser. Key-free check ran on public Earth at 1440x900 (7 warnings: 5 overlaps, 2 error-text findings), public atlas at 390x844 (8 warnings: 7 overlaps, 1 error-text finding). The warnings include text over an intentionally behind-text canvas, browser readback diagnostics, and CSP warnings during the tool's own inspection. Treat these as candidates requiring independent screenshot inspection, not confirmed defects. Home at 1440x900 and 390x844 both failed inside the tool with Pydantic negative-coordinate validation errors. Do not mark these runs passed or weaken production CSP to satisfy an audit tool. Optional semantic vision backend was not connected; OCR dependency was not installed.
- ProofShot 1.6.0 and agent-browser 0.45.0, MIT project: installed, doctor found the browser CLI and FFmpeg. Start reported success, but subsequent selectors did not resolve, stop reported no active session, and the video was zero bytes. Not yet qualified; investigate session routing/version compatibility before enforcing it as a release gate. Existing Playwright evidence remains authoritative for functional checks.
- HyperFrames 0.10.15, Apache-2.0: installed and actually rendered the original three-second First Light motion proof, 1280x720, 24 fps, H.264, 1,181,587 bytes. Lint: zero errors and warnings. A sampled frame at two seconds was visually inspected. Uses a genuine Webb image with a digital camera crop and title choreography, not generated 3D flight. No paid generation. The authored composition is stored in tools/first-light-proof; the local output was not added to the live site.
- Opace AI UI/UX Motion Engine, MIT: inspected its actual SKILL.md. Adopt the applicable design principles: lock intent; distinguish illustrative and evidence-accurate material; prove the signature shot privately; reject camera-only substitutes for flagship sequences; evaluate visual evidence independently of codec and technical tests. Project-specific integration requires review; no paid generation without explicit authorization.
- OpenHiggsfield: README confirms a free studio that requires a generation-platform key; uploads may use Vercel Blob; no independent free model compute demonstrated. License metadata was not reported in the fetched repository metadata. Do not adopt or deploy it before license, provider access, cost and data-handling review.
- Other reviewed repositories: transitions.dev (free recipes available, Pro recipes authenticated; license metadata NOASSERTION), motion-anything (Apache-2.0; coding-agent engines/BYOK), motion-skills (MIT), OpenFilm (MIT; editing workflow, Node and FFmpeg), Lux Edit (MIT; local annotation), Lenis (MIT), shadcn/ui (MIT), Magic UI (MIT), react-three-fiber (MIT; repository metadata verified, README fetch failed), react-postprocessing (MIT), Open Design (Apache-2.0; optional paid cloud features). These are references/candidates, not installed production dependencies.

## Creative release contract

1. Require a specific narrative beginning, progression and payoff, an original signature moment, purposeful movement, and a coherent world rather than more isolated dashboard panels.
2. Use real observation data where appropriate, physically inspired models clearly identified as illustrations, and original authored motion. Prove the highest-risk scene before widening scope. A small photo pan is a supporting proof, not a flagship.
3. Keep the current static architecture unless a measured prototype demonstrates a material improvement. Introduce dependencies selectively, pin versions and review licenses; keep developer-only tools out of public builds and never place API keys in the repository.
4. Render actual desktop/mobile frames, review motion over time, collect technical and accessibility evidence, and compare against the brief. Use AgentVision as advisory until its failure cases are resolved; use ProofShot only after recording qualification. Continue the established Impeccable, Hallmark, axe, Playwright, Lighthouse and passive security checks.
5. Treat public deployment, actual device performance, security review and creative acceptance as separate gates. Do not claim a market valuation or aesthetic perfection based on automated scores.

## Reproduction

The isolated film composition expects local cliffs.webp and gsap.min.js. Retrieve the original ESA/Webb observation weic2205a (NASA, ESA, CSA, STScI; verify attribution and permitted reuse), convert it to WebP, and use GSAP 3.15.0 from the pinned npm distribution. In a Node >=22.19 environment with FFmpeg, install hyperframes@0.10.15 locally and run its lint and render commands from the composition directory. The proof is not copied by the Pages workflow.

```sh
# From a separate tools directory, not the published site:
npm install --ignore-scripts --no-audit --no-fund hyperframes@0.10.15 gsap@3.15.0
# Populate tools/first-light-proof/cliffs.webp and gsap.min.js locally first.
# Then run the installed CLI from the composition directory:
hyperframes lint .
hyperframes render . -f 24 -q draft -w 1 --no-browser-gpu -o first-light-proof.mp4
```
