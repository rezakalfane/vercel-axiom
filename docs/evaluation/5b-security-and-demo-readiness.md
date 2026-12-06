# AXIOM — Checkpoint 5B Lite: Security, Reliability & Demo Deployment Protection

**Branch:** `feat/ai-advisor` (starting commit `62d545b` + uncommitted 5A evaluation files preserved)  
**Linked Vercel Project:** `vercel-axiom` (`prj_G6rZRARULiD27Udj1tDB1ozmVT7t`, Team `team_pRBj5X8L8VhKjBxNcIbpESMY`)  
**Local Security Qualification Status:** **PASS**  
**Deployed Vercel Platform Controls Status:** **PENDING** (owner-controlled Dashboard actions listed in Section 14)

---

## 1. Executive Summary

Checkpoint 5B Lite audited AXIOM's application security boundaries, secrets hygiene, failure-recovery behavior, and Vercel-native demo deployment protection without adding databases, Redis, user accounts, or new product features.

- **Implemented application controls:** All 19 security boundaries verified (`PASS`), `26/26` unit tests and `12/12` HTTP security/failure-recovery checks passed, zero credential leakage in Git, logs, evaluation artifacts, or client bundles.
- **Recommended deployment posture (not yet configured in Vercel):** Keep **Production** public with `AXIOM_AI_ENABLED=false` (native BigCommerce storefront only), and enable `AXIOM_AI_ENABLED=true` **only** on a **Vercel Deployment Protection–gated Preview deployment** paired with a Vercel WAF rate limit on `POST /api/chat` and an AI Gateway spend budget.

---

## 2. Existing Application Safeguards (Implemented & Verified)

| Control | Implementation Location | Verified Behavior |
| --- | --- | --- |
| AI kill-switch (default off) | `app/api/chat/route.ts` | Returns `503` before body parse or inference unless `AXIOM_AI_ENABLED === "true"`. |
| Model profile allowlist | `lib/ai-models.ts`, `lib/ai-request.ts` | Only `"fast"` (`google/gemini-2.5-flash`) and `"advanced"` (`anthropic/claude-sonnet-4.6`) accepted. |
| Bounded HTTP body | `app/api/chat/route.ts` (`128 KB`), `app/api/revalidate/route.ts` (`1 KB`) | Checked via `content-length` and `Buffer.byteLength` before `JSON.parse` (`413`). |
| Bounded conversation & sanitization | `lib/ai-request.ts`, `components/advisor-chat.tsx` | Max `20` messages, `4,000` user chars, `12,000` assistant chars, `24,000` total chars; rejects `system` role & user attachments; strips historical client tool outputs on both client transport and server. |
| Strict tool input/output schemas | `lib/ai-search-schema.ts`, `lib/ai-product-result.ts` | `.strict()` Zod schema rejects unexpected fields, arbitrary GraphQL, and arbitrary URLs. |
| Request-scoped execution budgets | `lib/ai-tools.ts`, `lib/ai-search-executor.ts`, `app/api/chat/route.ts` | `stopWhen: stepCountIs(4)`, max `3` searches/request, `prepareStep` sets `activeTools: []` when exhausted, `maxOutputTokens: 1500`/step, `60s` timeout + `request.signal` abort. |
| Safe UI rendering | `components/advisor-chat.tsx`, `components/advisor-product-results.tsx` | `ReactMarkdown` `skipHtml`, `img -> null`, `a -> span`; product links built strictly as `/products/${entityId}`; images restricted to HTTPS `cdn11.bigcommerce.com`. |
| Authenticated cache invalidation | `app/api/revalidate/route.ts` | `POST` only, `timingSafeEqual` Bearer check, fails closed (`503`) if `AXIOM_REVALIDATION_SECRET` unset, strict positive 32-bit int `productId`, fixed tags only. |
| Server-only credentials & freshness | `lib/bigcommerce.ts`, `lib/products.ts`, `lib/ai-tools.ts` | `import "server-only"`, `bcQuery` `cache: "no-store"`, live prices/inventory/visibility never persistently cached. |

---

