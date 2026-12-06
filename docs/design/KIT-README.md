# AXIOM Design Kit — Phase 6.1

A complete visual handoff for a premium industrial water-analysis catalog. Created 4 December 2026 from the agreed Phase 6.1 direction and the owner's three screenshots.

## Start here

1. Review `docs/design/references/homepage-concept.png`, `advisor-concept.png`, and `product-detail-concept.png`.
2. Open `docs/design/references/source/index.html` in a browser to inspect the editable layouts. Everything loads locally; no server or installation is required. Resize for mobile. Controls are static visual examples. The final PNGs were rendered from the matching SVG files in this folder; the HTML/CSS studies are supplementary and have not been browser-rendered in this session.
3. Read `docs/design/DESIGN-SYSTEM.md` and `BASELINE-NOTES.md`.
4. Use `docs/design/IMPLEMENTATION-PROMPT.md` as the implementation handoff alongside the AXIOM repository and its instructions.
5. Copy the five production-intended WebP assets into the application's matching `public/images/branding/` directory. Review before replacing any existing files. Copy design documentation into `docs/design/` as desired. Keep all baseline screenshots, mockups and reference source out of `public/`.

## Contents

```text
AXIOM-Design-Kit/
├── README.md
├── CHECKSUMS.sha256
├── public/images/branding/
│   ├── hero-water-analysis.webp          2400 × 1000
│   ├── application-field.webp            1200 × 800
│   ├── application-laboratory.webp       1200 × 800
│   ├── application-industrial.webp       1200 × 800
│   └── banner-ai-advisor.webp            1600 × 800
└── docs/design/
    ├── DESIGN-SYSTEM.md
    ├── IMPLEMENTATION-PROMPT.md
    ├── BASELINE-NOTES.md
    ├── GENERATION-PROMPTS.md
    ├── ASSET-MANIFEST.json
    ├── VERIFICATION.md
    └── references/
        ├── homepage-concept.png
        ├── advisor-concept.png
        ├── product-detail-concept.png
        ├── homepage-concept-mobile.png
        ├── advisor-concept-mobile.png
        ├── product-detail-concept-mobile.png
        ├── baseline/                    Three original owner screenshots
        └── source/                      Editable SVG + HTML/CSS studies
```

## What is ready

Five original text-free photographic WebP assets at the exact requested dimensions; three high-fidelity desktop PNG mockups; three bonus mobile references; editable SVG and supplementary HTML/CSS; design system and implementation instructions; provenance, prompts, dimensions and integrity checks.

The public assets contain no added third-party branding. All were created using the built-in image generation tool, then exported to WebP. The hero is modestly upscaled from 1920×819; other sources are downscaled. See the manifest for native dimensions.

## What is illustrative or unavailable

The photography depicts imagined facilities and generic instruments, not actual AXIOM products or validated technical setups. Do not use generated equipment imagery as real SKU photography. Existing product photographs should remain in the application. The original owner screenshots contain existing manufacturer branding and are included only as baseline evidence.

The mockups contain historical prices, quantities, names and results from the screenshots; no live data was retrieved. They are proposed layouts, not an implemented or qualified application. Their controls and shortened catalog examples are not production behavior. The app's catalog, API, cache, commerce and AI architecture were not modified.

No separate approved AXIOM logo file was found. The mockups reproduce the existing text wordmark; implementation instructions require reusing the approved logo if available. No replacement logo has been invented.

## Verify after extraction

From the `AXIOM-Design-Kit` folder on macOS/Linux:

```sh
shasum -a 256 -c CHECKSUMS.sha256
```

All entries should report OK. `docs/design/VERIFICATION.md` records the performed image, layout and archive preparation checks. Application-level regression and browser journey testing are a future implementation step.
