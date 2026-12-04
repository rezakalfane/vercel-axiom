# AXIOM — Project Roadmap & Assessment Scope

This roadmap records the current implemented scope of AXIOM, capabilities explicitly deferred by the repository owner, and the remaining checkpoints required to complete the Vercel Solutions Architect assessment.

---

## Completed Assessment Scope

- **Phase 0–1 (Architecture & BigCommerce Qualification):** Direct BigCommerce GraphQL Storefront API integration, read-only catalog audit (`docs/catalog-quality.md`), and verified Storefront GraphQL capabilities (`docs/bigcommerce-verification.md`).
- **Phase 2–3 (Commerce Storefront & Caching Architecture):** Next.js `16.4.6` App Router storefront with Partial Prerendering, Cache Components (`use cache`), variant-aware native `priceRange` and conservative inventory presentation (`3A.1`), independent commercial `<Suspense>` streaming with request-time visibility checks (`3B`), reversible catalog-cache experiment keeping single-query search as default (`3B.1`), and authenticated targeted cache invalidation (`POST /api/revalidate`, `3C`).
- **Phase 4A–4C (AI Product Discovery):** Vercel AI Gateway (`google/gemini-2.5-flash` and `anthropic/claude-sonnet-4.6`), streaming `POST /api/chat` with `AI SDK`, validated read-only `searchProducts` tool reusing native BigCommerce search, bounded multi-step inference (`4` steps / `3` searches), multi-turn tool-part sanitization, deterministic generative product cards with Markdown link/image neutralization, and native catalog navigation (`4C`).
- **Checkpoint 5A (Comparative AI Evaluation):** Reproducible 10-scenario matched evaluation across both approved models (`scripts/evaluation/5a-scenarios.json`, `scripts/evaluation/5a-run.mjs`, `docs/evaluation/5a-model-comparison.md`, `docs/evaluation/artifacts/5a-results.json`).
- **Checkpoint 5B Lite (Security, Reliability & Demo Deployment Protection — Local Qualification Complete):** Audited 19 application security boundaries, secrets hygiene, controlled failure/recovery (`scripts/evaluation/5b-security-check.mjs`), and documented Vercel Deployment Protection, WAF rate limiting, AI Gateway budgets, and rollout/rollback procedures (`docs/evaluation/5b-security-and-demo-readiness.md`). Deployed platform controls remain pending owner Dashboard configuration.
- **Phase 6 (UI & UX Polish and Browser Qualification — Complete):** Unified header and dual-discovery homepage CTA, fixed mobile search input wrapping, added scrollable facet groups and variant table headers, verified 0 overflow and 0 console errors across 4 viewports in Chromium, and verified all 5 live browser journeys (`docs/evaluation/6-ui-ux-qualification.md`).

---

## Explicitly Deferred Capabilities (Post-Assessment)

The repository owner has explicitly deferred the following capabilities to keep the assessment scope disciplined, testable, and aligned with the time budget. None of the items below are implemented:

- **Full Technical Product Intelligence (Checkpoint 4D):**
  - 4D Lite semantic facet resolution and dynamic facet discovery tools.
  - Live variant-level option and configuration qualification.
  - Deterministic measurement-range and budget compatibility engine.
  - Advanced technical specification retrieval tools and multi-product comparison scoring.
- **Multimodal & Advanced AI (Checkpoint 4E+):**
  - Multimodal product discovery and image-based instrument identification.
  - PDF and manufacturer datasheet ingestion/analysis (RAG / vector search).
  - Automatic model routing across providers.
  - Persistent conversation storage / user chat memory.
- **Advanced Production Operations:**
  - `use cache: remote` distributed cache migration.
  - Automated BigCommerce webhook registration and processing.
  - Customer authentication, B2B contract pricing, checkout, and order management.

---

## Remaining Assessment Checkpoints

1. **Phase 7 — Deployment Qualification & Assessment Preparation:** Apply owner-controlled Vercel Dashboard protections (Deployment Protection, WAF rate limit, AI Gateway budget), complete pending Preview cache/invalidation and protected-endpoint checks, optional live BigCommerce mutation checks, and final interview walkthrough preparation.