## 3. Actual Defects Found & Minimal Corrections Applied

- **No critical security defects found** in the Checkpoint 4C/5A application code.
- **Minor configuration hygiene correction:** Added `AXIOM_AI_ENABLED=` (empty placeholder) to `.env.example` so all application-consumed environment variables are documented with safe default-off posture.
- **Grounding verification (Task E):** Inspected `lib/ai-prompts.ts` — explicit rules prohibiting arbitrary product URLs and warning that parent-level prices do not prove variant-level budget compliance are **already present**. Because `google/gemini-2.5-flash` still occasionally emitted synthetic prose URLs in 5A (`E02`, `E03`, `E06`), AXIOM relies on deterministic UI neutralization (`a -> span`, `AdvisorProductResults` cards + disclaimers) as the hard boundary rather than model-specific prompt tuning, preserving the 5A evaluation baseline intact.

---

## 4. Recommended Vercel Deployment Protection Strategy (Not Yet Configured)

### Preferred Strategy for Assessment Demo
1. **Production (Public Storefront):** Set `AXIOM_AI_ENABLED=false` (or unset). Serves the public BigCommerce-backed catalog, native search, facets, and product detail pages with zero paid AI inference exposure.
2. **Assessment Preview Deployment (Protected AI Demo):** Enable `AXIOM_AI_ENABLED=true` **only** in Preview scope, protected by **Vercel Authentication** (Deployment Protection enabled on Preview deployments).
3. **Authorized Evaluator Sharing:** Share access using Vercel's authorized sharing mechanism (e.g., team invite or Shareable Link / Protection Bypass for Automation if automated checks are needed — never disable Deployment Protection globally and never commit bypass tokens).
4. **Hostname & Direct API Coverage:** Vercel Deployment Protection gates the entire Preview hostname at the edge, covering both `/advisor` page navigation and direct `POST /api/chat` / `POST /api/revalidate` calls. *Note: Preview protection does not automatically cover Production or custom Production domains.*

### Smallest Safe Alternative (Only If Anonymous Public AI Access Is Explicitly Required)
- Enable `AXIOM_AI_ENABLED=true` on a single dedicated deployment **only** after configuring: (a) Vercel WAF Rate Limiting on `POST /api/chat` (e.g., `10 req/min` per IP), (b) a strict Vercel AI Gateway project/API-key spending budget, and (c) active monitoring with immediate kill-switch readiness (`AXIOM_AI_ENABLED=false`). Do not add a user database or custom OAuth for a take-home demo.

---

## 5. Platform Capabilities, Rate Limiting & Cost Protection (Not Yet Configured)

| Control | Scope & Entitlement Notes | Recommended Demo Setting |
| --- | --- | --- |
| **Vercel WAF Rate Limiting** | Available on Vercel Firewall (Fixed Window across plans; Token Bucket on Enterprise). Does not require Redis or in-memory server state. Verify exact rule quota on team plan. | Rate-limit `POST /api/chat` to **10 requests / minute** per IP (Fixed Window), returning `429`. Apply to whichever environment has `AXIOM_AI_ENABLED=true`. |
| **Vercel AI Gateway Budgets** | Supports scoped budgets (*Team, Project, API Key, User*) that stack and return HTTP `429` when exhausted. Applies to the Gateway auth path actually used (Vercel OIDC on deployed Vercel runtimes, or `AI_GATEWAY_API_KEY` if configured). | Set a small **Project-level** monthly budget (e.g., `$5–$10`) on `vercel-axiom` **plus** alert notifications at 50% / 80%. |
| **Important Budget Caveat** | Alerts are notifications only; even enforced Gateway budgets can experience minor in-flight overshoot from concurrent streaming requests and do **not** guarantee zero overshoot. | Combine Gateway budget + WAF rate limit + `AXIOM_AI_ENABLED` kill switch. |

*(No in-memory rate limiter was added to application code, as serverless instances do not share memory reliably.)*

---

## 6. Environment Configuration Matrix

