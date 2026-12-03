# AXIOM — Checkpoint 3B.1 Evaluation Report: Cache-Optimized Homepage & Catalog Listing

**Branch:** `feat/cache-components` (starting commit `6616348`, Checkpoint 3B preserved intact)  
**Verdict:** **CONDITIONAL GO** — Implementation is functionally verified and reversible, but measured results show marginal/mixed warm gains against a 4x cold-start upstream request penalty. **Recommendation: keep the original single-query `searchProducts()` path as the default**, retaining the cache-optimized path behind `AXIOM_CATALOG_CACHE=true` as an evaluated, reversible alternative.

---

## 1. Original vs. Optimized Architecture

### Original Listing Path (Default)
- `components/product-list.tsx` calls `searchProducts(filters, 12, after)` (`SearchProducts` GraphQL operation).
- Executes **1** uncached BigCommerce Storefront GraphQL request per page load returning stable card fields (`entityId`, `name`, `sku`, `defaultImage`), commercial fields (`prices`, `priceRange`, `inventory`), facets, `totalItems`, and `pageInfo`.

### Optimized Listing Path (`AXIOM_CATALOG_CACHE=true`)
- `components/product-list.tsx` runs two operations concurrently via `Promise.allSettled`:
  1. `getCatalogContent()` (`CatalogContent` GraphQL operation): `"use cache"` function retrieving only stable card fields (`entityId`, `name`, `sku`, `defaultImage`) across all storefront-visible products via bounded cursor pagination.
  2. `searchProductsCommercial(filters, 12, after)` (`SearchProductsCommercial` GraphQL operation): uncached native BigCommerce search returning only `entityId`, `prices`, `priceRange`, `inventory`, native `filters` (facets), `totalItems`, and `pageInfo`.
- `mergeCatalogWithCommercial()` (`lib/catalog-merge.ts`) merges live search items with cached stable content by `entityId`, strictly preserving live search membership, order, prices, inventory, facets, and pagination cursors.

---

## 2. Stable vs. Volatile Data Contract

| Cached (`getCatalogContent` — `"use cache"`) | Uncached (`searchProductsCommercial` — `cache: "no-store"`) |
| --- | --- |
| `entityId`, `name`, `sku`, `defaultImage.url`, `defaultImage.altText` | `prices.price`, `prices.priceRange`, `inventory.isInStock`, `inventory.aggregated.availableToSell`, search membership, result ordering, storefront visibility, native facet values/counts, `totalItems`, `pageInfo` cursors |

- **Cache lifetime & tag:** `cacheLife({ stale: 300, revalidate: 3600, expire: 86400 })` and `cacheTag("catalog-content")`.
- **Serializable output:** Returns a plain `CatalogProductContent[]` array (re-indexed into a `Map` per request in `mergeCatalogWithCommercial`).

---

## 3. Catalog Pagination, Missing-Content & Failure Recovery

- **Bounded pagination:** `CATALOG_PAGE_SIZE = 50`, `MAX_CATALOG_PAGES = 20` (supports up to 1,000 products without hardcoding 102 or 120). Tracks `seenCursors` to guard against repeating cursors; throws rather than caching a partial catalog or API failure.
- **Missing cached content (newly visible product):** If any `entityId` returned by `searchProductsCommercial` is absent from `getCatalogContent()`, `loadProductListing` falls back to **one** full `searchProducts(filters, 12, after)` call and uses that complete fallback snapshot consistently (never mixing products from one snapshot with facets/cursors from another, and never issuing N+1 per-product fetches).
- **Cached catalog failure:** If `getCatalogContent()` rejects, logs a warning and falls back to one full `searchProducts(filters, 12, after)` call.
- **Authoritative live search failure:** If `searchProductsCommercial()` rejects, throws immediately so `ProductList` renders the existing temporary-unavailability UI—cached catalog records are never displayed as live search results.
- **Reversible toggle:** Controlled strictly server-side via `AXIOM_CATALOG_CACHE=true` (no public query parameter, no feature-flag dependency, no Vercel env var mutations).

---

## 4. Measured Performance Comparison (Local Production `next start`)

**Controlled setup:** Same machine, same BigCommerce Storefront GraphQL endpoint, same Next.js `16.4.6` production build (`next start`), 10 sequential full HTTP `curl` requests per route, page size 12. Baseline ran on port `3101` (`AXIOM_CATALOG_CACHE` unset); Optimized ran on port `3102` (`AXIOM_CATALOG_CACHE=true`).

### Cold vs. Warm Upstream Request Counts (40 Requests Across 4 Routes)

| Metric | Baseline (`SearchProducts`) | Optimized (`AXIOM_CATALOG_CACHE=true`) |
| --- | ---: | ---: |
| Cold request 1 (`/`) upstream GraphQL ops | `1` (`SearchProducts`) | `4` (`3` `CatalogContent` pages [50+50+2] + `1` `SearchProductsCommercial`) |
| Warm requests (39 subsequent) upstream ops/req | `1` (`SearchProducts`) | `1` (`SearchProductsCommercial`; `0` `CatalogContent` calls) |
| Total upstream ops across 40 requests | `40` | `43` (`3` `CatalogContent` + `40` `SearchProductsCommercial`) |
| N+1 requests / fallbacks triggered | `0` / `0` | `0` / `0` |

### Route-by-Route Measured Results

