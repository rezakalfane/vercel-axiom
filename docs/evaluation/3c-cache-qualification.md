# AXIOM — Checkpoint 3C: Final Cache Invalidation, Qualification & Architecture Closure

**Branch:** `feat/cache-components` (starting commit `8d0ff8b`)  
**Local Qualification Status:** **PASS** (all automated security, targeted invalidation, catalog invalidation, streaming, failure-isolation, and regression checks passed).  
**Deployed Vercel Preview & Manual BigCommerce Mutation Qualification:** **PENDING** (exact owner procedures documented in Sections 15–16).

---

## 1. Final Caching Architecture

AXIOM uses Next.js `16.4.6` App Router with `cacheComponents: true` and `partialPrefetching: true`, connecting directly to the BigCommerce GraphQL Storefront API via a server-only `bcQuery<T>()` transport (`cache: "no-store"`, `AbortSignal.timeout(10000)`).

```mermaid
flowchart LR
    Buyer["B2B Buyer"] --> Home["/ (Partial Prerender)"]
    Buyer --> PDP["/products/[id] (Partial Prerender)"]
    Admin["Operator / Admin"] -->|"POST + Bearer Secret"| Reval["/api/revalidate (Dynamic)"]

    Home -->|"Default: 1 uncached query"| FullSearch["searchProducts (SearchProducts)"]
    Home -.->|"Optional: AXIOM_CATALOG_CACHE=true"| OptSplit["getCatalogContent (use cache) + searchProductsCommercial"]

    PDP --> Vis["isProductVisible (Uncached)"]
    PDP --> Content["getProductContent (use cache)"]
    PDP --> Comm["getProductCommercialData (Uncached, Shared Promise)"]

    Reval -->|"revalidateTag(product:id, expire:0)"| Content
    Reval -->|"revalidateTag(catalog-content, expire:0)"| OptSplit

    Vis --> BC["BigCommerce Storefront GraphQL API"]
    Content --> BC
    Comm --> BC
    FullSearch --> BC
```

- **BigCommerce remains the sole authoritative source of truth** for visibility, search, facets, prices, price ranges, and inventory.
- **No Redis, database, external search engine, GraphQL SDK, remote cache, or automated webhook registration** is introduced.

---

## 2. Stable vs. Dynamic Data Contract

| Cached (`use cache`) | Uncached (`cache: "no-store"` per request) |
| --- | --- |
| PDP stable content (`getProductContent`): `entityId`, `name`, `sku`, `plainTextDescription`, `defaultImage`, `images(first: 10)`, `customFields(first: 30)` | PDP visibility (`isProductVisible`), PDP commercial (`prices.price`, `prices.priceRange`, `inventory`, `variants(first: 20)`), homepage `searchProducts` (default), `searchProductsCommercial` (optional), facet counts, total items, pagination cursors |
| Optional catalog cache (`getCatalogContent`, disabled by default): `entityId`, `name`, `sku`, `defaultImage` | Storefront visibility, search membership, result ordering, any future personalized/contract data |

Prices, price ranges, and inventory are **never** stored in a persistent application cache.

---

## 3. Cache Lifetime Policy

| Function | `stale` | `revalidate` | `expire` | Condition |
| --- | ---: | ---: | ---: | --- |
| `getProductContent(id)` | `300s` | `3600s` | `86400s` | Product found (`product !== null`) |
| `getProductContent(id)` | `30s` | `30s` | `60s` | Product not found (`product === null`) |
| `getCatalogContent()` *(optional)* | `300s` | `3600s` | `86400s` | Complete visible catalog paginated (`AXIOM_CATALOG_CACHE=true`) |

---

## 4. Cache Tag Strategy

- `getProductContent(id)` tags entries with `"product-content"` and `` `product:${id}` ``.
- `getCatalogContent()` tags its entry with `"catalog-content"`.
- `POST /api/revalidate` expires **only** `` `product:${productId}` `` and `"catalog-content"` using immediate expiration (`{ expire: 0 }`).
- The global `"product-content"` tag is **never** invalidated by `/api/revalidate`, preserving unrelated product-detail cache entries.

---

## 5. Authenticated Invalidation Endpoint (`app/api/revalidate/route.ts`)

