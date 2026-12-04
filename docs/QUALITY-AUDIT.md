# Genesis quality audit — 2026-12-04

Baseline: 2f565cb4179849386a9667dcaf977a7b33461232.
Scope: Genesis entry page and assembled legacy laboratory on local HTTP; not public production.

## Executed evidence

| Tool | Baseline | Final |
| --- | --- | --- |
| Impeccable 4.13.2, entry source | 5 findings | 0 |
| Impeccable 4.13.2, rendered entry | 9 findings | 0 (last rendered scan) |
| Hallmark sloplint, entry source | 73 FAIL, 64 REFLEX, 5 WARN | 0 FAIL, 66 REFLEX, 5 WARN |
| axe-core 4.10.3 + Playwright | 22 initial states | 33 final states, zero reported violations, horizontal overflow or runtime errors |
| Lighthouse 13.7.0 (local mobile lab run) | 100 performance, 100 accessibility, 96 best practices, 100 SEO | 100 / 100 / 100 / 100 |
| SquirrelScan 0.0.191, passive local assembled site | 263 passed, 42 warnings, 3 failed | 287 passed, 35 warnings, 1 failed |
| Laboratory HTML (published build) | 2,600,215 bytes | 38,039 bytes |

Lighthouse final local measurement: LCP 1.2 s, CLS 0.033, TBT 20 ms. These are lab observations, not field Core Web Vitals. SquirrelScan's one remaining error compares production sitemap URLs against localhost. Security HTTP-header warnings cannot be certified as resolved on GitHub Pages; the main page now uses a script-restricting meta CSP and referrer policy. Passive scanning is not a penetration test. The preserved laboratory retains its original standalone source.

## Changes
Readable functional text and touch targets; consistent CSS color tokens; calmer glass; chapter-specific framing and centered finale; modal names and voice-control labels; keyboard panning; hidden decoded image transition layer; real image inspection without synthetic stars; CSP-separated local voyage script; metadata, favicon and sitemap; publisher media caching; deployment-only legacy media extraction and deduplication. Native laboratory smoke tests passed after extraction.

## Next gates
- The public GitHub Pages endpoint returned HTTP 404 during the audit; Pages must be enabled and the workflow must succeed before public checks.
- Review the 66 Hallmark reflex and 5 warning findings individually. Do not mechanically remove purposeful atmospheric glass or sacrifice readability for spacing arithmetic.
- Review all actual scene screenshots and motion at multiple aspect ratios with an independent visual critic. Do not confuse a passing linter with creative excellence.
- Verify real GPU/device performance, Safari/Firefox, touch gestures, image attribution, original film availability and public headers. Test the complete legacy laboratory beyond the smoke-tested journals.
- Re-audit after every substantive design change. The quality workflow records source and rendered detector output, 33 interactive states, screenshots and Lighthouse reports. It does not automatically redesign the site or make a claim of perfect security.