| Variable | Local Dev (`.env.local`) | Vercel Preview (Protected Demo) | Vercel Production (Public Storefront) | Notes |
| --- | --- | --- | --- | --- |
| `BC_GRAPHQL_URL` | Required | Required | Required | Non-secret storefront GraphQL URL. |
| `BC_STOREFRONT_TOKEN` | Required | Required (Sensitive) | Required (Sensitive) | Read-only private Storefront token. |
| `AXIOM_AI_ENABLED` | `true` (when testing AI) | `true` *(only when protected)* | `false` (or unset) | Feature kill-switch; **not** authentication. |
| `AXIOM_REVALIDATION_SECRET` | Optional / temp secret | Required (Sensitive) | Required (Sensitive) | Separate random secret for `POST /api/revalidate`. |
| `AXIOM_CATALOG_CACHE` | Unset (`false`) | Unset (`false`) | Unset (`false`) | Reversible 3B.1 experiment; keep off by default. |
| `VERCEL_OIDC_TOKEN` | Auto-pulled locally only | **Do NOT set manually** | **Do NOT set manually** | Injected automatically by Vercel runtime for AI Gateway OIDC. |
| `AI_GATEWAY_API_KEY` | Optional local fallback | Optional *(only if not using OIDC)* | Unset (AI disabled) | Keep separate from `AXIOM_REVALIDATION_SECRET`. |
| `BC_ACCESS_TOKEN` | Local prep artifact only | **NEVER deploy** | **NEVER deploy** | Management API token; unused by app; do not copy to Vercel. |

---

## 7. Secret Exposure Audit — **PASS**

- **Git tracking:** `git ls-files .env*` returned only `.env.example`; `.env.local` is ignored by `.gitignore`.
- **`NEXT_PUBLIC_` scan:** Zero occurrences across `app/`, `components/`, `lib/`.
- **Client bundle (`.next/static`):** Zero secret values found. (One string literal `"AI_GATEWAY_API_KEY"` appears inside the bundled `ai` SDK error-message helper; no key value is bundled.)
- **Evaluation artifacts (`docs/evaluation/`):** Zero credentials, Bearer tokens, or OIDC tokens found.
- **Server logs:** Verified `5b-security-check.mjs` logs contained zero occurrences of the temporary revalidation secret or test API key.
- **Local hygiene reminder:** Local `.env.local` contains `BC_ACCESS_TOKEN` (from earlier catalog preparation); it is unused by the app and excluded from Git, and must never be added to Vercel environment variables.

---

## 8. Targeted Security & Controlled Failure Test Results (`scripts/evaluation/5b-security-check.mjs` + `lib/ai-discovery.test.mjs`)

| # | Case | Method / Layer | Result |
| --- | --- | --- | --- |
| 1 | AI disabled (`AXIOM_AI_ENABLED=false`) -> HTTP `503`, zero inference | Live local `next start` (`3141`) | **PASS** |
| 2 | Invalid JSON -> HTTP `400` | Live local `next start` (`3142`) | **PASS** |
| 3 | Oversized body (`>128 KB`) -> HTTP `413` | Live local `next start` (`3142`) | **PASS** |
| 4 | Invalid model profile -> HTTP `400` | Live local `next start` (`3142`) + unit | **PASS** |
| 5 | Client-supplied `system` message -> HTTP `400` | Live local `next start` (`3142`) + unit | **PASS** |
| 6 | Unsupported user file attachment -> HTTP `400` | Live local `next start` (`3142`) + unit | **PASS** |
| 7 | Fabricated historical tool output discarded | Unit (`lib/ai-discovery.test.mjs`) | **PASS** |
| 8 | Invalid/unexpected tool arguments rejected | Unit (`lib/ai-discovery.test.mjs`) | **PASS** |
| 9 | Exhausted tool budget (`3` searches) stops upstream calls | Unit (`lib/ai-discovery.test.mjs`) | **PASS** |
| 10 | Invalid product ID, catalog URL, or non-BigCommerce image URL rejected | Unit (`lib/ai-discovery.test.mjs`) | **PASS** |
| 11 | Revalidate unset secret (`503`) & wrong secret (`401`) | Live local `next start` (`3141`/`3142`) | **PASS** |
| 12 | Revalidate invalid `productId` (`-5`) -> HTTP `400` | Live local `next start` (`3142`) | **PASS** |
| G1 | Native storefront (`/`, `/products/3296`) & visibility (`/products/3299`) intact when AI disabled | Live local `next start` (`3141`) | **PASS** |
| G2 | AI Gateway auth failure -> controlled error (`"The AI advisor is temporarily unavailable."`), zero crash | Live local `next start` (`3142`) | **PASS** |
| G3 | BigCommerce failure returns `status: "unavailable"`, `totalItems: null` (distinct from `0` results) | Unit (`lib/ai-discovery.test.mjs`) | **PASS** |
| G4 | Mid-flight cancellation (`AbortError`), no permanent searching indicator, zero unhandled rejections | Verified in 4C (`255ms`) + UI `!isBusy` state | **PASS** |