- **Method:** `POST /api/revalidate` only (other HTTP methods return `405`).
- **Authentication:** `Authorization: Bearer <AXIOM_REVALIDATION_SECRET>` verified with `node:crypto` `timingSafeEqual`; fails closed with `503` when `AXIOM_REVALIDATION_SECRET` is unset or blank.
- **Input hardening:** Enforces `1024`-byte payload limit (`413`), parses strict JSON object (`400`), requires `productId` as a positive integer within GraphQL signed 32-bit Int range (`1..2147483647`), and rejects unexpected keys (e.g., caller-supplied `tags`) with `400`.
- **Cache Components compatibility:** No incompatible route segment exports (`runtime`, `dynamic`, `fetchCache`, legacy `revalidate`).
- **Important caveat:** A `200 OK` response confirms invalidation was triggered in the handling runtime, not that every distributed edge/serverless instance has already refreshed.

---

## 6. Endpoint Security Qualification Results (Automated Local Read-Only)

Executed against a clean local production build (`next start`) on isolated ports (`3111` with empty secret; `3112` with temporary process-scoped random secret):

| Test Case | Expected | Actual | Result |
| --- | ---: | ---: | --- |
| Missing server secret | `503` | `503` | **PASS** |
| Unsupported HTTP method (`GET`) | `405` | `405` | **PASS** |
| Missing authorization header | `401` | `401` | **PASS** |
| Incorrect authorization token | `401` | `401` | **PASS** |
| Malformed JSON | `400` | `400` | **PASS** |
| Missing `productId` | `400` | `400` | **PASS** |
| String `productId` (`"3296"`) | `400` | `400` | **PASS** |
| Negative `productId` (`-1`) | `400` | `400` | **PASS** |
| Zero `productId` (`0`) | `400` | `400` | **PASS** |
| Fractional `productId` (`32.96`) | `400` | `400` | **PASS** |
| Above GraphQL Int max (`2147483648`) | `400` | `400` | **PASS** |
| Unexpected properties (`{ productId, tags }`) | `400` | `400` | **PASS** |
| Oversized payload (`>1024 B`) | `413` | `413` | **PASS** |
| Valid authenticated `productId: 3296` | `200` | `200` (`tags: ["product:3296", "catalog-content"]`) | **PASS** |

---

## 7–8. Cold, Warm & Targeted Product Invalidation Evidence (Local Production)

Reference products: **`3296`** (`AX-PM-003`, invalidation target) and **`3294`** (`AX-PM-001`, unaffected control).

| Step | Request | Upstream GraphQL Operations Observed | Result |
| --- | --- | --- | --- |
| D.1 Cold | `GET /products/3296` | `ProductVisibility (385ms)`, `ProductContent (392ms)`, `ProductCommercialData (414ms)` | **PASS** |
| D.1 Cold | `GET /products/3294` | `ProductVisibility (490ms)`, `ProductContent (497ms)`, `ProductCommercialData (499ms)` | **PASS** |
| D.2 Warm | `GET /products/3296` | `ProductVisibility (215ms)`, `ProductCommercialData (239ms)` *(no `ProductContent`)* | **PASS** |
| D.2 Warm | `GET /products/3294` | `ProductVisibility (246ms)`, `ProductCommercialData (330ms)` *(no `ProductContent`)* | **PASS** |
| D.3 Invalidate | `POST /api/revalidate` (`3296`) | `200 OK` — `tags: ["product:3296", "catalog-content"]` | **PASS** |
| D.4 Post-inv | `GET /products/3296` | `ProductVisibility (247ms)`, **`ProductContent (327ms)`**, `ProductCommercialData (330ms)` | **PASS** |
| D.4 Post-inv | `GET /products/3294` *(control)* | `ProductVisibility (245ms)`, `ProductCommercialData (251ms)` *(`ProductContent` stayed cached)* | **PASS** |
| D.5 Rewarmed | `GET /products/3296` | `ProductCommercialData (203ms)`, `ProductVisibility (222ms)` *(refreshed content reused)* | **PASS** |

---

## 9. Optional Catalog Cache Invalidation Evidence (Local Production)

- **Default (`AXIOM_CATALOG_CACHE` unset):** `GET /` executed `SearchProducts` (original single-query path).
- **Opt-in (`AXIOM_CATALOG_CACHE=true` on isolated port `3112`):**
  - E.1 Cold `GET /`: `3` `CatalogContent` pages (`254ms`, `254ms`, `246ms`) + `1` `SearchProductsCommercial` (`309ms`).
  - E.2 Warm `GET /`: `1` `SearchProductsCommercial` (`244ms`), `0` `CatalogContent` calls.
  - E.3 `POST /api/revalidate` (`3296`): `200 OK` (expired `"catalog-content"`).
  - E.4 Post-invalidation `GET /`: `3` fresh `CatalogContent` pages (`218ms`, `352ms`, `219ms`) + `1` `SearchProductsCommercial` (`218ms`).
  - E.5 Rewarmed `GET /`: `1` `SearchProductsCommercial` (`245ms`), `0` `CatalogContent` calls.

