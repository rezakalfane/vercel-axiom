# Implementation handoff — AXIOM Phase 6.1

Use this prompt with the AXIOM repository and this design kit. It describes a proposed next implementation task; preparing this ZIP does not authorize committing, pushing, deploying or changing live catalog records.

## Objective

Implement the approved Phase 6.1 presentation refinements using this kit and the owner's screenshots. Retain the qualified Phase 6 user journeys and Checkpoint 4C/5A/5B architecture. Produce a premium industrial water-analysis experience with original photography, restrained Ocean/Petrol colors and clear catalog information.

## Start with evidence

1. Read the current repository's AGENTS.md and applicable instructions. Inspect the working tree, current branch and uncommitted changes. Preserve owner changes. Follow the repository's teaching/approval workflow where required by the active user instruction.
2. Read `docs/design/DESIGN-SYSTEM.md`, `README.md`, `docs/design/BASELINE-NOTES.md`, `docs/design/ASSET-MANIFEST.json` and `docs/design/VERIFICATION.md` from this kit.
3. Inspect the three desktop references and optional mobile references, then the original screenshots in `docs/design/references/baseline/`. The final PNGs have matching editable SVG compositions in `references/source/`; the HTML index is a supplementary study that was not browser-verified here.
4. Capture actual current application screenshots before editing. The supplied screenshots and their commercial values are historical; inspect the current application and data rather than assuming they are unchanged.
5. Locate the approved logo. Reuse it. If the current text wordmark is still the only logo, preserve its existing typography rather than inventing a replacement.

## Assets

Copy only the five WebP files into `public/images/branding/`, preserving these names:

- hero-water-analysis.webp — 2400×1000
- application-field.webp — 1200×800
- application-laboratory.webp — 1200×800
- application-industrial.webp — 1200×800
- banner-ai-advisor.webp — 1600×800

All imagery is generated and illustrative. Use it for brand/application/editorial sections. Do not use the generated meter as the actual product photograph for a real SKU. Retain the catalog's approved product images and gallery. Never place baseline screenshots or static mockup pages in `public/`.

## Presentation changes

- Introduce the documented tokens, scale, spacing and shared header/footer. Retain the Solutions Architecture Demonstration disclosure. Add no fabricated company claims, addresses, certifications, reviews or nonexistent destinations.
- Homepage: photographic hero with “Intelligence meets instrumentation.”, “Explore instruments” and “Ask AXIOM Advisor”; three application cards; advisor promotional section; existing search/filter/results experience. Keep all overlay copy as accessible HTML.
- Show large promotions only on the initial unfiltered homepage. Use the existing search-parameter/Suspense boundary. Do not hoist request-bound checks into the static shell or make the whole page dynamic. Confirm classification in the build output.
- Application cards: use existing deterministic URL helpers and verified native facet values. Field may combine Field and Field / Laboratory; Laboratory may combine Laboratory and Field / Laboratory; Industrial uses the verified Industrial Process facet. The mockup anchors are not production URLs.
- Catalog: refine alignment, image frames, text hierarchy, price ranges, stock/unknown states and bounded filters. Preserve page size, result membership, search, pagination, all facets and native behavior. The reference shows only three products to abbreviate the visual study.
- Advisor: apply the compact masthead and shared styling. Keep all structured results, counts, applied filters, disclaimer and deterministic links. A compact responsive grid is the default proposal. Do not suppress prose, alter prompts or change evaluated model behavior to match the abbreviated reference. Preserve multi-turn snapshots, scrolling, stop/cancellation and recovery. No new AI tools, attachments or context transfer.
- Product detail: preserve gallery, commercial streaming and configuration rows. Improve title hierarchy, specification readability and evidence-backed chips. Keep the advisor link as plain navigation. Do not infer missing data or silently fix catalog inconsistencies. The generated gallery image in the reference is a labeled visual substitute only.
- Responsive: adapt all sections to 390px, make search controls full-width, keep table labels and focus visible, and contain any local overflow. Mobile reference controls are not working implementations.

## Suggested touch points; inspect before editing

`app/page.tsx`, `app/products/[id]/page.tsx`, `app/globals.css`, `app/advisor/advisor.module.css`, existing advisor presentation components, `components/search-form.tsx`, `components/facet-sidebar.tsx`, `components/product-list.tsx`, `components/product-commercial.tsx`, image assets, and the Phase 6.1 evaluation document. These are likely areas from the historical report, not a claim that the current code has been audited.

Do not change `lib/` business logic, API routes, GraphQL queries, cache tags/lifetimes, prompts, model profiles, tool contracts, schemas, price/stock semantics or technical qualification behavior for a visual checkpoint. Preserve server/client component boundaries and existing PPR/Cache Components/Suspense behavior. Do not implement 4D, 4D Lite or 4E. Add no heavy carousel or animation dependency.

## Validate the actual application

1. Capture before/after screenshots at 1440×900, 1280×800, 768×1024 and 390×844 for the homepage, filtered catalog, product detail, advisor initial state and advisor with results.
2. Check keyboard navigation, visible focus, contrast, 200% zoom, image cropping, stable layouts, bounded filter lists, labeled variants and zero page-level horizontal overflow. Test real long names and missing images/quantities.
3. Verify traditional discovery; AI discovery and native matching-catalog link; multi-turn result history; existing Fast/Advanced selection; stop/cancel and existing AI-disabled recovery. Use current live values, not the mockup's historical examples. Record observed console/page errors.
4. Run the existing checks (adapt only if the repository has since changed):

```sh
node --test lib/pricing-inventory.test.mjs lib/catalog-merge.test.mjs lib/ai-discovery.test.mjs
npm run lint
npx tsc --noEmit
npm run build
```

The historical baseline was 26/26 regression tests. Report the actual current count and results. Confirm expected route/PPR classifications and preserved commercial streaming. Do not claim checks passed if unavailable or not run. Avoid a new full model benchmark for this presentation task.

## Report and stop

Create `docs/evaluation/6.1-brand-and-visual-experience.md` with asset reuse, design decisions, changed files, actual before/after capture paths, responsive and accessibility observations, performance effects, test output and remaining limitations. Distinguish kit concepts from actual verified application behavior. Explain the component/request boundaries the owner needs to understand, consistent with the repository's learning contract.

Stop after this scope. Do not commit, push, merge, deploy, change Vercel settings or modify BigCommerce records unless separately authorized. Provide suggested staging/commit commands only if requested.
