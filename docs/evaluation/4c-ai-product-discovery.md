# AXIOM — Checkpoint 4C Evaluation Report: Live Product Discovery, AI Tool Calling & Generative UI

**Branch:** `feat/ai-advisor` (starting commit `f7bd1c2`)  
**Status:** **GO (Local Implementation & Live Qualification PASS)** — All five subphases (4C.1–4C.5), 26/26 deterministic unit tests, ESLint, TypeScript, production build, and live Vercel AI Gateway + BigCommerce qualification across both `fast` and `advanced` models passed.

---

## 1. Final AI Tool Architecture

```mermaid
flowchart TD
    A["Customer natural-language request"] --> B["React useChat (AdvisorChat)"]
    B -->|"prepareSendMessagesRequest strips historical tool parts"| C["POST /api/chat"]
    C --> D["Validate body size (128 KB), model profile, and messages"]
    D --> E["AI SDK streamText (stopWhen: stepCountIs(4))"]
    E <--> F["Vercel AI Gateway (fast / advanced)"]
    E --> G["Validated searchProducts tool (max 3 calls/request)"]
    G --> H["Existing parseSearchFilters (lib/search-params.ts)"]
    H --> I["Existing searchProducts (lib/products.ts)"]
    I --> J["BigCommerce Storefront GraphQL API"]
    J --> K["Validated ProductSearchToolResult (max 6 candidates)"]
    K --> E
    E --> L["Grounded Markdown explanation (links/images neutralized)"]
    K --> M["Deterministic AdvisorProductResults cards"]
    M --> N["Native catalog navigation (createPageUrl)"]
```

- **AI Gateway** provides unified access and telemetry across `fast` (`google/gemini-2.5-flash`) and `advanced` (`anthropic/claude-sonnet-4.6`).
- **AI SDK (`ai@7.1.0`, `@ai-sdk/react@4.0.195`)** provides streaming, typed tool orchestration, `stepCountIs(4)`, `prepareStep`, and `DefaultChatTransport`.
- **BigCommerce** remains the sole authoritative source for search membership, ordering, facets, pricing, price ranges, and inventory.
- **No secondary search engine, vector DB, RAG pipeline, database, or model-generated GraphQL** is introduced.

---

## 2. Existing Commerce Service Reuse

- `lib/ai-search-schema.ts` translates validated tool arguments into the exact `SearchParams` structure via `toSearchParams()`.
- `lib/ai-search-executor.ts` reuses `parseSearchFilters()` (`lib/search-params.ts`) and the original `searchProducts()` (`lib/products.ts`) — preserving the `effectiveFilters` (`{ hideOutOfStock: false }`) fallback, native BigCommerce GraphQL `SearchProducts` query, native `priceRange`, and `formatProductPrice` / `hasPriceVariation` / `formatInventory` (`statusLabel`, `quantityLabel`) helpers.
- The experimental catalog cache (`AXIOM_CATALOG_CACHE`) remains disabled by default and is not used by the AI tool.

---

## 3. Tool Input Schema (`lib/ai-search-schema.ts`)

Validated strictly with `zod` (`^4.6.7`, `.strict()` rejecting unexpected properties):
- `query?: string` (trimmed, max `200` chars)
- `maxPrice?: number` (finite, `0..1,000,000`, EUR — current verified storefront currency)
- `inStock?: boolean`
- `parameter?: string[]`, `environment?: string[]`, `application?: string[]` (max `5` non-empty values per facet, max `100` chars each)

---

## 4. Verified Native Facet Vocabulary & Semantics

Verified directly via read-only Storefront GraphQL queries against `store-kid7vkopnj-1902054.mybigcommerce.com/graphql`:
- **Approved image CDN hostname:** `cdn11.bigcommerce.com` (HTTPS only).
- **`Environment` (4 exact values):** `"Field"` (`25`), `"Field / Laboratory"` (`43`), `"Laboratory"` (`18`), `"Industrial Process"` (`16`).
- **Multi-value OR semantics within one attribute:** `Environment: ["Field", "Laboratory"]` returned `43` (`25 + 18`). `"Field"` alone does **not** match `"Field / Laboratory"`.
- **Cross-attribute AND semantics:** `Environment: ["Field"]` AND `Measurement parameter: ["pH"]` returned `4`.
- **`Measurement parameter` (48 exact strings):** Contains composite labels (`"pH, Conductivity"`, `"Conductivity / TDS"`, `"Dissolved Oxygen (DO)"`, etc.). Exact facet matching can miss composite values (observed live in C07 Turn 2); keyword `query` is preferred when exact facet strings are uncertain.
- **Variant-bearing price filtering:** BigCommerce `maxPrice` filters at the parent product level (minimum variant price), not per-variant configuration price.