---

## 10–12. Independent Streaming, Failure Isolation & Visibility Safeguards (Simulated Local Experiments)

*Note: Temporary env-gated test hooks were used strictly for isolated local functional verification and were completely removed prior to final build (`git diff lib/products.ts` is empty). The 1200ms artificial commercial delay is a functional streaming experiment, not real-world performance evidence.*

- **F.1 Independent Streaming (`1200ms` artificial commercial delay, warm content cache):**
  - `t = 4ms`: Static PPR shell (`Back to catalog`) arrived.
  - `t = 306ms`: After `ProductVisibility (298ms)` resolved, product name (`AX-P2200`), technical specifications, and both commercial loading states (`Checking price and availability…`, `Retrieving current configurations…`) streamed **1,130 ms before** commercial data completed.
  - `t = 1436ms`: After the delay + **1** shared `ProductCommercialData (226ms)` call, both price range (`€1,499.00 – €1,629.80`) and variants (`AX-PM-003-V2`, etc.) streamed in. Zero unhandled rejections. **PASS**
- **F.2 Commercial Failure Isolation (simulated `getProductCommercialData` error):**
  - Visibility-verified product name and technical specifications still rendered.
  - Commercial summary rendered `"Current pricing and availability are temporarily unavailable."`; variants rendered `"Configuration information is temporarily unavailable."`.
  - Zero fabricated `€` prices; zero unhandled rejections. **PASS**
- **F.3 Visibility Failure (simulated `isProductVisible` error):**
  - Cached product-specific content (`AX-P2200`) was **not** rendered; generic `"Product temporarily unavailable"` rendered; zero unhandled rejections. **PASS**
- **F.4 Nonexistent & Inaccessible Products (`/products/999999999`, `/products/3299`, `/products/abc`):**
  - All three streamed not-found UI cleanly with zero product-content leakage and zero unhandled rejections. (Initial HTTP status is `200` under PPR streaming before the streamed not-found fallback renders.) **PASS**

---

## 13. Consolidated Performance Evidence

### Homepage / Catalog Listing (Historical Checkpoint 3B.1 — 80 Benchmark Requests)
| Route | Original Warm Median Total | Optimized Warm Median Total |
| --- | ---: | ---: |
| Homepage (`/`) | `239.8 ms` | `251.5 ms` |
| Keyword `meter` | `246.0 ms` | `238.8 ms` |
| `meter` with `maxPrice=1500` | `276.3 ms` | `232.8 ms` |
| `Environment = Field` | `287.3 ms` | `247.0 ms` |

- **Upstream request counts:** Original `1` cold / `1` warm (`40` total); Optimized `4` cold / `1` warm (`43` total).
- **Note:** `curl` timings do not measure browser LCP, and route medians are not averaged into a synthetic overall metric.

### Product Detail Architecture Progression
1. **Original combined query (`ProductDetail`):** `1` uncached query per request; no stable content caching; commercial failure blocks entire page.
2. **Selective content caching (3A):** `2` queries cold (`ProductContent` + `ProductCommercialData`), `1` query warm; still waits for commercial data before rendering specs.
3. **Independent commercial streaming + visibility gate (3B/3C):** `3` queries cold (`ProductVisibility` + `ProductContent` + `ProductCommercialData`), `2` queries warm (`ProductVisibility` + `ProductCommercialData`). Adds one lightweight visibility query (~215–298 ms locally) in exchange for strict request-time visibility enforcement, earlier technical-content streaming, and commercial failure isolation. Does **not** reduce total upstream request count relative to the original single-query design.

---

## 14. Solutions Architect Rationale: Why Cache PDP but Keep Homepage Simple

For a B2B water-quality distributor, **caching is justified where payload weight, rendering isolation, and blast radius warrant the complexity**:
- **Product Detail Page (Cached selectively):** Carries rich descriptions, up to 10 gallery images, and up to 30 technical specifications. Caching stable content behind `"use cache"` and streaming prices/inventory/variants independently lets engineers read specs immediately even if commercial retrieval is slow or degraded, while `isProductVisible` prevents leaking hidden products.
- **Homepage & Search Listing (Default single query retained):** Native BigCommerce search already executes in **1** upstream round-trip and returns only 4 lightweight stable fields across 12 cards. Splitting it into a full-catalog cache + commercial search still requires 1 mandatory live search per request, showed mixed/marginal warm deltas (`+11.7 ms` on `/`), introduced a 4× cold-start penalty, and does not scale to multi-thousand-SKU catalogs without external indexing. Keeping `searchProducts()` as the default avoids premature complexity while keeping the reversible `AXIOM_CATALOG_CACHE=true` option documented.