*Note on cancellation limitation:* `request.signal` cancels `streamText`, while `bcQuery()` keeps its existing `AbortSignal.timeout(10000)` without rewriting the commerce transport.

---

## 9–10. Rollout & Rollback Procedures

### Controlled Rollout
1. Keep **Production** `AXIOM_AI_ENABLED=false` (or unset).
2. Configure **Vercel Deployment Protection** (Vercel Authentication) on Preview deployments for `vercel-axiom`.
3. Set `AXIOM_AI_ENABLED=true` and `AXIOM_REVALIDATION_SECRET` in **Preview** scope only (do not copy `VERCEL_OIDC_TOKEN` or `BC_ACCESS_TOKEN`).
4. Configure Vercel WAF Rate Limiting (`POST /api/chat`, `10 req/min` per IP) and an AI Gateway Project spending budget (`$5–$10`).
5. Push `feat/ai-advisor` to trigger a protected Preview deployment.
6. Verify unauthenticated `POST <preview-url>/api/chat` is blocked by Deployment Protection, then verify authorized `/advisor` chat + `/` + `/products/3296` smoke tests.

### Rollback Procedures
- **AI-only rollback:** Set `AXIOM_AI_ENABLED=false` (or remove it) in Vercel Project Settings for the affected environment and **redeploy** (Vercel environment variable changes take effect on new deployments). Verify `POST /api/chat` returns `503` while `/` and `/products/[id]` remain fully functional.
- **Application rollback:** In Vercel Dashboard -> Deployments -> select the last known-good immutable deployment -> **Instant Rollback**. *Note: Rolling back application code does not roll back external BigCommerce catalog/price changes or revert modified Vercel environment variables.*
- **Emergency cost control:** (1) Set `AXIOM_AI_ENABLED=false` and redeploy, (2) inspect Vercel AI Gateway usage/logs for anomalous spikes, and (3) lower/pause the AI Gateway Project budget or revoke any dedicated `AI_GATEWAY_API_KEY` if used.

---

## 11. Owner-Controlled Dashboard Checklist & Remaining Deployed Gates (PENDING)

- [ ] **PENDING:** Verify Vercel Authentication (Deployment Protection) is enabled for Preview deployments on `vercel-axiom`.
- [ ] **PENDING:** Configure Preview-only `AXIOM_AI_ENABLED=true` and `AXIOM_REVALIDATION_SECRET` (leave Production `AXIOM_AI_ENABLED` unset/`false`).
- [ ] **PENDING:** Configure Vercel WAF Rate Limit on `POST /api/chat` (`10 req/min` per IP) and AI Gateway Project budget + alerts.
- [ ] **PENDING:** Verify unauthenticated direct `POST <preview-url>/api/chat` is blocked at the edge and authorized requests succeed.
- [ ] **PENDING:** Verify WAF `429` behavior on the deployed environment (Phase 7 deployment qualification).

---

## 12. Deferred Enterprise Security Capabilities

Explicitly out of scope for this assessment demo: customer authentication / SSO, user database, Redis / distributed per-user quotas, multi-tenant RBAC, SIEM/enterprise security monitoring, and automated penetration testing.
