# AFTERLIGHT / evidence-driven redesign harness

## Why this exists
The owner's creative target is a memorable immersive experience, not simply a larger feature count. A prior 13/100 rating and later navigation/film feedback take priority over green linters. Market value and perfect aesthetics are not mechanically verifiable.

## Execution loop
1. Read the current repository head, contract.json, prior evidence, deployment status and owner feedback. Protect the verified baseline.
2. Compare actual rendered desktop/mobile frames and motion against intent, and examine the best relevant reference implementations. Use the tool only where it adds material value. Prioritise a single coherent improvement, not disconnected exhibits.
3. Specify a testable hypothesis and a rejection criterion. Make a candidate; keep unrelated working code and existing scientific attribution.
4. Stage the actual assets. Run the full regression harness. Inspect real frames, temporal samples, interaction states, native media metadata, and failure paths. Review motion in context; do not infer aesthetic quality from a static linter.
5. Run Impeccable, Hallmark, axe, Playwright, Lighthouse and passive security checks where available. AgentVision and ProofShot remain optional until their earlier failures are resolved. HyperFrames is available for authored cinematic proofs. Never weaken CSP or bypass cost limits to make a tool pass.
6. Record shortcomings and measured evidence. Reject or repair regressions. Version source, evidence and next actions. Do not overwrite concurrent work. Keep unresolved experiments off the production branch.
7. Repeat. A technically passed increment can be preserved without declaring the project creatively complete. Final acceptance also requires an actual creative review and the owner's acceptance; no fabricated valuation or score.

## Run
Use the existing pinned QA dependencies, a staged production directory containing the local HD videos and Earth maps, and a browser executable supported by Impeccable.

```sh
AF_QA_ROOT=/path/to/qa AF_STAGE=/path/to/staged-site \
AF_EVIDENCE_DIR=/path/to/evidence IMPECCABLE_BROWSER=/path/to/chromium \
node harness/run.cjs
```

The harness starts a localhost-only static server with range support, runs the five existing browser suites, the new visual/film suite and both Impeccable checks. It writes logs, screenshots, motion frames and a machine-readable manifest. Failure returns a nonzero exit status. Creative review is deliberately not auto-certified. A fresh Lighthouse, Hallmark, passive security and physical GPU review is a separate gate; this initial run did not execute all of them.

## Candidate 01 — flight chart
Replaced the old destination list with a full-screen illustrated route. All seven names and objects remain accessible, with an active destination marker and access to the three additional observatories. The diagram is illustrative rather than a measured coordinate map. Responsive layouts preserve a readable list at narrow widths.

Actual baseline 7011ae5beb25b87615a85da48c0f111171d0e66d. The baseline's quality workflow passed, but its Pages deployment failed at the final deployment action: the artifact was subsequently listed by GitHub, suggesting an artifact availability/API failure, not a failed media build. Do not claim the new Full HD edition was live.

Candidate run: 91 existing states, 12 destination selections across 4 viewports, four 1920x1080 30-second film playback/seek checks and both Impeccable checks passed. No runtime errors or horizontal overflow in the recorded states. Evidence is under harness/evidence. Screenshots were reviewed at desktop and mobile. The map is clearer but still looks like a catalogue of observations; the signature continuous spatial journey remains unfinished. Initial media-request listener was moved before navigation after the first run; the earlier receipt records the prior listener scope. Rerun the visual suite for that correction.
