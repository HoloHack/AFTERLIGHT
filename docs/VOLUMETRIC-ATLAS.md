# AFTERLIGHT — volumetric atlas
Baseline b258d86af4b4c1f7b3674ce9f3ab34660191cb66: both GitHub workflows succeeded and the hosted spatial atlas returned HTTP 200.

## Changes
- Ten guided stops (Earth, Moon, Saturn, Carina, Tarantula, Andromeda, Phantom Galaxy, Webb Deep Field, gravity well, and Earth). The 104-object catalogue remains unchanged.
- Near each nebula, a deterministic 64-cubed, two-channel density texture is ray-marched through a 3D bounding volume. Front-to-back emission and absorption use up to 36 samples on desktop and 22 on mobile; a cheaper distant representation remains available. The original illustrations are not derived from measured tomography and are not photorealistic reconstructions. Credited telescope observations remain distinct.
- Radial ring UV mapping corrects the former planar band mapping.
- Reduced-motion rendering throttles unchanged frames; detected software GPUs use adaptive resolution and sample count in the near-volume renderer.
- Escape pauses the guided route, not just individual camera travel. Catalogue selections and guided stops have distinguishable status labels.
- Functional typography at least 11px; body-like instrument text increased to 12px. Decorative glow and missing image source removed.

## Evidence and limitations
The first dense cloud was rejected during visual inspection. A second field cut darker cavities into the volume and separated warmer and cooler emission. The initial expanded browser sweep exceeded the tool's execution limit. The optimized version passed all ten-stop journeys on 1440x900, 390x844 and 320x568; both nebula stops selected the actual volume renderer. No page, graphics, HTTP or reported axe violations in these runs. The no-WebGL fallback and four normal-motion controls passed. Subsequent typography-only adjustments passed targeted layout, axe and Tarantula smoke checks at the same three sizes. Impeccable source findings decreased from 42 to zero. These are scoped results, not a claim of full WCAG conformance, aesthetic perfection or a complete security audit.

The full combined legacy harness has not been rerun locally for this increment; CI runs it before publication. The final original-film production, physical GPU smoothness, Firefox/Safari compatibility, additional scientific review, and creative acceptance remain open. No generation credits spent. The prior live release is preserved until the new deployment gate succeeds.