| Route | Metric | Baseline | Optimized | Delta |
| --- | --- | ---: | ---: | ---: |
| `/` (`12/102`) | R1 Total (cold) | `1113.8 ms` | `992.7 ms` | `-121.1 ms` *(4 vs 1 upstream ops; `CatalogContent` 415+242+253ms)* |
| `/` (`12/102`) | R2–10 Median TTFB | `2.3 ms` | `2.8 ms` | `+0.5 ms` |
| `/` (`12/102`) | R2–10 Median Total | `239.8 ms` | `251.5 ms` | `+11.7 ms` |
| `/` (`12/102`) | R2–10 Median Search Op | `227.0 ms` | `232.0 ms` | `+5.0 ms` |
| `/` (`12/102`) | Median HTML Payload | `68,228 B` | `68,228 B` | `0 B` |
| `/?q=meter` (`12/22`) | R2–10 Median TTFB | `1.6 ms` | `2.3 ms` | `+0.7 ms` |
| `/?q=meter` (`12/22`) | R2–10 Median Total | `246.0 ms` | `238.8 ms` | `-7.2 ms` |
| `/?q=meter` (`12/22`) | R2–10 Median Search Op | `236.0 ms` | `226.0 ms` | `-10.0 ms` |
| `/?q=meter` (`12/22`) | Median HTML Payload | `53,255 B` | `53,255 B` | `0 B` |
| `/?q=meter&maxPrice=1500` (`9/9`) | R2–10 Median TTFB | `1.8 ms` | `2.1 ms` | `+0.3 ms` |
| `/?q=meter&maxPrice=1500` (`9/9`) | R2–10 Median Total | `276.3 ms` | `232.8 ms` | `-43.5 ms` |
| `/?q=meter&maxPrice=1500` (`9/9`) | R2–10 Median Search Op | `265.0 ms` | `218.0 ms` | `-47.0 ms` |
| `/?q=meter&maxPrice=1500` (`9/9`) | Median HTML Payload | `41,327 B` | `41,284 B` | `-43 B` |
| `/?environment=Field` (`12/25`) | R2–10 Median TTFB | `1.9 ms` | `1.9 ms` | `0.0 ms` |
| `/?environment=Field` (`12/25`) | R2–10 Median Total | `287.3 ms` | `247.0 ms` | `-40.3 ms` |
| `/?environment=Field` (`12/25`) | R2–10 Median Search Op | `272.0 ms` | `237.0 ms` | `-35.0 ms` |
| `/?environment=Field` (`12/25`) | Median HTML Payload | `55,927 B` | `55,927 B` | `0 B` |

*Notes:*
- HTTP TTFB (~1.6–2.8 ms) reflects Next.js Partial Prerendering flushing the static shell immediately before `ProductList` streams; TTFB is not directly comparable to upstream GraphQL latency.
- `curl` measurements do not measure browser LCP.
- Local `next start` keeps `"use cache"` warm in a single Node.js process; this does **not** prove distributed cache persistence across Vercel serverless instances.

---

## 5. Correctness & Regression Results

- **Exact parity across all 4 benchmark routes:** Identical product IDs, identical ordering, identical `returned`/`totalItems` counts (`12/102`, `12/22`, `9/9`, `12/25`).
- **Additional live checks (optimized server):**
  - `/?inStock=true`: `12/102`
  - `/?q=meter&maxPrice=1500&inStock=true`: `9/9`
  - `/?environment=Field&environment=Laboratory`: `12/43`
  - `/?q=nonexistent_xyz_99999`: `0/0` + `"No matching products found."`
  - Cursor pagination (`/?after=...`): `12/102` + `"First page"` link
  - PDP `/products/3296` regression (Checkpoint 3B): Req 1 ran `ProductVisibility` (`219ms`), `ProductContent` (`456ms`), `ProductCommercialData` (`495ms`); Req 2 ran `ProductVisibility` (`195ms`) and `ProductCommercialData` (`277ms`) with `ProductContent` reused from `"use cache"`.
- **Automated checks:**
  - `node --test lib/pricing-inventory.test.mjs lib/catalog-merge.test.mjs`: `15/15` passed (12 pricing/inventory + 3 catalog merge/fallback).
  - `npm run lint`: `0` errors/warnings.
  - `npx tsc --noEmit`: `0` errors.
  - `npm run build`: Passed (`/` and `/products/[id]` retain `◐ Partial Prerender`, `/_not-found` `○ Static`, zero `HANGING_PROMISE_REJECTION`).

---

## 6. Trade-offs, Solutions Architect Perspective & Recommendation

### Why BigCommerce Remains the Source of Truth for Search & Commercial Data
Reproducing keyword ranking, price-range filtering, availability filtering, and faceted counts locally over a cached catalog would drift from BigCommerce's storefront visibility rules, currency/pricing rules, and live inventory—creating silent commercial inaccuracies and operational maintenance burden. Keeping BigCommerce authoritative for search membership, facets, prices, and inventory guarantees commercial correctness with zero sync pipelines or secondary search infrastructure.

### Measured Trade-off & Recommendation
- **Why caching helped on PDP (Checkpoint 3B) more than on catalog listing (Checkpoint 3B.1):** On the PDP, `ProductContent` carries heavy descriptions, up to 10 gallery images, and up to 30 custom fields, and streams independently of commercial data. On the catalog listing, the baseline `SearchProducts` query already executes in **1** upstream round-trip and only fetches 4 lightweight stable fields across 12 cards.
- **Measured reality:** Warm savings in `SearchProductsCommercial` were modest and inconsistent (`+11.7 ms` slower on `/`, `-7 ms` to `-43 ms` faster on filtered routes — largely within network variance), while cold starts incurred **4** upstream requests (`3` sequential `CatalogContent` pages + `1` search) instead of **1**. Furthermore, full-catalog pagination does not scale to large B2B catalogs without a remote cache or incremental indexing.
- **Recommendation:** **Keep the original single-query `searchProducts()` listing path as the default** (`AXIOM_CATALOG_CACHE` unset), and preserve the cache-optimized path behind `AXIOM_CATALOG_CACHE=true` as a clean, reversible, empirically evaluated alternative.