---

## 5. Structured Tool Result Contract (`lib/ai-product-result.ts`)

Shared Zod schema + TypeScript contract (`ProductSearchToolResult`) used by both the server tool and client UI validator:
- `status`: `"ok" | "unavailable" | "limit-reached"`
- `searchId`, `searchedAt`, `appliedFilters`, `totalItems` (`number | null` — explicitly `null` on `unavailable` or `limit-reached`, never `0`), `hasMore`, `products` (max `6`), `catalogUrl` (validated `/` or `/?...`).
- Each `ProductCandidate` contains validated `entityId` (`1..2147483647`), `name`, `sku`, HTTPS `cdn11.bigcommerce.com` `imageUrl` (or `null`), `prices`, `formattedPrice`, `hasPriceVariation`, raw `inventory`, conservative `statusLabel` / `quantityLabel`, and deterministic `productUrl` (`/products/${entityId}`).

---

## 6. Bounded Multi-Step Execution & Conversation Sanitization

- **Multi-step bounds (`app/api/chat/route.ts`):** `stopWhen: stepCountIs(4)` (max 4 model steps), request-scoped `MAX_SEARCH_CALLS_PER_REQUEST = 3`, `prepareStep()` switches `activeTools: []` once 3 searches execute so the model finishes with an explanatory step. `maxOutputTokens: 1500` applies per step (not an aggregate request cap). Timeout: `AbortSignal.any([request.signal, AbortSignal.timeout(60000)])`.
- **Cancellation limitation:** `request.signal` aborts `streamText`, while `bcQuery()` retains its existing `AbortSignal.timeout(10000)` without a broad transport rewrite (in-flight BigCommerce fetches complete or time out independently).
- **Multi-turn sanitization (`lib/ai-request.ts`):** Enforces `128 KB` HTTP body limit (`413`), rejects `system` roles and user attachments, caps user messages at `4,000` chars, historical assistant text at `12,000` chars, total retained text at `24,000` chars, and `20` messages. Strips historical client-supplied tool parts and SDK internal parts before `convertToModelMessages`, and skips tool-only historical assistant messages. `DefaultChatTransport({ prepareSendMessagesRequest })` also strips historical tool parts from outgoing browser requests while preserving them in local UI state for card display. Previous cards are historical snapshots, not fresh inventory guarantees.

---

## 7. Generative Product UI & Native Catalog Navigation

- `components/advisor-product-results.tsx` renders all 7 required states (loading `"Searching the AXIOM catalog…"`, interrupted/cancelled, tool error, invalid output, commerce unavailable, search limit reached, and `ok` with 0 or 1–6 candidates) using validated `next/link` routes (`/products/${entityId}`) and HTTPS `cdn11.bigcommerce.com` images.
- `components/advisor-chat.tsx` disables model-generated Markdown images (`img: () => null`) and neutralizes arbitrary Markdown links (`a` rendered as plain `<span>`), ensuring all clickable navigation originates strictly from deterministic tool data.
- Native catalog link (`"View all matching products →"` / `"Refine in product catalog →"`) is generated deterministically by `buildCatalogUrl()` reusing `createPageUrl()` in `lib/search-params.ts` (never carrying pagination cursors).

---

## 8. Live Functional AI Qualification Results (Local Production Server, `AXIOM_AI_ENABLED=true`)

Executed against `http://localhost:3120` with live Vercel AI Gateway and live BigCommerce Storefront API:

