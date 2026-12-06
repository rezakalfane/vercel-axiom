# AXIOM — Phase 6.1 design system

Version 1.0 · 4 December 2026 · Presentation-layer design reference

## Purpose and visual direction

A premium industrial instrument catalog: photography establishes the water-analysis context, while typography and spacing make technical choices clear. Deep-ocean and petrol blue support neutral product information. Preserve the existing native catalog and AI discovery journeys. This kit is a proposed visual target, not a deployed implementation or a new qualification report.

The baseline is the owner's three full-page screenshots from 4 December 2026 (homepage 14:10:39, product 3294 at 14:10:48, advisor 14:11:07), recovered from “Assignment Analysis Plan”. Originals are retained in `references/baseline/`. The source repository was inspected read-only for the wordmark and base typography. No application files were changed.

## Brand and typography

Reuse the existing AXIOM wordmark. The inspected application currently renders “AXIOM” as text with Arial/Helvetica, weight 750 and letter-spacing -0.07em; no separate approved logo file was found. The references reproduce that text treatment. If an approved SVG or other logo exists elsewhere, use it instead. Do not treat generated equipment as an AXIOM product identity.

Keep `Arial, Helvetica, sans-serif`, matching the baseline and avoiding a new font download. Typography supplies hierarchy through scale and weight, not extra decorative fonts.

| Role | Desktop | Mobile | Weight / line-height |
| --- | --- | --- | --- |
| Homepage hero | 60px | 40px | 700 / 1.04–1.06 |
| Product title | 40px | 34px | 700 / 1.13 |
| Advisor masthead | 40px | 33px | 700 / 1.1 |
| Section heading | 34px | 28px | 700 / 1.2 |
| Card heading | 17–21px | 17–21px | 700 / 1.3–1.4 |
| Body | 16px | 16px | 400 / 1.55 |
| Controls and supporting text | 14px | 14px | 400–600 / 1.5 |
| Metadata | 12–13px | 12–13px | 400 / 1.6 |

Use sentence case. Keep body copy near 45–75 characters per line. Headings use -0.035em tracking, with -0.045em for the hero. Do not truncate meaningful specifications or values. Mockup titles are abbreviated for visual study; production must retain accessible full names.

## Color tokens

| Token | Value | Use |
| --- | --- | --- |
| Deep Ocean | `#102F3D` | Primary actions, dark photographic sections |
| Petrol Blue | `#286779` | Links, focus accents, selected navigation |
| Mist | `#EAF1F3` | Help panels, chips, table headings |
| Graphite | `#171A1C` | Main text |
| White | `#FFFFFF` | Main surface, text on dark actions |
| Slate | `#52636B` | Supporting text on white/mist |
| Border | `#CBD7DC` | Decorative dividers and cards |
| Control border | `#718993` | Input boundaries |
| Stock text | `#246046` | Positive stock label on white |

Pair white text with Ocean or Petrol; use Graphite or Slate on White/Mist. Border is decorative and must not be the only indication of an interactive control. Stock state always includes words, not just color. Computed contrast results are in `VERIFICATION.md`; complete accessibility qualification remains an implementation task.

## Layout and spacing

Desktop outer container: 1280px maximum including 40px side padding, giving 1200px content at a 1440px viewport. Use 24px gutters below 900px and 20px below 640px. Main section spacing is 64px desktop and 40px mobile. Grid gaps are 18–24px; detail-page columns use 52px. Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px.

Cards use subtle 1px borders and 4–6px corners. Use no decorative shadows. Inputs and buttons have 4px corners and at least 44px target height. Preserve meaningful DOM order. Avoid fixed content heights except reserved image frames.

### Homepage

Order: shared header → photographic hero → three application links → advisor banner → existing catalog search, facets, results and pagination → restrained footer. The primary hero action jumps to the catalog; the secondary action goes to `/advisor`.

Only show the large promotional sections in the initial unfiltered catalog state. Search, applied facets, price/stock constraints and pagination must prioritize results. Decide this inside the existing boundary that already resolves search parameters; do not make the entire page dynamic or read request-bound values in the static shell. The references show an abbreviated three-card catalog excerpt, not a proposed change to page size or result membership.

Application links must use verified native facet values and existing URL construction. Historical values seen in the baseline are `Field`, `Field / Laboratory`, `Laboratory`, and `Industrial Process`. Field can include both Field and Field / Laboratory; Laboratory can include Laboratory and Field / Laboratory. Verify live semantics before linking. The static reference links are local anchors and are not production filter URLs.

### Advisor

Use a compact photographic masthead followed by the existing model selector, New chat action, conversation, tool result blocks and composer. Prefer a compact 3-column text-first grid (2 columns at tablet, 1 on mobile) for this low-risk checkpoint. All six baseline candidates are visible; do not discard results to reduce height. Production may retain approved small product thumbnails if useful.

The supplementary HTML reference includes an open disclosure around historical response prose to show its vertical cost. Treat collapse controls as an optional presentation change; default to preserving existing message rendering. Do not remove duplicated prose by changing prompts, suppressing model output or changing tool contracts. The screenshot prose is abbreviated solely for the mockup. No promise of technical qualification is added.

Preserve cancellation, streaming, historical result snapshots, model selection, recovery and smart scrolling. Keep counts, filters, deterministic product links and “View all matching products” visible. Product-level candidates remain candidates, not technically certified recommendations.