---

## 15. Remaining Manual BigCommerce Mutation Experiments (Owner Action — PENDING)

*These require mutating live BigCommerce Admin records and were not performed automatically.*

### A. Live Content Invalidation Demonstration
1. Warm `/products/3296` and record its original product name.
2. Temporarily modify the product name of `3296` in BigCommerce Admin.
3. Confirm the updated name via direct Storefront GraphQL query.
4. Visit `/products/3296` and observe the warm cached name (before invalidation).
5. Invoke `POST /api/revalidate` with `Authorization: Bearer <AXIOM_REVALIDATION_SECRET>` and `{"productId": 3296}`.
6. Reload `/products/3296` and verify the refreshed name appears.
7. Restore the original product name in BigCommerce Admin, invoke `POST /api/revalidate` again, and verify restoration.

### B. Live Visibility Demonstration
1. Warm a designated test product cache (e.g., `/products/3296`).
2. Temporarily hide the product in BigCommerce Admin.
3. Confirm Storefront GraphQL returns `product: null`.
4. Visit `/products/3296` and verify cached product-specific content is **not** rendered (not-found UI streams instead).
5. Restore original visibility in BigCommerce Admin and invalidate if needed.

### C. Historical Price Restoration Reminder
- If the earlier manual variant-pricing test on `3296` (`AX-PM-003-V1` changed from `€1,405.00` to `€1,499.00`) is no longer needed, restore the original price in BigCommerce Admin and confirm the uncached commercial section reflects it immediately without calling `/api/revalidate`.

---

## 16. Vercel Preview Qualification Procedure (Owner Action — PENDING)

1. In Vercel Project Settings -> Environment Variables (Preview scope), set `AXIOM_REVALIDATION_SECRET` to a strong random secret. Keep `AXIOM_CATALOG_CACHE` unset.
2. Commit and push `feat/cache-components` to trigger a Preview Deployment.
3. Access the Preview Deployment URL *(note: keep **Deployment Protection** enabled; use an authorized session or configured protection-bypass header/cookie for `curl`)*.
4. Request `/products/3296` and `/products/3294` twice while inspecting **Vercel Runtime Logs** to verify whether `ProductContent` is reused across warm requests on deployed serverless instances.
5. Call `POST <preview-url>/api/revalidate` with `Authorization: Bearer <AXIOM_REVALIDATION_SECRET>` and `{"productId": 3296}`.
6. Re-request `/products/3296` and `/products/3294` and record in Runtime Logs whether `3296` refreshes while `3294` remains cached, noting whether cache persistence is consistent across serverless instances.

---

## 17. Rollback Strategy

- **Application deployment rollback:** Revert to the prior immutable Vercel deployment in seconds (e.g., if a route or cache boundary regresses).
- **Disable invalidation endpoint without redeploying code:** Remove/clear `AXIOM_REVALIDATION_SECRET` in Vercel environment variables so `/api/revalidate` fails closed with `503`.
- **Disable optional catalog cache:** Ensure `AXIOM_CATALOG_CACHE` is unset (already the default).
- **Legacy storefront rollback:** Route/DNS switchback to the existing BigCommerce storefront with zero data loss, as BigCommerce remained the authoritative system of record.

---

## 18. Known Production Limitations

- **Local vs. distributed cache persistence:** Local `next start` shares one in-memory `"use cache"` store; cross-instance cache persistence on Vercel serverless runtime remains a Preview qualification item (`use cache: remote` intentionally deferred).
- **No transactional consistency across separate GraphQL queries:** Because `isProductVisible`, `getProductContent`, and `getProductCommercialData` are independent Storefront requests, a product hidden mid-request can yield a `null` commercial payload after passing visibility; commercial components handle `null` gracefully with unavailable states.
- **Automated BigCommerce webhooks deferred:** Invalidation is currently operator-triggered via `POST /api/revalidate`.
- **PPR streamed 404 status:** Not-found product IDs stream the not-found UI inside `<Suspense>` after an initial HTTP `200` shell.