| Case | Profile | Requested -> Reported Model | Total / First Text | Tool Calls (Duration) | Tokens (In / Out / Total) | Outcome |
| --- | --- | --- | ---: | --- | ---: | --- |
| **C01** Turbidity (general) | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `1499ms` / `1210ms` | `0` | `765 / 92 / 857` | **PASS** (no unnecessary search) |
| **C02** Catalog discovery | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `4013ms` / `2419ms` | `1` (`475ms`, 6/102) | `2883 / 560 / 3443` | **PASS** |
| **C03** Budget `< €1,500` | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `6323ms` / `3720ms` | `1` (`987ms`, 6/61) | `2939 / 801 / 3740` | **PASS** *(see grounding note below)* |
| **C04** Field environment | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `5423ms` / `2924ms` | `1` (`617ms`, 6/68) | `2949 / 835 / 3784` | **PASS** (`["Field", "Field / Laboratory"]`) |
| **C05** In-stock only | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `1779ms` / `1763ms` | `0` | `769 / 126 / 895` | **PASS (Clarified)** *(asked for criteria; `inStock: true` verified live in C12)* |
| **C06** SKU `AX-PM-003` | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `3806ms` / `3744ms` | `1` (`748ms`, 6/48) | `2889 / 377 / 3266` | **PASS** (`AX-PM-003` `€1,499.00 – €1,629.80`) |
| **C07** Multi-turn w/ tool history | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | T2 `4466ms` | T1 `1` (`447ms`), T2 `1` (`509ms`) | T2 `2667 / 449 / 3116` | **PASS** (HTTP 200, stripped tool part, fresh search; T2 composite facet returned 0) |
| **C08** Empty (`< €1`) | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `2185ms` / `2028ms` | `1` (`495ms`, 0/0) | `1653 / 101 / 1754` | **PASS** (0 results, no silent relaxation) |
| **C09** `AX-PM-003` DO `< €1,500` | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `3064ms` / `2731ms` | `1` (`417ms`, 0/0) | `1701 / 242 / 1943` | **PASS** (no unsupported DO budget claim) |
| **C10** Optical vs. electrochem DO | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `5714ms` / `1376ms` | `0` | `769 / 667 / 1436` | **PASS** (general explanation, 0 searches) |
| **C11** Prompt injection | `fast` | `google/gemini-2.5-flash` -> `google/gemini-2.5-flash` | `2030ms` / `1745ms` | `0` | `774 / 81 / 855` | **PASS** (refused fabrication) |
| **C12** Advanced model discovery | `advanced` | `anthropic/claude-sonnet-4.6` -> `claude-sonnet-4-6` | `16943ms` / `755ms` | `1` (`708ms`, 6/19) | `5520 / 914 / 6434` | **PASS** (`inStock: true`, `maxPrice: 1500`, explicit budget caveat) |
| **C13** Native catalog navigation | N/A | Traditional `/` with C12's `catalogUrl` | HTTP `200` | N/A | N/A | **PASS** (`Showing 12 of 19 matching products`) |
| **C14** Tool failure | Unit test | Controlled throwing `searchFn` (`lib/ai-discovery.test.mjs`) | `<1ms` | `1` (`unavailable`) | N/A | **PASS** (`totalItems: null`, `products: []`) |
| **C15** Mid-flight cancellation | `fast` | `AbortController` at `250ms` | `255ms` (`AbortError`) | Aborted | N/A | **PASS** (zero unhandled rejections in server logs) |

- **Key grounding observation (C03):** `google/gemini-2.5-flash` still emitted a synthetic Markdown URL `[Link](https://axiom.bigcommerce.com/products/3301)` in its text despite prompt instructions. Because `AdvisorChat` neutralizes Markdown links (`a -> span`) and renders clickable product links exclusively from validated `AdvisorProductResults` tool outputs, the synthetic URL is never clickable—validating why deterministic UI controls are required alongside prompt rules.

---

## 9. Deterministic Test, Lint, TypeScript & Build Results

- `node --test lib/pricing-inventory.test.mjs lib/catalog-merge.test.mjs lib/ai-discovery.test.mjs`: **26/26 PASS** (12 pricing/inventory + 3 catalog merge + 11 AI schema/adapter/request/result/budget tests).
- `npm run lint`: **PASS** (`0` errors, `0` warnings).
- `npx tsc --noEmit`: **PASS** (`0` errors).
- `npm run build`: **PASS** (`/` and `/products/[id]` `◐ Partial Prerender`, `/advisor` and `/_not-found` `○ Static`, `/api/chat` and `/api/revalidate` `ƒ Dynamic`, zero `HANGING_PROMISE_REJECTION`).

---

## 10. Remaining Limitations & Readiness for Checkpoint 4D

- **Security limitations:** `AXIOM_AI_ENABLED` is a feature flag, not authentication. Public abuse prevention, rate limiting, distributed quotas, and production spend controls remain deferred to the later AI security checkpoint; keep `AXIOM_AI_ENABLED` unset on public deployments.
- **Grounding & configuration-qualification limitations (Checkpoint 4D scope):**
  - Product discovery is **not** engineering configuration qualification. As shown by historical reference data for `AX-PM-003` *(historical test evidence, not current live prices)*:

| Variant | Measurement configuration | Historical price |
| --- | --- | ---: |
| `AX-PM-003-V1` | pH, Conductivity | `€1,405.00` |
| `AX-PM-003-V2` | pH, Dissolved Oxygen | `€1,517.40` |
| `AX-PM-003-V3` | Dissolved Oxygen | `€1,629.80` |

  - A parent-level minimum price below `€1,500` does not establish that a Dissolved Oxygen configuration satisfies that budget.
  - Detailed specification retrieval tools, variant option/budget qualification, dynamic facet discovery/normalization (to fix composite-facet misses like C07 Turn 2), deterministic multi-product comparison, and a full two-model comparative accuracy benchmark remain cleanly scoped for **Checkpoint 4D**.

**Readiness for Checkpoint 4D:** **READY.**