### Product detail

Preserve gallery + commercial information, followed by technical specifications and configuration rows. The generated instrument in the reference is an explicitly illustrative substitute: it does not depict AX-PM-001 and must never replace catalog product photography. Keep existing product gallery behavior, source photos and accessible names in production.

Use evidence-backed attribute chips only. The reference's pH, Conductivity, Field and IP67 values come from the supplied screenshot, not new verification. Keep price range, configuration caveat, stock and quantity together. Link to `/advisor` without introducing product context transfer. Keep unknown quantity as “Quantity unavailable”.

Use semantic table headers and associations. On narrow screens retain readable labels per value, or a horizontally scrollable table inside a labeled region if necessary. The mockup's compact four-column table is only a visual reference; production must handle longer real values and zoom. Do not “repair” `Measurement range: Yes`, `P-SeriesStandard`, truncated descriptions or other source-data problems through invented copy.

## Photography and exact asset dimensions

All five assets were generated originally for this kit using the built-in image generator. No stock images or third-party marks were used in the new photography. The scenes, facilities and instruments are fictional illustrations. They are not documentation of AXIOM facilities, products, test methods or performance.

| File under `public/images/branding/` | Export | Composition / use | Suggested alt when informative |
| --- | --- | --- | --- |
| `hero-water-analysis.webp` | 2400 × 1000 | Dark left area; infrastructure right. Desktop 12:5. | Water treatment hall with stainless steel tanks and pipework |
| `application-field.webp` | 1200 × 800 | Sampling action and case right-center. Use 3:2. | Scientist collecting a water sample at a riverbank |
| `application-laboratory.webp` | 1200 × 800 | Glass samples and analytical bench. Use 3:2. | Water samples and instruments on a laboratory bench |
| `application-industrial.webp` | 1200 × 800 | Inline sensor, pipework and enclosure. Use 3:2. | Industrial pipework with an inline monitoring sensor |
| `banner-ai-advisor.webp` | 1600 × 800 | Generic instrument right; dark left. Use 2:1. | Illustrative portable water-quality instrument and probe |

Where nearby text conveys the same information, use empty alt text on a decorative image. Never embed essential wording in the photo. The mockups use HTML overlays. The hero uses an additional dark CSS scrim for contrast. Mobile moves copy onto a solid Ocean surface above the photo rather than placing it on a busy crop. Keep application images uncropped at 3:2. Advisor banner focal point is approximately 80% horizontal / 50% vertical.

Exact dimensions are exports, not a claim of native generation resolution. The hero source was 1920 × 819 and was modestly enlarged and center-cropped to 2400 × 1000. Other assets were reduced to target dimensions. `ASSET-MANIFEST.json` records every native and final size; `GENERATION-PROMPTS.md` records all prompts. WebP quality 88 was used; five files total roughly 0.8 MB.

## Components and states

- Primary action: white on Ocean. Hover can use Petrol. Secondary: Ocean text on White with control border. Disabled: native disabled state plus clear visual treatment, never a misleading actionable link.
- Inputs: persistent visible labels; placeholders supplement labels. Search fields stack full width on mobile. Do not use compressed side-by-side search and price inputs.
- Filters: retain native labeled checkboxes and Apply/Clear behavior. Keep the existing bounded facet scroll areas (260px desktop / 160px mobile if already qualified). A mobile filter disclosure is optional and must preserve keyboard access and submitted filter state; the source reference's mobile Filters button is a nonfunctional visual placeholder.
- Focus: visible 3px Petrol outline with 4px offset on light surfaces; use a white inner outline plus contrasting outer ring on dark surfaces. Do not rely on color changes alone.
- Loading: reserve image and commercial region space; use existing loading/status semantics and avoid announcing every streamed character.
- Empty search: plain explanation and Clear filters action, retaining the native URL behavior.
- Error/recovery: preserve the existing failure message, retry/clear action and usable composer. AI unavailable must not make the native catalog unavailable.
- Motion: no automatic carousel, autoplay video or entrance choreography. Honor reduced motion for any optional transitions.

## Performance and implementation limits

Use the existing image component conventions with explicit dimensions or aspect ratio and responsive `sizes`. Prioritize only the initial visible hero; lazy-load below-fold photography. Do not preload all five assets. Keep source mockups and baseline screenshots out of the application's public directory.

The final PNGs are rendered from matching editable SVG compositions in `references/source/`. Supplementary HTML/CSS files in that folder explore similar layouts and responsive behavior; they were not browser-verified here and are not pixel-identical to the SVGs or drop-in React pages. They contain inert controls, local demonstration links and static historical content. Reuse styling ideas and tokens while preserving the existing application components, server/client boundaries, caching, Partial Prerendering, Suspense and commercial streaming. Do not ship their static data.

## Acceptance target

Verify 1440×900, 1280×800, 768×1024 and 390×844 in the actual application: unfiltered and filtered catalog, product detail, advisor initial state and live results. Check no page overflow, keyboard navigation, 200% zoom, text contrast, mobile crops, focus visibility, all returned products, cancellation, multi-turn history, product navigation and console errors. Then run the project's regression, lint, type and build checks. The kit's artifact checks do not qualify the live application. Browser preview was restricted, so no successful browser overflow or interaction check is claimed.
